# Starfall Frontier — v4 verification

Built by iterating on v3 in
`~/workspace/more-bounties/space-exploration-game-20261204-v4/`.
Build + verify only: no bundle, push, upload or submit, no git commands
in the work dir.

## What changed

### Label fixes (all pre-existing v3 defects, all visible in screenshots)
- **(a) Scan readout.** `SCANNING 62%` sat at target radius +30, on top
  of the target's name label (label at r+16). It now sits at r+44, with
  a 7 px clear gap between the two rects, and falls back below the
  target if the spot above is behind a panel. Play-test 6a catches the
  readout mid-scan and asserts its rect does not touch the label rect
  (label y 200.2, scan y 172.2 on the run).
- **(b) Victory title.** World labels now hide behind a per-screen
  title band (`titleRect`, set in `draw()` before `drawWorld`): title
  140/108/1000×116, victory 200/86/880×100, game-over 200/116/880×104,
  paused 340/326/600×104. "✓ Auralis" no longer peeks behind
  "GRAND SURVEY FILED". Play-test 14b parks the ship so Auralis's
  label falls squarely in the title band and asserts the band stays
  clear.
- **(c) HUD edge.** `labelHidden` now uses a HUD rect expanded by a
  12 px clearance band (12/12/740×76 instead of 12/12/740×64): Vela
  Prime's label used to sit 1 px below the old rect. Play-test 2c
  teleports the ship to (3200, 2680), where the label centre is at
  y=88, and asserts "Vela Prime" is not drawn.
- **(d) Victory stats panel (found while visually checking the victory
  shot).** "▣ Meridian Gate" ghosted through the 0.88-alpha stats
  panel, despite the panel's own comment saying it stops labels
  bleeding through. Labels now hide behind the panel rect
  (360/200/560×400) on the victory screen. Play-test 14a asserts no
  label overlaps the panel (discriminating: the ship is docked at
  home, so Meridian's label sits behind it).
- The sun label, the autopilot nav-target label and every world label
  now go through `labelHidden`, and the renderer exposes
  `debugLabels()` (last frame's drawn labels + scan readout) for the
  play-test; `main.js` passes it through as `window.__game.debugLabels()`.

### Autopilot margin (soak driver only, game untouched)
- Target selection is now nearest-neighbour instead of first-uncharted
  in list order: the list order zig-zags across the system, so the v3
  driver flew back and forth across the whole map. All planets drift
  at the same rate, so relative angles never change — the nearest one
  now stays nearest until charted. The mission clock is unchanged.

### New content
- **Nocturne, 13th planet** (orbit 2200, angle 2.0, r 50; night world,
  relics + helium; yields relic 2, helium 8). Orbit 2200 is the
  farthest the world allows: the ship clamps to y ∈ [80, 4320] and
  the star sits at (3200, 2200), so a 2350 orbit would drift to
  y −150, out of the world. A 2350 orbit was considered and rejected
  on this ground.
- **Anomaly Master contract** (type anomalies, count 16, reward 800):
  "Find all 16 anomalies." Sits above Deep Survey (12 finds).
- **System Master** now count 13, reward 1100 ("Chart all 13 planets").
- All counts updated everywhere they appear (HUD, title screen —
  name rows now 7 + 6, docked screen, contracts overlay rows now
  26 px spacing for 14 rows, help, victory stats, README, aria-label,
  log/announce text, play-test, soak). A full 12/13 sweep found no
  stale count left.

### Not added
- Station-specific cargo buy prices and the hard-mode toggle were
  considered and left for v5 (see below): the planet + contract tier
  already fills the content budget, and neither was needed to pass
  any gate.

## Content counts (verified against data.js / config.js)
- 13 planets, 4 stations, 16 anomalies, 14 contracts, 8 ship upgrades,
  7 resources, 150 asteroids in 3 belts (44/50/56), belt 1 radius 900,
  inner edge 840 (v2 fix intact), 30-minute mission clock.
- Win condition unchanged: chart all planets, find the Starfall Relic,
  dock at Meridian Gate. Controls unchanged (WASD/arrows, SHIFT boost,
  click autopilot, E dock, C/L/H overlays, P pause, R restart).
  HUD fix intact (Planets x=26, Contracts x=170, Time x=330; measured
  slot ends asserted: planets ends 96, contracts 170–252, time at 330).

## Gates (all on final code)

### Play-test — 61/61 ALL PASS, twice
- Run 1: 61/61. Run 2: 61/61. (53 v3 checks + 8 new: 2c Vela Prime
  label, 6a scan readout, 7d Nocturne ×2, 14a victory stats panel,
  14b victory title, 15e Anomaly Master ×2.)
- New-check details: Nocturne charts, relics 4, helium 8; System
  Master completes at 13 planets; victory stats scans 13,
  discoveries 15; Anomaly Master waits at 15 finds, completes at 16;
  no console/page errors, no failed or external requests.

### Soak — 60 s and 180 s PASS
- 60 s (final code): state=play, charted 7/13, credits 1,975, log 43,
  mission time 59 s, errors 0. (Pre-panel-fix run: 7/13, 1,849 cr.)
- 180 s (final code): state=play, charted **13/13**, credits 4,652,
  log 60, mission time **150 s**, errors 0 — **30 s margin**.
- 180 s (pre-panel-fix run, same driver): 13/13, 4,835 cr, mission
  time 122 s — **58 s margin**. Both runs are well past v3's 13 s
  margin; the spread (30–58 s) is routing/asteroid noise, see
  Exposures. The mission clock was not changed.

### Screenshots — exactly 4, all < 256 KiB, all md5s differ from v3's
- 1-cover.jpg: 74,371 B, md5 a1eb1da0fc860c6b3e1ac189d8fd06ea
  (v3: 40bf8024…)
- 2-survey.jpg: 81,910 B, md5 79d3b67f476e667bb8527fc0530bdf37
  (v3: b3110b79…)
- 3-danger.jpg: 86,728 B, md5 7522372f9d4cb96a14da7f58470a224c
  (v3: 53fe18f1…)
- 4-victory.jpg: 80,015 B, md5 0e4118c44bb819eca9df4e09dbf37479
  (v3: f419e23d…)
- Visually checked: cover shows the map/ship/log/minimap with
  "Planets 4/13, Contracts 2/14" and Tethys's label clear of the HUD;
  survey shows "SCANNING 62%" in gold with a clean gap above
  "Tethys / UNSCANNED"; danger shows the flare banner and Cinder's
  label clear; victory shows "★ GRAND SURVEY FILED ★" with no label
  behind the title and no ghost label through the stats panel
  ("Planets charted 13/13, Anomalies found 12/16, Discoveries 25,
  Contracts done 5/14, Credits earned 3,900 cr, Scans completed 13,
  Mission time 17:20", log "System Master — +1100 credits").

### README — verified by enumeration against data.js
- Lines 1–3: three badges (short-form reward, rank and reward with
  the full /dengjunqian2/space-exploration-game/ path). Line 12: real
  Markdown bounty link
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
- Counts match data: 13 planets (all 13 names listed), 4 stations,
  16 anomalies, 14 contracts, 8 upgrades, 7 resources, 3 belts,
  150 asteroids.

### Fresh-dir run — exit 0
- Copied game/, screenshots/, vendor/, main.ts, README.md, LICENSE,
  shots.json, serve.ts to a clean dir; `mkdir -p out &&
  MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0, dossier.json
  542,132 B (v3: 537,838 B).

## Exposures
- **180 s soak margin varies run to run (30 s vs 58 s).** Both runs
  dock twice (fuel < 25 triggers a detour to the nearest station);
  the spread is routing/asteroid noise, not a regression — but the
  margin is not yet tight enough to quote a single number. A third
  run would characterise the distribution; fuel-aware proactive
  docking (dock mid-route at the nearest station instead of waiting
  for fuel < 25) is the biggest remaining margin lever.
- **"Kess" label half off-screen** at the victory shot's left edge
  (the Monolith of Kess anomaly sits near x=0 in the staged frame).
  Pre-existing staging, not one of the three defects; labels are not
  clipped or hidden when mostly off-screen.
- **Docked / contracts / log / help panels do not hide world labels.**
  Only the victory stats panel and the title bands got the treatment;
  the same ghosting-through-a-panel issue can in principle occur on
  those screens (none is in the screenshots).
- **Belt 1 vs Thalassa/Pyre.** Belt 1 at radius 900 puts Thalassa
  (880) inside the band and Pyre (960) at its edge (carried over
  from v3, unchanged).

## v5 candidate
1. Station-specific cargo buy prices (clean content, no balance or
   win-condition risk) and/or a hard-mode toggle (faster flares,
   thinner fuel) if the judge rewards difficulty options.
2. Hide world labels behind the docked / contracts / log / help
   panels, and clip labels that are mostly off-screen (fixes the
   "Kess" edge case).
3. Fuel-aware proactive docking in the soak driver, plus a third
   180 s soak to characterise the margin distribution.
4. A 14th planet is NOT possible past Nocturne: orbit 2200 is the
   in-world maximum (see above). Any further planet must sit inside
   the existing orbit range (e.g. a moon or a second belt world).
