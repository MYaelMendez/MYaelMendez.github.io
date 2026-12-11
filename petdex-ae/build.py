#!/usr/bin/env python3
"""Build the æ:///petdex static surface and its receipts.

Run from anywhere:
    python build.py

Writes manifest.json and build-receipt.json. Refuses to write a PASS receipt if
the atlas does not satisfy the pet contract.
"""
from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent
NS = "æ:///petdex"
PET_DIR = ROOT / "pets" / "asimov-pet"
PET_JSON = PET_DIR / "pet.json"
SHEET = PET_DIR / "spritesheet.webp"
MANIFEST = ROOT / "manifest.json"
FRAME_W, FRAME_H = 192, 208
FRAMES_PER_STATE = 6
MIN_OPAQUE = 500
STATES = [
    "idle", "running-right", "running-left", "waving", "jumping",
    "failed", "waiting", "running", "review",
]


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def validate_atlas() -> dict[str, Any]:
    if not SHEET.is_file():
        raise SystemExit(f"REFUSED: missing {SHEET}")
    im = Image.open(SHEET)
    if im.mode != "RGBA":
        raise SystemExit(f"REFUSED: mode {im.mode} — a pet needs alpha")
    if im.width % FRAME_W or im.height % FRAME_H:
        raise SystemExit(f"REFUSED: {im.size} is not whole 192×208 cells")
    cols, rows = im.width // FRAME_W, im.height // FRAME_H
    if cols < FRAMES_PER_STATE:
        raise SystemExit(f"REFUSED: only {cols} columns; {FRAMES_PER_STATE} frames per state")
    if rows < len(STATES):
        raise SystemExit(f"REFUSED: only {rows} rows; {len(STATES)} states required")

    rows_report: list[dict[str, Any]] = []
    for ri, name in enumerate(STATES[:rows]):
        cells = [
            np.array(im.crop((k * FRAME_W, ri * FRAME_H,
                             (k + 1) * FRAME_W, (ri + 1) * FRAME_H)))
            for k in range(FRAMES_PER_STATE)
        ]
        unique = len({c.tobytes() for c in cells})
        opaque = [int((c[:, :, 3] > 0).sum()) for c in cells]
        if unique < FRAMES_PER_STATE:
            raise SystemExit(f"REFUSED: row {name} has {unique}/{FRAMES_PER_STATE} distinct frames")
        if min(opaque) < MIN_OPAQUE:
            raise SystemExit(f"REFUSED: row {name} min opaque {min(opaque)} < {MIN_OPAQUE}")
        rows_report.append({
            "state": name,
            "distinct_frames": unique,
            "min_opaque_px": min(opaque),
        })

    return {
        "atlas": [im.width, im.height],
        "columns": cols,
        "rows": rows,
        "frame": [FRAME_W, FRAME_H],
        "states": STATES[:rows],
        "frames_per_state": FRAMES_PER_STATE,
        "rows": rows_report,
        "opaque_px": int((np.array(im)[:, :, 3] > 0).sum()),
        "transparent_px": int((np.array(im)[:, :, 3] == 0).sum()),
    }


def main() -> int:
    if not PET_JSON.is_file():
        raise SystemExit(f"REFUSED: missing {PET_JSON}")
    pet = json.loads(PET_JSON.read_text(encoding="utf-8"))
    if pet.get("id") != PET_DIR.name:
        raise SystemExit(f"REFUSED: pet id {pet.get('id')!r} != directory {PET_DIR.name!r}")

    atlas = validate_atlas()
    sheet_sha = sha256(SHEET)
    pet_sha = sha256(PET_JSON)
    receipt = pet.get("receipt", {})
    if receipt.get("spritesheet_sha256") != sheet_sha:
        raise SystemExit("REFUSED: pet receipt hash != spritesheet")
    if receipt.get("spritesheet_bytes") != SHEET.stat().st_size:
        raise SystemExit("REFUSED: pet receipt byte count != spritesheet")
    if receipt.get("atlas") != atlas["atlas"]:
        raise SystemExit("REFUSED: pet receipt atlas != measured atlas")
    if receipt.get("states") != atlas["states"]:
        raise SystemExit("REFUSED: pet receipt states != measured states")

    entry = {
        "slug": PET_DIR.name,
        "uri": f"{NS}/{PET_DIR.name}",
        "displayName": pet.get("displayName", PET_DIR.name),
        "description": pet.get("description", ""),
        "pet": "pets/asimov-pet/pet.json",
        "spritesheet": "pets/asimov-pet/spritesheet.webp",
        "bytes": SHEET.stat().st_size,
        "sha256": sheet_sha,
        "pet_sha256": pet_sha,
        "atlas": atlas["atlas"],
        "frame": atlas["frame"],
        "frames_per_state": FRAMES_PER_STATE,
        "states": atlas["states"],
        "receipt": "pets/asimov-pet/pet.json",
        "source": pet.get("source", {}),
        "license": pet.get("license", {}),
        "host": receipt.get("host", ""),
    }

    manifest = {
        "schema": "ae/petdex/1",
        "namespace": NS,
        "root": ".",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "pets": [entry],
    }

    # Build receipt: all shipped files except the receipt itself and caches.
    files = []
    for p in sorted(ROOT.rglob("*")):
        if not p.is_file():
            continue
        if p.name == "__pycache__" or p.suffix == ".pyc":
            continue
        rel = p.relative_to(ROOT).as_posix()
        if rel == "build-receipt.json":
            continue
        files.append({
            "path": rel,
            "bytes": p.stat().st_size,
            "sha256": sha256(p),
        })

    receipt_doc = {
        "schema": "ae/petdex-build/1",
        "namespace": NS,
        "generated_at": manifest["generated_at"],
        "gate": "PASS",
        "atlas": atlas,
        "pet": {
            "slug": entry["slug"],
            "uri": entry["uri"],
            "bytes": entry["bytes"],
            "sha256": entry["sha256"],
            "pet_sha256": entry["pet_sha256"],
        },
        "files": files,
        "notes": [
            "Static GitHub Pages surface; æ:///petdex is an address namespace.",
            "A browser has no native æ:// handler; resolver.js maps the namespace to HTTP.",
            "Every spritesheet fetch is SHA-256 verified against the manifest before return.",
            "The published atlas is the receipted 165,024-byte file, not a re-encoded host copy.",
        ],
    }

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n",
                       encoding="utf-8")
    (ROOT / "build-receipt.json").write_text(
        json.dumps(receipt_doc, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    print(f"PASS {NS}")
    print(f"  pet: {entry['uri']}")
    print(f"  atlas: {atlas['atlas'][0]}×{atlas['atlas'][1]} · "
          f"{len(atlas['states'])} states · {atlas['frames_per_state']} frames")
    print(f"  spritesheet: {entry['bytes']:,} bytes · {entry['sha256']}")
    print(f"  files: {len(files)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())