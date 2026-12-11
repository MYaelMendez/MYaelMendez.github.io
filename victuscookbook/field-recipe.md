# Victus Cookbook · Recipe 001
## Build an æ TV Discover Field
**Original and cookbook direction:** M. Yael Méndez Orellana · æ Studio · OpenSourceware.

### Assignment
Build a new, forkable tuning surface in an isolated path. Connect user intent to a real signal: open CH 26 → recognize Atlas → select a different signal → tune it. Context can move between surfaces; approval and credentials stay with the human. Do not alter the source station, its lineup, or the hosting configuration to deliver this exercise.

### Read the originals
- [Live æ TV field, CH 26](https://commandprompt-ae.static.hf.space/tv-field.html?ch=26) and [forced portable view](https://commandprompt-ae.static.hf.space/tv-field.html?ch=26&render=portable).
- Pinned source: [entry and portable renderer](https://huggingface.co/spaces/CommandPrompt/ae/blob/c78122080d58d68f7089cc0dd2f30e3d10b33952/tv-field.html), [3D renderer](https://huggingface.co/spaces/CommandPrompt/ae/blob/c78122080d58d68f7089cc0dd2f30e3d10b33952/tv-field-gpu.mjs), [guide](https://huggingface.co/spaces/CommandPrompt/ae/blob/c78122080d58d68f7089cc0dd2f30e3d10b33952/canales.json) and [category manager](https://huggingface.co/spaces/CommandPrompt/ae/blob/c78122080d58d68f7089cc0dd2f30e3d10b33952/category-manager.html).
- The field is a channel selector implemented in JavaScript. The 3D path uses Three.js; the portable fallback renders in Canvas2D. The Atlas is separately authored in Rust/WASM. Do not attribute the field itself to Rust/WASM.
- [Teknium 001, produced on Victus](https://myaelmendez.github.io/ae-tv/teknium-001/), shows a separate, compact local-render release with storyboard and receipts. Treat its visual gate as visual only.

### Build the first pass
1. Serve this folder with a static HTTP server (`python -m http.server 8000`). The exercise uses `signals.json`, `field.js`, and `index.html`; no model or GPU installation required. Keep the recipe and sources beside the view.
2. Project a ring of channels into the surface; draw seeded dust so the same state reproduces the same layout. Give every point a matching keyboard-accessible control. Separate selecting a signal from actually tuning it.
3. Key each signal by its permanent channel number. Validate integer IDs and reject duplicates. In the original guide, channel numbers are derived from one-based manifest positions: preserve those positions when regrouping. The exercise instead stores explicit IDs to make rearranging safe. Link to the local tuner in an independent fork; the exercise points to the original tuner deliberately.
4. Once the portable build works, add the production render modes: negotiate WebGPU, then WebGL2, otherwise stay portable. Retain state during fallback. Check adapter availability and report which backend actually ran. Self-host or pin dependencies; an RTX does not prove the browser exposed a WebGPU adapter, and WebGPU does not imply CUDA.
5. Keep the content area clear; one slim aiPODCAST.me ticker carries auxiliary text in the actual player. For content, prefer interactive Rust/WASM when its real operations add value. For film fallback, show the poster first and load on demand. Verify opening voice and sound in the exact delivered media and first ready tap. Do not download that film in the copy-only route; do not bundle master MP4s with a small teaching surface.
6. For a new station, fork the recipe and use the [channel launch kit](https://commandprompt-ae.static.hf.space/channel-launch/index.html) for its intro. Change the brand and manifest deliberately. Test the fork's own tuning links before offering an install or Home Screen prompt.

### Release gate
- Cold load `?ch=26` and confirm Atlas and its link. Select 27, reload, return to 26. Try an invalid channel and confirm a safe default.
- Check 390 px and keyboard-only input. Confirm movement does not accidentally tune. Test without GPU and with reduced motion.
- Exercise Copy and Tune independently; opening the cookbook should fetch no MP4/WebM. Measure total initial bytes including dependencies. Report fallback mode and first-tap audio separately where applicable.
- Capture source revision, changed paths, commands and checks, bytes transferred, known device gaps, and live URL after deployment. Use separate evidence states for local preview, hosted deployment, physical Victus/iPhone tests, and audio. Never claim a hardware or model test from a mock.
- Human review before publishing a station or changing its lineup.

**Practice:** Add one channel to a copy. Keep the ID stable, update the toy exercise's three-slot layout to handle a fourth row, and prove that CH 26 still opens Atlas after a visual reorder.

*Cambia de señal. No de control.*
