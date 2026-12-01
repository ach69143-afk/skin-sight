"""
Model definitions and loaders for the Skin Cancer Detection backend.

Supports:
  1. Pretrained Hugging Face ConvNeXt ISIC-2019 classifier (default):
     ``Pranavkpba2000/convnext-fine-tuned-skin-cancer`` (8 classes: AK, BCC,
     BKL, DF, MEL, NV, SCC, VASC).
  2. Legacy custom MultiTaskModel ResNet50 checkpoint loader (preserved for
     backwards compatibility with local ``.pth`` checkpoints).
"""
import torch
import torch.nn as nn
import torchvision.models as models
from transformers import AutoModelForImageClassification

DEFAULT_HF_MODEL_ID = "Pranavkpba2000/convnext-fine-tuned-skin-cancer"

# Canonical diagnosis codes (HAM10000 7 classes + SCC from ISIC-2019)
DX_CLASSES = ["akiec", "bcc", "bkl", "df", "mel", "nv", "scc", "vasc"]
LEGACY_DX_CLASSES = ["akiec", "bcc", "bkl", "df", "mel", "nv", "vasc"]

DX_FULL_NAMES = {
    "nv": "Melanocytic Nevus",
    "bkl": "Benign Keratosis-like Lesion",
    "df": "Dermatofibroma",
    "vasc": "Vascular Lesion",
    "mel": "Melanoma",
    "bcc": "Basal Cell Carcinoma",
    "akiec": "Actinic Keratosis / Intraepithelial Carcinoma",
    "scc": "Squamous Cell Carcinoma",
}

# Which subtypes count as clinically malignant / premalignant requiring evaluation
MALIGNANT_DX = {"mel", "bcc", "akiec", "scc"}

# Map Hugging Face ISIC-2019 model label names to canonical lowercase DX_CLASSES
HF_LABEL_TO_DX = {
    "AK": "akiec",
    "AKIEC": "akiec",
    "BCC": "bcc",
    "BKL": "bkl",
    "DF": "df",
    "MEL": "mel",
    "NV": "nv",
    "SCC": "scc",
    "VASC": "vasc",
}


class ConvNeXtSkinModel(nn.Module):
    """Wraps a Hugging Face ConvNeXt classifier to expose (binary_out, multi_out) logits."""

    def __init__(self, model_id: str = DEFAULT_HF_MODEL_ID):
        super().__init__()
        try:
            self.hf_model = AutoModelForImageClassification.from_pretrained(
                model_id, local_files_only=True
            )
        except OSError:
            self.hf_model = AutoModelForImageClassification.from_pretrained(model_id)
        id2label = self.hf_model.config.id2label
        self.class_codes = [
            HF_LABEL_TO_DX.get(str(id2label[i]).upper(), str(id2label[i]).lower())
            for i in range(len(id2label))
        ]
        self.malignant_indices = [
            i for i, code in enumerate(self.class_codes) if code in MALIGNANT_DX
        ]
        self.benign_indices = [
            i for i, code in enumerate(self.class_codes) if code not in MALIGNANT_DX
        ]

    @property
    def target_layer(self) -> nn.Module:
        """Final spatial convolutional block for Grad-CAM++."""
        return self.hf_model.convnext.encoder.stages[-1].layers[-1]

    def forward(self, x):
        multi_out = self.hf_model(pixel_values=x).logits
        mal_logsumexp = torch.logsumexp(
            multi_out[:, self.malignant_indices], dim=1, keepdim=True
        )
        ben_logsumexp = torch.logsumexp(
            multi_out[:, self.benign_indices], dim=1, keepdim=True
        )
        binary_out = mal_logsumexp - ben_logsumexp
        return binary_out, multi_out


class MultiTaskModel(nn.Module):
    def __init__(self, num_classes=7):
        super(MultiTaskModel, self).__init__()

        base = models.resnet50(weights=None)  # weights loaded from checkpoint, not ImageNet, at inference time
        in_features = base.fc.in_features
        base.fc = nn.Identity()
        self.base = base

        for name, param in self.base.named_parameters():
            param.requires_grad = "layer4" in name

        self.binary_head = nn.Sequential(
            nn.Linear(in_features, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, 1)
        )

        self.multiclass_head = nn.Sequential(
            nn.Linear(in_features, 128),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes)
        )

    def forward(self, x):
        features = self.base(x)
        binary_out = self.binary_head(features)
        multiclass_out = self.multiclass_head(features)
        return binary_out, multiclass_out


def load_pretrained_model(
    model_id: str = DEFAULT_HF_MODEL_ID,
    device: torch.device | None = None,
) -> ConvNeXtSkinModel:
    """Load the pretrained Hugging Face ConvNeXt skin lesion classifier."""
    target_device = device or torch.device("cpu")
    model = ConvNeXtSkinModel(model_id=model_id).to(target_device)
    model.eval()
    return model


def load_model(checkpoint_path: str, device: torch.device) -> MultiTaskModel:
    """Load the legacy trained MultiTaskModel from a .pth checkpoint."""
    model = MultiTaskModel(num_classes=7).to(device)
    ckpt = torch.load(checkpoint_path, map_location=device)
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()
    return model
