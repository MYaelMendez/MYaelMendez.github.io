# TEKNIUM / the agent that builds itself

A 10-second, 9:16 film about Teknium, Nous Research, and the 1,393-agent
refactor described on teknium.io. Rasterized locally on the RTX 3050 and
sealed only after the supervision gate passed.

- **Format:** 1080x1920, 24 fps, 10.0s, 240 frames, H.264/yuv420p, no audio
- **Gate:** PASS — luminance 24.93,
  contrast 11.87, motion 1.280,
  black 0.00%
- **SHA-256:** `ce9ffcdca5cc370e8f3b1b85d54470e612a047ce448a5cd5b273a711cfcb0507`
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
