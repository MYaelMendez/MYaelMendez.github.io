# robots.html — BUILD SPECIFICATION

**Status:** APPROVED FOR BUILD · **Date:** 2026-11-24
**Surface:** `https://myaelmendez.github.io/robots.html`
**Operator:** Yæl Méndez · **Authority:** `HUMAN://ROOT`

This document is the contract. Work packages below are **disjoint by file** so
they can run in parallel without colliding. Each has a verifiable acceptance
test; a package is not done until its test passes on this machine.

---

## 0. The one design decision that shapes everything

**A static page cannot act.** `robots.html` lives on github.io. It has no
server, no secrets, and must never drive hardware. The estate's rule is *an
address is not a permission* — so the page must not look like it grants one.

Therefore:

```
the PAGE  reports the last GOVERNED RUN, and links to its receipt
the RUN   happens locally, through robot://, and writes receipts
```

| | |
|---|---|
| Runner | `agents/fleet_sim_all.py` — local only, calls `robot://<r>/sim <verb>` for every rostered body |
| Output | `robots/sim-all.json` — committed to the truth surface, read by the page |
| Authority | every call goes through the dialect gate; a refusal is recorded as a refusal |
| The page | renders `sim-all.json`; offers no control that isn't backed by a receipt |

This is the same shape as `aipodcast.me`: **the surface reports, the gate
decides.** No cloud execution, no pretend permission.

---

## 1. JSON contract (the data layer must land first)

`robots/index.json` gains these fields. **WP-2 codes against this exact shape.**

```json
{
  "schema": "robot-index/2",
  "coverage_kind": "measured — provides is derived from each dialect's own verb table, not hand-mapped",
  "standard_interface": ["status","verbs","plan","sim","exec","receipt","ledger"],
  "robots": {
    "<name>": {
      "present": true,
      "verbs": 7,
      "verb_classes": {"read": 5, "render": 2},
      "transports": ["mesh"],
      "live": false,
      "scheme": "meshbot://",
      "sdk": "mesh (Soldier.glb)",
      "sim": "none — no physics model",
      "rule": "A mesh is not a body. Render verbs are allowed; physical ones are refused by name.",
      "policy_sha256": "<64hex>",
      "ledger_receipts": 8,

      "provides":          { "status": "...", "plan": "...", "sim": null, "exec": null, "...": "..." },
      "provides_measured": { "status": true, "verbs": true, "plan": true, "sim": false, "exec": false,
                             "receipt": true, "ledger": true },
      "coverage": 71,

      "evidence": {
        "module": "agents/meshbot_protocol.py",
        "module_bytes": 12689,
        "verb_table_present": true,
        "ledger_file": "logs/meshbot-protocol.jsonl",
        "ledger_bytes": 1234,
        "ledger_tail": "<64hex>",
        "policy_sha256": "<64hex>"
      }
    }
  },
  "ledger": {
    "per_robot": { "<name>": {"receipts": 8, "tail": "<64hex>"} },
    "combined_sha256": "<64hex>"
  },
  "unregistered_dialects": ["cli", "film", "voice"],
  "categories": { "...": [] }
}
```

Rules:
- `provides_measured` is **derived**, never typed: a standard verb is `true`
  iff the dialect's own verb table contains a verb of a class that can satisfy
  it (`read`/`render` → status/verbs/receipt/ledger; `motion` → plan/exec).
- `provides` (human text) stays for display, but must agree with
  `provides_measured`; a disagreement is a build failure.
- `evidence.module`/`ledger_file` must exist on disk; `ledger_tail` must equal
  the last line's `hash`. **A missing file is `null`, never a guess.**
- `ledger.combined_sha256` is `sha256(canonical_json(per_robot))`.

---

## 2. Work packages

### WP-1 · Data layer — measured coverage + evidence + ledger anchor

**Files:** `agents/robot_index.py`, `agents/robot_protocol.py`,
`robots/index.json` (regenerated), `agents/test_robot_index.py` (new or extended)

**Build**
1. Add `provides_measured` derivation from `rp._dialect_verbs()` classes.
2. Extend `DIALECT_MODULE`/`LEDGER_FILE` to every registered dialect, including
   `meshbot` and any dialect serving several bodies.
3. Add `evidence.ledger_tail` by reading the ledger's last line.
4. Add top-level `ledger.per_robot` + `ledger.combined_sha256` from
   `rp.fleet_ledger()`.
5. Assert `provides` agrees with `provides_measured`.

**Acceptance**
- `python agents/robot_index.py --check --out github-pages/robots/index.json` → OK
- `python agents/robot_protocol.py "robot://doctor"` → every rostered body has
  non-null `evidence.module` and `evidence.ledger_tail`
- `meshbot` appears in `dialect_evidence` with real bytes
- `coverage_kind` starts with `measured`
- all existing tests still pass

**Do NOT touch:** `robots.html`, any `aipodcast_me/` file.

---

### WP-2 · Surface — the page acts through the gate

**Files:** `github-pages/robots.html` ONLY.

**Build** (against the §1 contract)
1. **Ledger anchor row** — show `ledger.combined_sha256` and the six tails; a
   click copies the hash. Labelled *verifiable*.
2. **Evidence column** — each roster door shows `module_bytes`,
   `verb_table_present`, `ledger_file`, and a link to the dialect source.
3. **Governed-run panel** — render `robots/sim-all.json`:
   - the run's timestamp, the runner's sha, and per-robot verdict
     (`allow` / `refused` + reason)
   - **no button that performs**. A `Run locally` line prints the exact command:
     `python agents/fleet_sim_all.py`
   - if `sim-all.json` is absent, say so plainly — never imply a run happened.
4. **Measured vs declared** — replace the `coverage_kind` sentence with the
   measured claim, and mark any row where `provides` disagrees with
   `provides_measured`.
5. Keep the existing gold-on-void language, the rule block, and the seven-verb
   contract untouched.

**Acceptance**
- `http://127.0.0.1:8125/robots.html` renders; the ledger anchor matches
  `robots/index.json` byte-for-byte
- deleting `robots/sim-all.json` makes the panel say the run is missing (not a
  fake result)
- no network request leaves the page except static assets and `robots/*.json`
- `test_robots_page.py` (new): parses the HTML, asserts the anchor and the
  absence of any `fetch()` to a non-`robots/` path

**Do NOT touch:** `agents/robot_index.py`, `agents/robot_protocol.py`,
`robots/index.json`.

---

### WP-3 · Runner — `fleet_sim_all.py`

**Files:** `agents/fleet_sim_all.py` (new), `robots/sim-all.json` (generated),
`agents/test_fleet_sim_all.py` (new).

**Build**
1. For every rostered body, call `robot://<r>/sim <a read verb>` through the
   dialect gate, exactly as a caller would.
2. Write `robots/sim-all.json`: runner sha, timestamp, per-robot
   `{verb, ok, refused, reason, receipt_hash}`.
3. Refusals are **results**, printed as such.
4. Exit 0 if the run completed (refusals included); exit 2 if a dialect could
   not be reached at all.

**Acceptance**
- run produces `sim-all.json`; every rostered body appears
- a refusal (e.g. meshbot `sim` → "no physics model") is recorded, not hidden
- re-running is idempotent and byte-stable apart from the timestamp
- test asserts both the allow and the refuse direction

**Do NOT touch:** `robots.html`, `agents/robot_index.py`.

**Depends on:** nothing (reads `rp.doctor()`), but WP-2 reads its output.

---

### WP-4 · Voice dialect — close a named gap

**Files:** `agents/voice_protocol.py` (new), `agents/robot_protocol.py`
(registry entry), `robots/index.json` (regenerated).

**Build**
1. A `voice://` dialect over the local tiny-voca TTS: verbs `status`, `say`,
   `voices`, `clip`. No cloud. Refuse anything that would ship audio off-machine.
2. Register it in `robot_protocol.ROBOTS` under a name that is honest about what
   it is (it is not a robot body — it is a capability). Re-read
   `discover()`'s semantics before choosing.
3. `unregistered_dialects` must drop `voice`.

**Acceptance**
- `robot://voice/status` succeeds; `robot://voice/say` is gated
- `robot://doctor` lists it with evidence
- `test_voice_protocol.py` passes

**Depends on:** WP-1 (same files) → **run after WP-1 lands**.

---

## 3. Sequencing

```
wave 1 (parallel)   WP-1  data layer      ┐ disjoint files
                    WP-2  surface         ┘
wave 2 (parallel)   WP-3  runner          ┐ disjoint files
                    WP-4  voice           ┘
wave 3              regenerate index · full test sweep · push (kanban_push)
```

## 4. Rules that bind every package

- **Never bare `git push`** — `kanban_push.py push --task …`.
- **A check that was not run is not shown as passing.** If a field can't be
  measured, it is `null` and labelled.
- **A refusal is a result.** Not a crash, not a gap to hide.
- **Gold on void, Orbitron + JetBrains Mono, no CDN** for rendered scenes.
- **Report source, tests, deployment and verified execution separately.**
- Each package commits only its own files.
