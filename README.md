[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dengjunqian2/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dengjunqian2/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Starfall Frontier

A complete, original space exploration game. You pilot a survey ship
across the Vela Reach — seventeen planets, four stations, sixteen anomaly
sites, asteroid belts and solar flares — chart every world, find the
Starfall Relic, and file the Grand Survey at Meridian Gate.

See [the bounty page](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## How to play

- **Fly:** WASD or arrow keys thrust, SHIFT boosts (drinks fuel).
  Click anywhere on the map to set an autopilot destination.
- **Scan:** fly within range of a planet or anomaly and hold SPACE
  until the scan ring closes. A charted planet pays credits and cargo.
  If a rock knocks you out of range mid-scan, the scan pauses and
  resumes when you drift back in range — keep holding SPACE. Letting
  go of SPACE clears the scan.
- **Dock:** press E near a station to refuel, repair, sell cargo, buy
  upgrades and turn in contracts.
- **Hard mode:** press H on the title screen — solar flares come
  sooner and hit harder, and thrust drinks fuel faster. Press H again
  for standard mode.
- **Scoop:** fly slowly through Zephyr's upper clouds to scoop
  helium-3 for free.
- **Win:** chart all 17 planets, find the Starfall Relic, then dock at
  Meridian Gate to file the survey.

## What is in the system

- 17 planets, each with its own look, lore and survey yields: Auralis
  (home), Cinder (titanium), Thalassa (ocean), Pyre (molten,
  platinum), Kestrel (desert), Boreas (ice), Tethys (ocean, coral),
  Zephyr (gas giant, helium-3), Verdant (jungle), Obsidian (relics),
  Halo (ringed world), Vesper (twilight world, relics), Nocturne
  (night world, relics), Wisp (Zephyr's ice moon, helium), Nereid
  (Tethys's ice moon, star coral), Umbra (Nocturne's dark moon,
  relics and platinum) and Mistral (Zephyr's storm moon, xenobio).
- 4 stations: Meridian Gate (home), Cinder Dock, Zephyr Rig and
  Tethys Anchorage. Three stations discount one upgrade each by 20%:
  Cinder Dock cuts the ION ENGINE, Zephyr Rig cuts the SCOOP ARRAY,
  Tethys Anchorage cuts the TRACTOR BEAM. The same three stations pay
  1.5× for one cargo each: Cinder Dock buys titanium, Zephyr Rig buys
  helium-3, Tethys Anchorage buys star coral.
- 16 anomaly sites, including the derelict "SS Wayfarer", the Monolith
  of Kess, Comet Asha, the Whispering Comet, the Garden of Glass, the
  Drowned Choir and the Starfall Relic itself.
- 14 contracts that pay for charting, deliveries, anomaly hunting and
  the relic find.
- 8 ship upgrades in 3 levels each: Ion Engine, Deep Scanner, Cargo
  Hold, Deflector Shield, Fuel Tank, Scoop Array, Tractor Beam and
  Afterburner.
- 7 resources to survey, carry and sell: Titanium, Helium-3, Water
  Ice, Xenobio, Platinum, Star Coral and Relics.
- Hazards: 150 asteroids in three belts, and solar flares that burn
  any ship too close to Vela Prime.
- An exploration log that records every discovery with its lore, a
  live minimap of the whole system, and a mission clock.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries: plain static files
and synthesised Web Audio sounds. `P` pauses, `M` mutes, `C`
contracts, `L` the full log, `H` help, `R` restarts.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes
`/output/dossier.json` with the vendored make.fun library.
