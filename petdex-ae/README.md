# æ:///petdex

A receipted address space for Hermes pets, published from GitHub Pages.

The URI is the address. The checkout is the transport. A browser has no native
`æ://` handler; `resolver.js` implements the namespace in the page, and
`resolver.py` implements it in the terminal. Both resolve the same manifest and
both SHA-256 check the spritesheet before returning it.

## Namespace

```
æ:///petdex                          -> manifest / list
æ:///petdex/<slug>                   -> { entry, pet, bytes, sha256, verified }
æ:///petdex/<slug>/pet.json          -> pet document
æ:///petdex/<slug>/spritesheet.webp  -> { bytes, sha256, verified }
```

The published pet is `asimov-pet`, served from `pets/asimov-pet/`.

## Pet contract

- Atlas: `1536×1872` RGBA
- Grid: `8` columns × `9` rows
- Frame: `192×208`
- Frames per state: `6` (columns 6–7 are unused)
- States: `idle`, `running-right`, `running-left`, `waving`, `jumping`,
  `failed`, `waiting`, `running`, `review`
- Alpha is required; a near-empty frame is refused.
- The receipt carries the sprite SHA-256, atlas, frame, policy, sources, and
  the minimum opaque-pixel floor.

The published atlas is the exact **165,024-byte** file with SHA-256
`1963ee54ad83601e39adac105117df8a44165e3c4543a4172295893332433f77`.
The separate 161,800-byte host copy is a re-encode with SHA-256
`00372584a1e329b8f7856ada11022e9849fc592dc37620c0ae9e8025d57d8b16`;
it is not the file the receipt describes. This surface ships the receipted
file.

## Run it

Terminal:

```bash
python resolver.py list
python resolver.py resolve æ:///petdex/asimov-pet
python resolver.py verify asimov-pet
python resolver.py doctor
```

Browser:

- serve the repository root, e.g. `python -m http.server 8766` from `C:/æ/github-pages`
- open `http://127.0.0.1:8766/petdex-ae/`
- the page resolves `æ:///petdex/asimov-pet`, verifies the sprite hash, and
  animates the atlas.
- the URI input accepts any `æ:///petdex/<slug>` or the namespace itself.

Build:

```bash
python build.py
```

`build.py` measures the atlas, checks the receipt against the bytes, writes
`manifest.json` and `build-receipt.json`, and refuses to write a PASS receipt
on any mismatch.

## Published files

```
petdex-ae/
  index.html                  the namespace page + sprite animation
  resolver.js                 browser resolver / verifier
  resolver.py                 terminal resolver / verifier
  build.py                    atlas measurement + manifest/build receipt
  manifest.json               generated pet index
  build-receipt.json          generated file hashes and gate
  pets/asimov-pet/pet.json    pet document with a sanitized receipt
  pets/asimov-pet/spritesheet.webp
  LICENSE-CERN-OHL-S-2.0.txt
  NOTICES.md
```

## Provenance

- Generator: `agents/asimov_pet.py` (MIT; generator and skill kit)
- Model: `plæyer/mesh/xml/asimov_1_25dof.xml`
- Policy: `Menlo/asimov1-locomotion-0818`
- Source: `menloresearch/asimov-1`
- Rendered atlas: CERN-OHL-S-2.0 (strongly reciprocal); the generator is MIT.
  See `NOTICES.md` and the license text.

## Limits

- `æ:///petdex` is an address namespace, not a registered URI scheme with a
  system handler. The page/CLI are the resolvers.
- This is static hosting. There is no gallery submission or account flow here;
  publishing to a remote gallery is a separate authorization.
- The atlas is a fixed-camera sprite sheet. It is not the live articulated
  render; see `../pet/live.html` for that path.
- No secrets are stored here. Do not add credentials to a public pet document.