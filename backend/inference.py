"""
Single entry point for the web app backend.

Usage in FastAPI:
    from inference import SkinCancerPredictor
    predictor = SkinCancerPredictor()
    result = predictor.predict(pil_image)

By default, loads the pretrained ISIC-2019 ConvNeXt model
(``Pranavkpba2000/convnext-fine-tuned-skin-cancer``) with 4-view Test-Time
Augmentation (TTA) and Grad-CAM++ explainability. Optionally accepts a legacy
``.pth`` ``checkpoint_path`` to run the original ResNet50 MultiTaskModel.
"""
import base64
import io

import torch
from PIL import Image
from torchvision import transforms

from model import (
    DEFAULT_HF_MODEL_ID,
    DX_FULL_NAMES,
    LEGACY_DX_CLASSES,
    MALIGNANT_DX,
    load_model,
    load_pretrained_model,
)
from gradcam import (
    GradCAMPlusPlus,
    make_overlay,
    preprocess_for_convnext,
    remove_hair_and_vignette,
)

EVAL_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

CONVNEXT_TENSOR_TRANSFORM = transforms.Compose([
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# Decision thresholds for clinical risk categorization.
HIGH_RISK_THRESHOLD = 0.5      # P(malignant) at/above this -> "high"
BORDERLINE_THRESHOLD = 0.3     # P(malignant) at/above this -> "borderline"


def _pil_to_base64(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return base64.b64encode(buf.getvalue()).decode("utf-8")


def _tta_views(pil_image: Image.Image) -> list[Image.Image]:
    """Generate 4 deterministic symmetry views for Test-Time Augmentation."""
    return [
        pil_image,
        pil_image.transpose(Image.FLIP_LEFT_RIGHT),
        pil_image.transpose(Image.FLIP_TOP_BOTTOM),
        pil_image.rotate(180),
    ]


class SkinCancerPredictor:
    def __init__(
        self,
        checkpoint_path: str | None = None,
        model_id: str = DEFAULT_HF_MODEL_ID,
        device: str | None = None,
    ):
        self.device = torch.device(device or ("cuda" if torch.cuda.is_available() else "cpu"))
        if checkpoint_path is not None:
            self.is_pretrained_hf = False
            self.class_codes = LEGACY_DX_CLASSES
            self.model = load_model(checkpoint_path, self.device)
            target_layer = self.model.base.layer4[-1]
        else:
            self.is_pretrained_hf = True
            self.model = load_pretrained_model(model_id=model_id, device=self.device)
            self.class_codes = self.model.class_codes
            target_layer = self.model.target_layer
        self.gradcam = GradCAMPlusPlus(self.model, target_layer)

    def predict(self, pil_image: Image.Image) -> dict:
        """
        Run skin-lesion inference and Grad-CAM++ visualization on ``pil_image``.
        Returns a JSON-serializable dict matching the FastAPI /predict contract.
        """
        pil_image = pil_image.convert("RGB")

        if self.is_pretrained_hf:
            cleaned_image = preprocess_for_convnext(pil_image)
            views = _tta_views(cleaned_image)
            batch_tensor = torch.stack(
                [CONVNEXT_TENSOR_TRANSFORM(v) for v in views]
            ).to(self.device)

            with torch.no_grad():
                _, multi_out = self.model(batch_tensor)
                multi_probs = torch.softmax(multi_out, dim=1).mean(dim=0)
                p_malignant = float(
                    sum(
                        multi_probs[i].item()
                        for i, code in enumerate(self.class_codes)
                        if code in MALIGNANT_DX
                    )
                )
        else:
            cleaned_image = remove_hair_and_vignette(pil_image)
            batch_tensor = EVAL_TRANSFORM(cleaned_image).unsqueeze(0).to(self.device)
            with torch.no_grad():
                binary_out, multi_out = self.model(batch_tensor)
                p_malignant = torch.sigmoid(binary_out).item()
                multi_probs = torch.softmax(multi_out, dim=1)[0]

        is_malignant_pred = p_malignant >= HIGH_RISK_THRESHOLD
        if is_malignant_pred:
            allowed_indices = [
                i for i, code in enumerate(self.class_codes) if code in MALIGNANT_DX
            ]
        else:
            allowed_indices = [
                i for i, code in enumerate(self.class_codes) if code not in MALIGNANT_DX
            ]

        best_overall_idx = int(torch.argmax(multi_probs).item())
        best_overall_is_mal = self.class_codes[best_overall_idx] in MALIGNANT_DX
        if best_overall_is_mal == is_malignant_pred:
            subtype_idx = best_overall_idx
        else:
            allowed_probs = multi_probs[allowed_indices]
            subtype_idx = allowed_indices[int(torch.argmax(allowed_probs).item())]

        # Differential top-3: primary subtype first, followed by highest overall alternatives
        ranked_indices = torch.argsort(multi_probs, descending=True).tolist()
        ordered_top = [subtype_idx] + [i for i in ranked_indices if i != subtype_idx]
        top3_subtypes = []
        for idx in ordered_top[:3]:
            code = self.class_codes[idx]
            top3_subtypes.append({
                "subtype_code": code,
                "subtype_name": DX_FULL_NAMES.get(code, code),
                "subtype_confidence": round(float(multi_probs[idx].item()), 4),
            })

        subtype_code = self.class_codes[subtype_idx]
        subtype_confidence = float(multi_probs[subtype_idx].item())

        if self.is_pretrained_hf:
            input_tensor = batch_tensor[0:1].detach().clone().requires_grad_(True)
            cam = self.gradcam.generate(input_tensor, class_idx=subtype_idx, task="multi")
        else:
            input_tensor = batch_tensor.detach().clone().requires_grad_(True)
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
            "risk_level": risk_level,
            "recommendation": recommendation,
            "cleaned_image_base64": _pil_to_base64(cleaned_image),
            "gradcam_overlay_base64": _pil_to_base64(overlay_img),
            "disclaimer": (
                "This is a student research prototype, not a certified medical device. "
                "It must not be used as a substitute for professional diagnosis."
            ),
        }
