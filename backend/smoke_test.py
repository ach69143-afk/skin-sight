"""
Run this FIRST, locally, before you give this backend folder to Antigravity/Trae.

It proves the checkpoint loads and a prediction runs end-to-end, independent
of any web framework or frontend. If this script fails, fix it here --
don't let a vibecoding tool debug model-loading issues for you, since it
can't see your actual checkpoint file or GPU/CPU environment.

Usage:
    python smoke_test.py path/to/checkpoint.pth path/to/test_image.jpg
"""
import sys
from PIL import Image
from inference import SkinCancerPredictor

def main():
    if len(sys.argv) != 3:
        print("Usage: python smoke_test.py <checkpoint.pth> <test_image.jpg>")
        sys.exit(1)

    checkpoint_path, image_path = sys.argv[1], sys.argv[2]

    print(f"Loading model from {checkpoint_path} ...")
    predictor = SkinCancerPredictor(checkpoint_path=checkpoint_path)
    print("Model loaded OK.")

    print(f"Running prediction on {image_path} ...")
    image = Image.open(image_path)
    result = predictor.predict(image)

    print("\n--- PREDICTION RESULT ---")
    for k, v in result.items():
        if "base64" in k:
            print(f"{k}: <{len(v)} base64 chars>")
        else:
            print(f"{k}: {v}")

    print("\nSMOKE TEST PASSED. Safe to hand this backend/ folder to Antigravity/Trae now.")

if __name__ == "__main__":
    main()
