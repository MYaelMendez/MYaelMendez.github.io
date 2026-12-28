# Origin2 · prior estate homepage
The root index before the proposed global landing was preserved at commit
`1c05cfcb52cc35f784046c013a775f39052ca09c`:
- Exact source: `index.original.html.txt`
- Git blob: `49abf6f5737fea1d0ce2992e99ee21a7334db4c8`
- SHA-256: `706efcafd23b94d6b2d9d3282a80fdc8db3ff130bdd4ff1c235c6e8b7dfcfec6`
- Working copy: `index.html`, only relative asset/navigation paths, two estate fetches and canonical URL adjusted. Fragment links remain local. Existing assets and estate data are shared rather than duplicated.
- New homepage: `../index.html`, mobile-first EN / ES-419 / PT-BR. Existing legacy intent and old anchor links resolve to /origin2/. No embedded remote service or automatic agent action.

Run `node origin2/check-global.mjs` from a checkout. It tests localized labels, local language persistence, legacy fragments, new navigation anchors, and archived URL equivalence. The test simulates DOM bindings; it does not establish actual browser rendering or current availability of downstream websites. Physical phone test and post-deployment smoke test remain separate.

No change to DNS, existing /origin/, protocol authority, PrivateClient, Hugging Face, or GitHub Pages deployment configuration. Rollback is the original blob via a normal Git revert.

## Immersive pass
The golden path and globe are a new original background, stored as a bounded WebP in the repository-local stylesheet `assets/brand/ae-global-cosmos.css`. It is decorative, cannot receive pointer input, has a short entrance, and honors reduced-motion preferences. No third-party background request or WebGL dependency. The visual review remains separate.
