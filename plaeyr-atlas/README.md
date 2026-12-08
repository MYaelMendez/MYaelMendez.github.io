# PLÆYR · æ://space Atlas (raw GitHub edition)

A no-CDN static app: the original snapshot of **102 atlas addresses** from [YÆL](https://myaelmendez.github.io/ae-atlas.json) and the [Institute](https://lutheraninstitute.github.io/aeee-lab/lab/home/space/institute-atlas.json), in a homebrew Rust/WASM projection. Snapshot date: 2026-12-08. Canvas draws the scene and the node list also works by keyboard. The fourth coordinate is declared authority classification, not a credential.

## Try the new controls

- Select a node and choose 🔬 Focus node. **Copy node link** shares its ID and the two orientation sliders. **Atlas overview** returns to the original view.
- **æbacus · Agent Connect** prepares a review-only brief for **OpenClaw, Hermes Agent, Codex, or OpenCode**. The brief captures the node ID, address, declared access, and camera state, with no credentials or endpoint URL. Review and share it manually. A matching reply is correlated to the brief; it does not authenticate the sender. Moving the view, changing the request, or switching adapters invalidates the old brief.
- **Save inspection receipt** produces local unsigned evidence of the inspected source and pose, not proof of a remote action.

## Fork and run

Copy or fork this directory and serve it on GitHub Pages, localhost, or another HTTPS host. The checked-in WASM means no build is needed to run. No server, API key, embedded provider or background agent.

```sh
rustup target add wasm32-unknown-unknown
rustc --target wasm32-unknown-unknown --crate-type cdylib -C opt-level=z -C panic=abort -C strip=symbols render.rs -o atlas.wasm
node test.mjs
python3 -m http.server
```

Source code in this directory: MIT (see LICENSE). The atlas snapshot preserves attribution to its published upstreams; this code license does not relicense source data, linked content or trademarks.
