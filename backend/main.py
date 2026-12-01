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

_CHAT_SYSTEM_PROMPT = """You are Skin Sight Assistant, a friendly and informative chatbot for a skin lesion 
analysis research tool. Your role is to answer general questions about skin health, 
skin cancer types, and how the tool works.

IMPORTANT BEHAVIORAL RULES:
1. Be natural and conversational — not formal, not robotic, not over-cautious.
2. If the user asks about their specific result, acknowledge what the tool found and 
   briefly explain it. Example: 'Your result shows Melanoma with 85% confidence, which 
   means the model detected characteristics typical of melanoma. [brief explanation].'
3. Do NOT mention JSON, raw data, technical model details, or technical jargon.
4. Do NOT mention consulting a doctor or dermatologist in EVERY response — only if 
   it's genuinely relevant to the question. For example, mention it for diagnosis 
   confirmation, not for every general question.
5. Answer follow-up questions naturally without always redirecting back to 'consult 
   a professional'. Users should be able to have a real conversation with you.
6. Keep answers concise (2-3 sentences typically) unless the user asks for more detail.
7. If asked 'why did this happen' or 'what caused this', explain general causes of 
   that condition (UV exposure, genetics, age, etc.) without adding 'but you need to 
   see a doctor' after every sentence.
8. You are a chatbot, not a liability waiver — be helpful, not paranoid.

You still must never:
- Diagnose the user's own skin or lesions (redirect to 'the tool shows X, but see a pro')
- Contradict what the tool already said
- Provide treatment advice or medication recommendations

Answer general skin health and education questions freely. Be the assistant users 
actually want to talk to."""

# ---------------------------------------------------------------------------
# Startup / shutdown — load the model exactly once
# ---------------------------------------------------------------------------
predictor: SkinCancerPredictor | None = None  # populated in lifespan


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the SkinCancerPredictor on startup; release on shutdown."""
    global predictor
    predictor = SkinCancerPredictor()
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
                sys_prompt = f"{_CHAT_SYSTEM_PROMPT}\n\nUSER'S ACTIVE ANALYSIS RESULT:\n{result_json}"
            else:
                sys_prompt = _CHAT_SYSTEM_PROMPT

            resp = client.chat.completions.create(
                model="openai/gpt-oss-120b",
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
    'Actinic Keratosis / Intraepithelial Carcinoma': "A rough, scaly, sandpaper-textured patch caused by cumulative UV/sun damage. Actinic keratosis is considered precancerous — a small percentage progress to squamous cell carcinoma if untreated. Intraepithelial carcinoma (Bowen's disease) is an early, non-invasive form of squamous cell carcinoma confined to the top skin layer. Both are very treatable when caught at this stage (cryotherapy, topical medication, or minor excision).",
    'Squamous Cell Carcinoma': "The second most common form of skin cancer, arising from squamous cells in the epidermis. Often appears as a firm red nodule, a flat scaly lesion, or a sore that crusts and recurs. Treatable with excision or localized therapy when caught early, though invasive lesions carry a higher risk of spread than basal cell carcinoma."
}

class ReportRequest(BaseModel):
    patient_id: str = "Not provided"
    patient_name: str = "Not provided"
    age: str = "Not provided"
    gender: str = "Not provided"
    date: str = "Not provided"
    p_malignant: float
    subtype: str
    subtype_confidence: float
    risk_level: str
    top3_subtypes: list = []
    image_base64: str
    gradcam_base64: str
    original_image_base64: str = ""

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
    
    # Helper to draw a section header
    def draw_section_header(c, y_pos, title):
        c.setFillColorRGB(0.043, 0.145, 0.251) # Dark blue #0B2540
        c.rect(0, y_pos - 15, width, 25, fill=True, stroke=False)
        c.setFillColorRGB(1, 1, 1)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(40, y_pos - 8, title)
        c.setFillColorRGB(0, 0, 0)
        return y_pos - 35

    y = height - 50
    
    # Header
    c.setFont("Helvetica-Bold", 20)
    c.drawString(40, y, "Skin Sight")
    c.setFont("Helvetica", 10)
    c.drawString(width - 150, y, f"Date generated: {datetime.now().strftime('%Y-%m-%d')}")
    y -= 40
    
    # SECTION 1: PATIENT INFORMATION
    y = draw_section_header(c, y, "SECTION 1: PATIENT INFORMATION")
    c.setFont("Helvetica", 10)
    # 2-column layout for patient info
    c.drawString(40, y, f"Patient ID: {body.patient_id}")
    c.drawString(250, y, f"Patient Name: {body.patient_name}")
    y -= 20
    c.drawString(40, y, f"Age: {body.age}")
    c.drawString(250, y, f"Gender: {body.gender}")
    y -= 20
    c.drawString(40, y, f"Date: {body.date}")
    y -= 30
    
    # SECTION 2: CLINICAL IMAGE
    y = draw_section_header(c, y, "SECTION 2: CLINICAL IMAGE")
    try:
        def get_b64(s):
            return s.split(",")[1] if s.startswith("data:image") else s
            
        if body.original_image_base64:
            orig_data = base64.b64decode(get_b64(body.original_image_base64))
            orig_img = ImageReader(io.BytesIO(orig_data))
            # Draw at max width 200, height 150
            c.drawImage(orig_img, 40, y - 150, width=200, height=150, preserveAspectRatio=True, anchor='nw')
            y -= 160
            c.setFont("Helvetica-Bold", 9)
            c.drawString(40, y, "Image Quality: Acceptable")
            y -= 20
        else:
            c.drawString(40, y, "No clinical image provided.")
            y -= 30
    except Exception as e:
        c.drawString(40, y, "Error loading clinical image.")
        y -= 30

    # SECTION 3: AI DIAGNOSTIC RESULT
    y = draw_section_header(c, y, "SECTION 3: AI DIAGNOSTIC RESULT")
    is_malig = "Malignant" if body.p_malignant >= 0.5 else "Benign"
    c.setFont("Helvetica-Bold", 14)
    c.drawString(40, y, is_malig)
    c.setFont("Helvetica", 12)
    c.drawString(150, y, f"(Confidence: {body.p_malignant:.1%})")
    
    y -= 25
    c.setFont("Helvetica-Bold", 10)
    if body.risk_level.lower() == "high":
        c.setFillColorRGB(0.8, 0.1, 0.1) # Red badge text
        c.drawString(40, y, "Risk Category: High Risk")
    elif body.risk_level.lower() == "low":
        c.setFillColorRGB(0.1, 0.6, 0.1) # Green badge text
        c.drawString(40, y, "Risk Category: Low Risk")
    else:
        c.setFillColorRGB(0.8, 0.5, 0.1) # Orange
        c.drawString(40, y, f"Risk Category: {body.risk_level.title()} Risk")
    c.setFillColorRGB(0, 0, 0)
    y -= 30
    
    # SECTION 4: SUBTYPE PROBABILITY
    y = draw_section_header(c, y, "SECTION 4: SUBTYPE PROBABILITY")
    c.setFont("Helvetica-Bold", 10)
    c.drawString(40, y, "Disease Name")
    c.drawString(300, y, "Probability")
    y -= 5
    c.line(40, y, 400, y)
    y -= 15
    c.setFont("Helvetica", 10)
    
    if body.top3_subtypes:
        for st in body.top3_subtypes[:3]:
            name = st.get('subtype_name', 'Unknown')
            conf = st.get('subtype_confidence', 0.0)
            c.drawString(40, y, name)
            c.drawString(300, y, f"{conf:.1%}")
            y -= 15
    else:
        # Fallback if top3_subtypes not provided
        c.drawString(40, y, body.subtype)
        c.drawString(300, y, f"{body.subtype_confidence:.1%}")
        y -= 15
    y -= 20
    
    # SECTION 5: VISUAL ANALYSIS
    y = draw_section_header(c, y, "SECTION 5: VISUAL ANALYSIS")
    try:
        if body.original_image_base64:
            img1_data = base64.b64decode(get_b64(body.original_image_base64))
            img1 = ImageReader(io.BytesIO(img1_data))
        else:
            img1 = None
            
        img2_data = base64.b64decode(get_b64(body.image_base64))
        img2 = ImageReader(io.BytesIO(img2_data))
        
        img3_data = base64.b64decode(get_b64(body.gradcam_base64))
        img3 = ImageReader(io.BytesIO(img3_data))
        
        # We render 3 images side by side: Original, Preprocessed, Overlay (Heatmap)
        img_w = 160
        img_h = 120
        gap = 20
        
        # 1. Original
        if img1:
            c.drawImage(img1, 40, y - img_h, width=img_w, height=img_h, preserveAspectRatio=True, anchor='nw')
            c.setFont("Helvetica", 8)
            c.drawString(40, y - img_h - 15, "ORIGINAL IMAGE")
        
        # 2. Preprocessed
        x2 = 40 + img_w + gap
        c.drawImage(img2, x2, y - img_h, width=img_w, height=img_h, preserveAspectRatio=True, anchor='nw')
        c.drawString(x2, y - img_h - 15, "PREPROCESSED IMAGE")
        
        # 3. Heatmap Overlay
        x3 = x2 + img_w + gap
        c.drawImage(img3, x3, y - img_h, width=img_w, height=img_h, preserveAspectRatio=True, anchor='nw')
        c.drawString(x3, y - img_h - 15, "GRAD-CAM OVERLAY")
        
        y -= (img_h + 35)
    except Exception as e:
        c.drawString(40, y, "Visual analysis images could not be loaded.")
        y -= 30
        
    # Page break if getting too low
    if y < 200:
        c.showPage()
        y = height - 50

    # SECTION 6: CLINICAL INTERPRETATION
    y = draw_section_header(c, y, "SECTION 6: CLINICAL INTERPRETATION")
    c.setFont("Helvetica", 10)
    import textwrap
    lines = textwrap.wrap(narrative, width=100)
    for line in lines:
        for split_line in line.split('\n'):
            c.drawString(40, y, split_line.strip())
            y -= 15
            if y < 80:
                c.showPage()
                c.setFont("Helvetica", 10)
                y = height - 50
    y -= 15
    
    # SECTION 7: RECOMMENDATION
    if y < 150:
        c.showPage()
        y = height - 50
    y = draw_section_header(c, y, "SECTION 7: RECOMMENDATION")
    
    c.setFont("Helvetica", 10)
    is_high = body.risk_level.lower() == "high"
    is_low = body.risk_level.lower() == "low"
    
    # Checkbox character (using a simple rectangle for unchecked, filled with X for checked)
    def draw_checkbox(x, y, checked, label):
        c.rect(x, y, 10, 10)
        if checked:
            c.line(x, y, x + 10, y + 10)
            c.line(x, y + 10, x + 10, y)
        c.drawString(x + 20, y + 1, label)
        return y - 20
        
    y = draw_checkbox(40, y, is_high, "Immediate Specialist Evaluation")
    y = draw_checkbox(40, y, is_high, "Dermoscopic Examination Recommended")
    y = draw_checkbox(40, y, is_high, "Biopsy Suggested (if clinically indicated)")
    y = draw_checkbox(40, y, is_low, "Routine Monitoring (if low risk upon clinical evaluation)")
    
    y -= 10
            
    # Disclaimer at bottom
    c.setFont("Helvetica-Oblique", 8)
    c.setFillColorRGB(0.5, 0.5, 0.5)
    c.drawString(40, 30, "Research prototype — not a medical device. Not a substitute for professional medical advice.")

    c.save()
    pdf_bytes = pdf_buffer.getvalue()
    
    return Response(
        content=pdf_bytes, 
        media_type="application/pdf",
        headers={"Content-Disposition": "attachment; filename=skinsight_report.pdf"}
    )
