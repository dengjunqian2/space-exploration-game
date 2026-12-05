# Starfall Frontier — v11 verification

**Version:** v11 (base: v10, copied to
`space-exploration-game-20261204-v11`)
**Bounty:** best-space-exploration-game-20261204-1200 ($175 pool, 50 places,
1st $35; deadline 2026-12-07 20:00 Beijing)
**Date verified:** 2026-12-05

## What changed (v10 → v11)

Polish, not content — no 18th world fits (every host has a moon,
Zephyr has two; orbit 2200 is the in-world max).

1. **Survey-shot nit FIXED — the v10 "Vela Prime" label ghost** (priority
   2): in the v10 survey shot the long paused-scan hint banner ("Scan of
   Cinder paused — drift back into range to resume", y 92–124) sat over
   the lower edge of the "Vela Prime" star label, because `labelHidden`
   did not know about the hint or toast banners — the same
   ghost-through-a-panel defect the v3/v4 fixes closed everywhere else.
   The fix is the label's hide check, not a banner move: moving the
   banner down would collide with the toast banner at y 132–166, and
   moving it up would collide with the HUD. `game/src/render.js` —
   `labelHidden` now also returns true when the label rect overlaps
   `hintRect` or `toastRect`, exactly like `glyphHidden` already did;
   both functions now cover the same rect set, and the stale
   "which labelHidden does not know about" comment is corrected.
   `hintRect`/`toastRect` are computed in `draw()` before `drawWorld`,
   so the check sees the current frame's banners. Effect on the survey
   shot: the star label hides outright (the designed behaviour for any
   label behind a banner — same as behind the HUD, the log panel or a
   full-screen panel); the star disc itself stays visible top-right,
   and the `SCAN PAUSED 50%` readout still shows on Cinder.
2. **Per-label clipping SKIPPED again** (priority 3, optional): all 4
   v11 screenshots eyeballed, no truncated-label defect observed; the
   ≥50% rule works. Not attempted.
3. **No other polish** (priority 4): eyeballing the 4 shots found no
   new HUD/log legibility nit worth changing — the cover HUD is the
   standard two-row layout, the danger and victory shots are clean.
   Nothing forced.
4. **No hard-mode tuning**: flare dps stays 8, thrust fuel stays 2.0
   (see Soaks).

## Content (verified by enumeration in node)

- 17 planets: Auralis, Cinder, Thalassa, Pyre, Kestrel, Boreas, Tethys,
  Zephyr, Verdant, Obsidian, Halo, Vesper, Nocturne, Wisp, Nereid,
  Umbra, Mistral — all 17 names present in README.md, no stale
  "sixteen" / "15 planets" strings (the one "sixteen" is "sixteen
  anomaly sites", correct).
- 4 stations, 16 anomalies, 14 contracts, 8 ship upgrades × 3 levels,
  7 resources, 150 asteroids (belts 44/50/56).
- README.md: badges lines 1–3 intact (short-form reward badge line 1,
  rank + reward badges with the full /dengjunqian2/space-exploration-game/
  path lines 2–3); real Markdown bounty link intact:
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
- Mistral values confirmed as the v10 corrected ones (not the wrong v9
  values): `moonAngle: 4.0`, `moonRate: 0.015`, colours
  `['#8fa8a0', '#5a7a72', '#d8e8e0']`, moonOrbit 230, r 26, xeno 6 +
  ice 6.

## Play-test (devtools/playtest.cjs, seed 7)

- **105/105 ALL PASS ×2 clean runs on final code** (103 v10 + 2 new).
  No failures in either run.
- New checks (section 20, on the staged survey shot): (1) the "Vela
  Prime" label hides behind the pause hint — labels drawn in the frame
  are ✓ Auralis, Cinder, UNSCANNED, ▣ Meridian Gate, ▣ Cinder Dock,
  ? anomaly (no Vela Prime); (2) the paused scan readout still shows
  — `SCAN PAUSED 50%`. The check would fail on v10 code (the label
  was drawn there), so it pins the fix.
- No test-script bugs found during this build.

## Soaks (devtools/soak.cjs, sequential — never concurrent with the play-test)

- **Hard 180 s (run FIRST, after the change): PASS** — state=play,
  charted 17/17, credits 5,308, log 60, mission time 133 s, errors 0.
  **Margin 47 s** (v10 final-code run: 29 s; v9: 32 s; v8: 42 s; v7:
  17 s — large run-to-run variance, no trend; this is the best hard
  margin yet). **No tuning needed**: flare dps stays 8, thrust fuel
  stays 2.0.
- **Standard 180 s ×3: ALL PASS, 17/17 each** — run 1: 5,294 cr,
  mission time 150 s (margin 30 s); run 2: 5,504 cr, 140 s (margin
  40 s); run 3: 4,982 cr, 121 s (margin 59 s). Errors 0 in all three.
- **Standard 60 s: PASS** — 10/17, 2,214 cr, mission time 59 s,
  errors 0.

## Screenshots (devtools/shots.cjs, seed 7)

Exactly 4, all < 256 KiB, all visually checked. Only the survey shot
changed: the other three scenes contain nothing v11 changed (no hint
or toast banner overlaps any label in them), so their fresh renders
are byte-identical to v10's — verified by md5 as well as mtime.

| file | size | md5 | notes |
|---|---|---|---|
| 1-cover.jpg | 77,782 B | a1e049426d30a613d9a7cb614aaaf76f | Byte-identical to v10 (fresh render). Tethys + Nereid whole; "✓ Thalassa" readable at the left edge (disc half off-frame, v9 framing, unchanged) |
| 2-survey.jpg | 98,624 B | 08bfefa7844a9e00fa312dd84aa5848b | CHANGED (v10: 98,682 B, d329713b…): "Vela Prime" label is gone entirely — no partial ghost behind the hint banner; star disc still visible top-right; "SCAN PAUSED 50%" still shows above Cinder with the frozen ring and resume hint; Cinder + Auralis whole; Cinder Dock + Meridian Gate glyphs visible |
| 3-danger.jpg | 79,374 B | 0f071b8ac8f34cf588bbc3baf18de800 | Byte-identical to v10 (fresh render). Cinder disc + "Cinder" / "UNSCANNED" fully clear of the flare banner; no hub arc (hiding rule); flare banner + red edge glow; belt cluster; "? anomaly" labels whole |
| 4-victory.jpg | 79,789 B | 71f3af8f53e2a677dda403590d6804c1 | Byte-identical to v10 (fresh render). GRAND SURVEY FILED; Planets 17/17, Anomalies 12/16, Discoveries 29, Scans 17, Contracts 5/14, 3,900 cr; "Comet Asha" label complete; no ghost labels |

## Fresh-dir run (dossier determinism)

- Copy of the 24 repo files to a clean dir, `MAKEFUN_OUTPUT_DIR=out
  node main.ts`, exit 0.
- dossier.json: 585,212 B, sha256
  `1b8541ce4a8911f02ce7226b31f89b669665225778d44c20a9552da9ef447023`.
- Determinism: two runs byte-identical (sha256 matches). (v10:
  584,865 B — the growth is the labelHidden change, the new section-20
  checks and this VERIFICATION.md.)

## Exposures

- Hard-mode margin is the tightest number (v11: 47 s; v10 final-code
  run: 29 s; v9: 32 s; v8: 42 s; v7: 17 s — large run-to-run variance,
  re-check after any further content change; tune flare dps 8→7 or
  thrust fuel 2.0→1.8 only if a soak shows it cannot finish).
- Wisp scan always scoops helium too (hold-cap behaviour documented
  in the play-test); a player scanning with a nearly-full hold loses
  the ice samples to the cap — genuine game behaviour. Mistral scans
  the same way (helium +8.6 scooped during the 2.6 s scan).
- Holding Space after a Nereid scan starts a Tethys scan (ship parks
  250 from Tethys, inside scan range — expected).
- Belt 1 puts Thalassa (880) inside the band, Pyre (960) at its edge
  — pre-existing geometry, accepted; world-space minGap still −52
  (unavoidable) but invisible in the staged frame.
- Clip rule hides labels ≥50% off-screen only (per-label clipping
  skipped, see above).
- Mistral scan: the play-test parks 350 from Zephyr on the far side
  to avoid scanning Zephyr instead — same pattern as Wisp.
- In the danger shot, one "? anomaly" label hides behind the log
  panel (the frame shift moved it under the panel top) — the
  label-hiding rule working as designed, not a defect.
- The v10 survey-shot nit is fixed by hiding the label, not by
  clearing it: while a long hint banner shows, the star goes
  unlabeled in that frame. That is the same rule every other banner
  and panel already follows; the alternative (moving the banner)
  would collide with the toast banner or the HUD.
- **Carried doc correction (v9 VERIFICATION.md was wrong, code is
  right):** v9's VERIFICATION.md says Mistral `moonAngle: 0.5`,
  `moonRate: 0.014`, colours `['#1e2e2a', '#4d8077', '#a3d8c2']`.
  `game/src/data.js` actually has `moonAngle: 4.0`,
  `moonRate: 0.015`, colours `['#8fa8a0', '#5a7a72', '#d8e8e0']`
  (moonOrbit 230, r 26, yields xeno 6 + ice 6 — those were right).
  Gameplay-irrelevant (orbital phase/rate + palette); v11 changes
  nothing here, this records the true values.

## v12 candidate

- Polish, not content — no 18th world fits (same geometry as v11).
- Defend the hard-mode margin first (re-run hard 180 s after any
  change).
- Per-label clipping only if a truncated-label defect is actually
  observed (none in v9/v10/v11).
- Any other HUD/log legibility nits found while eyeballing the shots;
  v11's eyeball found none worth changing.
