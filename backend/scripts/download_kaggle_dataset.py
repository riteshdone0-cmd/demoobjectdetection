from __future__ import annotations

from pathlib import Path

import kagglehub

DATASET_REF = 'thepbordin/indoor-object-detection'


def find_data_yaml(root: Path) -> Path | None:
    candidates = list(root.rglob('data.yaml')) + list(root.rglob('dataset.yaml'))
    return candidates[0] if candidates else None


def main() -> None:
    path = Path(kagglehub.dataset_download(DATASET_REF)).resolve()
    print(f'Dataset downloaded to: {path}')

    yaml_path = find_data_yaml(path)
    if yaml_path:
        print(f'Found YOLO dataset config: {yaml_path}')
    else:
        print('No data.yaml/dataset.yaml found automatically. Inspect dataset folders before training.')


if __name__ == '__main__':
    main()
