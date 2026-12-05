// Starfall Frontier soak (written for this build). Plays the real game
// for 60 seconds with a keyboard autopilot: steer toward the nearest
// uncharted planet, hold SPACE to scan when in range, dock and refuel
// when fuel runs low. Passes with no errors and at least one planet
// charted. A 180-second run should finish the whole survey: chart all
// seventeen planets and find the relic. `node soak.cjs 180 --hard`
// plays the same survey in hard mode (H on the title screen first),
// with a harder fuel estimate and a higher boost threshold, because
// hard engines drink faster; a 180 s hard run must finish too.
const { chromium } = require('/home/hatch/workspace/pwtest2/node_modules/playwright-core');

const SECONDS = Number(process.argv[2] || 60);
const HARD_MODE = process.argv.includes('--hard');
const BASE = 'http://localhost:8080/index.html';
const errors = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(BASE + '?seed=7', { waitUntil: 'load' });
  await sleep(500);
  if (HARD_MODE) {
    // H on the title screen flips to hard mode; it survives into the run.
    await page.keyboard.press('KeyH');
    await sleep(200);
    const hard = await page.evaluate(() => window.__game.hardMode());
    console.log(`hard mode ${hard ? 'on' : 'FAILED TO ENGAGE'}`);
    if (!hard) {
      console.log('SOAK FAIL');
      process.exitCode = 1;
      await browser.close();
      return;
    }
  }
  await page.keyboard.press('Enter');
  await sleep(300);

  const held = new Set();
  async function setKeys(want) {
    for (const key of [...held]) {
      if (!want.has(key)) {
        await page.keyboard.up(key);
        held.delete(key);
      }
    }
    for (const key of want) {
      if (!held.has(key)) {
        await page.keyboard.down(key);
        held.add(key);
      }
    }
  }

  const start = Date.now();
  let lastReport = 0;

  // The nearest station to a point, with its distance.
  function nearestStation(snap, x, y) {
    return snap.stations.reduce((best, s) => {
      const d = Math.hypot(s.x - x, s.y - y);
      return !best || d < best.d ? { ...s, d } : best;
    }, null);
  }

  // The fuel a leg needs: the trip to (tx, ty) plus the trip from
  // there to the nearest station, at ~220 u/s burning ~2.2 fuel/s,
  // plus a 15-fuel reserve for braking drift. v4 only docked when
  // fuel fell under 25, so the ship sometimes had to limp home on
  // fumes after a far scan; checking before the leg is cheaper.
  // Hard mode engines drink faster (2.0 thrust fuel, 18 boost), so
  // the hard estimate prices each unit of distance higher.
  function fuelForLeg(snap, tx, ty) {
    const toTarget = Math.hypot(tx - snap.ship.x, ty - snap.ship.y);
    const station = nearestStation(snap, tx, ty);
    const perUnit = HARD_MODE ? 0.013 : 0.01;
    return (toTarget + station.d) * perUnit + 15;
  }

  // Steer to the nearest station and dock when close. Returns true
  // once the dock key was pressed.
  async function goDock(snap) {
    const station = nearestStation(snap, snap.ship.x, snap.ship.y);
    const d = Math.hypot(station.x - snap.ship.x, station.y - snap.ship.y);
    if (d < 160) {
      await setKeys(new Set());
      await page.keyboard.press('KeyE');
      await sleep(300);
      return true;
    }
    await setKeys(steerKeys(snap.ship, station.x, station.y, false));
    await sleep(250);
    return false;
  }

  while (Date.now() - start < SECONDS * 1000) {
    const snap = await page.evaluate(() => {
      const ship = window.__game.ship;
      const state = window.__game.state;
      const planets = window.__game.world.planets.map((p) => ({ id: p.id, x: p.x, y: p.y, r: p.r, charted: p.charted }));
      const stations = window.__game.world.stations.map((s) => ({ id: s.id, x: s.x, y: s.y }));
      return { state, ship: { x: ship.x, y: ship.y, vx: ship.vx, vy: ship.vy, fuel: ship.fuel, hull: ship.hull }, planets, stations, charted: window.__game.charted };
    });
    if (snap.state === 'over') break;
    if (snap.state === 'victory') break;
    if (snap.state === 'docked') {
      // Refuel, repair, sell, then undock.
      await setKeys(new Set());
      await page.mouse.click(640 - 300 + 145, 300 + 20);
      await sleep(150);
      await page.mouse.click(640 + 10 + 145, 300 + 20);
      await sleep(150);
      await page.mouse.click(640 - 300 + 145, 354 + 20);
      await sleep(150);
      await page.keyboard.press('KeyE');
      await sleep(300);
      continue;
    }
    if (snap.state !== 'play') {
      await sleep(200);
      continue;
    }
    // Low fuel or a battered hull: head for the nearest station and dock.
    if (snap.ship.fuel < 25 || snap.ship.hull < 45) {
      await goDock(snap);
      await sleep(250);
      continue;
    }
    // Nearest uncharted planet first: the list order zig-zags across
    // the system (Auralis, Cinder, Thalassa, Pyre, ...), so taking the
    // first uncharted world every time flew the ship back and forth
    // across the whole map. All planets drift at the same rate, so
    // their relative angles never change — the nearest one now stays
    // the nearest one until it is charted.
    const target = snap.planets.filter((p) => !p.charted).reduce((best, p) => {
      const d = Math.hypot(p.x - snap.ship.x, p.y - snap.ship.y);
      return !best || d < best.d ? { ...p, d } : best;
    }, null);
    if (!target) {
      // All charted: head for the relic anomaly.
      const relic = await page.evaluate(() => {
        const a = window.__game.debug.anomaly('relic');
        return { x: a.x, y: a.y, found: a.found };
      });
      if (relic.found) break;
      // Proactive docking before the relic leg, as for planets below.
      if (snap.ship.fuel < fuelForLeg(snap, relic.x, relic.y)) {
        await goDock(snap);
        await sleep(250);
        continue;
      }
      const d = Math.hypot(relic.x - snap.ship.x, relic.y - snap.ship.y);
      if (d < 150) {
        await setKeys(scanKeys(snap.ship));
      } else {
        await setKeys(steerKeys(snap.ship, relic.x, relic.y, snap.ship.fuel > (HARD_MODE ? 65 : 50)));
      }
      await sleep(250);
      continue;
    }
    const d = Math.hypot(target.x - snap.ship.x, target.y - snap.ship.y) - target.r;
    // Proactive docking: only start the leg if the tank covers it
    // AND the trip to a station from the far end, with reserve.
    if (snap.ship.fuel < fuelForLeg(snap, target.x, target.y)) {
      await goDock(snap);
      await sleep(250);
      continue;
    }
    // Scan while the surface distance is under 200: the game's scan
    // range is 250, so 200 leaves margin for braking drift, and the
    // ship no longer has to sit exactly on the stand-off point (v2
    // used 130, barely inside the r+140 stand-off, so the ship
    // hovered just out of its own scan trigger for 30 s at a time).
    if (d < 200) {
      await setKeys(scanKeys(snap.ship));
    } else {
      // Aim at a stand-off point just outside the planet.
      const dx = target.x - snap.ship.x;
      const dy = target.y - snap.ship.y;
      const dist = Math.hypot(dx, dy);
      const sx = target.x - (dx / dist) * (target.r + 140);
      const sy = target.y - (dy / dist) * (target.r + 140);
      await setKeys(steerKeys(snap.ship, sx, sy, snap.ship.fuel > (HARD_MODE ? 65 : 50)));
    }
    await sleep(250);
    const elapsed = Math.floor((Date.now() - start) / 1000);
    if (elapsed - lastReport >= 15) {
      lastReport = elapsed;
      console.log(`${elapsed}s: charted ${snap.charted}/${snap.planets.length}, fuel ${snap.ship.fuel.toFixed(0)}, hull ${snap.ship.hull.toFixed(0)}`);
    }
  }
  await setKeys(new Set());
  const final = await page.evaluate(() => ({
    state: window.__game.state,
    charted: window.__game.charted,
    total: window.__game.world.planets.length,
    credits: Math.floor(window.__game.ship.credits),
    log: window.__game.log.length,
    time: Math.floor(window.__game.world.time),
  }));
  console.log(`SOAK ${SECONDS}s${HARD_MODE ? ' [hard]' : ''}: state=${final.state}, charted=${final.charted}/${final.total}, credits=${final.credits}, log=${final.log}, mission time=${final.time}s, errors=${errors.length}`);
  if (errors.length > 0) console.log('ERRORS:', errors.join(' | ').slice(0, 500));
  // A 180 s run must finish the whole survey; a 60 s run only needs
  // to get going without errors or a lost ship.
  const target = SECONDS >= 180 ? final.total : 1;
  const ok = errors.length === 0 && final.charted >= target && final.state !== 'over';
  console.log(ok ? 'SOAK PASS' : 'SOAK FAIL');
  if (!ok) process.exitCode = 1;
  await browser.close();
}

// Keys for holding a scan: SPACE, plus braking thrust while the ship
// is still moving fast. A scan takes 2.6 s, and a ship arriving at
// 300 u/s drifts out of scan range in under a second if it does not
// brake — the v2 driver held only SPACE, so most scans broke and the
// ship had to re-approach, which is why the first chart took 30–45 s.
function scanKeys(ship) {
  const want = new Set(['Space']);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 80) {
    if (ship.vx > 40) want.add('ArrowLeft');
    if (ship.vx < -40) want.add('ArrowRight');
    if (ship.vy > 40) want.add('ArrowUp');
    if (ship.vy < -40) want.add('ArrowDown');
  }
  return want;
}

function steerKeys(ship, tx, ty, boost) {
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const want = new Set();
  // Brake if flying fast past the target.
  const dot = (ship.vx * dx + ship.vy * dy) / (speed * d || 1);
  if (speed > 200 && dot < 0.3) {
    if (ship.vx > 40) want.add('ArrowLeft');
    if (ship.vx < -40) want.add('ArrowRight');
    if (ship.vy > 40) want.add('ArrowUp');
    if (ship.vy < -40) want.add('ArrowDown');
    return want;
  }
  if (dx > 30) want.add('ArrowRight');
  else if (dx < -30) want.add('ArrowLeft');
  if (dy > 30) want.add('ArrowDown');
  else if (dy < -30) want.add('ArrowUp');
  // Boost on long transits, when the caller says fuel allows it: the
  // far worlds are too slow to reach on plain thrust inside 180 s.
  // Never while braking, and never once the ship is already fast.
  if (boost && d > 500 && speed < 300) want.add('Shift');
  return want;
}

main().catch((e) => {
  console.error('SOAK CRASH:', e);
  process.exit(1);
});
