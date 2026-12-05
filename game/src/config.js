// Starfall Frontier — every tuning number in one place.
// The world is one star system, 6400 by 4400 units, drawn through a
// 1280 by 800 camera that follows the survey ship.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 6400, height: 4400 };
export const STEP = 1 / 60;
export const BEST_KEY = 'starfall-frontier-best-credits';

// The ship: a light survey vessel. Thrust is inertial with drag; boost
// is a short burn that drinks fuel.
export const SHIP = {
  radius: 14,
  accel: 300,
  drag: 0.55,
  maxSpeed: 340,
  boostMult: 1.8,
  boostFuel: 14,
  thrustFuel: 1.4,
  fuelMax: 100,
  hullMax: 100,
  cargoMax: 60,
  scanRange: 250,
  scanSeconds: 2.6,
  anomalyRange: 170,
  anomalySeconds: 1.6,
  dockRange: 200,
  scoopRange: 320,
  scoopRate: 3,
};

// Upgrades: eight systems, three levels each. Costs are in credits.
export const UPGRADES = [
  { id: 'engine', name: 'ION ENGINE', desc: '+45 top speed per level', costs: [150, 300, 500] },
  { id: 'scanner', name: 'DEEP SCANNER', desc: 'Scan 30% faster per level', costs: [120, 250, 450] },
  { id: 'cargo', name: 'CARGO HOLD', desc: '+30 cargo per level', costs: [100, 200, 350] },
  { id: 'shield', name: 'DEFLECTOR SHIELD', desc: '-35% asteroid damage per level', costs: [150, 300, 500] },
  { id: 'tank', name: 'FUEL TANK', desc: '+50 max fuel per level', costs: [100, 200, 350] },
  { id: 'scoop', name: 'SCOOP ARRAY', desc: 'Gas scooping twice as fast per level', costs: [120, 250, 400] },
  { id: 'tractor', name: 'TRACTOR BEAM', desc: '+60 scan range per level', costs: [130, 260, 450] },
  { id: 'afterburner', name: 'AFTERBURNER', desc: 'Boost burns 40% less fuel per level', costs: [140, 280, 480] },
];

// Resources: what a survey finds, what stations buy, what contracts ask for.
export const RESOURCES = {
  titanium: { name: 'Titanium', short: 'Ti', color: '#b8c4d0', price: 6 },
  helium: { name: 'Helium-3', short: 'He3', color: '#7fe7ff', price: 9 },
  ice: { name: 'Water Ice', short: 'H2O', color: '#9fd8ff', price: 5 },
  xeno: { name: 'Xenobio', short: 'Xeno', color: '#8dff9e', price: 12 },
  relic: { name: 'Relics', short: 'Relic', color: '#ffd76a', price: 40 },
  platinum: { name: 'Platinum', short: 'Pt', color: '#e8e0c8', price: 15 },
  coral: { name: 'Star Coral', short: 'Coral', color: '#ff9fd8', price: 14 },
};

// Asteroid belts: three rings around the star, rocks drifting slowly.
// Each belt sits in a gap between planet orbits, so the home station
// and the inner worlds are clear of rocks.
// Belt 1 sits clear of the home station and the spawn corridor:
// Meridian Gate orbits at 800 and the ship launches at ~654 from the
// star, so the innermost belt starts at 840. (At 770 the belt's inner
// rocks swept through both the spawn point and the Monolith of Kess,
// and a rock in the way could bounce the ship out of a scan.)
export const BELTS = [
  { radius: 900, count: 44, width: 120 },
  { radius: 1150, count: 50, width: 120 },
  { radius: 1510, count: 56, width: 130 },
];
export const ASTEROID = { damage: 4, minR: 10, maxR: 26, invuln: 1.5 };

// Solar flares: a warning, then a burn near the star.
export const FLARE = { firstAt: 45, every: 50, warn: 5, duration: 4, dangerRadius: 950, dps: 5 };

// Hard mode (toggled with H on the title screen): the same flare
// fields, sooner and hotter, and engines that drink fuel faster. The
// warn time and flare duration are shared with standard mode, and
// nothing else changes — same worlds, same win condition.
export const HARD = {
  thrustFuel: 2.0, boostFuel: 18,
  firstAt: 30, every: 40, dangerRadius: 1100, dps: 8,
};

// Money: what scanning pays, what fuel and repairs cost.
export const ECONOMY = {
  scanCredits: 60,
  anomalyCredits: 90,
  fuelPrice: 1, // credits per 2 fuel
  repairPrice: 2, // credits per hull point
  sellAllBonus: 0,
};

// Colours for the HUD and the log.
export const COLORS = {
  panel: 'rgba(8, 16, 34, 0.82)',
  panelEdge: '#2a4a72',
  text: '#dfe9f5',
  dim: '#8fa8c4',
  gold: '#ffd76a',
  cyan: '#7fe7ff',
  green: '#8dff9e',
  red: '#ff6b6b',
  amber: '#ffb454',
};
