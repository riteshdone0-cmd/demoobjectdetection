from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Iterable

import yaml


POULTRY_KEYWORDS = {
    "birds": [
        "chicken",
        "hen",
        "broiler",
        "layer",
        "rooster",
        "chick",
        "duck",
        "turkey",
        "goose",
        "quail",
        "poultry",
        "bird",
    ],
    "housing": [
        "coop",
        "cage",
        "poultryhouse",
        "house",
        "nest",
        "perch",
        "roost",
        "freeRange".lower(),
    ],
    "feed_water": [
        "feeder",
        "feed",
        "trough",
        "drinker",
        "nippledrinker",
        "water",
        "silo",
    ],
    "environment": [
        "fan",
        "vent",
        "inlet",
        "cooler",
        "fogger",
        "light",
        "lamp",
        "brooder",
        "heating",
        "lighting",
        "humidity",
        "temperature",
    ],
    "hygiene_health": [
        "waste",
        "litter",
        "manure",
        "disinfect",
        "sanitation",
        "biosecurity",
        "medicine",
        "vaccin",
        "mort",
        "deadbird",
        "footbath",
    ],
}


def normalize_name(name: str) -> str:
    return (
        name.strip()
        .lower()
        .replace("-", "")
        .replace("_", "")
        .replace(" ", "")
    )


def load_data_yaml(path: Path) -> dict:
    with path.open("r", encoding="utf-8", errors="ignore") as f:
        data = yaml.safe_load(f)
    if not isinstance(data, dict):
        raise ValueError(f"Invalid YAML format in {path}")
    return data


def safe_names(raw_names: object) -> list[str]:
    if not isinstance(raw_names, list):
        return []
    names: list[str] = []
    for item in raw_names:
        if isinstance(item, str):
            names.append(item.strip())
    return names


def classify_name(name: str) -> set[str]:
    n = normalize_name(name)
    buckets: set[str] = set()
    for bucket, words in POULTRY_KEYWORDS.items():
        for word in words:
            w = normalize_name(word)
            if w and w in n:
                buckets.add(bucket)
                break
    return buckets


def poultry_relevant_indices(
    names: Iterable[str],
    max_class_id: int | None = 129,
) -> dict[str, list[tuple[int, str]]]:
    grouped: dict[str, list[tuple[int, str]]] = {
        "birds": [],
        "housing": [],
        "feed_water": [],
        "environment": [],
        "hygiene_health": [],
    }
    for idx, name in enumerate(names):
        if max_class_id is not None and idx > max_class_id:
            continue
        buckets = classify_name(name)
        for bucket in buckets:
            grouped[bucket].append((idx, name))
    return grouped


def make_report(data_yaml_path: Path, out_dir: Path, max_class_id: int | None = 129) -> Path:
    data = load_data_yaml(data_yaml_path)
    names = safe_names(data.get("names"))
    nc = int(data.get("nc", len(names))) if isinstance(data.get("nc"), int | float) else len(names)

    grouped = poultry_relevant_indices(names, max_class_id=max_class_id)
    all_selected: list[tuple[int, str]] = []
    seen: set[int] = set()
    for entries in grouped.values():
        for idx, name in entries:
            if idx in seen:
                continue
            seen.add(idx)
            all_selected.append((idx, name))
    all_selected.sort(key=lambda x: x[0])

    report = {
        "data_yaml": str(data_yaml_path),
        "nc_declared": nc,
        "names_count": len(names),
        "poultry_relevant_count": len(all_selected),
        "coverage": {
            bucket: len(entries) for bucket, entries in grouped.items()
        },
        "poultry_relevant_classes": [
            {"id": idx, "name": name} for idx, name in all_selected
        ],
        "training_recommendation": {
            "note": (
                "Train only poultry-relevant class IDs for better farm detection quality. "
                "Use these IDs with Ultralytics --classes or create a remapped subset dataset."
            ),
            "max_class_id_filter": max_class_id,
            "class_ids": [idx for idx, _ in all_selected],
        },
    }

    out_dir.mkdir(parents=True, exist_ok=True)
    out_path = out_dir / "poultry_class_analysis.json"
    out_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    ids_txt = ",".join(str(idx) for idx, _ in all_selected)
    (out_dir / "poultry_class_ids.txt").write_text(ids_txt + "\n", encoding="utf-8")
    (out_dir / "poultry_class_names.txt").write_text(
        "\n".join(f"{idx}\t{name}" for idx, name in all_selected) + "\n",
        encoding="utf-8",
    )
    return out_path


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Analyze YOLO dataset YAML and extract poultry-relevant classes."
    )
    parser.add_argument(
        "--data-yaml",
        type=Path,
        default=Path("backend/datasets/data.local.1.yaml"),
        help="Path to dataset YAML (default: backend/datasets/data.local.1.yaml)",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=Path("backend/datasets"),
        help="Directory for analysis outputs",
    )
    parser.add_argument(
        "--max-class-id",
        type=int,
        default=129,
        help="Only consider classes up to this ID to avoid non-poultry tail classes (default: 129)",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    out_path = make_report(args.data_yaml, args.out_dir, max_class_id=args.max_class_id)
    print(f"Analysis report written: {out_path.resolve()}")
    print(f"Class IDs: {(args.out_dir / 'poultry_class_ids.txt').resolve()}")
    print(f"Class names: {(args.out_dir / 'poultry_class_names.txt').resolve()}")


if __name__ == "__main__":
    main()
