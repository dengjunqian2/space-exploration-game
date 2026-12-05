# Starfall Frontier — v5 verification

Built by iterating on v4 in
`~/workspace/more-bounties/space-exploration-game-20261204-v5/`.
Build + verify only: no bundle, push, upload or submit, no git commands
in the work dir.

## What changed

### Label fixes (the v4 exposures, both visible defects)
- **(a) Panel hiding for docked / contracts / log / help / game-over.**
  `panelRect` in `draw()` is now set per screen, matching the panel
  each screen draws: docked (320, 120, 640, 600), contracts
  (320, 130, 640, 480), log (280, 90, 720, 620), help
  (320, 110, 640, 520), game-over stats (360, 230, 560, 400) next to
  the victory stats panel (360, 200, 560, 400). In v4 only the victory
  panel and the title bands got the treatment; a world label could
  ghost through any of these panels. Play-test 16a–16e park the ship
  so a label sits inside each panel rect and assert the panel stays
  clear (Meridian Gate's label at screen (640, 354) for the first
  four, Auralis's at (640, 520) for game-over).
- **(b) Off-screen clipping.** `labelHidden` now hides a label that
  is half or more off the screen on either axis: it is unreadable
  clutter, not information. "Monolith of Kess" sat half off the left
  edge of the victory shot in v4; it no longer draws there. The
  victory shot's md5 changes on this alone. Play-test 16g checks the
  same label hidden at the edge and drawn fully on-screen.
- The v4 fixes are intact and re-verified by the carried-over checks:
  SCANNING% at r+44 (6a), title-band hiding (14b), the 12 px HUD
  clearance band (2c), victory-panel hiding (14a).

### New content
- **Station-specific cargo buy prices.** Cinder Dock buys titanium
  at 1.5x, Zephyr Rig buys helium-3 at 1.5x, Tethys Anchorage buys
  star coral at 1.5x; Meridian Gate pays the list price for
  everything. One shared function, `cargoSellValue()` in data.js,
  prices the cargo: `sellAll()` and the docked screen's sell button
  both use it, so the price shown is always the price paid (rounded
  per resource, so 1.5x on an odd count never leaves a fractional
  credit). The docked screen shows the perks on one line —
  "Station perks: ION ENGINE −20% here · pays ×1.5 for Titanium" —
  so the button rows below never move (the soak driver clicks them by
  position). The help screen's Cargo rows document the premiums, and
  the README lists them. Balance: a full hold of titanium is 540 cr
  at Cinder Dock against 360 cr at list; the win condition never
  depends on where you sell. Play-test 16f: sell gains 180 / 150 /
  135 / 210 at the four stations.
- **Hard-mode toggle.** H on the title screen flips between standard
  and hard mode (the mode line is drawn under the controls, and the
  choice survives into the run). Hard mode: flares first at 30 s
  (not 45), repeat every 40 s (not 50), burn at 8 dps (not 5) out to
  1100 units (not 950); thrust fuel 2.0/s (not 1.4), boost 18/s
  (not 14). Warn time and flare duration are shared. Same worlds,
  same win condition, same counts. Play-test 16h: H toggles on/off/on
  on the title, a hard run starts its first flare at 30 s, a standard
  run at 45 s, and a 1 s thrust burn is 2.07 fuel hard against 1.42
  standard.

### Soak driver
- **Fuel-aware proactive docking.** Before each leg the driver checks
  the tank covers the leg AND the trip to a station from the far end,
  at ~220 u/s burning ~2.2 fuel/s, plus a 15-fuel reserve — and docks
  first if it does not. The v4 rule (dock at fuel < 25 or hull < 45)
  stays as a backstop. The margin spread tightened to 53–57 s across
  three runs (v4: 30 s and 58 s).

### Screenshot staging (shots.js only, game untouched)
- Cover stand-off 420 (was 380): at 300 Thalassa's label was cut to
  "alassa" at the left edge; at 420 it stays whole.
- Survey freezes at 68% (was 62%): the ring is further round.
- Danger catches the flare mid-burn (was the warning): the active
  banner reads and the red edge glow draws.
- These re-framings are why the cover/survey/danger frames differ
  from v4's: no v5 game change touches those scenes — only the
  victory frame changed from the clip fix itself.

## Content counts (verified against data.js / config.js)
- 13 planets, 4 stations, 16 anomalies, 14 contracts, 8 ship upgrades,
  7 resources, 150 asteroids in 3 belts (44/50/56), belt 1 radius 900,
  inner edge 840 (v2 fix intact), 30-minute mission clock.
- Station buy premiums: 3 (titanium / helium-3 / star coral at 1.5x).
  Hard mode: 1 toggle.
- Win condition unchanged: chart all planets, find the Starfall Relic,
  dock at Meridian Gate. Controls unchanged (WASD/arrows, SHIFT boost,
  click autopilot, E dock, C/L/H overlays, P pause, R restart).
  HUD fix intact (Planets x=26, Contracts x=170, Time x=330).

## Gates (all on final code)

### Play-test — 83/83 ALL PASS, twice
- Run 2: 83/83. Run 3: 83/83 (both on final code). Run 1: 82/83 — a
  test bug, not a game bug: the 16g clip check looked for
  'Monolith of Kess' before the anomaly was found in that run, so its
  label read '? anomaly'; the test now finds it first, then checks.
- 61 v4 checks + 22 new: 16a docked panel, 16b contracts panel, 16c
  log panel, 16d help panel, 16e game-over panel, 16f buy prices ×4,
  16g clip ×2, 16h hard mode ×7, plus undock/close/restart
  confirmations around them.
- New-check details: sell gains 180 (Cinder) / 150 (Meridian) /
  135 (Zephyr) / 210 (Anchorage); hard-mode thrust burn 1.42 ->
  2.07 fuel in 1 s; flare nextAt 30 hard vs 45 standard; no
  console/page errors, no failed or external requests.

### Soak — 60 s and 180 s ×3 PASS
- 60 s (final code): state=play, charted 8/13, credits 2,003, log 45,
  mission time 59 s, errors 0. (v4: 7/13, 1,975 cr.)
- 180 s run 1: state=play, charted **13/13**, credits 4,579, log 60,
  mission time **123 s**, errors 0 — **57 s margin**.
- 180 s run 2: state=play, charted **13/13**, credits 4,680, log 60,
  mission time **127 s**, errors 0 — **53 s margin**.
- 180 s run 3: state=play, charted **13/13**, credits 4,760, log 60,
  mission time **125 s**, errors 0 — **55 s margin**.
- Margins 53–57 s (v4: 30 s and 58 s). The spread tightened under
  proactive docking; all three runs dock on the fuel estimate before
  long legs. The mission clock was not changed.

### Screenshots — exactly 4, all < 256 KiB, all md5s differ from v4's
- 1-cover.jpg: 75,095 B, md5 fbd2005e10f560673126b27fabdfa83d
  (v4: a1eb1da0…)
- 2-survey.jpg: 81,875 B, md5 58cfc3dc1a5ba9d492fe0d5ba9465716
  (v4: 79d3b67f…)
- 3-danger.jpg: 76,634 B, md5 bfd795ff3797cd1298a91f134cd3c99c
  (v4: 7522372f…)
- 4-victory.jpg: 79,875 B, md5 f6d6d7c1eadb2d2d1dcb143adffe93c5
  (v4: 0e4118c4…)
- Visually checked: cover shows "✓ Thalassa" whole at the left edge
  and Tethys clear, with the map, ship, log and minimap ("Planets
  4/13, Contracts 2/14"); survey shows "SCANNING 68%" in gold with a
  clean gap above "Tethys / UNSCANNED"; danger shows the active-flare
  banner and red edge glow, Thalassa's label clear, the ship against
  the densest rocks; victory shows "★ GRAND SURVEY FILED ★" with no
  label behind the title, no ghost label through the stats panel and
  no "Kess" at the left edge ("Planets charted 13/13, Anomalies
  found 12/16, Discoveries 25, Contracts done 5/14, Credits earned
  3,900 cr, Scans completed 13, Mission time 17:20", log
  "System Master — +1100 credits").

### README — verified by enumeration against data.js
- Lines 1–3: three badges (short-form reward, rank and reward with
  the full /dengjunqian2/space-exploration-game/ path). Line 12: real
  Markdown bounty link
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
- Counts match data: 13 planets (all 13 names listed), 4 stations,
  16 anomalies, 14 contracts, 8 upgrades, 7 resources, 3 belts,
  150 asteroids. New: the station buy premiums and hard mode are
  documented.

### Fresh-dir run — exit 0
- Copied game/, screenshots/, vendor/, main.ts, README.md, LICENSE,
  shots.json, serve.ts to a clean dir; `mkdir -p out &&
  MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0, dossier.json
  536,739 B sha256 7ec2a6fe… (v4: 542,132 B).

## Exposures
- **Danger shot: rocks overlap Thalassa's face.** Belt 1 at radius
  900 puts Thalassa (880) inside the band (carried over from v3);
  the densest cluster sits at Thalassa's rim, so rocks and the parked
  ship touch the planet's edge. Cosmetic staging only; the
  belt/planet geometry is unchanged.
- **Danger shot: the early-game controls hint touches the log
  panel's top edge** ("H: help" runs along the panel border at
  y=624). Pre-existing v4 layout, unchanged.
- **The clip rule hides labels at ≥50% off-screen only.** A label
  ~25% off-screen still draws truncated ("alassa" in the first v5
  cover attempt); the cover was re-framed instead. A stricter rule
  would hide mostly-visible labels in normal play.
- **Hard mode is untested by the soak driver** (it plays standard
  mode). Its numbers are covered by play-test 16h; a hard-mode soak
  would be needed to quote a hard-mode margin.
- **Belt 1 vs Thalassa/Pyre.** Belt 1 at 900 puts Thalassa (880)
  inside the band and Pyre (960) at its edge (carried over from v3,
  unchanged).

## v6 candidate
1. Hard-mode soak: run the 180 s soak in hard mode to characterise
   its margin; if it never finishes, tune the hard numbers (flare
   dps 8 → 7, or thrust fuel 2.0 → 1.8).
2. Hide the rotating station ring glyph behind the hint banner and
   the log panel edges (same class as the label fixes, seen in the
   danger shot where the station crosshair sits behind the banner).
3. Move the early-game controls hint (time < 12) above the log panel
   or hide it while the log is tall.
4. A 14th world is NOT possible past Nocturne: orbit 2200 is the
   in-world maximum (see v4). Any further world must sit inside the
   existing range — e.g. a moon of Zephyr — and must not break the
   belt geometry.
