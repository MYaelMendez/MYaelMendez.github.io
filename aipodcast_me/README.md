# Tiny Voca Latam — 90

A 90-second, es-419 vertical film for the local Tiny Voca Latam voice studio.

- **Picture:** 720×1280, 24 fps, H.264, 2160 frames, 90.000 s.
- **Audio:** AAC-LC 48 kHz stereo, 90.000 s container; decoded 90.005333 s (AAC padding).
- **Voices:** F2/M2 integrated; æ-F1/æ-M1 fixed-mix/pitch de novo derivations.
- **Lines:** 19; last ends 84.331 s; 5.669 s music/tail.
- **Gate:** `vidæo.py verify` PASS — luminance 30.5, contrast 37.73, motion 1.734,
  108 frames analyzed, 0 black frames, byte receipt `3e8b75ff…`.
- **Human gate:** pending — VLC is not installed on PATH, so the human visual
  pane was not observed. A Chrome/Playwright playback probe did observe
  `readyState 4`, `duration 90`, `720×1280`, advancing `currentTime` (0.041888 s
  → 4.047649 s), and no page errors. That is not the VLC human pane.
- **Publishing:** not published, not board-approved, not manifest-indexed, not pushed.

## Files

| File | Role |
|---|---|
| `latam-voca-latam-90.mp4` | the film |
| `latam-voca-latam-90-poster.jpg` | poster from frame 30 s |
| `latam-voca-latam-90.receipt.json` | sealed receipt / gate / audio / limitations |
| `latam-voca-latam-90.html` | playable page + live receipt view |
| `script.md` | Spanish cue sheet, cast, scenes, verification |
| `lines.json` | voice line durations/timings and file hashes |
| `spec.json` | build spec / scene map / gate summary |
| `mix.wav` | pre-encode 48 kHz stereo mix (build artifact) |
| `build_voice_plan.py` | synthesizes lines and writes `lines.json` |
| `build_film.py` | renders frames, builds mix, encodes with NVENC |

## Rebuild

```bat
cd C:\æ\tinyfilmmemory\explainer\latam-90
C:\gpu\Scripts\python.exe build_voice_plan.py --force
C:\gpu\Scripts\python.exe build_film.py --all
```

`build_voice_plan.py` needs the deterministic voice engine at
`C:/æ/osw-voice-lab/det_voice.py`. `build_film.py` needs FFmpeg 7.1 NVENC at
`C:/Users/yaelm/AppData/Local/hermes/tools/ffmpeg-7.1-nvenc/bin/ffmpeg.exe`.

The plan uses the fixed recipes:

- æ-F1 = 0.75 F2 (pitch 2.0, speed 1.0, seed 312) + 0.25 M2 (seed 312).
- æ-M1 = 0.25 F2 (seed 412) + 0.75 M2 (pitch 1.9, speed 0.95, seed 412).

These are synthetic derivations. They are not native voices and not cloned people.

## Re-gate / verify

```bat
C:\gpu\Scripts\python.exe C:\æ\vidæo\vidæo.py verify "C:\æ\tinyfilmmemory\explainer\latam-90\latam-voca-latam-90.mp4"
```

Expected container facts: 90.000 s, 2160 video frames, 24/1 fps, 720×1280,
AAC 48000 Hz stereo. Audio decode is measured separately; the decoded duration
can be 90.005333 s because AAC adds decoder padding.

## Publish (deliberately not done)

The film is a local delivery candidate. To publish it to `aipodcast.me`, the
operator must explicitly authorize:

1. Copy the MP4/poster/receipt/page into the `aipodcast_me` working tree.
2. Add one row to `media-manifest.json` and regenerate `media-manifest.js`.
3. Commit explicit paths and push through `C:/æ/agents/kanban_push.py`.
4. Fetch the remote, verify the build, download the live MP4, compare SHA-256,
   and read the live receipt/manifest back. CDN lag is not a pass.

Do not run a bare `git push`. Do not flip the board or claim human approval
without the VLC/player observation.

## Hashes (final build)

- MP4: `3e8b75ff41a82fe8190eec1143314ae6ea12ba0b84ca323dd48fc9ea4f55b54a`
- Poster: `45dabc3c50341711036367ad9c127904ef69d5f7a59c18a404ccc6ffc513c155`
- Mix: `99ca652e27e2aac1c90197455610efdadd932bfee61b4c74d24cb0e932a244fb`
- Lines: `82a113bf05bf8d9bf83da94bba5c5d0b11cd001fbcb9307ab1734eace00998dd`