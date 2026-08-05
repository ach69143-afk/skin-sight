"""
Model architecture for the Skin Cancer Detection MVP.

IMPORTANT: This class definition is copied EXACTLY from training_v6.ipynb
(the notebook that produced checkpoint_mt_model_v2.pth / checkpoint_mt_model.pth).
Do NOT let an AI coding tool "clean up" or "improve" this class -- torch.load
matches layers by name, so even a harmless-looking rename (e.g. binary_head ->
binary_classifier) will break checkpoint loading with a state_dict mismatch error.

Architecture: shared ResNet50 backbone (ImageNet-pretrained, layer4 fine-tuned,
everything else frozen) feeding two independent heads:
  - binary_head: benign (0) vs malignant (1), single logit (use sigmoid)
  - multiclass_head: 7-way HAM10000 subtype logits (use softmax/argmax)
"""
import torch
import torch.nn as nn
import torchvision.models as models

# HAM10000 diagnosis codes in the exact order LabelEncoder assigned them
# (alphabetical, which is sklearn's default behavior).
DX_CLASSES = ["akiec", "bcc", "bkl", "df", "mel", "nv", "vasc"]

DX_FULL_NAMES = {
    "nv": "Melanocytic Nevus",
    "bkl": "Benign Keratosis-like Lesion",
    "df": "Dermatofibroma",
    "vasc": "Vascular Lesion",
    "mel": "Melanoma",
    "bcc": "Basal Cell Carcinoma",
    "akiec": "Actinic Keratosis / Intraepithelial Carcinoma",
}

# Which subtypes count as malignant (matches the notebook's binary_label logic)
MALIGNANT_DX = {"mel", "bcc", "akiec"}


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


def load_model(checkpoint_path: str, device: torch.device) -> MultiTaskModel:
    """Load the trained MultiTaskModel from a .pth checkpoint saved during training."""
    model = MultiTaskModel(num_classes=7).to(device)
    ckpt = torch.load(checkpoint_path, map_location=device)
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()
    return model
