# Tiny Voca Latam — 90

**Language:** es-419 (Latin American Spanish)

**Runtime:** 90.000 s

**Picture:** 720×1280, 24 fps, H.264

**Audio:** AAC-LC, 48 kHz, stereo

**Status:** machine gate PASS · human review pending · not published

This is a 90-second explainer for **Tiny Voca Latam**, a local voice studio for
Spanish Latin American. It uses the deterministic tiny-voca cast:

- **F2** — female integrated voice from the model.
- **M2** — male integrated voice from the model.
- **æ-F1** — de novo: 0.75 F2 (pitch 2.0, speed 1.0, seed 312) + 0.25 M2 (seed 312).
- **æ-M1** — de novo: 0.25 F2 (seed 412) + 0.75 M2 (pitch 1.9, speed 0.95, seed 412).

The de novo rows are fixed-mix/pitch derivations. They are **synthetic, not a
person, not a clone, and not a native Mexican or Guatemalan voice**. The film
says that plainly.

## Cue sheet

| # | start | end | voice | scene | line |
|---:|---:|---:|---|---|---|
| l01 | 0.80 | 7.28 | F2 | 1 | Hola. Esto es Tiny Voca Latam: un estudio para la voz en español latinoamericano. |
| l02 | 7.83 | 12.06 | M2 | 1 | No es una copia de nadie. Es una forma de probar y medir. |
| l03 | 12.61 | 20.20 | F2 | 2 | Aquí se escucha la misma frase en es-ES y en es-419: la pronunciación cambia, el texto no. |
| l04 | 20.75 | 25.80 | M2 | 2 | Seseo, yeísmo y un léxico mesoamericano hacen que la voz suene más cercana. |
| l05 | 26.35 | 30.38 | F2 | 3 | El elenco: F2 y M2, las voces integradas. |
| l06 | 30.93 | 34.25 | M2 | 3 | Y æ-F1 y æ-M1, de nueva creación. |
| l07 | 34.80 | 36.35 | æ-F1 | 3 | Soy æ-F1. |
| l08 | 36.90 | 38.39 | æ-M1 | 3 | Soy æ-M1. |
| l09 | 38.94 | 40.49 | F2 | 3 | Nadie fue clonado. |
| l10 | 41.04 | 44.88 | M2 | 4 | æ-F1: setenta y cinco F2, veinticinco M2. |
| l11 | 45.43 | 49.41 | F2 | 4 | æ-M1: veinticinco F2, setenta y cinco M2. |
| l12 | 49.97 | 53.66 | F2 | 5 | Aún no hay una voz nativa mexicana o guatemalteca. |
| l13 | 54.21 | 57.95 | M2 | 5 | Ruta: consentimiento, Kaggle, verificación, publicación. |
| l14 | 58.50 | 62.56 | F2 | 5 | Hoy es una demostración honesta, no una voz entrenada. |
| l15 | 63.11 | 66.78 | M2 | 6 | La pronunciación ya es latina; el timbre todavía no. |
| l16 | 67.33 | 71.35 | F2 | 6 | Dice lo que es: una receta, no una voz nativa. |
| l17 | 71.90 | 75.51 | M2 | 7 | Tiny Voca Latam. Una voz latina en construcción. |
| l18 | 76.06 | 79.73 | F2 | 7 | Visita la página, escucha y úsalo con cuidado. |
| l19 | 80.28 | 84.33 | F2 | 7 | Gracias. Esta es la voz que estamos construyendo. |

The last line ends at **84.331 s**; the remaining **5.669 s** is music/tail.

## Scenes

1. **Hook** — title, `UNA VOZ LATINA`, the four-voice cast chips, `90`.
2. **Two accents** — es-ES (`θ`) vs es-419 (`s`), seseo/yeísmo/Mesoamerican lexicon.
3. **The cast** — F2/M2 integrated; æ-F1/æ-M1 de novo; `no persona · no clonado`.
4. **Open recipes** — 0.75/0.25 and 0.25/0.75 mixes, pitch/speed/seeds, public ficha.
5. **What is missing** — consent → Kaggle → verify → publish; `VOZ NATIVA / AÚN NO · FASE 2`.
6. **Pronunciation / timbre** — pronunciation already Latin American; timbre not yet.
7. **Close** — title, `Una voz latina en construcción.`, `fase 2: voz nativa`, thanks.

## Verification

- `vidæo.py verify` on the final MP4: **PASS** — luminance 30.5, contrast 37.73,
  motion 1.734, 108 frames analyzed, 0 black frames.
- Container: **90.000 s**, 2160 frames at 24 fps, 720×1280, AAC 48 kHz stereo.
- Decoded audio: 90.005333 s (AAC decoder padding), peak 0.853973, RMS 0.096319,
  670/900 active 100 ms windows, 230/900 silent, first active 1.0 s, last 84.3 s.
- Final frames inspected at 50 s and 85 s; pre-encode test frames at 5, 18, 30,
  45, 50, 70, 80 and 85 s. Poster extracted at 30 s.
- Browser playback probe (Chrome via Playwright, headless): `readyState 4`,
  `duration 90`, `720×1280`, no error, `currentTime` advanced from 0.041888 s
  to 4.047649 s, not paused, no page errors. This is a playback probe, not the
  VLC human visual pane.

## Not claimed

- No human review/VLC pane was observed (VLC is not installed on PATH).
- No publication, manifest row, commit, push, or board approval is claimed.
- No native voice, cloned person, or trained regional voice is claimed.
- No secrets are included.