# Verification record — Starfall Frontier v1

A complete, original space exploration game for
best-space-exploration-game-20261204-1200 ($175 pool, 50 places,
1st $35; deadline Dec 7 20:00 Beijing). Pilot a survey ship across
the Vela Reach: 9 planets, 3 stations, 12 anomaly sites, 118
asteroids in 3 belts, solar flares, 8 contracts, 6 upgrades in 3
levels, 5 resources, and an exploration log that records every
discovery with its lore. Win: chart all 9 planets, find the
Starfall Relic, dock at Meridian Gate.

## Build

- Written in this session from the kit's starter layout (no game code
  copied from any earlier entry): game/src/config.js, random.js,
  input.js, audio.js, data.js, world.js, main.js, render.js,
  shots.js; game/index.html; main.ts; serve.ts; shots.json.
- vendor/makefun-game.ts copied from the kit unchanged
  (sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129).
- LICENSE is the kit starter's MIT licence.
- `makefun record` was tried FIRST, before any code was written:
  it refuses without an API key — no `~/.makefun/` credentials and
  no `$MAKEFUN_API_KEY` exist in this environment, and no login was
  attempted. The entry stays unrecorded until the parent bundles
  this session.

## Real bugs found and fixed by the play-test

- Outer orbits (Halo 2480, relic 2900) lay outside the 6400x4400
  world, so the relic could never be reached (ship clamped at
  y=80, relic at y=-580). All orbits rescaled to fit (max 2060)
  with the three belts sitting in the gaps between planet orbits.
- The ship spawned inside asteroid belt 1 (Meridian Gate's orbit put
  the spawn 743 units from the star, inside the 710-830 belt), so
  thrust tests showed the ship knocked backwards by repeated hits.
  Belts moved into the orbit gaps; the spawn is now clear.
- Anomalies that sat inside belts were knocked out of scan range
  mid-scan; all twelve now sit in gaps between belts.
- The 180 s soak died at 120 s (hull 3, 6/9 charted): scan
  stand-off points sat inside belts, so the ship took repeated
  hits while scanning. Asteroid damage 7 -> 4, invulnerability
  1.0 s -> 1.5 s; the soak driver now also docks for repairs when
  hull < 45. The re-run passes (below).

## Play-test (Playwright, real browser, 33/33)

- Title, ENTER launch, thrust (speed 183, moved 129), boost (max
  424, fuel 98.3 -> 80.1), click sets autopilot / manual thrust
  cancels it, scan charts Auralis (credits 120 -> 280, cargo ice 6,
  log 3 -> 7, First Light contract completes), scan finds the
  Monolith anomaly, gas scooping adds helium-3 (0.2 -> 7.7),
  asteroid strike dents the hull (93 -> 86), solar flare warning
  then active, E docks at Meridian Gate, refuel fills the tank
  (79.5 -> 99.5), E undocks, C/L/H overlays open and close,
  P pauses and resumes, relic found and survey ready, docking at
  home files the victory (scans 9, discoveries 11), R restarts with
  a clean state (charted 0). No console/page errors, no failed or
  external requests. Play runs at ~42 fps in headless Chromium.

## Soaks (live auto-play, no errors)

- 60 s: 3/9 charted, 600 credits, 0 errors. PASS.
- 180 s: 9/9 charted, 2,759 credits, log full (60 entries), 0
  errors; the driver docked twice for fuel and repairs (hull back
  to 100 at 165 s) and was en route to the relic when time ran
  out. PASS. The full victory path (relic + home docking) is
  covered by the play-test above.

## Screenshots (inspected by eye)

- 1-cover.jpg (68,528 B): mid-flight toward Halo, the ringed
  world; HUD 600 cr, Cargo 34/60, Planets 3/9, Contracts 2/8,
  fuel/hull bars; log panel with discoveries; minimap; an anomaly
  and asteroids in view.
- 2-survey.jpg (84,029 B): scanning Thalassa, scan ring 62%,
  dashed line to the ship, "Scanning Thalassa… keep holding
  SPACE" banner, log and minimap.
- 3-danger.jpg (78,313 B): inside a dense asteroid field with the
  sun flaring, red edge glow, "SOLAR FLARE INCOMING" banner, fuel
  18 / hull 24 in red, warning log entries.
- 4-victory.jpg (77,019 B): "GRAND SURVEY FILED", 9/9 planets,
  8/12 anomalies, 17 discoveries, 4/8 contracts, 2,450 credits
  earned, mission time 12:22.
- All four 1280x800 JPEG, each under 256 KiB. All four staged
  through ?shot=NAME&seed=7 and deterministic.

## Dossier

- The hand-in program run twice writes byte-identical dossier
  output: sha256 6af6535c22150b5b5a2701a3ad79852b9d23ed4a9ff0bb519c8a33dd616e06e1,
  506,864 bytes, text 93,182 bytes (cap 163,840), 4 screenshots.
- File inventory: 53 files in the repo snapshot, 2,299,955 bytes
  (per the kit check); far below the kit caps (993 game files /
  50 MB, 64 MiB /output).

## Kit check (official, from the unpacked kit)

- `node cli/makefun.mjs check --kit . --repo <repo> --worktree`:
  4 passed, 1 failed, 15 skipped, 5 checked at submission.
- Passed: competition_open (open Dec 4 12:00 UTC to Dec 7 12:00
  UTC), snapshot (53 files, within caps), license_osi (MIT),
  entrypoint (main.ts, node22).
- Failed, expected at this stage: transcripts_present — no
  transcripts were uploaded (bundling is the parent's step, after
  this session; the check notes authorship 0/5987 lines only
  because no session was parsed).
- At submission (all need the repo + signing, not this build):
  repo_public, repo_owner, repo_created_after_open,
  commit_in_repo, duplicate_snapshot.
- No execution-risk notice tripped during this build; no git
  commands were run in the repo directory.

## Not done by this build (per the task)

- No GitHub repo created, no push, no submission, no signing, no
  transcript bundle. The repo directory has no git history yet.
- Still needed from the user side: create the public GitHub repo
  (after Dec 4 20:00 Beijing — already past, so any new repo
  qualifies), push this tree, bundle this session's transcripts,
  run the kit check with --transcripts, and sign on the phone
  before Dec 7 20:00 Beijing.
