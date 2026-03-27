from __future__ import annotations

import argparse
import random
import shutil
from pathlib import Path

import yaml
from PIL import Image
from ultralytics import YOLO

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
POULTRY_HINTS = ("hen", "chicken", "broiler", "layer", "rooster", "chick", "bird", "poultry")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Bootstrap-train YOLO from image-only poultry folder by auto-labeling birds."
    )
    parser.add_argument(
        "--source-dir",
        type=Path,
        default=Path("server/datasets/object_detection_model_dataset"),
        help="Folder that contains raw farm images.",
    )
    parser.add_argument(
        "--work-dir",
        type=Path,
        default=Path("server/datasets/object_detection_bootstrap"),
        help="Generated YOLO dataset directory.",
    )
    parser.add_argument(
        "--teacher-model",
        type=str,
        default="yolov8n.pt",
        help="Teacher model used for pseudo-label generation.",
    )
    parser.add_argument("--epochs", type=int, default=30)
    parser.add_argument("--imgsz", type=int, default=640)
    parser.add_argument("--conf", type=float, default=0.2)
    parser.add_argument("--iou", type=float, default=0.45)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--project", type=str, default="server/runs/train")
    parser.add_argument("--name", type=str, default="pashumitra_bootstrap")
    parser.add_argument("--copy-to-server-best", "--copy-to-backend-best", dest="copy_to_server_best", action="store_true")
    return parser.parse_args()


def collect_images(source_dir: Path) -> list[Path]:
    files = [p for p in source_dir.rglob("*") if p.is_file() and p.suffix.lower() in IMAGE_EXTS]
    return sorted(files)


def ensure_layout(work_dir: Path) -> None:
    for split in ("train", "val"):
        (work_dir / split / "images").mkdir(parents=True, exist_ok=True)
        (work_dir / split / "labels").mkdir(parents=True, exist_ok=True)


def split_images(images: list[Path], seed: int) -> tuple[list[Path], list[Path]]:
    random.seed(seed)
    shuffled = images[:]
    random.shuffle(shuffled)
    if len(shuffled) < 5:
        return shuffled, shuffled[:]
    cut = max(1, int(len(shuffled) * 0.8))
    return shuffled[:cut], shuffled[cut:]


def is_poultry_name(name: str) -> bool:
    value = name.lower().replace("-", "_").replace(" ", "_")
    return any(token in value for token in POULTRY_HINTS)


def predict_boxes(teacher: YOLO, image_path: Path, conf: float, iou: float) -> list[list[float]]:
    image = Image.open(image_path).convert("RGB")
    width, height = image.size
    pred = teacher(image, conf=conf, iou=iou, verbose=False)[0]
    boxes: list[list[float]] = []

    names = teacher.names if isinstance(teacher.names, dict) else dict(enumerate(teacher.names))
    if pred.boxes is not None:
        for box in pred.boxes:
            cls_id = int(box.cls.item())
            cls_name = str(names.get(cls_id, cls_id))
            if not is_poultry_name(cls_name):
                continue
            x1, y1, x2, y2 = box.xyxy[0].tolist()
            cx = ((x1 + x2) / 2.0) / width
            cy = ((y1 + y2) / 2.0) / height
            bw = (x2 - x1) / width
            bh = (y2 - y1) / height
            if bw > 0 and bh > 0:
                boxes.append([0, cx, cy, bw, bh])  # one-class dataset: class 0 = bird

    # COCO fallback for bird when teacher doesn't output poultry labels.
    if not boxes:
        try:
            pred_coco = teacher(image, conf=max(conf, 0.15), iou=iou, classes=[14], verbose=False)[0]
            if pred_coco.boxes is not None:
                for box in pred_coco.boxes:
                    x1, y1, x2, y2 = box.xyxy[0].tolist()
                    cx = ((x1 + x2) / 2.0) / width
                    cy = ((y1 + y2) / 2.0) / height
                    bw = (x2 - x1) / width
                    bh = (y2 - y1) / height
                    if bw > 0 and bh > 0:
                        boxes.append([0, cx, cy, bw, bh])
        except Exception:
            pass

    return boxes


def write_label(label_path: Path, boxes: list[list[float]]) -> None:
    lines = [f"{int(row[0])} {row[1]:.6f} {row[2]:.6f} {row[3]:.6f} {row[4]:.6f}" for row in boxes]
    label_path.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")


def build_yaml(work_dir: Path) -> Path:
    data = {
        "path": str(work_dir.resolve()),
        "train": "train/images",
        "val": "val/images",
        "nc": 1,
        "names": ["bird"],
    }
    output = work_dir / "data.yaml"
    with output.open("w", encoding="utf-8") as f:
        yaml.safe_dump(data, f, sort_keys=False)
    return output


def main() -> None:
    args = parse_args()
    source_dir = args.source_dir.resolve()
    work_dir = args.work_dir.resolve()

    images = collect_images(source_dir)
    if not images:
        raise FileNotFoundError(f"No images found in {source_dir}")

    if work_dir.exists():
        shutil.rmtree(work_dir)
    ensure_layout(work_dir)

    teacher_path = Path(args.teacher_model)
    resolved_teacher = teacher_path if teacher_path.exists() else Path("yolov8n.pt")
    teacher = YOLO(str(resolved_teacher))
    print(f"Teacher model: {resolved_teacher}")
    print(f"Source images: {len(images)}")

    train_images, val_images = split_images(images, args.seed)
    stats = {"train": 0, "val": 0, "train_with_boxes": 0, "val_with_boxes": 0}

    for split, split_images_list in (("train", train_images), ("val", val_images)):
        for idx, src in enumerate(split_images_list, start=1):
            dst_name = f"{idx:05d}{src.suffix.lower()}"
            dst_img = work_dir / split / "images" / dst_name
            dst_lbl = work_dir / split / "labels" / f"{Path(dst_name).stem}.txt"
            shutil.copy2(src, dst_img)

            boxes = predict_boxes(teacher, src, args.conf, args.iou)
            write_label(dst_lbl, boxes)

            stats[split] += 1
            if boxes:
                stats[f"{split}_with_boxes"] += 1

    data_yaml = build_yaml(work_dir)
    print(f"Generated dataset YAML: {data_yaml}")
    print(
        "Labeled images: "
        f"train {stats['train_with_boxes']}/{stats['train']} | "
        f"val {stats['val_with_boxes']}/{stats['val']}"
    )

    model = YOLO("yolov8n.pt")
    model.train(
        data=str(data_yaml),
        epochs=args.epochs,
        imgsz=args.imgsz,
        project=args.project,
        name=args.name,
        workers=0,
        exist_ok=True,
    )

    trainer_save_dir = Path(str(getattr(model.trainer, "save_dir", Path(args.project) / args.name)))
    best = trainer_save_dir / "weights" / "best.pt"
    if not best.exists():
        raise FileNotFoundError(f"Training finished but best.pt not found: {best}")

    print(f"Best weights: {best.resolve()}")
    if args.copy_to_server_best:
        dst = Path("server/models/best.pt")
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(best, dst)
        print(f"Copied trained model to: {dst.resolve()}")


if __name__ == "__main__":
    main()
