// Starfall Frontier — the world: one star system, a survey ship, and
// everything the ship can do in it. The world advances in fixed steps
// and never touches the screen: main.js owns the screens, render.js
// owns the drawing, and this file owns the rules.
//
// What the ship does: thrust with inertia, boost, scan planets and
// anomalies, scoop helium-3 from the gas giant, dock at stations to
// refuel, repair, sell cargo, buy upgrades and turn in contracts.
// Hazards: asteroid belts that dent the hull, and solar flares that
// burn anything too close to Vela Prime. Win: chart all seventeen planets,
// find the Starfall Relic, and dock at Meridian Gate.
import { ANOMALIES, CONTRACTS, PLANETS, STAR, STATIONS, anomalyPosition, cargoSellValue, planetPosition, stationDiscount, stationPosition } from './data.js';
import { ASTEROID, BELTS, ECONOMY, FLARE, HARD, RESOURCES, SHIP, STEP, UPGRADES } from './config.js';

export const EVENT_NONE = 0;

// The events a step can raise. main.js drains world.events after each
// step and turns them into sounds and announcements.
export function createWorld(random) {
  const state = {};
  let events = [];
  // Hard mode lives outside the per-run state: it is picked on the
  // title screen and survives reset(), so starting the game keeps it.
  let hardMode = false;

  function addLog(text, kind) {
    state.log.unshift({ t: state.time, text, kind: kind || 'info' });
    if (state.log.length > 60) state.log.length = 60;
  }

  function cargoUsed() {
    let used = 0;
    for (const key of Object.keys(state.ship.cargo)) used += state.ship.cargo[key];
    return used;
  }

  function cargoMax() {
    return SHIP.cargoMax + state.upgrades.cargo * 30;
  }

  function maxSpeed() {
    return SHIP.maxSpeed + state.upgrades.engine * 45;
  }

  function maxFuel() {
    return SHIP.fuelMax + state.upgrades.tank * 50;
  }

  function scanSecondsFor(kind) {
    const base = kind === 'anomaly' ? SHIP.anomalySeconds : SHIP.scanSeconds;
    return base * Math.pow(0.7, state.upgrades.scanner);
  }

  function grantYield(yields) {
    const gained = [];
    for (const key of Object.keys(yields)) {
      const room = cargoMax() - cargoUsed();
      if (room <= 0) break;
      const amount = Math.min(yields[key], room);
      state.ship.cargo[key] += amount;
      gained.push(`${amount} ${RESOURCES[key].name}`);
    }
    if (gained.length > 0) addLog(`Cargo: ${gained.join(', ')}.`, 'cargo');
    else addLog('Cargo hold full — survey samples lost.', 'warn');
    return gained;
  }

  function checkChartContracts() {
    const charted = state.planets.filter((p) => p.charted).length;
    for (const contract of state.contracts) {
      if (contract.done || contract.type !== 'chart') continue;
      if (charted >= contract.count) completeContract(contract);
    }
  }

  function completeContract(contract) {
    contract.done = true;
    state.ship.credits += contract.reward;
    state.stats.creditsEarned += contract.reward;
    addLog(`Contract complete: ${contract.name} — +${contract.reward} credits.`, 'contract');
    events.push({ type: 'contract', contract });
  }

  function checkWin() {
    if (state.won) return;
    const allCharted = state.planets.every((p) => p.charted);
    const relic = state.anomalies.find((a) => a.relic);
    if (allCharted && relic && relic.found) {
      state.won = true;
      events.push({ type: 'win-ready' });
      addLog('Grand Survey complete. Dock at Meridian Gate to file it.', 'contract');
    }
  }

  function buildAsteroids() {
    const rocks = [];
    for (const belt of BELTS) {
      for (let i = 0; i < belt.count; i += 1) {
        const angle = random.next() * Math.PI * 2;
        const radius = belt.radius + random.range(-belt.width / 2, belt.width / 2);
        const speed = random.range(6, 16) * (random.next() < 0.5 ? 1 : -1);
        const verts = [];
        const n = random.int(7, 9);
        for (let v = 0; v < n; v += 1) verts.push(random.range(0.7, 1.15));
        rocks.push({
          x: STAR.x + Math.cos(angle) * radius,
          y: STAR.y + Math.sin(angle) * radius,
          angle,
          radius,
          speed,
          r: random.range(ASTEROID.minR, ASTEROID.maxR),
          verts,
          rot: random.next() * Math.PI * 2,
          spin: random.range(-0.4, 0.4),
        });
      }
    }
    return rocks;
  }

  function reset() {
    events = [];
    state.time = 0;
    state.seedTime = 0;
    const home = stationPosition(STATIONS[0], 0);
    state.ship = {
      x: home.x + 90,
      y: home.y + 60,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      fuel: SHIP.fuelMax,
      hull: SHIP.hullMax,
      cargo: { titanium: 0, helium: 0, ice: 0, xeno: 0, relic: 0, platinum: 0, coral: 0 },
      credits: 120,
      boostTimer: 0,
      invuln: 0,
      scanning: null,
      scooping: false,
      thrusting: false,
      boosting: false,
    };
    state.planets = PLANETS.map((p) => ({ ...p, charted: false, x: 0, y: 0 }));
    state.stations = STATIONS.map((s) => ({ ...s, x: 0, y: 0 }));
    state.anomalies = ANOMALIES.map((a) => ({ ...a, found: false, x: 0, y: 0 }));
    state.asteroids = buildAsteroids();
    state.contracts = CONTRACTS.map((c) => ({ ...c, done: false }));
    state.upgrades = { engine: 0, scanner: 0, cargo: 0, shield: 0, tank: 0, scoop: 0, tractor: 0, afterburner: 0 };
    state.log = [];
    state.stats = { scans: 0, discoveries: 0, asteroidsHit: 0, fuelUsed: 0, creditsEarned: 0, distance: 0 };
    state.flare = { nextAt: (hardMode ? HARD : FLARE).firstAt, phase: 'idle', timer: 0 };
    state.autopilot = null;
    state.navTarget = null;
    state.dockedAt = null;
    state.over = false;
    state.won = false;
    state.winFiled = false;
    state.hard = hardMode;
    state.fuelWarned = false;
    state.hullWarned = false;
    updatePositions(0);
    addLog('Launched from Meridian Gate. Chart the seventeen worlds of the Vela Reach.', 'info');
    addLog('Hold SPACE near a planet to scan it. Dock with E at a station.', 'info');
  }

  function updatePositions(time) {
    for (const planet of state.planets) {
      const pos = planetPosition(planet, time);
      planet.x = pos.x;
      planet.y = pos.y;
    }
    for (const station of state.stations) {
      const pos = stationPosition(station, time);
      station.x = pos.x;
      station.y = pos.y;
    }
    for (const anomaly of state.anomalies) {
      const pos = anomalyPosition(anomaly, time);
      anomaly.x = pos.x;
      anomaly.y = pos.y;
    }
  }

  function scanRange() {
    return SHIP.scanRange + state.upgrades.tractor * 60;
  }

  function nearestScannable() {
    const ship = state.ship;
    let best = null;
    let bestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.charted) continue;
      const d = Math.hypot(planet.x - ship.x, planet.y - ship.y) - planet.r;
      if (d < scanRange() && d < bestDist) {
        best = { kind: 'planet', target: planet, dist: d };
        bestDist = d;
      }
    }
    for (const anomaly of state.anomalies) {
      if (anomaly.found) continue;
      const d = Math.hypot(anomaly.x - ship.x, anomaly.y - ship.y);
      if (d < SHIP.anomalyRange && d < bestDist) {
        best = { kind: 'anomaly', target: anomaly, dist: d };
        bestDist = d;
      }
    }
    return best;
  }

  // Whether a scan's body is still close enough to scan: the same
  // range test nearestScannable() uses. A body already charted or
  // found can never be a scan target, so it is out of range by
  // definition (only the debug chartAll hook could chart one
  // mid-scan, and the scan must not resume onto it).
  function scanTargetInRange(scan) {
    const ship = state.ship;
    if (scan.target.charted || scan.target.found) return false;
    if (scan.kind === 'planet') {
      const p = scan.target;
      return Math.hypot(p.x - ship.x, p.y - ship.y) - p.r < scanRange();
    }
    const a = scan.target;
    return Math.hypot(a.x - ship.x, a.y - ship.y) < SHIP.anomalyRange;
  }

  // Advance one scan by a step, ticking the audio at each quarter and
  // finishing (and clearing) it at 100%.
  function advanceScan(scan, dt) {
    const prevQuarter = Math.floor(scan.progress * 4);
    scan.progress += dt / scanSecondsFor(scan.kind);
    if (Math.floor(scan.progress * 4) > prevQuarter) events.push({ type: 'scan-tick' });
    if (scan.progress >= 1) {
      state.ship.scanning = null;
      finishScan(scan);
    }
  }

  function nearestStation() {
    const ship = state.ship;
    for (const station of state.stations) {
      if (Math.hypot(station.x - ship.x, station.y - ship.y) < SHIP.dockRange) return station;
    }
    return null;
  }

  function checkFindContracts() {
    // 'anomalies' contracts pay when enough anomalies are found. The
    // Starfall Relic contract is type 'find' and is completed
    // explicitly when the relic itself is found — it never counts here.
    const found = state.anomalies.filter((a) => a.found).length;
    for (const contract of state.contracts) {
      if (contract.done || contract.type !== 'anomalies') continue;
      if (found >= contract.count) completeContract(contract);
    }
  }

  function finishScan(scan) {
    const ship = state.ship;
    if (scan.kind === 'planet') {
      const planet = scan.target;
      planet.charted = true;
      state.stats.scans += 1;
      state.stats.discoveries += 1;
      ship.credits += ECONOMY.scanCredits;
      state.stats.creditsEarned += ECONOMY.scanCredits;
      addLog(`Charted ${planet.name}: ${planet.blurb} (+${ECONOMY.scanCredits} credits)`, 'discover');
      addLog(planet.lore, 'lore');
      grantYield(planet.yields);
      events.push({ type: 'charted', planet });
      checkChartContracts();
      checkWin();
    } else {
      const anomaly = scan.target;
      anomaly.found = true;
      state.stats.discoveries += 1;
      ship.credits += ECONOMY.anomalyCredits;
      state.stats.creditsEarned += ECONOMY.anomalyCredits;
      addLog(`Anomaly found: ${anomaly.name} (+${ECONOMY.anomalyCredits} credits)`, 'discover');
      addLog(anomaly.lore, 'lore');
      checkFindContracts();
      if (anomaly.relic) {
        state.ship.cargo.relic += 1;
        addLog('The Starfall Relic is aboard. The Grand Survey is one docking away.', 'contract');
        const starfall = state.contracts.find((c) => c.id === 'starfall');
        if (starfall && !starfall.done) completeContract(starfall);
      }
      events.push({ type: 'anomaly', anomaly });
      checkWin();
    }
  }

  function stepFlare(dt) {
    const flare = state.flare;
    // Hard mode flares come sooner, repeat sooner, burn hotter and
    // reach farther; the warn time and burn duration are shared.
    const FC = state.hard ? HARD : FLARE;
    if (flare.phase === 'idle') {
      if (state.time >= flare.nextAt - FLARE.warn) {
        flare.phase = 'warn';
        flare.timer = FLARE.warn;
        addLog('WARNING: solar flare building on Vela Prime. Keep clear of the star.', 'warn');
        events.push({ type: 'flare-warn' });
      }
      return;
    }
    flare.timer -= dt;
    if (flare.phase === 'warn') {
      if (flare.timer <= 0) {
        flare.phase = 'active';
        flare.timer = FLARE.duration;
        events.push({ type: 'flare-start' });
      }
      return;
    }
    // Active: anything close to the star burns.
    const d = Math.hypot(state.ship.x - STAR.x, state.ship.y - STAR.y);
    if (d < FC.dangerRadius && !state.dockedAt) {
      state.ship.hull -= FC.dps * dt;
      if (state.ship.hull <= 0) {
        state.ship.hull = 0;
        state.over = true;
        events.push({ type: 'over', cause: 'flare' });
      }
    }
    if (flare.timer <= 0) {
      flare.phase = 'idle';
      flare.nextAt = state.time + FC.every;
      events.push({ type: 'flare-end' });
    }
  }

  function stepAsteroids(dt) {
    const ship = state.ship;
    if (ship.invuln > 0) ship.invuln -= dt;
    for (const rock of state.asteroids) {
      rock.angle += (rock.speed / rock.radius) * dt;
      rock.rot += rock.spin * dt;
      rock.x = STAR.x + Math.cos(rock.angle) * rock.radius;
      rock.y = STAR.y + Math.sin(rock.angle) * rock.radius;
      if (ship.invuln > 0 || state.over || state.dockedAt) continue;
      const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
      if (d < rock.r + SHIP.radius) {
        const damage = Math.max(1, Math.round(ASTEROID.damage * Math.pow(0.65, state.upgrades.shield)));
        ship.hull -= damage;
        ship.invuln = ASTEROID.invuln;
        state.stats.asteroidsHit += 1;
        // Bounce the ship away from the rock.
        const nx = (ship.x - rock.x) / (d || 1);
        const ny = (ship.y - rock.y) / (d || 1);
        ship.vx = nx * 220;
        ship.vy = ny * 220;
        ship.x = rock.x + nx * (rock.r + SHIP.radius + 2);
        ship.y = rock.y + ny * (rock.r + SHIP.radius + 2);
        addLog(`Asteroid strike! Hull -${damage}.`, 'warn');
        events.push({ type: 'hit', damage });
        if (ship.hull <= 0) {
          ship.hull = 0;
          state.over = true;
          events.push({ type: 'over', cause: 'asteroid' });
        }
      }
    }
  }

  // One fixed step. `controls` is { tx, ty, boost, scan } or null for
  // the title-screen demo (the ship sits still, the system turns).
  function step(dt, controls, demo) {
    events = [];
    state.seedTime += dt;
    updatePositions(state.seedTime);
    if (demo) {
      for (const rock of state.asteroids) {
        rock.angle += (rock.speed / rock.radius) * dt;
        rock.rot += rock.spin * dt;
        rock.x = STAR.x + Math.cos(rock.angle) * rock.radius;
        rock.y = STAR.y + Math.sin(rock.angle) * rock.radius;
      }
      return events;
    }
    if (state.over || state.winFiled) return events;
    state.time += dt;
    const ship = state.ship;

    // Autopilot: steer toward the clicked point; any manual thrust
    // cancels it. Arriving within 50 units clears it.
    let tx = controls ? controls.tx : 0;
    let ty = controls ? controls.ty : 0;
    if (state.autopilot && tx === 0 && ty === 0) {
      const dx = state.autopilot.x - ship.x;
      const dy = state.autopilot.y - ship.y;
      const d = Math.hypot(dx, dy);
      if (d < 50) {
        state.autopilot = null;
        state.navTarget = null;
      } else {
        tx = dx / d;
        ty = dy / d;
      }
    } else if (tx !== 0 || ty !== 0) {
      state.autopilot = null;
      state.navTarget = null;
    }

    const boosting = controls && controls.boost && ship.fuel > 0;
    ship.boosting = boosting;
    ship.thrusting = (tx !== 0 || ty !== 0) && ship.fuel > 0;
    if (ship.thrusting) {
      const accel = SHIP.accel * (boosting ? SHIP.boostMult : 1);
      ship.vx += tx * accel * dt;
      ship.vy += ty * accel * dt;
      // Hard mode engines drink faster: 2.0 thrust fuel and 18 boost
      // fuel a second, against 1.4 and 14 in standard mode.
      const thrustFuel = state.hard ? HARD.thrustFuel : SHIP.thrustFuel;
      const boostFuel = state.hard ? HARD.boostFuel : SHIP.boostFuel;
      const burn = (boosting ? boostFuel * Math.pow(0.6, state.upgrades.afterburner) : thrustFuel) * dt;
      ship.fuel = Math.max(0, ship.fuel - burn);
      state.stats.fuelUsed += burn;
      ship.angle = Math.atan2(ty, tx);
    }
    // Drag and the speed cap.
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    const cap = maxSpeed() * (boosting ? SHIP.boostMult : 1);
    if (speed > cap) {
      ship.vx = (ship.vx / speed) * cap;
      ship.vy = (ship.vy / speed) * cap;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    state.stats.distance += speed * dt;
    // Keep the ship inside the system.
    ship.x = Math.max(80, Math.min(STAR.x * 2 - 80, ship.x));
    ship.y = Math.max(80, Math.min(4400 - 80, ship.y));

    // Gas scooping: slow near Zephyr, helium-3 flows in.
    const zephyr = state.planets.find((p) => p.id === 'zephyr');
    const scoopDist = Math.hypot(zephyr.x - ship.x, zephyr.y - ship.y) - zephyr.r;
    const wasScooping = ship.scooping;
    ship.scooping = scoopDist < SHIP.scoopRange && speed < 160 && cargoUsed() < cargoMax();
    if (ship.scooping) {
      const rate = SHIP.scoopRate * Math.pow(2, state.upgrades.scoop);
      const amount = Math.min(rate * dt, cargoMax() - cargoUsed());
      ship.cargo.helium += amount;
      if (!wasScooping) {
        addLog('Scooping helium-3 from Zephyr’s clouds.', 'cargo');
        events.push({ type: 'scoop-start' });
      }
    }

    // Scanning: hold SPACE near an uncharted body. A scan knocked out
    // of range PAUSES instead of resetting: the ring holds its
    // progress while the ship is out of range, and resumes the moment
    // the same body is back in range — keep holding SPACE. Releasing
    // SPACE (or docking) still clears the scan, and drifting into
    // range of a different body starts a fresh scan on that one.
    if (controls && controls.scan && !state.dockedAt) {
      const scan = ship.scanning;
      if (scan && scanTargetInRange(scan)) {
        // The paused (or running) scan's body is in range: resume it.
        scan.paused = false;
        advanceScan(scan, dt);
      } else {
        const target = nearestScannable();
        if (target) {
          // A body is nearest: a fresh scan on it (progress 0). This
          // also covers a paused scan whose body is out of range while
          // another body is near — the old progress is lost, as before.
          ship.scanning = { kind: target.kind, target: target.target, progress: 0, paused: false };
          advanceScan(ship.scanning, dt);
        } else if (scan) {
          // Nothing in range: hold the progress, do not reset.
          scan.paused = true;
        }
      }
    } else {
      ship.scanning = null;
    }

    if (!state.fuelWarned && ship.fuel < 20) {
      state.fuelWarned = true;
      addLog('Fuel low. Dock at a station or drift home.', 'warn');
      events.push({ type: 'fuel-low' });
    }
    if (ship.fuel > 30) state.fuelWarned = false;
    if (!state.hullWarned && ship.hull < 30) {
      state.hullWarned = true;
      addLog('Hull critical. Find a station for repairs.', 'warn');
      events.push({ type: 'hull-low' });
    }
    if (ship.hull > 40) state.hullWarned = false;

    stepAsteroids(dt);
    stepFlare(dt);
    return events;
  }

  // ---- Station actions (called from main.js when docked) ----

  function tryDock() {
    if (state.dockedAt) return null;
    const station = nearestStation();
    if (!station) return null;
    state.dockedAt = station.id;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.autopilot = null;
    state.navTarget = null;
    addLog(`Docked at ${station.name}.`, 'info');
    events.push({ type: 'docked', station });
    // Delivery contracts pay the moment you dock carrying the cargo.
    for (const contract of state.contracts) {
      if (contract.done || contract.type !== 'deliver') continue;
      if (state.ship.cargo[contract.resource] >= contract.count) {
        state.ship.cargo[contract.resource] -= contract.count;
        completeContract(contract);
      }
    }
    // Filing the Grand Survey at home ends the game in victory.
    if (station.home && state.won && !state.winFiled) {
      state.winFiled = true;
      events.push({ type: 'win' });
    }
    return station;
  }

  function undock() {
    if (!state.dockedAt) return;
    state.dockedAt = null;
    events.push({ type: 'undocked' });
  }

  function refuel() {
    const ship = state.ship;
    const missing = maxFuel() - ship.fuel;
    if (missing <= 0.01) return { filled: 0, cost: 0 };
    const afford = Math.floor(ship.credits / ECONOMY.fuelPrice);
    const units = Math.min(Math.floor(missing / 2) * 2, afford * 2);
    if (units <= 0) return { filled: 0, cost: 0 };
    const cost = Math.ceil(units / 2) * ECONOMY.fuelPrice;
    ship.fuel += units;
    ship.credits -= cost;
    addLog(`Refuelled ${units.toFixed(0)} fuel for ${cost} credits.`, 'cargo');
    return { filled: units, cost };
  }

  function repair() {
    const ship = state.ship;
    const missing = SHIP.hullMax - ship.hull;
    if (missing <= 0) return { fixed: 0, cost: 0 };
    const afford = Math.floor(ship.credits / ECONOMY.repairPrice);
    const points = Math.min(missing, afford);
    if (points <= 0) return { fixed: 0, cost: 0 };
    const cost = points * ECONOMY.repairPrice;
    ship.hull += points;
    ship.credits -= cost;
    addLog(`Repaired ${points} hull for ${cost} credits.`, 'cargo');
    return { fixed: points, cost };
  }

  function sellAll() {
    const ship = state.ship;
    // The docked station's prices: its favourite cargo pays 1.5x
    // (Cinder Dock buys titanium, Zephyr Rig helium-3, Tethys
    // Anchorage star coral); everything else pays the list price.
    const total = cargoSellValue(state.dockedAt, ship.cargo);
    let count = 0;
    for (const key of Object.keys(ship.cargo)) {
      count += Math.floor(ship.cargo[key]);
      ship.cargo[key] = 0;
    }
    if (total > 0) {
      ship.credits += total;
      state.stats.creditsEarned += total;
      addLog(`Sold ${count} units of cargo for ${total} credits.`, 'cargo');
      events.push({ type: 'sold', credits: total });
    }
    return total;
  }

  function buyUpgrade(id) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return false;
    const level = state.upgrades[id];
    if (level >= def.costs.length) return false;
    // The docked station may discount this upgrade (Cinder Dock cuts
    // engines, Zephyr Rig cuts scoops, Tethys Anchorage cuts tractor
    // beams). The price is rounded up, so a 20% cut on 150 is 120.
    const cost = Math.ceil(def.costs[level] * stationDiscount(state.dockedAt, id));
    if (state.ship.credits < cost) return false;
    state.ship.credits -= cost;
    state.upgrades[id] = level + 1;
    addLog(`Installed ${def.name} level ${level + 1} for ${cost} credits.`, 'cargo');
    events.push({ type: 'bought', upgrade: def, level: level + 1 });
    return true;
  }

  reset();

  return {
    state,
    reset,
    step,
    tryDock,
    undock,
    refuel,
    repair,
    sellAll,
    buyUpgrade,
    cargoUsed,
    cargoMax,
    maxSpeed,
    maxFuel,
    nearestStation,
    nearestScannable,
    // Hard mode: picked on the title screen, kept across resets, read
    // by the renderer for the title line. Standard mode is the default.
    hardMode() {
      return hardMode;
    },
    setHardMode(on) {
      hardMode = !!on;
      state.hard = hardMode;
    },
    // Events raised by the last step; drained by main.js each frame.
    get events() {
      return events;
    },
    setAutopilot(x, y, label) {
      state.autopilot = { x, y };
      state.navTarget = { x, y, label: label || 'NAV' };
    },
    // Debug hooks for the play-test. They move the ship, never the rules.
    debug: {
      teleport(x, y) {
        state.ship.x = x;
        state.ship.y = y;
        state.ship.vx = 0;
        state.ship.vy = 0;
        state.autopilot = null;
        state.navTarget = null;
      },
      planet(id) {
        return state.planets.find((p) => p.id === id);
      },
      anomaly(id) {
        return state.anomalies.find((a) => a.id === id);
      },
      station(id) {
        return state.stations.find((s) => s.id === id);
      },
      chartAll() {
        let newly = 0;
        for (const p of state.planets) {
          if (!p.charted) {
            p.charted = true;
            newly += 1;
          }
        }
        // Keep the stats honest: charting through play would have
        // counted one scan and one discovery per planet.
        state.stats.scans += newly;
        state.stats.discoveries += newly;
        checkChartContracts();
        checkWin();
      },
      findAnomaly(id) {
        const anomaly = state.anomalies.find((a) => a.id === id);
        if (!anomaly || anomaly.found) return false;
        anomaly.found = true;
        state.stats.discoveries += 1;
        checkFindContracts();
        return true;
      },
      giveCredits(n) {
        state.ship.credits += n;
      },
      setCargo(key, n) {
        if (key in state.ship.cargo) state.ship.cargo[key] = n;
      },
    },
  };
}
