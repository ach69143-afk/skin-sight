"""
Grad-CAM++ explainability + artifact-cleaning preprocessing.
Copied from training_v6.ipynb (cells: remove_hair_and_vignette, GradCAM,
GradCAMPlusPlus, clean_cam). Inference-only -- no training happens here.
"""
import cv2
import numpy as np
import torch
import torch.nn.functional as F
from PIL import Image


def preprocess_for_convnext(
    pil_image: Image.Image,
    target_size: int = 224,
    crop_pct: float = 0.875,
) -> Image.Image:
    """
    Aspect-ratio-preserving resize followed by center crop to ``target_size``,
    matching the Hugging Face ConvNextImageProcessor (shortest_edge=224,
    crop_pct=0.875 -> resize shortest edge to 256, then center crop 224x224).
    """
    rgb = pil_image.convert("RGB")
    w, h = rgb.size
    resize_short = int(target_size / crop_pct)
    scale = resize_short / min(w, h)
    new_w = int(round(w * scale))
    new_h = int(round(h * scale))
    resized = rgb.resize((new_w, new_h), Image.BICUBIC)
    left = (new_w - target_size) // 2
    top = (new_h - target_size) // 2
    return resized.crop((left, top, left + target_size, top + target_size))


def remove_hair_and_vignette(pil_image: Image.Image, vignette_crop_frac: float = 0.04) -> Image.Image:
    """
    1) DullRazor-style hair removal via blackhat morphological filter + inpainting.
    2) Vignette trim: crop the black dermoscope ring some HAM10000-style images have.
    Returns a PIL.Image the same size as the input. Must be applied to every
    image at inference time too, since the model was trained on cleaned images.
    """
    img = np.array(pil_image.convert("RGB"))
    gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
    blackhat = cv2.morphologyEx(gray, cv2.MORPH_BLACKHAT, kernel)
    _, hair_mask = cv2.threshold(blackhat, 10, 255, cv2.THRESH_BINARY)
    img_clean = cv2.inpaint(img, hair_mask, 3, cv2.INPAINT_TELEA)

    h, w = img_clean.shape[:2]
    dy, dx = int(h * vignette_crop_frac), int(w * vignette_crop_frac)
    if dy > 0 and dx > 0:
        img_clean = img_clean[dy:h - dy, dx:w - dx]
        img_clean = cv2.resize(img_clean, (w, h), interpolation=cv2.INTER_CUBIC)

    return Image.fromarray(img_clean)


class GradCAM:
    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None
        target_layer.register_forward_hook(self.save_activation)
        target_layer.register_full_backward_hook(self.save_gradient)

    def save_activation(self, module, input, output):
        self.activations = output

    def save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0]

    def generate(self, input_image, class_idx=None, task="binary", negate=False):
        self.model.eval()
        binary_out, multi_out = self.model(input_image)

        if task == "binary":
            score = -binary_out[0] if negate else binary_out[0]
        else:
            if class_idx is None:
                class_idx = torch.argmax(multi_out, dim=1).item()
            score = multi_out[0, class_idx]

        self.model.zero_grad()
        score.backward(retain_graph=True)

        gradients = self.gradients[0]
        activations = self.activations[0]
        weights = gradients.mean(dim=(1, 2))
        cam = torch.zeros(activations.shape[1:], dtype=torch.float32).to(activations.device)
        for i, w in enumerate(weights):
            cam += w * activations[i]
        cam = F.relu(cam)
        cam = cam - cam.min()
        cam = cam / (cam.max() + 1e-8)
        return cam.detach().cpu().numpy()


class GradCAMPlusPlus(GradCAM):
    def generate(self, input_image, class_idx=None, task="binary", negate=False):
        self.model.eval()
        binary_out, multi_out = self.model(input_image)

        if task == "binary":
            score = -binary_out[0] if negate else binary_out[0]
        else:
            if class_idx is None:
                class_idx = torch.argmax(multi_out, dim=1).item()
            score = multi_out[0, class_idx]

        self.model.zero_grad()
        score.backward(retain_graph=True)

        grads = self.gradients[0]
        activations = self.activations[0]

        grads_2 = grads ** 2
        grads_3 = grads ** 3
        sum_acts = activations.sum(dim=(1, 2), keepdim=True)

        eps = 1e-8
        alpha_denom = 2 * grads_2 + sum_acts * grads_3
        alpha_denom = torch.where(alpha_denom != 0, alpha_denom, torch.ones_like(alpha_denom))
        alphas = grads_2 / (alpha_denom + eps)

        weights = (alphas * F.relu(grads)).sum(dim=(1, 2))

        cam = torch.zeros(activations.shape[1:], dtype=torch.float32).to(activations.device)
        for i, w in enumerate(weights):
            cam += w * activations[i]
        cam = F.relu(cam)
        cam = cam - cam.min()
        cam = cam / (cam.max() + 1e-8)
        return cam.detach().cpu().numpy()


def clean_cam(cam_resized: np.ndarray, keep_fraction: float = 0.6) -> np.ndarray:
    """Suppress stray hot spots, keep only the single dominant high-activation region."""
    mask = (cam_resized > keep_fraction).astype("uint8")
    num_labels, labels = cv2.connectedComponents(mask)
    if num_labels <= 1:
        return cam_resized

    sizes = [(labels == i).sum() for i in range(1, num_labels)]
    biggest = 1 + int(np.argmax(sizes))
    keep_mask = (labels == biggest).astype("float32")

    keep_mask = cv2.GaussianBlur(keep_mask, (15, 15), 0)
    keep_mask = keep_mask / (keep_mask.max() + 1e-8)

    return cam_resized * keep_mask


def make_overlay(pil_image: Image.Image, cam: np.ndarray, size=(224, 224), apply_clean: bool = True) -> Image.Image:
    """Build the heatmap-on-lesion overlay image returned to the frontend."""
    cam_resized = cv2.resize(cam, size, interpolation=cv2.INTER_CUBIC)
    if apply_clean:
        cam_resized = clean_cam(cam_resized)

    img_display = np.array(pil_image.resize(size)) / 255.0
    heatmap = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)
    heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB) / 255.0
    overlay = 0.5 * img_display + 0.5 * heatmap
    overlay_uint8 = np.uint8(np.clip(overlay * 255, 0, 255))
    return Image.fromarray(overlay_uint8)
