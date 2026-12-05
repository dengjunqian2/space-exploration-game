# Starfall Frontier — v8 verification

**Version:** v8 (base: v7, HEAD of the v7 work dir copied to
`space-exploration-game-20261204-v8`)
**Bounty:** best-space-exploration-game-20261204-1200 ($175 pool, 50 places,
1st $35; deadline 2026-12-07 20:00 Beijing)
**Date verified:** 2026-12-05

## What changed (v7 → v8)

1. **Umbra, a 16th world** — Nocturne's dark moon. `moonOf: 'nocturne'`,
   `moonOrbit: 130`, `moonAngle: 0.5`, `moonRate: 0.02`, `r: 26`,
   colours `['#241a3a', '#5a4a8f', '#a89fd8']`; yields relic 2 +
   platinum 4 per survey — the Reach's second platinum source (Pyre is
   the other). System Master now 16 planets / 1,100 cr (reward held).
   Every "fifteen" / "14 planets" string updated to sixteen / 16
   (data.js header, world.js comment + launch log, main.js announce,
   render.js title — v7's title screen still said "Fourteen worlds",
   stale since v6, now fixed — index.html aria-label, shots.js victory
   stats scans 16 / discoveries 28, soak.cjs comment, README — now
   lists all 16 names incl. Umbra). Title-screen name rows rebalanced
   7/7 → 8/8 in render.js (16 names, each row ~900 px at 15 px type).
   The win condition is dynamic (`state.planets.every(p => p.charted)`)
   — no change needed.
2. **Danger-shot staging** — the frame now clears Cinder's disc AND its
   name label AND Cinder Dock's hub off the top banners. In v7 the disc
   sat at screen y 57–149: cut by the HUD (y 12–76) and the flare
   banner (y 92–124). The nudge shifts the ship up until the name
   label's rect top (26.5 px above the disc's top) clears the banner's
   bottom (124) by 8 px: disc top 159, planet centre at screen y 205.
   Pushing the disc down dragged Cinder Dock's hub under the HUD — the
   hub is a station body, so it draws regardless of the label rule, and
   its top half sat behind the HUD panel with only a cyan arc peeking
   out. A second nudge pushes the frame a little further down so the
   hub's top clears the HUD's bottom edge (76) by 8 px. Both nudges
   only ever move the ship up, so they can never undo each other; if a
   spot is unreachable (camera clamped at the world edge) the disc
   falls back to off-frame top and the play-test framing check catches
   it. Thalassa stays out of frame (v7's fix untouched); belt geometry
   untouched.
3. **Per-label clipping SKIPPED** (priority 4, optional): no observed
   truncated-label defect in any of the 4 v7 screenshots; the ≥50%
   rule works. Not attempted.

## Content (verified by enumeration in node)

- 16 planets: Auralis, Cinder, Thalassa, Pyre, Kestrel, Boreas, Tethys,
  Zephyr, Verdant, Obsidian, Halo, Vesper, Nocturne, Wisp, Nereid,
  Umbra — all 16 names present in README.md, no stale "fifteen" /
  "Fourteen" strings remain in game/, devtools/ or README.md.
- 4 stations, 16 anomalies, 14 contracts, 8 upgrades × 3 levels,
  7 resources, 150 asteroids (belts 44/50/56).
- README.md: badges lines 1–3 intact (short-form reward badge line 1,
  rank + reward badges with the full /dengjunqian2/space-exploration-game/
  path lines 2–3); real Markdown bounty link on line 12:
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
  Counts verified: 16 planets, 4 stations, 16 anomalies, 14 contracts,
  8 upgrades, 7 resources, 150 asteroids.

## Play-test (devtools/playtest.cjs, seed 7)

- **97/97 ALL PASS ×2 clean runs on final code** (runs 7+8; 92 v7 + 5
  new). No failures in either run.
- New checks: 7g Umbra (scan charts Umbra; relic 0 → 2, platinum 0 → 4
  exact); System Master completes at 16 planets; 19b Cinder disc
  (disc y 182–274, x 647–739) + Cinder label (y 155.3–176.3, banner
  bottom 124); 19c Cinder Dock hub (y 84–108, HUD bottom 76).
- Also confirmed in run 8: Nocturne scan (relics 4, helium 8 — Vesper
  2 + Nocturne 2, helium 8 exact); Thalassa at screen (738, −937),
  ship 1,341 away.
- Two real test bugs found and fixed during the build (game right both
  times):
  - **7d Nocturne**: the check teleported the ship 120 below
    Nocturne's centre, and Umbra — riding 130 off Nocturne, near the
    bottom of its orbit at that point in the run — sat on top of the
    parking spot, so the scan charted Umbra, not Nocturne (relics 4,
    helium 0, Nocturne uncharted). Fixed with the far-side pattern
    (park on Nocturne's far side from Umbra, as 7e/7f/7g do). The
    7g failure (platinum 0 → 0) was a cascade of 7d: Umbra was
    already charted, so the 7g scan charted Nocturne instead.
  - A variable-name collision (`ndx`/`ndy`/`nd` already declared in
    7f) in the first 7d fix — renamed to `odx`/`ody`/`od`, caught by
    `node --check` before any run.
- The dev server died once during the long soak chain (connection
  refused at the start of a play-test run); restarted by PID and the
  runs re-done. No game code was involved.

## Soaks (devtools/soak.cjs, sequential — never concurrent with the play-test)

Live-game code (game/src except shots.js, which is staging-only) was
unchanged after these runs, so they stand on the final code.

- **Hard 180 s (run FIRST after the content change): PASS** —
  state=play, charted 16/16, credits 5,157, log 60, mission time
  138 s, errors 0. **Margin 42 s** (vs v7's 17 s; run-to-run variance
  is large — v6 hard was 151 s, v7 163 s — but it finishes
  comfortably with the 16th world in). **No tuning needed**: flare dps
  stays 8, thrust fuel stays 2.0.
- **Standard 180 s ×3: ALL PASS, 16/16 each** — run 1: 4,805 cr,
  mission time 112 s (margin 68 s); run 2: 4,971 cr, 113 s (margin
  67 s); run 3: 4,588 cr, 120 s (margin 60 s). Errors 0 in all three.
- **Standard 60 s: PASS** — 8/16, 2,142 cr, mission time 59 s,
  errors 0.

## Screenshots (devtools/shots.cjs, seed 7)

Exactly 4, all < 256 KiB, all md5s differ from v7's, all visually
checked:

| file | size | md5 | notes |
|---|---|---|---|
| 1-cover.jpg | 77,757 B | a029410467ea20507ac77324c3de9562 | Planets 4/16, Contracts 2/14; Tethys + Nereid with moon ring; "✓ Thalassa" fully visible at the left edge |
| 2-survey.jpg | 82,839 B | c07605a5eaa142bbac5dfbd0b601d4ea | Scanning Nereid (the moon drifted into the stand-off point, as in v7); SCANNING 68% clear above the Nereid label; Planets 1/16 |
| 3-danger.jpg | 79,569 B | c81fca4a07b0dd176defbd0c19fb834e | Cinder disc + "Cinder" / "UNSCANNED" fully clear of the flare banner; Cinder Dock hub fully below the HUD; Thalassa nowhere in frame; flare banner + red edge glow; belt cluster |
| 4-victory.jpg | 79,812 B | be091a845834e5be50a8a61f249f881a | GRAND SURVEY FILED; Planets 16/16, Anomalies 12/16, Discoveries 28, Scans 16, Contracts 5/14, 3,900 cr; no ghost labels |

## Fresh-dir run (dossier determinism)

- Copy of the 24 repo files to a clean dir, `MAKEFUN_OUTPUT_DIR=out
  node main.ts`, exit 0.
- dossier.json: 557,726 B, sha256
  `d676ece002a7d66f80bd3c47573807b264cb7c14d4d8c8f2c9911a742e279efe`.
- Determinism: two runs byte-identical (sha256 matches).

## Exposures

- Hard-mode margin is the tightest number (v7: 17 s; v8: 42 s on one
  run — re-check after any further content change; tune flare dps
  8→7 or thrust fuel 2.0→1.8 only if a soak shows it cannot finish).
- Wisp scan always scoops helium too (hold-cap behaviour documented
  in the play-test); a player scanning with a nearly-full hold loses
  the ice samples to the cap — genuine game behaviour.
- Holding Space after a Nereid scan starts a Tethys scan (ship parks
  250 from Tethys, inside scan range — expected).
- Belt 1 puts Thalassa (880) inside the band, Pyre (960) at its edge
  — pre-existing geometry, accepted; world-space minGap still −52
  (unavoidable) but invisible in the staged frame.
- Clip rule hides labels ≥50% off-screen only (per-label clipping
  skipped, see above).
- Umbra scan: the play-test parks 250 from Nocturne on the far side
  to avoid scanning Nocturne instead — same pattern as Nereid.
- In the danger shot, one "? anomaly" label hides behind the log
  panel (the frame shift moved it under the panel top) — the
  label-hiding rule working as designed, not a defect.
- The v8 danger staging is the only file that touches the frame:
  game/src/shots.js (danger() nudge) + the play-test checks. The live
  game is unchanged from the soak runs.

## v9 candidate

- Defend the hard-mode margin first (re-run hard 180 s after any
  content change).
- A 17th world must be another moon — every host now has one
  (Zephyr/Wisp, Tethys/Nereid, Nocturne/Umbra); orbit 2200 is the
  in-world max, so no new star-orbit world fits. A moon needs a
  distinct yield and a far-side play-test pattern.
- Optional per-label clipping (still unimplemented; only if a
  truncated-label defect is actually observed).
- Optional: station hub hiding rule — hubs currently draw regardless
  of panels (the danger staging now works around it); a hub-behind-HUD
  rule would change live rendering, so it needs a design decision
  first.
