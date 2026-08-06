"""
FastAPI entry point for the Skin Cancer Detection web app.

Start with:
    uvicorn main:app --reload --host 0.0.0.0 --port 8000

The predictor is loaded ONCE at startup (lifespan) so the heavy
checkpoint load and model warm-up do not block individual requests.
"""
from contextlib import asynccontextmanager
import asyncio
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image
import io
import httpx
import base64
import json
from datetime import datetime

from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader

from inference import SkinCancerPredictor

# Load environment variables from backend/.env — resolved relative to this
# file so it works regardless of which directory uvicorn is launched from.
_ENV_PATH = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=_ENV_PATH)

# ---------------------------------------------------------------------------
# Groq client — lazily constructed so a missing key doesn't crash startup
# ---------------------------------------------------------------------------
_GROQ_API_KEY: str | None = os.getenv("GROQ_API_KEY")

_CHAT_SYSTEM_PROMPT = (
    "You are a general skin-health education assistant for Skin Sight, a "
    "research prototype skin lesion analysis tool. Answer general questions "
    "about skin cancer, dermatology, the ABCDE rule, and what conditions "
    "like melanoma, basal cell carcinoma, actinic keratosis, melanocytic "
    "nevus, etc. are. You must NEVER diagnose the user's own skin or lesion, "
    "never override or contradict the tool's model prediction, and never "
    "tell the user not to see a doctor. If asked about 'my' lesion or 'my' "
    "result specifically, redirect them to the analyzed result already "
    "shown on screen and its recommendation. Keep answers concise, clear, "
    "and beginner-friendly."
)

# ---------------------------------------------------------------------------
# Startup / shutdown — load the model exactly once
# ---------------------------------------------------------------------------
predictor: SkinCancerPredictor | None = None  # populated in lifespan


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the SkinCancerPredictor on startup; release on shutdown."""
    global predictor
    predictor = SkinCancerPredictor(
        checkpoint_path="models/checkpoint_mt_model_v2.pth"
    )
    yield
    # Nothing to clean up for a pure-Python/PyTorch predictor, but the
    # hook is here for future resource teardown (e.g. GPU contexts).
    predictor = None


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Skin Cancer Detection API",
    description=(
        "Research prototype — not a certified medical device. "
        "Returns lesion classification, risk level, and Grad-CAM++ overlays."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow the Vite dev server during local development
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------
@app.get("/health", summary="Health check")
async def health():
    """Returns 200 OK when the service is up and the model is loaded."""
    return {"status": "ok"}


@app.post("/predict", summary="Run skin-lesion inference on an uploaded image")
async def predict(file: UploadFile = File(..., description="Skin lesion image (JPEG/PNG)")):
    """
    Accept a multipart image upload, run the multi-task CNN, and return:

    - `binary_prediction` – "malignant" or "benign"
    - `p_malignant` – probability of malignancy (0–1)
    - `subtype_code` / `subtype_name` – HAM10000 diagnosis code and full name
    - `subtype_confidence` – softmax confidence for the predicted subtype
    - `subtype_is_malignant_category` – whether the subtype is clinically malignant
    - `risk_level` – "low" | "borderline" | "high"
    - `recommendation` – rule-based text guidance
    - `cleaned_image_base64` – pre-processed image (base64 PNG)
    - `gradcam_overlay_base64` – Grad-CAM++ heatmap overlay (base64 PNG)
    - `disclaimer` – mandatory research-prototype notice
    """
    # Validate content type loosely — accept any image/* MIME or unknown types
    # (some curl invocations omit the content-type header).
    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported media type '{file.content_type}'. Please upload an image file.",
        )

    raw_bytes = await file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    try:
        pil_image = Image.open(io.BytesIO(raw_bytes))
    except Exception as exc:
        raise HTTPException(
            status_code=422,
            detail=f"Could not decode image: {exc}",
        ) from exc

    if predictor is None:
        # Should never happen after a clean startup, but guard defensively.
        raise HTTPException(status_code=503, detail="Model not loaded yet. Please retry.")

    try:
        result = predictor.predict(pil_image)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Inference failed: {exc}",
        ) from exc

    return result


# ---------------------------------------------------------------------------
# Chat — Groq-powered skin-health education
# ---------------------------------------------------------------------------
class ChatRequest(BaseModel):
    message: str
    result: dict | None = None


@app.post("/chat", summary="Ask the skin-health education chatbot")
async def chat(body: ChatRequest):
    """
    Accept a plain-text user message and return a Groq-generated reply.

    The assistant is constrained by a system prompt to:
    - Answer *general* skin-health / dermatology questions only.
    - Never diagnose the user's specific lesion or result.
    - Always encourage professional medical advice.
    """
    if not _GROQ_API_KEY or _GROQ_API_KEY == "your_groq_api_key_here":
        raise HTTPException(
            status_code=503,
            detail=(
                "Chatbot is unavailable: GROQ_API_KEY is not configured. "
                "Please set it in backend/.env and restart the server."
            ),
        )

    user_message = (body.message or "").strip()
    if not user_message:
        raise HTTPException(status_code=400, detail="Message must not be empty.")

    try:
        from openai import OpenAI

        client = OpenAI(
            api_key=_GROQ_API_KEY,
            base_url="https://api.groq.com/openai/v1"
        )

        # _call_groq is a plain synchronous function because the openai
        # SDK's chat.completions.create is blocking. We run it in a thread pool so the
        # FastAPI event loop is never blocked, and so that exactly ONE Groq
        # API call is in-flight at a time per request.
        def _call_groq() -> str:
            """Blocking Groq call — executed in a thread via asyncio.to_thread."""
            import json
            if body.result is not None:
                result_json = json.dumps(body.result, indent=2)
                sys_prompt = (
                    "You are a skin-health education assistant for Skin Sight, a research "
                    "prototype skin lesion analysis tool. The user has an active analysis "
                    "result, provided below as JSON — this is the ONLY source of truth for "
                    "any question about 'my result' or 'my report':\n\n"
                    f"{result_json}\n\n"
                    "Rules:\n"
                    "1. Only state result-specific facts (classification, subtype, confidence, "
                    "risk level) that appear literally in this JSON. Never estimate, round "
                    "differently, infer, or add any result-specific number or label not present here.\n"
                    "2. If asked something about their result this JSON doesn't cover "
                    "(e.g. exact treatment steps, survival odds, cause), say clearly that this "
                    "isn't something the tool provides and stick to general education for that "
                    "part of the answer, without implying it applies specifically to their case.\n"
                    "3. You may still answer general skin-health/dermatology questions using "
                    "your own knowledge, clearly separate from result-specific statements.\n"
                    "4. Never override, contradict, or second-guess the provided classification. "
                    "Never tell the user their result is wrong.\n"
                    "5. Never tell the user not to see a doctor."
                )
            else:
                sys_prompt = _CHAT_SYSTEM_PROMPT

            resp = client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": sys_prompt},
                    {"role": "user", "content": user_message}
                ],
                max_tokens=512,
                temperature=0.4,
            )
            return resp.choices[0].message.content or "Sorry, I couldn't generate a response. Please try again."

        # --- attempt 1 ---
        try:
            reply_text = await asyncio.to_thread(_call_groq)
        except Exception as first_exc:
            first_str = str(first_exc).lower()
            if "quota" in first_str or "rate" in first_str or "429" in first_str:
                # Wait 2 s then retry ONCE — still within this single HTTP request.
                await asyncio.sleep(2)
                reply_text = await asyncio.to_thread(_call_groq)  # may raise → caught below
            else:
                raise  # not a rate-limit error — propagate immediately

        return {"reply": reply_text}

    except HTTPException:
        raise  # re-raise our own 4xx / 5xx without wrapping
    except Exception as exc:
        error_str = str(exc).lower()
        if "quota" in error_str or "rate" in error_str or "429" in error_str:
            raise HTTPException(
                status_code=429,
                detail="The assistant is a bit busy right now — please try again in a moment.",
            ) from exc
        if "api_key" in error_str or "unauthorized" in error_str or "401" in error_str:
            raise HTTPException(
                status_code=503,
                detail="Chatbot unavailable: invalid or missing API key. Please check backend/.env.",
            ) from exc
        raise HTTPException(
            status_code=502,
            detail=f"Chatbot service error: {exc}",
        ) from exc


# ---------------------------------------------------------------------------
# Report Generation
# ---------------------------------------------------------------------------
SUBTYPE_DEFS = {
    'Melanocytic Nevus': 'A common mole formed by a cluster of melanocytes (pigment-producing cells). Most people have 10-40 moles; they can be flat or raised, and typically appear in childhood/adolescence. Stable, symmetric moles with even color are almost always harmless. Dermatologists use the ABCDE rule to flag concerning changes: Asymmetry, Border irregularity, Color variation, Diameter >6mm, Evolving over time.',
    'Benign Keratosis-like Lesion': 'An umbrella category mainly covering seborrheic keratoses — waxy, "stuck-on"-looking growths that are extremely common after age 40, caused by a buildup of skin cells rather than sun damage or cancer risk. Can look alarming (dark, rough, raised) but is not cancerous; removed only if irritated or for cosmetic reasons.',
    'Dermatofibroma': 'A firm, small (usually <1cm) nodule that develops in the deeper skin layer, often at the site of a prior minor injury (insect bite, ingrown hair). Typically reddish-brown and dimples inward when pinched from the sides — a classic diagnostic sign. Harmless; removal is cosmetic only.',
    'Vascular Lesion': 'Growths formed from blood vessels, including hemangiomas, angiomas, and pyogenic granulomas. Usually red, purple, or blue in color. Present from birth or develop over time; almost always benign, though rapidly growing or bleeding ones should be checked.',
    'Melanoma': 'The most dangerous form of skin cancer, arising from melanocytes. Can develop from an existing mole or appear as a new spot. Spreads (metastasizes) faster than other skin cancers if untreated, making early detection critical — 5-year survival exceeds 99% when caught before it spreads, but drops sharply once it does. Primary risk factors: UV exposure, fair skin, family history, many/atypical moles.',
    'Basal Cell Carcinoma': "The most common skin cancer overall, arising from basal cells in the skin's deepest epidermal layer. Grows slowly, rarely spreads to other organs, but can damage surrounding skin/tissue if ignored for years. Often appears as a pearly bump, a sore that won't heal, or a flat scar-like area. Highly treatable via excision, Mohs surgery, or topical therapy.",
    'Actinic Keratosis / Intraepithelial Carcinoma': "A rough, scaly, sandpaper-textured patch caused by cumulative UV/sun damage. Actinic keratosis is considered precancerous — a small percentage progress to squamous cell carcinoma if untreated. Intraepithelial carcinoma (Bowen's disease) is an early, non-invasive form of squamous cell carcinoma confined to the top skin layer. Both are very treatable when caught at this stage (cryotherapy, topical medication, or minor excision)."
}

class ReportRequest(BaseModel):
    patient_id: str
    patient_name: str
    age: str
    gender: str
    date: str
    p_malignant: float
    subtype: str
    subtype_confidence: float
    risk_level: str
    image_base64: str
    gradcam_base64: str

@app.post("/generate-report", summary="Generate a PDF report for a skin lesion analysis")
async def generate_report(body: ReportRequest):
    if not _GROQ_API_KEY or _GROQ_API_KEY == "your_groq_api_key_here":
        raise HTTPException(
            status_code=503,
            detail="Report generation is unavailable: GROQ_API_KEY is not configured.",
        )

    # 1. Check models to verify openai/gpt-oss-20b is active
    model_to_use = "llama-3.3-70b-versatile"
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://api.groq.com/openai/v1/models",
                headers={"Authorization": f"Bearer {_GROQ_API_KEY}"},
                timeout=5.0
            )
            if resp.status_code == 200:
                data = resp.json()
                models = [m.get("id") for m in data.get("data", [])]
                if "openai/gpt-oss-20b" in models:
                    model_to_use = "openai/gpt-oss-20b"
                else:
                    for m in models:
                        if "llama3" in m or "mixtral" in m or "gemma" in m:
                            model_to_use = m
                            break
    except Exception:
        pass # fallback to default if error fetching models

    # 2. Generate narrative via Groq
    sys_prompt = (
        "You are a medical report writing assistant for Skin Sight, a research "
        "prototype skin lesion analysis tool. You will be given a lesion "
        "analysis result (binary classification, subtype, confidence scores). "
        "Write a clear, professional 2-3 paragraph narrative summary explaining "
        "what these specific numbers mean in plain language. Do NOT invent, "
        "change, round differently, or contradict any of the provided numbers. "
        "Do NOT add any medical claims, statistics, or treatment advice beyond "
        "what is given. Do NOT diagnose beyond restating the provided "
        "classification. Keep the tone factual and clear."
    )
    
    input_data = {
        "p_malignant": body.p_malignant,
        "subtype": body.subtype,
        "subtype_confidence": body.subtype_confidence,
        "risk_level": body.risk_level
    }

    try:
        from openai import AsyncOpenAI
        ai_client = AsyncOpenAI(
            api_key=_GROQ_API_KEY,
            base_url="https://api.groq.com/openai/v1"
        )
        chat_resp = await ai_client.chat.completions.create(
            model=model_to_use,
            messages=[
                {"role": "system", "content": sys_prompt},
                {"role": "user", "content": json.dumps(input_data)}
            ],
            max_tokens=500,
            temperature=0.3,
        )
        narrative = chat_resp.choices[0].message.content or "No narrative generated."
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Failed to generate report narrative from Groq API: {exc}"
        )

    # 3. Build PDF
    pdf_buffer = io.BytesIO()
    c = canvas.Canvas(pdf_buffer, pagesize=letter)
    width, height = letter
    
    y = height - 50
    
    # Header Background
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(0, height - 60, width, 60, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    
    c.setFont("Helvetica-Bold", 16)
    c.drawString(50, height - 35, "Skin Sight")
    c.setFont("Helvetica", 10)
    c.drawString(width - 200, height - 35, f"Generated: {datetime.now().strftime('%Y-%m-%d')}")
    
    c.setFillColorRGB(0, 0, 0)
    y = height - 100
    
    # Patient Information
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(50, y - 5, width - 100, 20, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(55, y, "Patient Information")
    c.setFillColorRGB(0, 0, 0)
    y -= 25
    
    c.setFont("Helvetica", 10)
    c.drawString(50, y, f"Patient ID: {body.patient_id}")
    c.drawString(250, y, f"Name: {body.patient_name}")
    y -= 15
    c.drawString(50, y, f"Age: {body.age}")
    c.drawString(150, y, f"Gender: {body.gender}")
    c.drawString(250, y, f"Date: {body.date}")
    y -= 35
    
    # Visual Analysis (Images)
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(50, y - 5, width - 100, 20, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(55, y, "Visual Analysis")
    c.setFillColorRGB(0, 0, 0)
    y -= 25

    try:
        def get_b64(s):
            return s.split(",")[1] if s.startswith("data:image") else s
            
        img1_data = base64.b64decode(get_b64(body.image_base64))
        img2_data = base64.b64decode(get_b64(body.gradcam_base64))
        
        img1 = ImageReader(io.BytesIO(img1_data))
        img2 = ImageReader(io.BytesIO(img2_data))
        
        c.drawImage(img1, 50, y - 150, width=200, height=150, preserveAspectRatio=True, anchor='nw')
        c.drawImage(img2, 270, y - 150, width=200, height=150, preserveAspectRatio=True, anchor='nw')
        y -= 170
    except Exception as e:
        y -= 20 # Image generation failed, skip silently
        
    # AI Diagnostic Result
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(50, y - 5, width - 100, 20, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(55, y, "AI Diagnostic Result & Subtype Probability")
    c.setFillColorRGB(0, 0, 0)
    y -= 25
    
    c.setFont("Helvetica", 10)
    is_malig = "Malignant" if body.p_malignant >= 0.5 else "Benign"
    c.drawString(50, y, f"Classification: {is_malig} (Confidence: {body.p_malignant:.1%})")
    y -= 15
    c.drawString(50, y, f"Subtype: {body.subtype} (Confidence: {body.subtype_confidence:.1%})")
    y -= 15
    c.drawString(50, y, f"Risk Level: {body.risk_level.title()}")
    y -= 35
    
    # Clinical Interpretation
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(50, y - 5, width - 100, 20, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(55, y, "Clinical Interpretation")
    c.setFillColorRGB(0, 0, 0)
    y -= 25
    
    c.setFont("Helvetica", 10)
    import textwrap
    lines = textwrap.wrap(narrative, width=100)
    for line in lines:
        for split_line in line.split('\n'):
            c.drawString(50, y, split_line.strip())
            y -= 15
            if y < 80:
                c.showPage()
                c.setFont("Helvetica", 10)
                y = height - 50
    y -= 20
            
    # Recommendation
    c.setFillColorRGB(0.043, 0.145, 0.251)
    c.rect(50, y - 5, width - 100, 20, fill=True, stroke=False)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 12)
    c.drawString(55, y, "Recommendation & Subtype Info")
    c.setFillColorRGB(0, 0, 0)
    y -= 25
    
    c.setFont("Helvetica", 10)
    subtype_text = SUBTYPE_DEFS.get(body.subtype, "No description available for this subtype.")
    lines2 = textwrap.wrap(subtype_text, width=100)
    for line in lines2:
        c.drawString(50, y, line)
        y -= 15
        if y < 80:
            c.showPage()
            c.setFont("Helvetica", 10)
            y = height - 50
            
    # Disclaimer at bottom
    c.setFont("Helvetica-Oblique", 8)
    c.setFillColorRGB(0.5, 0.5, 0.5)
    c.drawString(50, 30, "Research prototype — not a medical device. Not a substitute for professional medical advice.")

    c.save()
    pdf_bytes = pdf_buffer.getvalue()
    
    return Response(
        content=pdf_bytes, 
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=skinsight_report.pdf"}
    )
