#!/usr/bin/env python3
"""Seal the TEKNIUM film: gate, ffprobe, receipt, index, poster, og image.

Run with C:/gpu/Scripts/python.exe. This script does not edit the film.
"""
from __future__ import annotations

import hashlib
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(r"C:/æ/github-pages-publish/ae-tv/teknium-001")
FILM = ROOT / "film.mp4"
PAGE_URL = "https://myaelmendez.github.io/ae-tv/teknium-001/"
VIDE0 = r"C:/æ/vidæo/vidæo.py"
GPU_PY = r"C:/gpu/Scripts/python.exe"
FFMPEG = r"C:/Users/yaelm/AppData/Local/hermes/tools/ffmpeg-7.1-nvenc/bin/ffmpeg.exe"
FFPROBE = r"C:/Users/yaelm/AppData/Local/hermes/tools/ffmpeg-7.1-nvenc/bin/ffprobe.exe"
SOURCE_NOTE = "Facts reported on teknium.io; no independent measurement claimed."


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, capture_output=True, text=True)


def gate() -> dict:
    p = run([GPU_PY, VIDE0, "verify", str(FILM)])
    if p.returncode != 0:
        raise SystemExit(f"gate failed rc={p.returncode}\n{p.stdout}\n{p.stderr}")
    text = p.stdout
    start = text.find("{")
    if start < 0:
        raise SystemExit(f"gate did not return JSON:\n{text}")
    result = json.loads(text[start:])
    if result.get("calidad") != "PASS":
        raise SystemExit(f"gate refused: {json.dumps(result, ensure_ascii=False, indent=2)}")
    if result.get("byte_receipt") != sha256(FILM):
        raise SystemExit("gate byte_receipt does not match the MP4 bytes")
    return result


def ffprobe() -> dict:
    p = run([
        FFPROBE, "-v", "error", "-count_frames",
        "-show_entries",
        "format=duration,size,bit_rate:stream=codec_name,codec_type,width,height,"
        "pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,nb_read_frames,sample_rate,channels",
        "-of", "json", str(FILM),
    ])
    if p.returncode != 0:
        raise SystemExit(p.stderr)
    data = json.loads(p.stdout)
    v = next(s for s in data["streams"] if s.get("codec_type") == "video")
    a = [s for s in data["streams"] if s.get("codec_type") == "audio"]
    def num(value, default=0):
        try:
            return float(value)
        except (TypeError, ValueError):
            return default
    return {
        "container": "mp4",
        "duration_s": round(num(data["format"].get("duration")), 6),
        "bytes": int(data["format"].get("size", 0)),
        "bit_rate": int(data["format"].get("bit_rate", 0) or 0),
        "video": {
            "codec": v.get("codec_name"),
            "width": int(v.get("width", 0)),
            "height": int(v.get("height", 0)),
            "pix_fmt": v.get("pix_fmt"),
            "r_frame_rate": v.get("r_frame_rate"),
            "avg_frame_rate": v.get("avg_frame_rate"),
            "nb_frames": int(v.get("nb_frames") or 0),
            "nb_read_frames": int(v.get("nb_read_frames") or 0),
        },
        "audio_streams": len(a),
    }


def make_poster() -> None:
    # A frame from the fleet beat, not a synthetic placeholder.
    out = ROOT / "poster.jpg"
    p = run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-ss", "4.0",
             "-i", str(FILM), "-frames:v", "1", "-vf", "scale=1080:1920",
             "-q:v", "3", str(out)])
    if p.returncode != 0 or not out.exists():
        raise SystemExit(f"poster failed: {p.stderr}")


def make_webm() -> None:
    out = ROOT / "film.webm"
    p = run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", str(FILM),
             "-c:v", "libvpx-vp9", "-crf", "34", "-b:v", "0", "-row-mt", "1",
             "-cpu-used", "2", "-an", "-pix_fmt", "yuv420p", str(out)])
    if p.returncode != 0 or not out.exists():
        raise SystemExit(f"webm failed: {p.stderr}")


def make_og() -> None:
    from PIL import Image, ImageDraw, ImageFont

    frame_path = ROOT / ".og-frame.png"
    p = run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-ss", "4.0",
             "-i", str(FILM), "-frames:v", "1", str(frame_path)])
    if p.returncode != 0 or not frame_path.exists():
        raise SystemExit(f"og frame failed: {p.stderr}")

    src = Image.open(frame_path).convert("RGB")
    # Cover-crop 1080x1920 into 1200x630.
    target_w, target_h = 1200, 630
    scale = max(target_w / src.width, target_h / src.height)
    nw, nh = int(src.width * scale + 0.5), int(src.height * scale + 0.5)
    src = src.resize((nw, nh), Image.Resampling.LANCZOS)
    left = (nw - target_w) // 2
    top = (nh - target_h) // 2
    cover = src.crop((left, top, left + target_w, top + target_h)).convert("RGBA")

    canvas = Image.new("RGBA", (target_w, target_h), (5, 5, 5, 255))
    canvas.alpha_composite(cover, (0, 0))
    # bottom grade for text legibility
    grade = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(grade)
    for y in range(target_h):
        a = int(225 * max(0, (y - target_h * 0.48) / (target_h * 0.52)) ** 1.4)
        d.line([(0, y), (target_w, y)], fill=(5, 5, 5, a))
    canvas = Image.alpha_composite(canvas, grade)

    font_path = r"C:/Windows/Fonts/consola.ttf"
    bold_path = r"C:/Windows/Fonts/consolab.ttf"
    try:
        font_title = ImageFont.truetype(bold_path, 58)
        font_sub = ImageFont.truetype(font_path, 30)
        font_meta = ImageFont.truetype(font_path, 22)
    except Exception:
        font_title = ImageFont.load_default()
        font_sub = font_title
        font_meta = font_title

    d = ImageDraw.Draw(canvas)
    gold = (212, 175, 55, 255)
    hi = (240, 216, 120, 255)
    paper = (244, 235, 216, 255)
    muted = (185, 174, 150, 255)
    d.text((54, 500), "TEKNIUM", font=font_title, fill=hi)
    d.text((56, 566), "the agent that builds itself", font=font_sub, fill=paper)
    d.text((58, 612), "NOUS RESEARCH / HERMES AGENT", font=font_meta, fill=muted)
    d.text((58, 624), "source: teknium.io", font=font_meta, fill=muted)
    # gold hairline
    d.line((54, 486, 1146, 486), fill=gold, width=3)

    out = ROOT / "og-image.png"
    canvas.convert("RGB").save(out, optimize=True)
    frame_path.unlink(missing_ok=True)


def file_entry(path: Path) -> dict:
    return {"path": path.name, "bytes": path.stat().st_size, "sha256": sha256(path)}


def write_readme(receipt: dict, f: dict) -> None:
    text = f"""# TEKNIUM / the agent that builds itself

A 10-second, 9:16 film about Teknium, Nous Research, and the 1,393-agent
refactor described on teknium.io. Rasterized locally on the RTX 3050 and
sealed only after the supervision gate passed.

- **Format:** 1080x1920, 24 fps, 10.0s, 240 frames, H.264/yuv420p, no audio
- **Gate:** {receipt['gate']['verdict']} — luminance {receipt['gate']['luminance']:.2f},
  contrast {receipt['gate']['contrast']:.2f}, motion {receipt['gate']['motion']:.3f},
  black {receipt['gate']['black_pct']:.2f}%
- **SHA-256:** `{receipt['film']['sha256']}`
- **Source:** teknium.io (facts reported by the subject; not independently measured)

## Files

- `film.mp4` — the film
- `poster.jpg` — poster frame
- `og-image.png` — 1200x630 social card
- `qr.png` — QR for this page
- `film.receipt.json` — gate, ffprobe, byte receipt, source note
- `film.index.json` — film index and file hashes
- `page.json` — page/film manifest
- `surface-receipt.json` — surface receipt
- `storyboard.json`, `copy.json` — fixed production contract
- `FLEET-DESIGN.md` — fleet architecture
- `render.py`, `seal.py` — deterministic renderer and seal
- `build.json` — renderer build facts

## Reproduce

```bat
C:/gpu/Scripts/python.exe render.py
C:/gpu/Scripts/python.exe seal.py
```

The renderer reads `storyboard.json` and `copy.json`; it does not gate.
`seal.py` runs the gate on the exact MP4 bytes, refuses on non-PASS, and writes
the receipts and social card. No secrets are included.
"""
    (ROOT / "README.md").write_text(text, encoding="utf-8")


def main() -> int:
    if not FILM.exists():
        raise SystemExit(f"missing {FILM}")
    g = gate()
    f = ffprobe()
    if f["video"]["codec"] != "h264":
        raise SystemExit(f"expected h264, got {f['video']['codec']}")
    if (f["video"]["width"], f["video"]["height"]) != (1080, 1920):
        raise SystemExit(f"unexpected frame {f['video']['width']}x{f['video']['height']}")
    if f["video"]["nb_read_frames"] != 240:
        raise SystemExit(f"expected 240 frames, got {f['video']['nb_read_frames']}")
    if abs(f["duration_s"] - 10.0) > 0.05:
        raise SystemExit(f"expected 10.0s, got {f['duration_s']}")
    if f["audio_streams"] != 0:
        raise SystemExit(f"expected no audio, got {f['audio_streams']} streams")

    make_poster()
    make_webm()
    make_og()

    now = datetime.now(timezone.utc).astimezone().isoformat()
    film_sha = sha256(FILM)
    receipt = {
        "schema": "vaeult/film-receipt/1",
        "surface": "ae-tv/teknium-001/",
        "url": PAGE_URL,
        "created_at": now,
        "film": {
            "file": "film.mp4",
            "bytes": f["bytes"],
            "sha256": film_sha,
            "width": f["video"]["width"],
            "height": f["video"]["height"],
            "fps": 24.0,
            "frames": f["video"]["nb_read_frames"],
            "duration_s": f["duration_s"],
            "codec": f["video"]["codec"],
            "pix_fmt": f["video"]["pix_fmt"],
            "audio_streams": f["audio_streams"],
        },
        "gate": {
            "verdict": g["calidad"],
            "luminance": g["luminancia_media"],
            "contrast": g["contraste_medio"],
            "motion": g["movimiento_medio"],
            "black_pct": round(100.0 * g["frames_negros"] / max(1, g["frames_analizados"]), 4),
            "frames_analyzed": g["frames_analizados"],
            "receipt": g["receipt"],
        },
        "ffprobe": f,
        "source_note": SOURCE_NOTE,
        "sha256_whole_mp4": film_sha,
        "bytes": f["bytes"],
        "encoded_frames_read": f["video"]["nb_read_frames"],
        "expected_frames": 240,
        "encoded_duration_s": f["duration_s"],
        "created_at": now,
        "gate_metrics": {
            "ok": g["calidad"] == "PASS",
            "failed": [],
            "pixels": {
                "luminance": g["luminancia_media"],
                "contrast": g["contraste_medio"],
                "motion": g["movimiento_medio"],
                "black_pct": round(100.0 * g["frames_negros"] / max(1, g["frames_analizados"]), 4),
            },
        },
        "qr": {"file": "qr.png", "payload": PAGE_URL},
    }
    (ROOT / "film.receipt.json").write_text(
        json.dumps(receipt, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    index = {
        "schema": "vaeult/film-index/1",
        "surface": "ae-tv/teknium-001/",
        "title": "TEKNIUM / the agent that builds itself",
        "film": receipt["film"],
        "gate": receipt["gate"],
        "source_note": SOURCE_NOTE,
        "files": [],
    }
    page_json = {
        "schema": "vaeult/page/1",
        "page": "TEKNIUM / the agent that builds itself",
        "url": PAGE_URL,
        "film": receipt["film"],
        "gate": receipt["gate"],
        "qr": {"file": "qr.png", "payload": PAGE_URL},
        "files": [],
    }
    surface = {
        "schema": "vaeult/surface-receipt/1",
        "surface": "ae-tv/teknium-001/",
        "url": PAGE_URL,
        "created_at": now,
        "deploy": {"target": "github-pages", "branch": "gh-pages", "status": "ready"},
        "film_sha256": film_sha,
        "page_qr_payload": PAGE_URL,
        "gate": receipt["gate"],
        "files": [],
    }

    write_readme(receipt, f)

    names = [
        "index.html", "film.mp4", "poster.jpg", "qr.png", "og-image.png",
        "film.webm",
        "README.md",
        "film.receipt.json", "film.index.json", "page.json",
        "surface-receipt.json", "storyboard.json", "copy.json",
        "FLEET-DESIGN.md", "render.py", "build.json", "source-notes.json",
    ]
    entries = []
    for name in names:
        p = ROOT / name
        if p.exists():
            entries.append(file_entry(p))
    index["files"] = entries
    page_json["files"] = [e["path"] for e in entries]
    surface["files"] = entries
    (ROOT / "film.index.json").write_text(
        json.dumps(index, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (ROOT / "page.json").write_text(
        json.dumps(page_json, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (ROOT / "surface-receipt.json").write_text(
        json.dumps(surface, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )

    print(json.dumps({
        "verdict": g["calidad"],
        "luminance": g["luminancia_media"],
        "contrast": g["contraste_medio"],
        "motion": g["movimiento_medio"],
        "frames": f["video"]["nb_read_frames"],
        "duration_s": f["duration_s"],
        "bytes": f["bytes"],
        "sha256": film_sha,
        "poster": (ROOT / "poster.jpg").stat().st_size,
        "og": (ROOT / "og-image.png").stat().st_size,
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())