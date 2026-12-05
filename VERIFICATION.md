# Starfall Frontier — v7 verification

Built by iterating on v6 in
`~/workspace/more-bounties/space-exploration-game-20261204-v6/`.
Build + verify only: no bundle, push, upload or submit, no git commands
in the work dir.

## What changed (from v6)

- **Nereid, a 15th world**: Tethys's pale ice moon (`moonOf:
  'tethys'`, moonOrbit 130, moonAngle 2.0, moonRate 0.02, r 28).
  Coral 4 + ice 6 per survey. System Master is now 15 planets /
  1,100 cr (reward held, as v6 did for 14). Every "fourteen" /
  "14 planets" string is now fifteen/15 (data.js header, world.js
  comment + launch log, main.js announce, render.js title 'THE VELA
  REACH — 15 WORLDS' + help Goal, index.html aria-label, shots.js
  victory stats scans 15 / discoveries 27, soak.cjs comment,
  README). Contracts stay 14. HUD/victory stats use
  `PLANETS.length` dynamically — no change.
- **Danger-shot staging FIXED**: the danger() cluster pick now
  skips rocks within 950 of Thalassa (v6 parked 68 away, on its
  rim, with 2 rocks overlapping its face, gaps −52/−45 — measured
  by a probe script against `?shot=danger&seed=7`). Probe after the
  fix: ship parks at (2637, 2915), 1,465 from Thalassa; Thalassa at
  screen (738, −1062) — fully off-frame; the 2
  world-space-overlapping rocks are off-frame too (screen y ≈
  −1050). Belt geometry unchanged; minGap is still −52 in world
  space (unavoidable — belt 1 band 840–960, Thalassa at 880) but
  invisible. `cameraFor()` exposed on `window.__game` in main.js
  (test-only, same pattern as hudLayout/debugLabels).
- **Per-label clipping (priority 4) SKIPPED** — optional, only if it
  fits cleanly; the ≥50% rule works and no defect was observed.

No change to the win condition, controls, belt 1 (radius 900,
inner edge 840), the v3 HUD columns, the v4 label fixes, the v5
panel/hard-mode fixes, or the v6 glyph/hint fixes.

## Content counts (enumerated from data.js / config.js)

- 15 planets, 4 stations, 16 anomalies, 14 contracts,
  8 upgrades in 3 levels each, 7 resources, 150 asteroids
  (belts 44 / 50 / 56).
- Planets: Auralis, Cinder, Thalassa, Pyre, Kestrel, Boreas,
  Tethys, Zephyr, Verdant, Obsidian, Halo, Vesper, Nocturne, Wisp,
  Nereid.

## Gates (all on final code)

### Play-test — 92/92 ALL PASS, twice
- Clean run 1: 92/92. Clean run 2: 92/92 (both on final code, no
  other browser work running).
- 89 v6 checks + 3 new: 7f Nereid scan (coral 0 → 4, ice 0 → 6
  exact, hold emptied first, parked on the far side from Tethys),
  System Master at 15 planets, section 19 danger framing
  (Thalassa at screen (738, −1062), ship 1,465 away).
- No console/page errors, no failed or external requests.
- Honest note: two runs made WHILE the background 180 s soak was
  driving the same dev server concurrently failed 7f only (90/92):
  the scan landed on Tethys (cargo ice 12 / coral 8, Nereid
  uncharted). A standalone probe of 7f on the same code passes
  (Nereid scan completes, coral 0 → 4, ice 0 → 6 exact, then the
  held Space starts a Tethys scan as expected), and two clean runs
  pass 92/92 — so the failures were load contention on this
  1.5-CPU box, not a game bug. Lesson: never run the play-test and
  a soak concurrently; the gate counts only clean runs.

### Soak — 60 s, 180 s ×3, and hard-mode 180 s PASS
- 60 s standard (final code): state=play, charted 9/15, credits
  2,040, log 52, mission time 59 s, errors 0. (v6: 9/14, 2,183 cr.)
- 180 s run 1: state=play, charted **15/15**, credits 4,926,
  log 60, mission time **105 s**, errors 0 — **75 s margin**.
- 180 s run 2: state=play, charted **15/15**, credits 5,045,
  log 60, mission time **128 s**, errors 0 — **52 s margin**.
- 180 s run 3: state=play, charted **15/15**, credits 4,935,
  log 60, mission time **136 s**, errors 0 — **44 s margin**.
- 180 s hard: state=play, charted **15/15**, credits 4,900,
  log 60, mission time **163 s**, errors 0 — **17 s margin**.
  Hard mode finishes: **no tuning** (flare dps stays 8, thrust
  fuel stays 2.0). But the hard margin fell from v6's 29 s to
  **17 s** — the tightest number in the build, and the one to
  watch: any future content that slows the survey should re-check
  hard mode first, and tune flare dps 8→7 or thrust fuel 2.0→1.8
  only if a soak shows it cannot finish.
- Standard margins 44–75 s (v6: 67–70 s); the spread widened with
  the 15th world in.

### Screenshots — exactly 4, all < 256 KiB, all md5s differ from v6's
- 1-cover.jpg: 77,715 B, md5 807588a59f44f80ab8d407dfad478768
  (v6: 120fd1ec…)
- 2-survey.jpg: 82,771 B, md5 2760c94c4c57ac75418ff5dda5254d4f
  (v6: 55750032…)
- 3-danger.jpg: 77,853 B, md5 07005f63473dd7df92070fa3b861ad0f
  (v6: 716548c6…)
- 4-victory.jpg: 79,792 B, md5 7951a472ad49ced564a978f6e97108b6
  (v6: 101905bf…)
- Visually checked: cover shows "Planets 4/15, Contracts 2/14"
  with Tethys + Nereid with its moon ring, "✓ Thalassa" fully
  visible at the left edge; survey scans **Nereid**, not Tethys
  (the moon drifted into the stand-off point; toast reads
  "Scanning Nereid..."), SCANNING 68% clear above Nereid's label,
  Tethys label clear; danger shows the belt cluster + flare banner
  + red edge glow, Thalassa nowhere in frame, **Cinder's disc sits
  at the top edge cut by the HUD** (a planet body at the frame
  edge, label correctly hidden — cosmetic only); victory shows
  "★ GRAND SURVEY FILED ★" with "Planets charted 15/15,
  Anomalies found 12/16, Discoveries 27, Contracts done 5/14,
  Credits earned 3,900 cr, Scans completed 15, Mission time
  17:20", log "System Master — +1100 credits", no ghost labels.

### README — verified by enumeration against data.js / config.js
- Lines 1–3: three badges (short-form reward, rank and reward with
  the full /dengjunqian2/space-exploration-game/ path). Line 12: real
  Markdown bounty link
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
- Counts match data: 15 planets (all 15 names listed, Nereid
  included), 4 stations, 16 anomalies, 14 contracts, 8 upgrades,
  7 resources, 3 belts, 150 asteroids.

### Fresh-dir run — exit 0
- Copied the whole dir to a clean dir; `mkdir -p out &&
  MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0, dossier.json
  551,350 B sha256
  `a1d886530eae3fcc82ef00809d1e6a626346bc50608d079c66aaba7498909ccb`
  (v6: 543,580 B). Deterministic: two runs byte-identical.

## Exposures
- **Hard-mode 180 s margin is 17 s** (v6: 29 s; standard is
  44–75 s). It finishes, but any future content that slows the
  survey must re-check hard mode first.
- **Danger shot: Cinder's disc is cut by the HUD at the top edge.**
  New in v7 (the re-framed parking spot puts Cinder at the frame
  edge). Cosmetic only — the label is correctly hidden — but the
  next staging pass could nudge the frame.
- **A Nereid scan also scoops nothing extra** — unlike Wisp, it
  sits far from Zephyr, so no helium inflates the scan; but the
  ship parks 250 from Tethys, inside scan range, so holding Space
  after Nereid completes starts a Tethys scan (expected behaviour,
  same as any two nearby worlds).
- **A Wisp scan always scoops helium too** (the moon is inside
  Zephyr's scoop range): a player scanning it with a nearly-full
  hold loses the ice samples to the cap — genuine game behaviour,
  documented in the play-test.
- **The clip rule hides labels at ≥50% off-screen only.** A label
  ~25% off-screen still draws truncated; per-label clipping was
  skipped as optional.
- **Belt 1 vs Thalassa/Pyre.** Belt 1 at 900 puts Thalassa (880)
  inside the band and Pyre (960) at its edge (carried over from v3,
  unchanged). World-space rock/planet overlaps remain; only the
  danger staging keeps them out of frame.

## v8 candidate
1. **Hard-mode margin (17 s) is the thing to defend.** If v8 adds
   content that slows the survey, re-run the hard soak first; tune
   flare dps 8→7 or thrust fuel 2.0→1.8 only if a soak shows it
   cannot finish.
2. Danger-shot staging: nudge the frame so Cinder's disc is not cut
   by the HUD (the only remaining cosmetic defect in the set).
3. A 16th world, if wanted, must be another moon — orbit 2200 is
   the in-world maximum (Nocturne has no moon yet); a star-orbit
   world past 2200 would drift out of the world.
4. Optional: per-label clipping instead of the 50% threshold.
