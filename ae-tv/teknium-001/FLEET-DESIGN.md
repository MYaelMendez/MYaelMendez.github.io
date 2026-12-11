# TEKNIUM / the agent that builds itself — fleet design

A film production is a fan-out/fan-in problem. The subject is the proof: Teknium
describes 1,393 subagents refactoring Hermes, 34.4% less non-test Python, about
19 hours, ~$19k of tokens. The production should have the same shape: many
small owners, one fixed contract, one integration gate, one receipt.

This is the design for a repeatable film factory, not a one-off prompt.

## 1. The conductor owns the contract, not the art

The conductor reads the live source (`teknium.io`), extracts only claims that
are actually published, and fixes the immutable contract before dispatching:

- canvas 1080x1920, 24 fps, 10.0s, 240 frames
- H.264 / yuv420p, no audio
- palette gold #D4AF37 on a lifted void #0E1522 → #1A2436 (the first render's #050505 → #0B1020 was refused 12/12 black; the gate threshold was not changed)
- five beats: title, timeline, fleet, open, end
- exact on-screen lines and source labels
- output directory and filenames

The conductor does not let a child redesign the timing, palette, or claims.
The subject matter is fixed; the craft is delegated.

## 2. Wave map

```text
Wave 0  conductor: live source -> facts -> fixed contract
Wave 1  concept / copy / renderer / surface / verifier / seal   (parallel)
Wave 2  integration: assemble -> render -> gate -> receipt -> page
Wave 3  one commit -> kanban_push -> live read-back
```

Wave 1 is parallel because the six roles touch disjoint files:

| Role | One file | Contract | Does not |
|---|---|---|---|
| Concept | `storyboard.json` | beats, timing, motion, visual language | choose copy |
| Copy | `copy.json` | exact lines, source labels, no new facts | design frames |
| Renderer | `render.py` | deterministic PIL frames + ffmpeg encode | gate or claim PASS |
| Surface | `index.html` / `player.html` | load receipt, show real SHA/gate | invent metrics |
| Verifier | `verify.py` | run `vidaeo.py verify` + ffprobe, write observed values | edit the film |
| Seal | `seal.py` | byte SHA, receipt, index, QR, manifest | publish |

The verifier is read-only. It does not "fix" a failing film; it reports the
failure so the conductor repairs the renderer or the scene, never the gate.

## 3. The seam: contract -> build -> integration

The hard seam is between the director's text and the renderer's pixels. The
conductor pastes the same `storyboard.json` and `copy.json` into every context
and marks them fixed. The renderer must read those files, not a copy of the
numbers in its prompt. That way a copy change cannot silently produce a film
that disagrees with its script.

The renderer owns frames and encode only. It does not own the verdict. The
verifier owns the verdict only. The seal owns hashes and manifests only. No
agent holds two of those powers.

## 4. Gates and receipts

- `vidaeo.py verify` must return PASS: luminance > 20, contrast > 8,
  motion > 0.5, black frames < 5%.
- ffprobe must assert 1080x1920, 24 fps, 240 frames, 10.0s, H.264, no audio.
- A frame must be extracted and looked at before the film is called about the
  right subject. Pixel metrics do not prove the film is about Teknium.
- The receipt carries `byte_receipt = sha256(whole MP4)` plus the gate metrics,
  container facts, source note, and the page URL.
- The QR payload is the page URL; it must decode back.
- No receipt is written before the gate runs on the exact bytes that ship.

## 5. Deployment

One serialized push through `C:/æ/agents/kanban_push.py`, never bare `git push`.
The worktree is on `gh-pages`; the conductor pulls/rebase, commits the film,
receipt, page, QR, and continuity entry, then pushes. Live verification is a
separate step: GitHub contents API for bytes, then HTTP 200 with a cache buster.
A first 404 is build lag, not a push failure; do not re-push to fix it.

## 6. What this film proves

The production is a small fleet wave: fixed contract, two build agents (render
and surface), one verifier, one conductor seal, one atomic push. If the gate
fails, the film is refused and the failure is the result. If the page is live,
the byte hash and gate numbers are read back from the deployed files, not from
the agent's summary.