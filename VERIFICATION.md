# Starfall Frontier — v6 verification

Built by iterating on v5 in
`~/workspace/more-bounties/space-exploration-game-20261204-v5/`.
Build + verify only: no bundle, push, upload or submit, no git commands
in the work dir.

## What changed (from v5)

- **Wisp, a 14th world**: Zephyr's ice moon (`moonOf: 'zephyr'`,
  orbit 150, rate 0.02). Helium 8 + ice 4 per survey. Its ring
  circles Zephyr, not the star (`planetPosition` handles moons;
  `drawOrbitRings` skips moons for star rings and draws a moon ring
  around the host). System Master is now 14 planets / 1,100 cr.
  Every "thirteen worlds" string is now "fourteen" (title, HUD,
  help goal, drawStats, launch log, announce, aria-label, README,
  staged victory stats: scans 14, discoveries 26).
- **Station ring glyphs hide behind banners and panels**: the
  rotating ring + cross is the same class of defect as a label
  ghosting through a panel — in the v5 danger shot the station
  crosshair sat behind the flare banner. `glyphHidden(x, y, r)`
  checks the glyph rect against the HUD, minimap, log, title and
  per-screen panels, plus the hint and toast banners (which
  `labelHidden` does not know about). `draw()` computes `hintRect` /
  `toastRect` before the world is drawn, from the same hint text
  `drawHint()` paints, via a factored-out `hintFor(state, ui)`.
  The hub circle and the name label still draw — only the ring and
  cross hide. `debugLabels()` now also returns `glyphs`, `hint` and
  `logRect` for the play-test.
- **Controls hint clears the log panel**: it is anchored 16 px above
  the panel's top edge (`logRect.y - 16`, text spans y±6.5, so the
  gap is 9.5 px at any log height); with no log it keeps the old
  spot (`VIEW.height - 176`). The v5 defect was the hint running
  along the panel border once the log grew to six entries.
- **Hard-mode soak**: `soak.cjs` takes `--hard` — presses H on the
  title screen, verifies `hardMode()` is true, then plays the same
  survey with a harder fuel estimate (0.013/unit, not 0.01) and a
  higher boost threshold (fuel > 65, not > 50), because hard engines
  drink faster. A 180 s hard run must finish (14/14).

No change to the win condition, controls, belt 1 (radius 900,
inner edge 840), the v3 HUD columns, the v4 label fixes, or the v5
panel/hard-mode fixes.

## Content counts (enumerated from data.js / config.js)

- 14 planets, 4 stations, 16 anomalies, 14 contracts,
  8 upgrades in 3 levels each, 7 resources, 150 asteroids
  (belts 44 / 50 / 56).
- Planets: Auralis, Cinder, Thalassa, Pyre, Kestrel, Boreas,
  Tethys, Zephyr, Verdant, Obsidian, Halo, Vesper, Nocturne, Wisp.

## Gates (all on final code)

### Play-test — 89/89 ALL PASS, twice
- Run 3: 89/89. Run 4: 89/89 (both on final code). Runs 1–2 were
  84/89: all five failures were test bugs, not game bugs — the
  Wisp scan also scoops ~8 helium (the moon sits inside Zephyr's
  320-unit scoop range) and the hold filled, so Wisp's ice grant
  was capped to 0 (fixed: the test empties the hold first and
  asserts helium as a floor, ice exact); the Tractor Beam checks
  parked the ship on Wisp's side of Zephyr, so `nearScannable`
  returned the moon (fixed: park on the far side from Wisp); the
  open-space glyph check parked the ship 400 below the station,
  which puts the ring at screen y = 0, behind the HUD — the glyph
  was correctly hidden (fixed: park 100 below, ring at (640, 300)).
- 83 v5 checks + 6 new: Wisp scan (charted, helium 0 → 15.9,
  ice 0 → 4), ring hides behind the hint banner, ring hides
  behind the log panel, ring draws in open space (Meridian Gate
  at screen (638, 301)), controls hint clears the log panel by
  9.5 px (hint y 618, log top 634), System Master at 14 planets.
- No console/page errors, no failed or external requests.

### Soak — 60 s, 180 s ×3, and hard-mode 180 s PASS
- 60 s standard (final code): state=play, charted 9/14, credits
  2,183, log 48, mission time 59 s, errors 0. (v5: 8/13, 2,003 cr.)
- 180 s run 1: state=play, charted **14/14**, credits 4,751,
  log 60, mission time **113 s**, errors 0 — **67 s margin**.
- 180 s run 2: state=play, charted **14/14**, credits 4,891,
  log 60, mission time **113 s**, errors 0 — **67 s margin**.
- 180 s run 3: state=play, charted **14/14**, credits 4,973,
  log 60, mission time **110 s**, errors 0 — **70 s margin**.
- 180 s hard: state=play, charted **14/14**, credits 4,877,
  log 60, mission time **151 s**, errors 0 — **29 s margin**.
  Hard mode finishes: **no tuning** (flare dps stays 8, thrust
  fuel stays 2.0). The hard margin is the tightest number in the
  build and the one to watch if later versions slow the survey.
- Standard margins 67–70 s (v5: 53–57 s). The survey runs faster
  with the moon in, and the spread tightened further.

### Screenshots — exactly 4, all < 256 KiB, all md5s differ from v5's
- 1-cover.jpg: 75,179 B, md5 120fd1ecee76a5fbdb592b3f75e830ce
  (v5: fbd2005e…)
- 2-survey.jpg: 81,933 B, md5 5575003270179bd415ff6f48f57c71b2
  (v5: 58cfc3dc…)
- 3-danger.jpg: 76,702 B, md5 716548c61c1f5695ddd397767e1f8cf9
  (v5: bfd795ff…)
- 4-victory.jpg: 79,731 B, md5 101905bf080e50634e626b9af23eed79
  (v5: f6d6d7c1…)
- Visually checked: cover shows "Planets 4/14, Contracts 2/14"
  with Tethys clear, the ship, log and minimap; survey shows
  "SCANNING 68%" in gold with a clean gap above
  "Tethys / UNSCANNED"; danger shows the active-flare banner and
  red edge glow with no glyph behind the banner ("Launched from
  Meridian Gate. Chart the fourteen worlds of the Vela Reach.");
  victory shows "★ GRAND SURVEY FILED ★" with no label behind
  the title or through the stats panel ("Planets charted 14/14,
  Anomalies found 12/16, Discoveries 26, Contracts done 5/14,
  Credits earned 3,900 cr, Scans completed 14, Mission time
  17:20", log "System Master — +1100 credits").

### README — verified by enumeration against data.js / config.js
- Lines 1–3: three badges (short-form reward, rank and reward with
  the full /dengjunqian2/space-exploration-game/ path). Line 12: real
  Markdown bounty link
  `See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).`
- Counts match data: 14 planets (all 14 names listed, Wisp
  included), 4 stations, 16 anomalies, 14 contracts, 8 upgrades,
  7 resources, 3 belts, 150 asteroids.

### Fresh-dir run — exit 0
- Copied the whole dir to a clean dir; `mkdir -p out &&
  MAKEFUN_OUTPUT_DIR=out node main.ts` → exit 0, dossier.json
  543,580 B sha256
  `b0776d2bd8e686e75e5ea7db6f4cf836740678b22f47cd7603367e8d3806405a`
  (v5: 536,739 B). Deterministic: two runs byte-identical.

## Exposures
- **Danger shot: rocks overlap Thalassa's face.** Belt 1 at radius
  900 puts Thalassa (880) inside the band (carried over from v3);
  the densest cluster sits at Thalassa's rim. Cosmetic staging
  only; the belt/planet geometry is unchanged.
- **Hard-mode 180 s margin is 29 s** (standard is 67–70 s). It
  finishes comfortably, but any future content that slows the
  survey should re-check hard mode first.
- **A Wisp scan always scoops helium too** (the moon is inside
  Zephyr's scoop range): a player scanning it with a nearly-full
  hold loses the ice samples to the cap — genuine game behaviour,
  and the play-test now documents it.
- **The clip rule hides labels at ≥50% off-screen only.** A label
  ~25% off-screen still draws truncated; the cover was re-framed
  instead in v5. A stricter rule would hide mostly-visible labels
  in normal play.
- **Belt 1 vs Thalassa/Pyre.** Belt 1 at 900 puts Thalassa (880)
  inside the band and Pyre (960) at its edge (carried over from v3,
  unchanged).

## v7 candidate
1. Danger-shot staging: frame Thalassa clear of belt rocks (the
   last pre-existing visual defect in the set).
2. A 15th world inside the existing range — a second moon (Tethys
   or Nocturne have none yet); orbit 2200 remains the in-world
   maximum, do not add a world past it.
3. Re-run the hard-mode 180 s soak after any content that slows
   the survey; 29 s is the margin to defend.
4. Optional: clip labels per-label rather than at the 50%
   threshold, so a mostly-on-screen label never draws half-cut.
