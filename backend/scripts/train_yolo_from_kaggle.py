from __future__ import annotations

import argparse
import re
from pathlib import Path

import kagglehub
import yaml
from ultralytics import YOLO

DATASET_REF = 'thepbordin/indoor-object-detection'


def find_data_yaml(root: Path) -> Path | None:
    candidates = list(root.rglob('data.yaml')) + list(root.rglob('dataset.yaml'))
    return candidates[0] if candidates else None


def to_local_split_path(raw: str, root: Path) -> str:
    normalized = raw.replace('\\', '/')

    if normalized.startswith('/content/'):
        normalized = normalized[len('/content/') :]
    elif normalized.lower().startswith('c:/content/'):
        normalized = normalized[len('c:/content/') :]

    normalized = re.sub(r'^[A-Za-z]:/', '', normalized)
    normalized = normalized.lstrip('/')

    if normalized.startswith('data/'):
        normalized = normalized[len('data/') :]

    candidate = root / normalized
    if candidate.exists():
        return normalized

    return raw


def build_local_data_yaml(data_yaml: Path, dataset_dir: Path) -> Path:
    with data_yaml.open('r', encoding='utf-8') as f:
        data = yaml.safe_load(f)

    if not isinstance(data, dict):
        raise ValueError(f'Invalid dataset yaml: {data_yaml}')

    candidate_roots = [dataset_dir / 'data', dataset_dir]
    root = next((r for r in candidate_roots if r.exists()), dataset_dir)

    for key in ('train', 'val', 'test'):
        value = data.get(key)
        if isinstance(value, str):
            data[key] = to_local_split_path(value, root)

    data['path'] = str(root)

    output_dir = Path.cwd() / 'backend' / 'datasets'
    output_dir.mkdir(parents=True, exist_ok=True)
    local_yaml = output_dir / f'data.local.{dataset_dir.name}.yaml'
    with local_yaml.open('w', encoding='utf-8') as f:
        yaml.safe_dump(data, f, sort_keys=False)

    return local_yaml


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description='Train YOLOv8 from Kaggle indoor-object-detection dataset')
    parser.add_argument('--epochs', type=int, default=30)
    parser.add_argument('--imgsz', type=int, default=640)
    parser.add_argument('--model', type=str, default='yolov8n.pt')
    parser.add_argument('--project', type=str, default='backend/runs/train')
    parser.add_argument('--name', type=str, default='indoor_object_detection')
    parser.add_argument('--dataset', type=str, default=DATASET_REF)
    parser.add_argument(
        '--classes-file',
        type=str,
        default='',
        help='Optional text file with comma-separated class IDs for focused training',
    )
    return parser.parse_args()


def read_classes_file(path: str) -> list[int] | None:
    if not path:
        return None
    data = Path(path).read_text(encoding='utf-8', errors='ignore').strip()
    if not data:
        return None
    parts = [item.strip() for item in data.replace('\n', ',').split(',') if item.strip()]
    ids: list[int] = []
    for part in parts:
        ids.append(int(part))
    return ids if ids else None


def main() -> None:
    args = parse_args()

    dataset_arg = Path(args.dataset)
    if dataset_arg.exists():
      dataset_dir = dataset_arg.resolve()
    else:
      dataset_dir = Path(kagglehub.dataset_download(args.dataset)).resolve()
    print(f'Dataset path: {dataset_dir}')

    data_yaml = find_data_yaml(dataset_dir)
    if not data_yaml:
        raise FileNotFoundError(
            f'Could not find data.yaml or dataset.yaml under {dataset_dir}. '
            'Inspect dataset format and pass a converted YOLO dataset.'
        )

    local_data_yaml = build_local_data_yaml(data_yaml, dataset_dir)
    print(f'Using data config: {local_data_yaml}')
    class_ids = read_classes_file(args.classes_file)
    if class_ids:
        print(f'Using class filter ({len(class_ids)} IDs) from: {args.classes_file}')
    model = YOLO(args.model)
    train_kwargs = {
        'data': str(local_data_yaml),
        'epochs': args.epochs,
        'imgsz': args.imgsz,
        'project': args.project,
        'name': args.name,
    }
    if class_ids:
        train_kwargs['classes'] = class_ids
    model.train(**train_kwargs)

    best = Path(args.project) / args.name / 'weights' / 'best.pt'
    if best.exists():
        print(f'Best weights: {best.resolve()}')
    else:
        print('Training finished but best.pt not found in expected path.')


if __name__ == '__main__':
    main()
