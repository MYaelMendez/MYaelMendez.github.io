# Notices — æ:///petdex

## This surface

`petdex-ae/` is a static receipted index for one Asimov pet. The resolver and
build scripts are MIT. The rendered sprite atlas is a derivative work of the
Asimov-1 CAD and carries the upstream license: **CERN-OHL-S-2.0** (strongly
reciprocal). The full license text is in
`LICENSE-CERN-OHL-S-2.0.txt`.

The generator (`agents/asimov_pet.py`) and the petdex skill kit are MIT. A
rendered atlas is a derivative of its source asset and inherits that asset's
terms, not the renderer's.

## Source and license

- Body: Menlo Research, Asimov 1 CAD — `menloresearch/asimov-1`
- Sim model / policy: `Menlo/asimov1-locomotion-0818`
- Source license for the hardware CAD: **CERN-OHL-S-2.0**
- Generator/skill: MIT
- MuJoCo: Apache-2.0

If you redistribute the atlas, keep the notices and the license text, point at
the source, and state that the atlas is a derivative. If you modify it, add a
modification notice and a source location as the license requires. This is not
legal advice; when in doubt, ask.

## The re-encode distinction

- Receipted atlas: `pets/asimov-pet/spritesheet.webp`, 165,024 bytes,
  SHA-256 `1963ee54ad83601e39adac105117df8a44165e3c4543a4172295893332433f77`.
- Host re-encode: the older `/picoasimov-atlas.webp`, 161,800 bytes,
  SHA-256 `00372584a1e329b8f7856ada11022e9849fc592dc37620c0ae9e8025d57d8b16`.
  It is not the file the receipt describes. The page renders the receipted file.

Do not present the re-encode hash as the receipt hash.