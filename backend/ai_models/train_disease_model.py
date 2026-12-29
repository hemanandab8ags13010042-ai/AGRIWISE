"""
AgriWise AI - Plant Disease Computer Vision Training Pipeline
Transfer learning using PyTorch + torchvision (EfficientNet-B0 or ResNet50).

Expected dataset folder structure (PlantVillage + field images):
  datasets/plant_disease/
    train/
      Tomato___Early_blight/
      Tomato___Late_blight/
      Tomato___healthy/
      ...
    val/
      Tomato___Early_blight/
      ...

Usage:
  python train_disease_model.py \
    --data-dir ./datasets/plant_disease \
    --arch efficientnet_b0 \
    --epochs 15 \
    --batch-size 32 \
    --output ./weights/efficientnet_b0_plant_disease.pt
"""

import argparse
import json
from pathlib import Path

import torch
import torch.nn as nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR
from torch.utils.data import DataLoader
from torchvision import datasets, models, transforms


def build_model(arch: str, num_classes: int, pretrained: bool = True) -> nn.Module:
    arch = arch.lower()
    if arch == "efficientnet_b0":
        weights = models.EfficientNet_B0_Weights.DEFAULT if pretrained else None
        model = models.efficientnet_b0(weights=weights)
        in_features = model.classifier[1].in_features
        model.classifier[1] = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        return model
    if arch == "resnet50":
        weights = models.ResNet50_Weights.DEFAULT if pretrained else None
        model = models.ResNet50_Weights and models.resnet50(weights=weights)
        in_features = model.fc.in_features
        model.fc = nn.Sequential(
            nn.Dropout(p=0.3),
            nn.Linear(in_features, num_classes),
        )
        return model
    raise ValueError(f"Unsupported architecture '{arch}'. Choose 'efficientnet_b0' or 'resnet50'.")


def main():
    parser = argparse.ArgumentParser(description="Train AgriWise AI Plant Disease Classifier")
    parser.add_argument("--data-dir", required=True, help="Root folder containing train/ and val/ splits")
    parser.add_argument("--arch", default="efficientnet_b0", choices=["efficientnet_b0", "resnet50"])
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--batch-size", type=int, default=32)
    parser.add_argument("--lr", type=float, default=3e-4)
    parser.add_argument("--img-size", type=int, default=224)
    parser.add_argument("--output", default="./weights/efficientnet_b0_plant_disease.pt")
    parser.add_argument("--class-names-out", default="./class_names.json")
    args = parser.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device} | Architecture: {args.arch}")

    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(args.img_size, scale=(0.75, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(p=0.2),
        transforms.RandomRotation(20),
        transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2, hue=0.04),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    val_tf = transforms.Compose([
        transforms.Resize(int(args.img_size * 1.14)),
        transforms.CenterCrop(args.img_size),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    data_root = Path(args.data_dir)
    train_ds = datasets.ImageFolder(data_root / "train", transform=train_tf)
    val_ds = datasets.ImageFolder(data_root / "val", transform=val_tf)

    train_loader = DataLoader(train_ds, batch_size=args.batch_size, shuffle=True, num_workers=4, pin_memory=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False, num_workers=4, pin_memory=True)

    classes = train_ds.classes
    print(f"Detected {len(classes)} classes | Train: {len(train_ds)} | Val: {len(val_ds)}")

    model = build_model(args.arch, num_classes=len(classes), pretrained=True).to(device)
    criterion = nn.CrossEntropyLoss(label_smoothing=0.05)
    optimizer = AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)
    scheduler = CosineAnnealingLR(optimizer, T_max=args.epochs)

    best_acc = 0.0
    output_path = Path(args.output)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    for epoch in range(1, args.epochs + 1):
        model.train()
        train_loss, train_correct, total = 0.0, 0, 0
        for imgs, labels in train_loader:
            imgs, labels = imgs.to(device), labels.to(device)
            optimizer.zero_grad()
            logits = model(imgs)
            loss = criterion(logits, labels)
            loss.backward()
            optimizer.step()
            train_loss += loss.item() * imgs.size(0)
            train_correct += (logits.argmax(dim=1) == labels).sum().item()
            total += imgs.size(0)

        model.eval()
        val_correct, val_total = 0, 0
        with torch.no_grad():
            for imgs, labels in val_loader:
                imgs, labels = imgs.to(device), labels.to(device)
                preds = model(imgs).argmax(dim=1)
                val_correct += (preds == labels).sum().item()
                val_total += imgs.size(0)

        val_acc = val_correct / max(val_total, 1)
        train_acc = train_correct / max(total, 1)
        scheduler.step()
        print(
            f"Epoch {epoch:02d}/{args.epochs} | "
            f"Train Loss: {train_loss / max(total, 1):.4f} | "
            f"Train Acc: {train_acc:.4f} | Val Acc: {val_acc:.4f}"
        )

        if val_acc > best_acc:
            best_acc = val_acc
            torch.save(
                {
                    "arch": args.arch,
                    "classes": classes,
                    "val_accuracy": best_acc,
                    "img_size": args.img_size,
                    "state_dict": model.state_dict(),
                },
                output_path,
            )
            print(f"  -> Saved improved checkpoint ({best_acc:.4f}) to {output_path}")

    class_meta = {
        "architecture": args.arch,
        "version": "1.0.0",
        "val_accuracy": round(best_acc, 4),
        "classes": classes,
    }
    Path(args.class_names_out).write_text(json.dumps(class_meta, indent=2), encoding="utf-8")
    print(f"Training complete. Best validation accuracy: {best_acc:.4f}")


if __name__ == "__main__":
    main()
