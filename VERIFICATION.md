# Starfall Frontier — v9 verification

**Version:** v9 (base: v8, HEAD of the v8 work dir copied to
`space-exploration-game-20261204-v9`)
**Bounty:** best-space-exploration-game-20261204-1200 ($175 pool, 50 places,
1st $35; deadline 2026-12-07 20:00 Beijing)
**Date verified:** 2026-12-05

## What changed (v8 → v9)

1. **Mistral, a 17th world** — Zephyr's second moon (Zephyr's storm
   moon). `moonOf: 'zephyr'`, `moonOrbit: 230`, `moonAngle: 0.5`,
   `moonRate: 0.014`, `r: 26`, colours
   `['#1e2e2a', '#4d8077', '#a3d8c2']`; yields xeno 6 + ice 6 per
   survey — the Reach's second xenobio moon (Wisp is ice + helium;
   Mistral is the only moon with xenobio). System Master now 17
   planets / 1,100 cr (reward held). Every "sixteen" / "16 planets"
   string updated to seventeen / 17 (data.js header, world.js comment
   + launch log, main.js announce, render.js title, index.html
   aria-label, shots.js victory stats scans 17 / discoveries 29,
   soak.cjs comment, README — now lists all 17 names incl. Mistral).
   Title-screen name rows rebalanced 8/8 → 9/8 in render.js (17 names,
   each row ~900 px at 14 px type — probe-verified, fits the panel).
   The win condition is dynamic (`state.planets.every(p => p.charted)`)
   — no change needed. Mistral rides 230 off Zephyr (past Wisp's 150)
   and its orbit never crosses another world's orbit: moon orbits are
   host-centred, so a second moon is geometrically clean.
2. **Station-hub hiding rule — IMPLEMENTED** (priority 4, decided
   with evidence): station hubs now hide behind every screen panel —
   HUD, minimap, log, title and per-screen panels — via a single
   `glyphHidden(x, y, 12)` check in render.js, the same rule the
   station ring already uses (with radius 38) and the planet labels
   already use (with radius 6). The check also covers the hint and
   toast banners, which the label rule does not know about. A hidden
   hub loses nothing: its ring and label hide in the same region, and
   the minimap still shows the station. The danger-shot staging no
   longer works around the rule: the Cinder Dock hub now hides behind
   the HUD by the rule itself (play-test 19c: hub y 84–108, drawn:
   false, banner 92–124). Re-verified: danger framing (Cinder disc +
   label clear of the banner) and all play-test label checks pass.
3. **Per-label clipping SKIPPED** (priority 3, optional): no truncated
   label observed in any v8 screenshot; the ≥50% rule works. Not
   attempted.

## Content (verified by enumeration in node)

- 17 planets: Auralis, Cinder, Thalassa, Pyre, Kestrel, Boreas, Tethys,
  Zephyr, Verdant, Obsidian, Halo, Vesper, Nocturne, Wisp, Nereid,
  Umbra, Mistral — all 17 names present in README.md, no stale
  "sixteen" / "15 planets" strings remain in game/, devtools/ or
  README.md.
- 4 stations, 16 anomalies, 14 contracts, 8 upgrades × 3 levels,
  7 resources, 150 asteroids (belts 44/50/56).
- README.md: badges lines 1–3 intact (short-form reward badge line 1,
  rank + reward badges with the full /dengjunqian2/space-exploration-game/
  path lines 2–3); real Markdown bounty link on line 12:
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
  Counts verified: 17 planets, 4 stations, 16 anomalies, 14 contracts,
  8 upgrades, 7 resources, 150 asteroids.

## Play-test (devtools/playtest.cjs, seed 7)

- **99/99 ALL PASS ×2 clean runs on final code** (runs 8+9; 97 v8 +
  2 new). No failures in either run.
- New checks: 7h Mistral (scan charts Mistral; xeno +6, ice +6 exact,
  helium +8.6 scooped — Mistral sits inside Zephyr's scoop range, like
  Wisp); System Master completes at 17 planets; 19c Cinder Dock hub
  hides behind the flare banner (hub y 84–108, banner 92–124, drawn:
  false).
- Also confirmed in run 9: Nereid scan (coral +4, ice +6 exact);
  Umbra scan (relic +2, platinum +4 exact); Tractor Beam (no beam:
  near=null at 372 from Zephyr; beam installed: near=Zephyr at 280).
- Three real test bugs found and fixed during the build (game right
  every time):
  - **Belt-rock knock (pre-existing, proven on v8 too)**: Mistral's
    parking reaches belt 3, so a rock can knock the ship out of scan
    range and the scan never completes — run 2 and run 3 both crashed
    at 7f (Nereid timeout), and run 5's 7f charted Tethys instead
    (coral +8 / ice +12 are Tethys's yields, not Nereid's). Fixed
    with `scanTargetWithRetry` — it waits on the TARGET planet
    charted (not the count), aborts if another planet charts, empties
    the hold per attempt so wrong-planet grants don't pollute deltas,
    and returns `{ok, attempt, before, after}`. 7b (Pyre), 7e (Wisp),
    7f (Nereid), 7h (Mistral) converted to it with per-attempt delta
    assertions.
  - **Count-wait desync (run 6)**: 7f's retry charted Tethys, so
    charted reached 7 before 7g started and 7g's `charted >= 7` wait
    returned at once — Umbra stayed uncharted, relic 0 → 0,
    platinum 0 → 0. Fixed by converting 7c (Vesper), 7d (Nocturne)
    and 7g (Umbra) to `scanTargetWithRetry` too; the relic
    assertions are now per-scan deltas (Nocturne +2, not cumulative
    ≥ 4). Only 7a (first scan, charted 0 → 1) and 17d (after a fresh
    reload) still use a count wait — both are safe.
  - **Flare-window race (run 7)**: section 10 set `nextAt = time +
    0.2` while a flare was ACTIVE, so the assignment was ignored
    (and overwritten when the active ended) and the warn wait timed
    out. Fixed by waiting for the flare to go idle first (warn 5 s +
    active 4 s, so idle returns within ~10 s), then setting nextAt.
  - `parkClearOfAll` replaced `clearOfMoons`: it tries 24 parking
    directions 372 from Zephyr and picks the one maximising the min
    distance to all uncharted planets/anomalies, requiring ≥295
    (Zephyr at 280 stays nearest with beam range 310; nothing in
    250 range without the beam).

## Soaks (devtools/soak.cjs, sequential — never concurrent with the play-test)

Live-game code (game/src except shots.js, which is staging-only) was
unchanged after these runs, so they stand on the final code.

- **Hard 180 s (run FIRST after the content change): PASS** —
  state=play, charted 17/17, credits 5,801, log 60, mission time
  148 s, errors 0. **Margin 32 s** (vs v8's 42 s, v7's 17 s;
  run-to-run variance is large — v6 hard was 151 s, v7 163 s — but it
  finishes comfortably with the 17th world in). **No tuning needed**:
  flare dps stays 8, thrust fuel stays 2.0.
- **Standard 180 s ×3: ALL PASS, 17/17 each** — run 1: 4,990 cr,
  mission time 122 s (margin 58 s); run 2: 5,384 cr, 136 s (margin
  44 s); run 3: 5,490 cr, 129 s (margin 51 s). Errors 0 in all three.
- **Standard 60 s: PASS** — 10/17, 2,304 cr, mission time 59 s,
  errors 0.

## Screenshots (devtools/shots.cjs, seed 7)

Exactly 4, all < 256 KiB, all md5s differ from v8's, all visually
checked:

| file | size | md5 | notes |
|---|---|---|---|
| 1-cover.jpg | 77,782 B | a1e049426d30a613d9a7cb614aaaf76f | Planets 4/17, Contracts 2/14; Tethys + Nereid with moon ring; "✓ Thalassa" fully visible at the left edge |
| 2-survey.jpg | 82,900 B | e95d884687b8de5358a194dc6c8bea66 | Scanning Nereid (the moon drifted into the stand-off point, as in v7/v8); SCANNING 68% clear above the Nereid label; Planets 1/17 |
| 3-danger.jpg | 79,374 B | 0f071b8ac8f34cf588bbc3baf18de800 | Cinder disc + "Cinder" / "UNSCANNED" fully clear of the flare banner; the cyan hub arc that peeked above the banner in v8 is gone — the hub hides by the new rule; Thalassa nowhere in frame; flare banner + red edge glow; belt cluster |
| 4-victory.jpg | 79,789 B | 71f3af8f53e2a677dda403590d6804c1 | GRAND SURVEY FILED; Planets 17/17, Anomalies 12/16, Discoveries 29, Scans 17, Contracts 5/14, 3,900 cr; "Comet Asha" label complete; no ghost labels |

## Fresh-dir run (dossier determinism)

- Copy of the 24 repo files to a clean dir, `MAKEFUN_OUTPUT_DIR=out
  node main.ts`, exit 0.
- dossier.json: 559,482 B, sha256
  `383a133c368781f5e61f14adc761b850ef9f8df363d30bd0f6e3ea648c7842e7`.
- Determinism: two runs byte-identical (sha256 matches).

## Exposures

- Hard-mode margin is the tightest number (v7: 17 s; v8: 42 s; v9:
  32 s on one run — re-check after any further content change; tune
  flare dps 8→7 or thrust fuel 2.0→1.8 only if a soak shows it cannot
  finish).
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
- The v9 danger staging is the only file that touches the frame:
  game/src/shots.js (danger() nudge) + the play-test checks. The live
  game is unchanged from the soak runs.

## v10 candidate

- Defend the hard-mode margin first (re-run hard 180 s after any
  content change). The margin is the tightest number and the 17th
  world cost ~10 s of it (42 s → 32 s).
- No 18th world fits cleanly: every host now has a moon (Zephyr has
  two: Wisp + Mistral); a third moon would crowd the moon-orbit
  geometry, and orbit 2200 is the in-world max, so no new star-orbit
  world fits. v10 should be polish, not content.
- Optional per-label clipping (still unimplemented; only if a
  truncated-label defect is actually observed).
- Optional: the belt-rock knock is a real gameplay flake — a rock can
  knock the ship out of scan range mid-scan. A scan that pauses
  (rather than resetting) when the ship is knocked out of range would
  make scanning feel fairer; it is a live-game change, so it needs a
  design decision and a re-soak.
