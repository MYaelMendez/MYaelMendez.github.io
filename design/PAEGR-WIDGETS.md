# PÆGR Green · æ Widget Standard v1

Source of truth: [paegr-widget-standard.v1.json](./paegr-widget-standard.v1.json)

## Intent
Standardize the **user-owned widget design contract** across æ Studio, ChatGPT compositions where host styling permits, and participating plugins. This is a source-controlled design specification, not global ChatGPT theme installation or third-party plugin modification.

## Canonical PÆGR LCD palette

| Role | Hex |
|---|---|
| LCD glass | `#B6D288` |
| LCD highlight | `#C1DD93` |
| LCD edge | `#ACC87E` |
| LCD ink | `#1B3319` |
| Bezel | `#253420` |
| Gold trim | `#DBB06C` |
| Outer surface | `#090907` |
| Panel | `#12130F` |

Source palette: [PÆGR Sideways](https://huggingface.co/spaces/CommandPrompt/paegr-sideways).

## Standard widget anatomy

A 9:16 portrait-first parent shows identity, purpose, current state, human authority, and one bounded action. Nested children implement Compose, Inspect, Review, and Evidence where needed. Responsive layouts expand for text, accessibility, mobile keyboards, and localization. Use native controls, 44px targets, keyboard focus and text labels for status.

## Operational contract

Use distinct states: proposed / installed / connected / authorized / executed / verified. Never infer credentials or authorization from appearance. Never confuse a successful export with execution or publication. Every claim of execution needs a named result and evidence. HUMAN://ROOT remains the authority principal.

## Adoption status

- **Source contract:** committed here, on the GitHub Pages source branch.
- **Chat:** can demonstrate PÆGR surfaces with currently supported interface components; the global ChatGPT theme is not controllable by this repository.
- **Existing æ Studio site:** not updated by adding these files alone. Requires explicit implementation in its editable source and verification.
- **Plugins:** each owned plugin must opt into the design tokens and render with its host's supported component contract. Publishing changes or modifying all plugins requires provider-specific access and checks.
- **FLUX.llm demo:** separately uses PÆGR palette; this JSON does not cause synchronization.

## Acceptance checklist

1. Confirm exact colors and legible contrast in both LCD and dark bezel.
2. Validate 320px narrow layouts and enlarged text; never clip essential controls to meet 9:16.
3. Confirm control-state changes do what they claim and preserve composition across child navigation.
4. Verify human approval is never inherited by nested widgets or connected providers.
5. Record source commit, runtime host and checks; distinguish installed design tokens from verified product deployment.

**Many agents. One principal. Context may propagate; authority does not.**
