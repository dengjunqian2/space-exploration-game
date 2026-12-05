# Starfall Frontier v3 — Verification

v3 builds on v2 (11 planets, 4 stations, 16 anomalies, 150 asteroids,
12 contracts, 8 upgrades, 7 resources). Every count below was read off
`game/src/data.js` and `game/src/config.js`, not copied from v2's notes.

## What changed

Content added:

- **Planets 11 → 12.** Vesper (orbit 2150, twilight world past the
  far edge; yields relic 2, ice 8). Full list: Auralis, Cinder,
  Thalassa, Pyre, Kestrel, Boreas, Tethys, Zephyr, Verdant, Obsidian,
  Halo, Vesper.
- **Contracts 12 → 13.** Deep Survey (find any 12 anomalies, 600 cr
  — a second `anomalies` tier above Anomaly Hunter's 8). System Master
  now needs 12 planets, reward 900 → 1,000 cr.
- **Station discounts.** Three stations cut one upgrade each by 20%:
  Cinder Dock cuts ION ENGINE (150 → 120), Zephyr Rig cuts SCOOP
  ARRAY, Tethys Anchorage cuts TRACTOR BEAM. Meridian Gate charges
  full price. The discount shows on the dock screen ("Station
  discount: ION ENGINE −20% here") and in the help overlay; the price
  is rounded up, so 150 × 0.8 = 120 exactly.

Bugs fixed:

- **HUD crowding (pre-existing v1/v2, the single most visible rough
  edge in the screenshots).** v1/v2 drew "Time HH:MM" at x=200 on the
  second HUD row, under the end of the "Planets X/11   Contracts Y/12"
  line, so the two ran together as "Contracts X/12Time HH:MM". The
  HUD is now three fixed columns on row 2 — Planets at x=26,
  Contracts at x=170, Time at x=330 — and the cargo line is truncated
  with "…" to fit before the FUEL label at x=530 instead of running
  under it. The renderer records every slot's measured end in
  `hudLayout()` and the play-test asserts the gaps (measured on the
  final build: planets ends 96, contracts 170–252, time at 330;
  cargo ends 344, FUEL at 530).
- **World labels behind panels.** Planet, station and anomaly labels
  are now skipped when their screen rect would sit behind the HUD bar,
  the minimap, or the log panel (measured with `ctx.measureText`, not
  guessed). The victory and game-over screens draw a solid panel
  behind the stats block, so world labels no longer bleed through the
  stats (v1/v2 left the stats on the dimmed world).
- **Soak autopilot (two driver bugs, both in `devtools/soak.cjs`,
  not the game).** (1) The driver never used boost on long transits;
  it now holds SHIFT when the target is over 500 units away and fuel
  is above 50 (never while braking, never once the ship is already
  fast). (2) The driver held only SPACE to scan, so a ship arriving
  at 300 u/s drifted out of scan range before the 2.6 s scan finished
  and had to re-approach — the first chart took 30–45 s. It now
  brakes while scanning (`scanKeys`). (3) The scan trigger was 130
  units of surface distance, barely inside the r+140 stand-off point,
  so the ship hovered just out of its own trigger; it is now 200
  (game scan range is 250), 150 for anomalies (range 170).
- **Stale counts.** Every "eleven"/"/11"/"12 contracts" string in the
  game, help, title, HUD, stats, README and devtools now says twelve
  / 12 / 13 (one stale aria-label in `game/index.html` was caught by
  grep). The contracts overlay rows tightened to 28 px so 13 rows fit
  (last row 548, close text 590); the help overlay rows tightened to
  38 px for its new 10th line; the title screen lists the 12 worlds
  six and six.

Balances changed: System Master 900 → 1,000 cr (12 planets);
Deep Survey 600 cr at 12 finds; win condition is now chart 12
planets, find the relic, dock at Meridian Gate; controls unchanged;
belt 1 stays at radius 900 (inner edge 840) — the v2 fix is untouched,
Thalassa (880) still sits inside the band and Pyre (960) at its edge.

## Gates (all on final code)

- **Play-test 53/53, two runs** (`devtools/playtest.cjs`,
  Playwright, real browser, no console/page errors, no failed or
  external requests). 44 v2 checks + 9 new: HUD clock has its own
  slot; HUD cargo ends before FUEL; Vesper charts and yields relics
  (2); System Master completes at 12 planets; victory stats 12 scans
  / 14 discoveries (12 charted + relic + Monolith, measured); Deep
  Survey completes at 12 finds; Cinder Dock sells the engine 20% off
  (credits 2,243 → 2,123 in run 1, 2,843 → 2,723 in run 2 — exactly
  120). Run 1 had one failure first: the Deep Survey check counted
  the Monolith found before the R restart, which the restart wipes —
  the test was wrong, the game was right; fixed the test to find the
  Monolith again after the restart, and both runs are 53/53 on the
  fixed test. Thrust 262, moved 186; boost max 488, fuel 98.3 → 78.9.
- **Soak PASS, 60 s:** state=play, charted 7/12 (v2: 3/11), credits
  1,920, log 34, mission time 59 s, errors 0.
- **Soak PASS, 180 s:** state=play, charted 12/12, credits 4,440,
  log 60 (full), mission time 167 s, errors 0. The first post-fix run
  reached 12/12 at 177 s; a confirmation run reached only 11/12
  (the old 130-unit scan trigger); after the trigger fix the run
  reaches 12/12 with 13 s of mission time to spare (3 charted by
  15 s, 7 by 60 s, 11 by 131 s). The soak's own criteria (0 errors,
  ≥1 charted, no game over) pass on every run.
- **Screenshots: exactly 4 in `screenshots/`, all < 256 KiB, all
  md5s differ from v2's.** 1-cover.jpg 74,285 B, md5
  40bf80246706556126533f7cf4fdabbd (v2 d7f65dbc…); 2-survey.jpg
  81,897 B, md5 b3110b7991ff50eb818161f638bda2f2 (v2 3917d2ff…);
  3-danger.jpg 86,676 B, md5 53fe18f1828958b75614262f6c0c374f
  (v2 c71a5c98…); 4-victory.jpg 80,652 B, md5
  f419e23d668881396999c0290397b3fc (v2 8bedf73a…). All four visually
  checked: the HUD shows three clean columns in every shot
  ("Planets 4/12   Contracts 2/13   Time 00:28" on the cover);
  cover shows Tethys unscanned, Pyre charted, Pt 6 in cargo; survey
  shows Tethys mid-scan at 62% with the scan ring; danger shows the
  flare warning, Cinder, fuel 18 / hull 24; victory shows 12/12
  planets, 12/16 anomalies, 24 discoveries, 5/13 contracts, 3,900 cr,
  Pt 6 + Coral 5, on the solid stats panel.
- **README:** the three make.fun badges (lines 1–3) and the real
  Markdown bounty link (line 12) are byte-identical to v2's; counts
  updated to the v3 numbers; all 12 planet names and all 4 station
  names verified present; the anomaly/contract lists name the
  highlights (as in v2) rather than all 16/13.
- **Fresh-dir run: exit 0.** Clean copy with only the 24 repo files:
  `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes
  `out/dossier.json` (537,838 B, sha256
  fa9d2cd8d90af5afc307cb532f55af8aed5b7c8a2e4ed59a999abc7963a73010;
  text 103,146 B, 4 images). `serve.ts` from the fresh dir answers
  200 on `/index.html` and `/src/data.js`.

Work dir: 24 files, no `.git`, no scratch files (the only scratch was
`/tmp/space-v3-fresh`, removed after the run).
Builder session: 1272fa2c-466a-4abf-97cd-90d82cfe0dfb.

## Exposures

- The 180 s soak finishes the survey with 13 s of mission time to
  spare on the final driver; a slower machine (headless Chromium
  under load) could eat that margin. The soak's own pass criteria
  do not require the full survey — only the 180 s charted count
  shows it.
- Belt 1 at 900 still puts Thalassa (880) inside the band and Pyre
  (960) at its outer edge (v2 exposure, unchanged). Planets never
  collide with rocks, and the Vesper scan passed in the play-test
  with the belt there, but a ship sitting near Thalassa or Pyre can
  take rock hits.
- The survey shot's "SCANNING 62%" text sits on top of the Tethys
  name label (pre-existing v2 staging, both readable). The victory
  shot's "✓ Auralis" label peeks out from behind the "GRAND SURVEY
  FILED" title (the ship parks at home, Auralis is nearby; the
  overlay titles are not panels, so the label-hiding does not apply
  to them). The sun's "Vela Prime" label can sit right at the HUD's
  bottom edge when the star is near the top of the frame.
- The play-test thrust check is timing-sensitive to frame rate (dt
  clamps at 0.05 s); on a heavily loaded machine the 1 s thrust
  window could yield less displacement. It passed 2/2 runs here with
  margin (186 px vs a 100 threshold).

## v4 candidate

- Hard-mode toggle (denser belts, faster flares) for replay value;
  the engine already supports it via config. The v3 brief skipped
  it as the one content item that did not fit cleanly.
- A 13th planet in the far gap past Vesper (orbit ~2350), and a
  "find 16 anomalies" contract tier to match.
- Station-specific cargo buy prices (Cinder Dock pays more for
  titanium, Zephyr Rig more for helium) to make the discounts a
  two-sided economy.
- Move the "SCANNING n%" text clear of the target's name label, and
  hide world labels behind the victory/game-over title text as well
  as the panels.
