# Starfall Frontier v2 — Verification

v2 builds on v1 (9 planets, 3 stations, 12 anomalies, 118 asteroids,
8 contracts, 6 upgrades, 5 resources). Every count below was read off
`game/src/data.js` and `game/src/config.js`, not copied from v1's notes.

## What changed

Content added:

- **Planets 9 → 11.** Pyre (orbit 960, molten; yields titanium 10,
  platinum 6) and Tethys (orbit 1330, deep-ocean; yields ice 12,
  star coral 8). Full list: Auralis, Cinder, Thalassa, Pyre, Kestrel,
  Boreas, Tethys, Zephyr, Verdant, Obsidian, Halo.
- **Stations 3 → 4.** Tethys Anchorage (orbit 1280) joins Meridian
  Gate (home, 550), Cinder Dock (760) and Zephyr Rig (1360).
- **Anomalies 12 → 16.** Whispering Comet (950), The Long Silence
  (1040), Garden of Glass (1700), The Drowned Choir (2000). Full
  list: SS Wayfarer, Monolith of Kess, Comet Asha, Whispering Comet,
  Black Box Beacon, The Long Silence, Frozen Signal, Crystal Field,
  Ancient Relay, Ghost Freighter, Garden of Glass, Void Bloom, Solar
  Archive, Echo Probe, The Drowned Choir, Starfall Relic.
- **Asteroids 118 → 150 in 3 belts** (44 / 50 / 56).
- **Contracts 8 → 12.** Journeyman (chart 5, 300 cr), Anomaly Hunter
  (find 8 anomalies, 400 cr — a new contract type, `anomalies`),
  Xenobio Haul (deliver 20 xeno, 350 cr), Platinum Run (deliver 12
  platinum, 400 cr). System Master now needs 11 planets, reward
  800 → 900 cr. The Starfall Relic contract is type `find` and is
  completed only when the relic itself is found — it never counts
  toward Anomaly Hunter.
- **Upgrades 6 → 8 (3 levels each).** Tractor Beam: +60 scan range
  per level, costs 130/260/450. Afterburner: boost fuel burn ×0.6
  per level, costs 140/280/480.
- **Resources 5 → 7.** Platinum (15 cr) and Star Coral (14 cr).

Balances changed: scan range 250 → 310 at Tractor Beam level 1
(verified: Zephyr is out of range at 280 units without it, in range
with it); boost burn 14.3/s → 8.6/s at Afterburner level 1 (×0.60
exactly as designed); win condition unchanged (chart 11 planets,
find the relic, dock at Meridian Gate); controls unchanged.

Bugs fixed:

- **Belt 1 swept the spawn corridor and the Monolith (v1 geometry,
  exposed by v2's denser belt).** The belts sit in the gaps between
  planet orbits, but belt 1 (radius 770 ± 60) has its inner edge at
  710 — and the ship launches at ~654 from the star while the
  Monolith of Kess sits at orbit 700. With 44 rocks in belt 1 (v1:
  34), a rock sat 76 px ahead of the spawn: the first second of
  right thrust ended in a bounce (thrust check: speed 108, moved
  24 — fail), and a rock hit during the Monolith scan bounced the
  ship ~100 px, flipping its scan target to the Whispering Comet,
  then the Frozen Signal, then out of range of everything (8 s
  timeout). v1 had the same geometry but got lucky (its nearest
  rock was 178 px out; the bounce came at 0.9 s and the thrust
  check passed 130 px vs a 100 threshold — v1's own record says
  moved 129). Fix: belt 1 radius 770 → 900 (inner edge 840).
  Verified: thrust 260/177, Monolith scan completes. Meridian Gate
  (orbit 550) is now clear of the belt too.
- **README enumeration.** The first v2 draft of the README listed
  four planets (Brine, Quartz, Lumen, Umbra) and two stations
  (Harbinger Station, Wayfarer Rest) that do not exist in the game.
  Caught by reading `data.js`; corrected to the true lists above
  before verification. The v1 README's planet list was correct all
  along.

## Gates (all on final code)

- **Play-test 44/44, three runs** (`devtools/playtest.cjs`,
  Playwright, real browser, no console/page errors, no failed or
  external requests). 33 v1 checks + 11 new: Pyre scan charts it
  and yields platinum 6; Tethys Anchorage docks/undocks; Tractor
  Beam installs and reaches Zephyr at 280 units (null without it);
  Afterburner installs and cuts boost burn 14.3 → 8.6; Anomaly
  Hunter completes at 8 finds while the relic contract waits;
  victory stats tightened to scans ≥ 11 and discoveries ≥ 12
  (measured 11 and 13). Run 1: thrust speed 260, moved 177; boost
  max 519, fuel 98.3 → 79.3. Run 3: thrust 265/186, boost max 524,
  fuel 98.3 → 78.9. All three runs 44/44. Play runs at ~31 fps in
  headless Chromium (v1: ~42 fps — more asteroids and planets to
  draw; one measurement).
- **Soak PASS, 60 s:** state=play, charted 3/11, credits 600,
  log 16, mission time 60 s, errors 0.
- **Soak PASS, 180 s:** state=play, charted 9/11, credits 2,409,
  log 60 (full), mission time 178 s, errors 0.
- **Screenshots: exactly 4 in `screenshots/`, all < 256 KiB, all
  md5s differ from v1's.** 1-cover.jpg 74,419 B, md5
  d7f65dbca71f8a5f71274ae2ad034b40 (v1 fd19932e…); 2-survey.jpg
  81,682 B, md5 3917d2ffbc09d0d3fad0ebcf6e91289e (v1 e69c34cb…);
  3-danger.jpg 87,452 B, md5 c71a5c98a5102b3bae746d2aec46932b (v1
  c8c850df…); 4-victory.jpg 79,367 B, md5
  8bedf73a440a0fbdd444a2e8fadb23a7 (v1 df8813bc…). Cover shows
  Tethys unscanned, Pyre charted, Pt 6 in cargo, Planets 4/11,
  Contracts 2/12. Survey shows Tethys mid-scan at 62% with the
  scan ring and the "Scanning Tethys..." banner. Danger shows the
  flare warning, Cinder, fuel 18 / hull 24. Victory shows 11/11
  planets, 11/16 anomalies, 22 discoveries, 5/12 contracts,
  3,200 cr, Pt 6 + Coral 5 in cargo, and the System Master /
  Journeyman / Full Survey payouts in the log. Re-running
  `shots.cjs` reproduced cover/danger/victory byte-identically
  (survey changed only by the staging tweak below).
- **Screenshot staging tweak:** the survey stand-off went from
  r+140 to r+100 so Tethys sits fully below the HUD bar instead of
  half-clipped behind it.
- **README:** the three make.fun badges (lines 1–3) and the real
  Markdown bounty link (line 12) are byte-identical to v1's; counts
  updated to the v2 numbers; planet/station/anomaly/contract/
  upgrade/resource enumerations verified against `data.js` and
  `config.js`.
- **Fresh-dir run: exit 0.** Clean copy with only the 24 repo
  files: `MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0 and writes
  `out/dossier.json` (530,851 B, sha256
  eb428b45021a42337bb57dba205b7b5b9d7aebc5dcdee9c75d38ca5bb5f83ed9;
  text 97,061 B, 4 images, 10 source files, 96,342 B). `serve.ts`
  from the fresh dir answers 200 on `/index.html` and
  `/src/data.js`.

Work dir: 24 files, 515,696 B, no `.git`, no scratch files.
Builder session: 17c3c52c-95d2-4da6-9e81-d6bb988d058a.

## Exposures

- The 180 s soak charts 9/11 (v1: 9/9) — the two farthest worlds
  (Pyre 960, Tethys 1330) take the autopilot longer to reach, and
  the autopilot never uses boost. The soak still passes its own
  criteria (0 errors, no game over, log full).
- Belt 1 at 900 puts Thalassa (880) inside the belt band and Pyre
  (960) at its outer edge. Planets never collide with rocks, and
  the Pyre scan passed twice with the belt there, but a ship
  sitting near Thalassa or Pyre can take rock hits. Any belt-1
  placement that clears the spawn corridor swallows one of
  Thalassa / Pyre / Kestrel — the planets are spaced ~80 px apart
  there and a 120-wide belt cannot thread between them.
- HUD crowding (pre-existing v1, not fixed): "Contracts X/12Time
  HH:MM" runs together in the top bar, and world labels can sit
  behind the HUD bar and the minimap. Visible in the cover,
  danger and victory shots. The victory panel's stats also
  overlap world labels behind it.
- The play-test thrust check is timing-sensitive to frame rate
  (dt clamps at 0.05 s); on a heavily loaded machine the 1 s
  thrust window could yield less displacement. It passed 3/3 runs
  here with margin (177–186 px vs a 100 threshold).

## v3 candidate

- Fix the HUD crowding: give the mission clock its own slot and
  hide world labels behind the HUD and minimap panels (the
  single most visible rough edge in the screenshots).
- Soak autopilot: use boost on long transits so the 180 s soak
  finishes the full 11-planet survey.
- More content: a 12th planet in the far gap (e.g. orbit ~2150,
  beyond Halo), a "find 12 anomalies" contract tier, and
  station-specific upgrade discounts (Cinder Dock: engines,
  Zephyr Rig: scoops).
- A hard-mode toggle (denser belts, faster flares) for replay
  value; the engine already supports it via config.
