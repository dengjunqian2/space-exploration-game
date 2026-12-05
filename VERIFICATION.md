# Starfall Frontier — v10 verification

**Version:** v10 (base: v9, copied to
`space-exploration-game-20261204-v10`)
**Bounty:** best-space-exploration-game-20261204-1200 ($175 pool, 50 places,
1st $35; deadline 2026-12-07 20:00 Beijing)
**Date verified:** 2026-12-05

## What changed (v9 → v10)

Polish, not content — no 18th world fits (every host has a moon,
Zephyr has two; orbit 2200 is the in-world max).

1. **Scan-pause on rock knock — SHIPPED** (priority 2, decided with
   evidence): when a scan is knocked out of range while SPACE is
   held, the scan now PAUSES (holds its progress) instead of
   resetting, and resumes the moment the same body is back in range.
   Releasing SPACE (or docking) still clears the scan; drifting into
   range of a different body starts a fresh scan on it (old progress
   lost, as before). Changes:
   - `game/src/world.js` — new `scanTargetInRange(scan)` (same range
     test as `nearestScannable`: planet surface distance <
     `scanRange()`, anomaly centre distance < `SHIP.anomalyRange`;
     charted/found bodies are out of range by definition) +
     `advanceScan(scan, dt)` (quarter ticks + finish at 100%) + the
     scan block rewritten: paused target in range → resume it
     (resume checks the paused target's range FIRST, before
     `nearestScannable` — player intent preserved); another body
     nearest → fresh scan on it, progress 0; nothing in range →
     `scan.paused = true`, progress held.
   - `game/src/render.js` — readout text/colour (dim when paused:
     `SCAN PAUSED xx%`) + `hintFor` paused branch ("Scan of X paused
     — drift back into range to resume") + help text extended with
     two lines (knock-out pause + release clears).
   - `game/src/main.js` — `audio.setScan(!!scanning &&
     !scanning.paused)` (scan hum silenced while paused).
   - `README.md` — scan bullet extended with the pause behaviour.
   - `devtools/shots.js` — `scanUntilDone` + survey-loop comments
     updated to pause semantics (scanUntilDone now waits out its 12 s
     window instead of returning false early; survey staging
     unaffected — the parked ship holds still, so the pause never
     fires mid-shot).
   - `devtools/playtest.cjs` — `scanTargetWithRetry` comment updated
     (a knock now pauses, but the parked ship never drifts back on
     its own, so the attempt still stalls; the wrong-world case
     still applies) + new check **6c** (4 new checks, 99 → 103
     total): Cinder scanned right after section 6 (not a 7b–7h world;
     charted count rises by one — later checks watch their own
     targets, and the R restart in section 15 wipes the count).
2. **Per-label clipping SKIPPED again** (priority 3, optional): all 4
   v9 screenshots eyeballed, no truncated-label defect observed; the
   ≥50% rule works. Not attempted.
3. **Survey shot restaged to show the pause** (see Screenshots):
   the survey shot now freezes on a paused Cinder scan
   (`SCAN PAUSED 50%` + the resume hint) instead of a mid-scan
   Tethys frame. First attempt staged it on Tethys and FAILED: the
   scan target was Nereid (the moon drifts into the stand-off
   point, as in v7/v8/v9), and the knock, measured radially from
   Tethys, left Nereid in range — the scan never paused and Tethys
   slid off-frame. Restaged on moonless Cinder with the knock
   measured from the ACTUAL scan target (`ship.scanning.target`) by
   the minimum that clears its range (planet: surface distance past
   250; anomaly: centre distance past 170).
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
  path lines 2–3); real Markdown bounty link on line 12:
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
  Counts verified: 17 planets, 4 stations, 16 anomalies, 14 contracts,
  8 upgrades, 7 resources, 150 asteroids.

## Play-test (devtools/playtest.cjs, seed 7)

- **103/103 ALL PASS ×2 clean runs on final code** (99 v9 + 4 new).
  No failures in either run.
- New checks (6c, Cinder, right after section 6): (1) scan pauses
  out of range and holds progress — paused=true, progress 0.36 ->
  0.37 (the 0.01 creep is the frames between reading progress and
  the teleport landing; the 600 ms hold after the teleport added
  nothing), target Cinder, nearScan()=null; (2) paused scan resumes
  from held progress (teleport back to Cinder's re-read parking spot,
  still holding SPACE; paused=false, progress > before + 0.1);
  (3) releasing SPACE clears a paused scan (knock out a second time,
  release SPACE, scanning=null); (4) fresh scan after release charts
  Cinder.
- One real test bug found and fixed during the build (game right):
  6c-2 used `waitFor(page, fn)` with a callback closing over the
  Node-side `progressBefore` — but `waitFor` runs its function via
  `page.evaluate`, in the browser, where the variable does not exist
  (`ReferenceError: progressBefore is not defined`, first run
  crashed at 6c-2 after 6c-1 passed). Fixed by polling through `g()`
  with the value passed as an argument. The two clean runs after the
  fix passed 103/103; the survey restage (shots.js only) was followed
  by two more clean 103/103 runs on the final code.
- The 6c teleport target (400, 400) is ~3,300 from Vela Prime,
  outside every orbit (max 2200) and every belt, so nothing is in
  scan range there.

## Soaks (devtools/soak.cjs, sequential — never concurrent with the play-test)

Two full sets were run: one after the scan-pause change, one after
the survey restage. The only delta between them is shots.js staging,
which no soak invokes (`stageShot` runs only on `?shot=`), so both
sets stand; the final-code set is reported first.

- **Hard 180 s (run FIRST, final code): PASS** — state=play,
  charted 17/17, credits 5,308, log 60, mission time 151 s, errors 0.
  **Margin 29 s** (pre-restage set: 141 s, margin 39 s; v9: 32 s;
  v8: 42 s; v7: 17 s — large run-to-run variance, no trend).
  **No tuning needed**: flare dps stays 8, thrust fuel stays 2.0.
- **Standard 180 s ×3 (final code): ALL PASS, 17/17 each** — run 1:
  5,066 cr, mission time 127 s (margin 53 s); run 2: 4,945 cr,
  115 s (margin 65 s); run 3: 5,227 cr, 137 s (margin 43 s). Errors
  0 in all three. (Pre-restage set: 4,993 cr / 112 s, 5,418 cr /
  135 s, 5,384 cr / 157 s — the 157 s run is the slowest standard
  run yet, margin 23 s, still a pass.)
- **Standard 60 s (final code): PASS** — 8/17, 1,966 cr, mission
  time 59 s, errors 0. (Pre-restage set: 8/17, 2,071 cr.)

## Screenshots (devtools/shots.cjs, seed 7)

Exactly 4, all < 256 KiB, all visually checked. Only the survey shot
changed: the other three scenes contain nothing v10 changed (the
help-panel lines and the paused readout appear in no staged scene),
so their fresh renders are byte-identical to v9's — verified by
mtime (regenerated 2026-12-05 ~18:52–18:54 CST) as well as md5.

| file | size | md5 | notes |
|---|---|---|---|
| 1-cover.jpg | 77,782 B | a1e049426d30a613d9a7cb614aaaf76f | Byte-identical to v9 (fresh render). Planets 4/17, Contracts 2/14; Tethys + Nereid whole; "✓ Thalassa" readable at the left edge (disc half off-frame, v9 framing, unchanged) |
| 2-survey.jpg | 98,682 B | d329713bdaee0e62cd9114447cf3aa8d | NEW: paused Cinder scan — "SCAN PAUSED 50%" (dim) above Cinder, frozen ring at 50%, dashed tether to the ship, hint banner "Scan of Cinder paused — drift back into range to resume"; Cinder disc whole, Auralis whole at the right edge, Cinder Dock + Meridian Gate glyphs visible, Vela Prime top-right; Planets 1/17, 280 cr. Nit: the hint banner overlaps the lower edge of the "Vela Prime" label — text stays readable; the banner is transient (shows only while paused) |
| 3-danger.jpg | 79,374 B | 0f071b8ac8f34cf588bbc3baf18de800 | Byte-identical to v9 (fresh render). Cinder disc + "Cinder" / "UNSCANNED" fully clear of the flare banner; no hub arc (hiding rule); flare banner + red edge glow; belt cluster; "? anomaly" labels whole |
| 4-victory.jpg | 79,789 B | 71f3af8f53e2a677dda403590d6804c1 | Byte-identical to v9 (fresh render). GRAND SURVEY FILED; Planets 17/17, Anomalies 12/16, Discoveries 29, Scans 17, Contracts 5/14, 3,900 cr; "Comet Asha" label complete; no ghost labels |

## Fresh-dir run (dossier determinism)

- Copy of the 24 repo files to a clean dir, `MAKEFUN_OUTPUT_DIR=out
  node main.ts`, exit 0.
- dossier.json: 584,865 B, sha256
  `3324a202c74a7a9b91a51e06b42a59c201b21bf55731ab9d89dc0428a0bde82d`.
- Determinism: two runs byte-identical (sha256 matches). (v9:
  559,482 B — the growth is the scan-pause code, the new 6c checks
  and the restaged survey.)

## Exposures

- Hard-mode margin is the tightest number (v10 final-code run:
  29 s; pre-restage run: 39 s; v9: 32 s; v8: 42 s; v7: 17 s —
  large run-to-run variance, re-check after any further content
  change; tune flare dps 8→7 or thrust fuel 2.0→1.8 only if a soak
  shows it cannot finish).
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
- Survey shot nit: the paused-hint banner overlaps the lower edge of
  the "Vela Prime" label (readable, transient — shows only while a
  scan is paused).
- **Carried doc correction (v9 VERIFICATION.md was wrong, code is
  right):** v9's VERIFICATION.md says Mistral `moonAngle: 0.5`,
  `moonRate: 0.014`, colours `['#1e2e2a', '#4d8077', '#a3d8c2']`.
  `game/src/data.js` actually has `moonAngle: 4.0`,
  `moonRate: 0.015`, colours `['#8fa8a0', '#5a7a72', '#d8e8e0']`
  (moonOrbit 230, r 26, yields xeno 6 + ice 6 — those were right).
  Gameplay-irrelevant (orbital phase/rate + palette); v10 changes
  nothing here, this records the true values.

## v11 candidate

- Polish, not content — no 18th world fits (same geometry as v10).
- Defend the hard-mode margin first (re-run hard 180 s after any
  change).
- Per-label clipping only if a truncated-label defect is actually
  observed (none in v9/v10).
- Possible small polish: the survey shot's paused-hint banner vs the
  Vela Prime label overlap (move the banner or the label's hide
  check); any other HUD/log legibility nits found while eyeballing
  the shots.
