"""
Single entry point for the web app backend.

Usage in FastAPI (or Flask):
    from inference import SkinCancerPredictor
    predictor = SkinCancerPredictor(checkpoint_path="models/checkpoint_mt_model_v2.pth")
    result = predictor.predict(pil_image)

`result` is a plain dict (JSON-serializable except for the two PIL images,
which are already base64-encoded strings) -- safe to return directly from
a route handler. This is the ONLY file that should need editing if you
retrain and save a new checkpoint.
"""
import base64
import io

import torch
from PIL import Image
from torchvision import transforms

from model import load_model, DX_CLASSES, DX_FULL_NAMES, MALIGNANT_DX
from gradcam import remove_hair_and_vignette, GradCAMPlusPlus, make_overlay

# Must match eval_transform in training_v6.ipynb exactly -- changing this
# without retraining will silently degrade accuracy.
EVAL_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# Decision thresholds for the "should you see a doctor" logic.
# These are simple, transparent, and easy to defend in a paper/viva --
# tune HIGH_RISK_THRESHOLD down if you want higher sensitivity (fewer missed
# malignant cases) at the cost of more false positives.
HIGH_RISK_THRESHOLD = 0.5      # P(malignant) at/above this -> "see a doctor"
BORDERLINE_THRESHOLD = 0.3     # P(malignant) at/above this but below HIGH -> "monitor / consider a checkup"


def _pil_to_base64(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")


class SkinCancerPredictor:
    def __init__(self, checkpoint_path: str, device: str = None):
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        self.model = load_model(checkpoint_path, self.device)
        target_layer = self.model.base.layer4[-1]
        self.gradcam = GradCAMPlusPlus(self.model, target_layer)

    def predict(self, pil_image: Image.Image) -> dict:
        """
        pil_image: a PIL.Image opened from the uploaded file (already .convert("RGB")'d
        by the caller, or this function will convert it).
        Returns a JSON-safe dict -- see the `return` statement for the exact shape.
        """
        pil_image = pil_image.convert("RGB")
        cleaned_image = remove_hair_and_vignette(pil_image)

        input_tensor = EVAL_TRANSFORM(cleaned_image).unsqueeze(0).to(self.device)
        input_tensor.requires_grad = True

        with torch.no_grad():
            binary_out, multi_out = self.model(input_tensor)
            p_malignant = torch.sigmoid(binary_out).item()
            multi_probs = torch.softmax(multi_out, dim=1)[0]
            is_malignant_pred = p_malignant >= 0.5  # Calculate once and reuse
            if is_malignant_pred:
                allowed_indices = [i for i, c in enumerate(DX_CLASSES) if c in MALIGNANT_DX]
            else:
                allowed_indices = [i for i, c in enumerate(DX_CLASSES) if c not in MALIGNANT_DX]

            allowed_probs = multi_probs[allowed_indices]
            best_local_idx = int(torch.argmax(allowed_probs).item())
            subtype_idx = allowed_indices[best_local_idx]

            k = min(3, len(allowed_indices))
            topk_probs, topk_local_indices = torch.topk(allowed_probs, k)
            top3_subtypes = []
            for prob, local_idx in zip(topk_probs, topk_local_indices):
                idx = allowed_indices[int(local_idx.item())]
                code = DX_CLASSES[idx]
                top3_subtypes.append({
                    "subtype_code": code,
                    "subtype_name": DX_FULL_NAMES.get(code, code),
                    "subtype_confidence": round(float(prob.item()), 4)
                })

        subtype_code = DX_CLASSES[subtype_idx]
        subtype_confidence = float(multi_probs[subtype_idx].item())

        # Grad-CAM++ needs a fresh forward pass with grad enabled (done inside .generate())
        cam = self.gradcam.generate(input_tensor, task="binary", negate=not is_malignant_pred)
        overlay_img = make_overlay(cleaned_image, cam)

        if p_malignant >= HIGH_RISK_THRESHOLD:
            risk_level = "high"
            recommendation = (
                "The model flags this lesion as higher risk. Please consult a "
                "dermatologist for an in-person evaluation as soon as reasonably possible."
            )
        elif p_malignant >= BORDERLINE_THRESHOLD:
            risk_level = "borderline"
            recommendation = (
                "The model is not highly confident either way. Consider a routine "
                "dermatologist checkup, and monitor the lesion for changes in size, "
                "shape, or color in the meantime."
            )
        else:
            risk_level = "low"
            recommendation = (
                "The model flags this lesion as lower risk. Routine skin self-checks "
                "are still recommended -- see a dermatologist if you notice changes."
            )

        return {
            "binary_prediction": "malignant" if is_malignant_pred else "benign",
            "p_malignant": round(p_malignant, 4),
            "subtype_code": subtype_code,
            "subtype_name": DX_FULL_NAMES.get(subtype_code, subtype_code),
            "subtype_confidence": round(subtype_confidence, 4),
            "subtype_is_malignant_category": subtype_code in MALIGNANT_DX,
            "top3_subtypes": top3_subtypes,
            "risk_level": risk_level,           # "low" | "borderline" | "high"
            "recommendation": recommendation,   # rule-based; hand this to the LLM agent as context, don't let it override the number
            "cleaned_image_base64": _pil_to_base64(cleaned_image),
            "gradcam_overlay_base64": _pil_to_base64(overlay_img),
            "disclaimer": (
                "This is a student research prototype, not a certified medical device. "
                "It must not be used as a substitute for professional diagnosis."
            ),
        }
