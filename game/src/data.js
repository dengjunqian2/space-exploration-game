// Starfall Frontier — all the content: the seventeen worlds of the Vela
// Reach, its four stations, sixteen anomaly sites, fourteen contracts and
// the lore the exploration log quotes. Nothing here is copied from
// another game: every name, place and line is written for this system.
import { RESOURCES } from './config.js';

export const STAR = { x: 3200, y: 2200, r: 150, name: 'Vela Prime' };

// Planets: orbit radius and starting angle around Vela Prime, size,
// colours, what a survey finds there, and the line the log records.
export const PLANETS = [
  {
    id: 'auralis', name: 'Auralis', orbit: 470, angle: 0.6, r: 64,
    colors: ['#2f7fc9', '#3fae7a', '#7fc9e8'],
    yields: { ice: 6, xeno: 2 },
    blurb: 'Home world. Blue oceans, green coasts, the only cities in the Reach.',
    lore: 'Auralis keeps its weather gentle and its harbours busy. Every surveyor starts here, and every cargo ends here.',
  },
  {
    id: 'cinder', name: 'Cinder', orbit: 660, angle: 2.4, r: 46,
    colors: ['#c94a2f', '#e87f3a', '#5a1f14'],
    yields: { titanium: 12 },
    blurb: 'A volcanic foundry world. Rivers of lava, skies of ash, titanium everywhere.',
    lore: 'Cinder never cooled. Its foundries run on the planet itself, and its titanium is the cheapest hull metal in the Reach.',
  },
  {
    id: 'thalassa', name: 'Thalassa', orbit: 880, angle: 4.1, r: 58,
    colors: ['#1f5fa8', '#2f8fc9', '#9fd8ff'],
    yields: { ice: 10, xeno: 4 },
    blurb: 'One ocean, no land. Something glows beneath the waves at night.',
    lore: 'Thalassa has no shore anywhere. The glow in its deep water is alive, patient, and still unclassified.',
  },
  {
    id: 'pyre', name: 'Pyre', orbit: 960, angle: 3.4, r: 48,
    colors: ['#d84a2f', '#f08a3a', '#4a1a10'],
    yields: { titanium: 10, platinum: 6 },
    blurb: 'A scorched iron world. Its plains are one long furnace floor.',
    lore: 'Pyre cooled once, long ago, and never forgave the cold. Its platinum seams run under rivers of cooling slag.',
  },
  {
    id: 'kestrel', name: 'Kestrel', orbit: 1060, angle: 5.6, r: 50,
    colors: ['#c98f2f', '#e8b45a', '#7a5a1f'],
    yields: { titanium: 8, ice: 2 },
    blurb: 'A desert of red dunes and buried ruins. The wind uncovers a new wall every year.',
    lore: 'Kestrel was wet once. Its dry riverbeds still hold titanium nodules, and its ruins hold older questions.',
  },
  {
    id: 'boreas', name: 'Boreas', orbit: 1240, angle: 1.3, r: 52,
    colors: ['#cfe8f5', '#9fd0e8', '#5a8fb0'],
    yields: { ice: 14 },
    blurb: 'A frozen world of white plains and blue crevasses. Pure water ice, easy to cut.',
    lore: 'Boreas is a glacier the size of a planet. Cut ice here is the Reach’s drinking water and rocket propellant both.',
  },
  {
    id: 'tethys', name: 'Tethys', orbit: 1330, angle: 5.0, r: 60,
    colors: ['#1f7fa8', '#4ab8d8', '#a8e0f0'],
    yields: { ice: 12, coral: 8 },
    blurb: 'A deep-ocean world. Star coral grows in its shallows, glowing at night.',
    lore: 'Tethys has no dry land at all. Its coral reefs sing at night, and the song is worth a fortune to the right buyer.',
  },
  {
    id: 'zephyr', name: 'Zephyr', orbit: 1420, angle: 3.3, r: 92,
    colors: ['#e8d8a8', '#c9a86a', '#8f7a4a'],
    yields: { helium: 16 },
    blurb: 'A banded gas giant. Skim its upper clouds for helium-3 — free, if you dare the winds.',
    lore: 'Zephyr’s storms are wider than planets. Its helium-3 keeps the Reach’s reactors lit, and its winds keep pilots humble.',
  },
  {
    id: 'verdant', name: 'Verdant', orbit: 1600, angle: 0.2, r: 56,
    colors: ['#2f8f3a', '#5ac95a', '#1f5a2f'],
    yields: { xeno: 10, ice: 4 },
    blurb: 'A jungle world under a green canopy. Every leaf sampled is a new species.',
    lore: 'Verdant’s canopy hides a biology found nowhere else. Xenobiologists pay well for samples, and ask for more.',
  },
  {
    id: 'obsidian', name: 'Obsidian', orbit: 1780, angle: 4.8, r: 44,
    colors: ['#3a2f4a', '#5a4a72', '#1f1626'],
    yields: { relic: 3, titanium: 6 },
    blurb: 'A dark rock that never sees its sun. Old machines sleep in its craters.',
    lore: 'Obsidian turns one face to the dark forever. The machines in its craters predate every colony — and still hum.',
  },
  {
    id: 'halo', name: 'Halo', orbit: 1960, angle: 2.9, r: 70,
    colors: ['#a88fc9', '#c9a8e8', '#6a4a8f'],
    yields: { helium: 8, relic: 2 },
    blurb: 'A lilac ringed world at the edge of the Reach. Its rings glitter with old wreckage.',
    lore: 'Halo’s rings are beautiful and full of wreckage. Prospectors find helium in the ice — and relics in the wrecks.',
  },
  {
    id: 'vesper', name: 'Vesper', orbit: 2150, angle: 1.1, r: 54,
    colors: ['#7a4a6a', '#a86a8f', '#d89ab0'],
    yields: { relic: 2, ice: 8 },
    blurb: 'A twilight world past the far edge. Its dark side never sees the sun.',
    lore: 'Vesper is the last stop before the dark between stars. Old machines sleep in its dusk, and their relics still hum.',
  },
  {
    id: 'nocturne', name: 'Nocturne', orbit: 2200, angle: 2.0, r: 50,
    colors: ['#2a1f4a', '#4a3a72', '#8f7fc9'],
    yields: { relic: 2, helium: 8 },
    blurb: 'A night world beyond the far edge. Its dark clouds hide old wreckage.',
    lore: 'Nocturne never sees its sun at all. Its clouds are helium and shadow, and the wreckage under them predates every colony.',
  },
  {
    // Wisp is a moon, not a planet: it circles Zephyr instead of the
    // star, so it has no orbit around Vela Prime of its own. A 14th
    // world past Nocturne is impossible — orbit 2200 is the in-world
    // maximum (the ship clamps to y 4320) — so the Reach grows inward,
    // around the gas giant. Wisp rides 150 units off Zephyr's centre,
    // just clear of the giant's cloud tops (r 92), and drifts slowly
    // enough (3 u/s) that a scan can hold it.
    id: 'wisp', name: 'Wisp', moonOf: 'zephyr', moonOrbit: 150, moonAngle: 1.0, moonRate: 0.02, r: 30,
    colors: ['#c9d8e8', '#8fa8c4', '#e8f0f8'],
    yields: { helium: 8, ice: 4 },
    blurb: 'A captured ice moon in Zephyr’s shadow. Its caves hold helium and old wreckage.',
    lore: 'Wisp was a comet once, caught by Zephyr’s pull. Its ice caves are cold, dark, and full of helium.',
  },
  {
    // Nereid is a second moon: Tethys's pale ice moon, riding 130
    // units off the ocean world — the same inward growth as Wisp,
    // around a host instead of the star. Its ridges glitter with
    // star coral. Unlike Wisp it sits far from Zephyr, so scanning it
    // never scoops helium: the survey grants are exact.
    id: 'nereid', name: 'Nereid', moonOf: 'tethys', moonOrbit: 130, moonAngle: 2.0, moonRate: 0.02, r: 28,
    colors: ['#d8e8f8', '#a8c8e8', '#6a8fb0'],
    yields: { coral: 4, ice: 6 },
    blurb: 'A pale ice moon above Tethys. Its ridges glitter with star coral.',
    lore: 'Nereid never sees the sun directly — Tethys shades it. Its coral grows in the dark, cold and slow, and glows when disturbed.',
  },
  {
    // Umbra is a third moon: Nocturne's dark moon, riding 130 units
    // off the night world — the last host in the Reach without one.
    // Its craters hold relics and old platinum seams, so it is the
    // Reach's second platinum source (Pyre is the other). Like
    // Nereid it sits far from Zephyr, so scanning it never scoops
    // helium: the survey grants are exact.
    id: 'umbra', name: 'Umbra', moonOf: 'nocturne', moonOrbit: 130, moonAngle: 0.5, moonRate: 0.02, r: 26,
    colors: ['#241a3a', '#5a4a8f', '#a89fd8'],
    yields: { relic: 2, platinum: 4 },
    blurb: 'A dark moon in Nocturne’s shadow. Its craters hold relics and old platinum seams.',
    lore: 'Umbra never sees the sun at all — Nocturne shades it. The wreckage in its craters predates every colony, and its platinum seams run deep.',
  },
  {
    // Mistral is a fourth moon: Zephyr's second moon, riding 230
    // units off the gas giant — past Wisp's orbit (150 + r 30 = 180),
    // so the two moons never meet. Its storm spores carry xenobio,
    // the first xeno on any moon (Wisp is helium and ice, Nereid
    // coral and ice, Umbra relics and platinum). It sits inside
    // Zephyr's scoop range, so scanning it scoops helium too, like
    // Wisp: the survey grants are xeno and ice, the helium is scooped.
    id: 'mistral', name: 'Mistral', moonOf: 'zephyr', moonOrbit: 230, moonAngle: 4.0, moonRate: 0.015, r: 26,
    colors: ['#8fa8a0', '#5a7a72', '#d8e8e0'],
    yields: { xeno: 6, ice: 6 },
    blurb: 'A storm moon above Zephyr. Its spores carry xenobio, and its ice never melts.',
    lore: 'Mistral rides Zephyr’s storms. Its spores drift on the gas giant’s winds, and surveyors who catch them come home with xenobio.',
  },
];

// Stations: where you dock, refuel, repair, sell cargo, buy upgrades
// and turn in contracts. Each sits just off its planet's orbit.
// Three stations discount one upgrade each by 20%: Cinder Dock cuts
// ION ENGINE, Zephyr Rig cuts SCOOP ARRAY, Tethys Anchorage cuts
// TRACTOR BEAM. Meridian Gate charges full price.
// The same three stations also pay a premium for one cargo each:
// Cinder Dock buys titanium at 1.5x, Zephyr Rig buys helium-3 at 1.5x,
// Tethys Anchorage buys star coral at 1.5x. Meridian Gate pays the
// list price for everything. Selling is still one click, and the win
// condition never depends on where you sell.
export const STATIONS = [
  {
    id: 'meridian', name: 'Meridian Gate', orbit: 550, angle: 0.9,
    blurb: 'Home station. The Reach’s front door, and where the Grand Survey ends.',
    home: true,
  },
  {
    id: 'cinder-dock', name: 'Cinder Dock', orbit: 760, angle: 2.7,
    blurb: 'A foundry dock above Cinder. Hot, loud, and always buying titanium.',
    discount: { engine: 0.8 },
    buy: { titanium: 1.5 },
  },
  {
    id: 'zephyr-rig', name: 'Zephyr Rig', orbit: 1360, angle: 3.6,
    blurb: 'A gas-harvesting rig in Zephyr’s shadow. Helium-3 by the tonne.',
    discount: { scoop: 0.8 },
    buy: { helium: 1.5 },
  },
  {
    id: 'anchorage', name: 'Tethys Anchorage', orbit: 1280, angle: 2.2,
    blurb: 'A quiet anchorage above Tethys. Coral buyers dock here first.',
    discount: { tractor: 0.8 },
    buy: { coral: 1.5 },
  },
];

// The price multiplier for an upgrade bought at a station: 0.8 for the
// station's discounted upgrade, 1 anywhere else (or undocked).
export function stationDiscount(stationId, upgradeId) {
  const station = STATIONS.find((s) => s.id === stationId);
  if (!station || !station.discount) return 1;
  return station.discount[upgradeId] ?? 1;
}

// The price a station pays per unit of a resource: the list price
// times the station's premium for that cargo (1.5 for its favourite,
// 1 anywhere else, including undocked).
export function stationBuyPrice(stationId, resourceKey) {
  const station = STATIONS.find((s) => s.id === stationId);
  const mult = station?.buy?.[resourceKey] ?? 1;
  return RESOURCES[resourceKey].price * mult;
}

// What a cargo hold is worth at a station: each resource's whole units
// times its station price, rounded per resource so a 1.5x price on an
// odd count never leaves a fractional credit. The docked screen's sell
// button and sellAll() both use this one function, so the price shown
// is always the price paid.
export function cargoSellValue(stationId, cargo) {
  let total = 0;
  for (const key of Object.keys(cargo)) {
    total += Math.round(Math.floor(cargo[key]) * stationBuyPrice(stationId, key));
  }
  return total;
}

// Anomaly sites: fly close and scan to reveal what they are. The
// Starfall Relic is the last piece of the Grand Survey.
export const ANOMALIES = [
  { id: 'wayfarer', name: 'Derelict “SS Wayfarer”', orbit: 600, angle: 5.2, lore: 'A colony ship, dead in space for forty years. Her log ends mid-sentence.' },
  { id: 'monolith', name: 'Monolith of Kess', orbit: 700, angle: 1.9, lore: 'A black slab, ten metres tall, warm to the touch, older than the Reach.' },
  { id: 'asha', name: 'Comet Asha', orbit: 900, angle: 0.4, lore: 'A comet with a tail of green fire. Its ice holds organic chains.' },
  { id: 'whisper', name: 'Whispering Comet', orbit: 950, angle: 2.0, lore: 'A comet that whispers numbers in a dead surveyor’s voice.' },
  { id: 'blackbox', name: 'Black Box Beacon', orbit: 1000, angle: 5.9, lore: 'A beacon repeating one word: “listen”. Nobody knows who set it.' },
  { id: 'silence', name: 'The Long Silence', orbit: 1040, angle: 4.0, lore: 'A patch of space where every instrument goes quiet at once.' },
  { id: 'frozen-signal', name: 'Frozen Signal', orbit: 1060, angle: 2.2, lore: 'A signal frozen in Boreas ice, still broadcasting on a dead frequency.' },
  { id: 'crystal', name: 'Crystal Field', orbit: 1300, angle: 0.8, lore: 'A field of singing crystals. They ring when the solar wind touches them.' },
  { id: 'relay', name: 'Ancient Relay', orbit: 1400, angle: 5.4, lore: 'A relay station, still routing traffic for a network that no longer exists.' },
  { id: 'ghost', name: 'Ghost Freighter', orbit: 1620, angle: 1.5, lore: 'A freighter with full holds and no crew. Her cargo manifest is blank.' },
  { id: 'glass', name: 'Garden of Glass', orbit: 1700, angle: 2.6, lore: 'A garden of glass flowers, grown by something that never lived.' },
  { id: 'void-bloom', name: 'Void Bloom', orbit: 1660, angle: 0.1, lore: 'A flower of light, blooming in hard vacuum. It opens when a ship comes near.' },
  { id: 'archive', name: 'Solar Archive', orbit: 1760, angle: 4.4, lore: 'A vault of star charts, left in deep orbit by a surveyor who never came back.' },
  { id: 'echo', name: 'Echo Probe', orbit: 1880, angle: 3.0, lore: 'A probe that answers every scan with a scan of its own. It is learning us.' },
  { id: 'choir', name: 'The Drowned Choir', orbit: 2000, angle: 1.2, lore: 'A choir of drowned voices, singing from a wreck that never sank.' },
  { id: 'relic', name: 'The Starfall Relic', orbit: 2060, angle: 5.0, relic: true, lore: 'The thing the Grand Survey is for: a shard of a fallen star, still warm, still singing.' },
];

// Contracts: jobs the stations pay for. Chart contracts pay on the
// scan; delivery contracts pay when you dock carrying the cargo; the
// relic contract pays the moment the relic is found.
export const CONTRACTS = [
  { id: 'first-light', name: 'First Light', type: 'chart', count: 1, reward: 100, desc: 'Chart any 1 planet.' },
  { id: 'cartographer', name: 'Cartographer', type: 'chart', count: 3, reward: 200, desc: 'Chart any 3 planets.' },
  { id: 'journeyman', name: 'Journeyman', type: 'chart', count: 5, reward: 300, desc: 'Chart any 5 planets.' },
  { id: 'full-survey', name: 'Full Survey', type: 'chart', count: 6, reward: 400, desc: 'Chart any 6 planets.' },
  { id: 'system-master', name: 'System Master', type: 'chart', count: 17, reward: 1100, desc: 'Chart all 17 planets.' },
  { id: 'anomaly-hunter', name: 'Anomaly Hunter', type: 'anomalies', count: 8, reward: 400, desc: 'Find any 8 anomalies.' },
  { id: 'deep-survey', name: 'Deep Survey', type: 'anomalies', count: 12, reward: 600, desc: 'Find any 12 anomalies.' },
  { id: 'anomaly-master', name: 'Anomaly Master', type: 'anomalies', count: 16, reward: 800, desc: 'Find all 16 anomalies.' },
  { id: 'ore-haul', name: 'Ore Haul', type: 'deliver', resource: 'titanium', count: 40, reward: 300, desc: 'Dock carrying 40 Titanium.' },
  { id: 'ice-run', name: 'Ice Run', type: 'deliver', resource: 'ice', count: 30, reward: 250, desc: 'Dock carrying 30 Water Ice.' },
  { id: 'gas-harvest', name: 'Gas Harvest', type: 'deliver', resource: 'helium', count: 25, reward: 350, desc: 'Dock carrying 25 Helium-3.' },
  { id: 'xenobio-haul', name: 'Xenobio Haul', type: 'deliver', resource: 'xeno', count: 20, reward: 350, desc: 'Dock carrying 20 Xenobio.' },
  { id: 'platinum-run', name: 'Platinum Run', type: 'deliver', resource: 'platinum', count: 12, reward: 400, desc: 'Dock carrying 12 Platinum.' },
  { id: 'starfall', name: 'The Starfall Relic', type: 'find', count: 1, reward: 500, desc: 'Find the Starfall Relic.' },
];

export function planetPosition(planet, time) {
  // A moon circles its host planet, not the star: Wisp rides around
  // Zephyr, so its position is the host's position plus its own small
  // orbit. The host's position is computed the same way, so a moon of
  // a moon would work too — but there is only the one.
  if (planet.moonOf) {
    const host = PLANETS.find((p) => p.id === planet.moonOf);
    const hostPos = planetPosition(host, time);
    const angle = planet.moonAngle + time * (planet.moonRate ?? 0.02);
    return {
      x: hostPos.x + Math.cos(angle) * planet.moonOrbit,
      y: hostPos.y + Math.sin(angle) * planet.moonOrbit,
    };
  }
  // Planets drift slowly around the star, so the map stays alive.
  const angle = planet.angle + time * 0.004;
  return {
    x: STAR.x + Math.cos(angle) * planet.orbit,
    y: STAR.y + Math.sin(angle) * planet.orbit,
  };
}

export function stationPosition(station, time) {
  const angle = station.angle + time * 0.004;
  return {
    x: STAR.x + Math.cos(angle) * station.orbit,
    y: STAR.y + Math.sin(angle) * station.orbit,
  };
}

export function anomalyPosition(anomaly, time) {
  const angle = anomaly.angle + time * 0.002;
  return {
    x: STAR.x + Math.cos(angle) * anomaly.orbit,
    y: STAR.y + Math.sin(angle) * anomaly.orbit,
  };
}
