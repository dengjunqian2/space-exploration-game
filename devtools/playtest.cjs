// Starfall Frontier play-test (written for this build). Drives the real
// game in headless Chromium and checks the loop end to end: title,
// launch, thrust, autopilot, scanning a planet and an anomaly, docking
// and station actions, gas scooping, asteroid damage, solar flares,
// pause, overlays, the victory path and instant restart. No console or
// page errors, no failed or external requests.
const { chromium } = require('/home/hatch/workspace/pwtest2/node_modules/playwright-core');

const BASE = 'http://localhost:8080/index.html';
const results = [];
const errors = [];
const failedRequests = [];
const externalRequests = [];

function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(page, fn, timeoutMs, label) {
  const start = Date.now();
  for (;;) {
    if (await page.evaluate(fn)) return true;
    if (Date.now() - start > timeoutMs) throw new Error(`timeout waiting for ${label}`);
    await sleep(120);
  }
}

// scanTargetWithRetry: park the ship (park is a Node-side async function
// that reads current positions and teleports), hold Space until the
// TARGET planet is charted, retrying up to 3 times. Two things can go
// wrong that a plain waitFor cannot survive: a belt rock on the parking
// spot knocks the ship out of scan range — since v10 the scan PAUSES
// instead of resetting, but the parked ship never drifts back into
// range on its own, so the attempt still stalls — and the knock can
// push the ship toward a nearer world that gets charted instead (run 5:
// Tethys answered 7f, coral +8 / ice +12 are Tethys's yields, not
// Nereid's). The wait watches the TARGET planet, not the charted count,
// and aborts the attempt as soon as any other planet charts. Before each
// attempt the hold is emptied (setup), so a wrong-planet grant from a
// failed attempt never pollutes the successful attempt's cargo. Returns
// { ok, attempt, before, after } for the successful attempt (cargo
// snapshots), or { ok: false } — the caller's chart check then fails
// cleanly instead of crashing the run.
async function scanTargetWithRetry(page, g, park, targetId, setup) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    if (setup) await setup();
    const before = await g(() => ({ ...window.__game.ship.cargo }));
    const count0 = await g(() => window.__game.charted);
    await park();
    await page.keyboard.down('Space');
    let status = 'none';
    const start = Date.now();
    for (;;) {
      status = await g(({ id, count }) => {
        if (window.__game.debug.planet(id).charted) return 'target';
        if (window.__game.charted > count) return 'other';
        return 'none';
      }, { id: targetId, count: count0 });
      if (status !== 'none') break;
      if (Date.now() - start > 8000) break;
      await sleep(120);
    }
    await page.keyboard.up('Space');
    if (status === 'target') {
      const after = await g(() => ({ ...window.__game.ship.cargo }));
      return { ok: true, attempt, before, after };
    }
  }
  return { ok: false, attempt: 0, before: null, after: null };
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',
    args: ['--no-sandbox'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('requestfailed', (r) => failedRequests.push(r.url()));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://localhost:8080') && !u.startsWith('data:')) externalRequests.push(u);
  });

  await page.goto(BASE + '?seed=7', { waitUntil: 'load' });
  await sleep(600);
  const g = (fn, arg) => page.evaluate(fn, arg);

  // 1. Title shows on load.
  check('title shows on load', (await g(() => window.__game.state)) === 'title');

  // 2. ENTER launches the game.
  await page.keyboard.press('Enter');
  await sleep(300);
  check('ENTER launches play', (await g(() => window.__game.state)) === 'play');

  // 2b. The HUD gives the mission clock its own slot: the contracts
  // count ends well before the clock starts, and the cargo line ends
  // before the FUEL bar (v1/v2 ran them together).
  const hud = await g(() => window.__game.hudLayout());
  check('HUD clock has its own slot', hud && hud.timeX - hud.contractsEnd >= 20 && hud.planetsEnd < hud.contractsX, hud ? `planets ends ${hud.planetsEnd.toFixed(0)}, contracts ${hud.contractsX}–${hud.contractsEnd.toFixed(0)}, time at ${hud.timeX}` : 'no layout');
  check('HUD cargo ends before FUEL', hud && hud.cargoEnd <= hud.fuelX, hud ? `cargo ends ${hud.cargoEnd.toFixed(0)}, FUEL at ${hud.fuelX}` : 'no layout');

  // 2c. The star's label hides at the HUD's bottom edge: at this
  // stand-off its name sits 1 px below the old HUD rect (v3 drew it
  // there); the 12 px clearance band hides it.
  await g(() => window.__game.debug.teleport(3200, 2680));
  await sleep(300);
  const sunLabels = await g(() => window.__game.debugLabels().labels);
  check('Vela Prime label hides at the HUD edge', !sunLabels.some((l) => l.text === 'Vela Prime'), `labels: ${sunLabels.map((l) => l.text).join(', ')}`);

  // 3. Thrust moves the ship and builds speed.
  const x0 = await g(() => window.__game.ship.x);
  await page.keyboard.down('ArrowRight');
  await sleep(1200);
  const speed = await g(() => Math.hypot(window.__game.ship.vx, window.__game.ship.vy));
  const x1 = await g(() => window.__game.ship.x);
  check('thrust moves the ship', speed > 100 && x1 - x0 > 100, `speed ${speed.toFixed(0)}, moved ${(x1 - x0).toFixed(0)}`);
  await page.keyboard.up('ArrowRight');

  // 4. Boost burns fuel and raises the speed cap.
  const fuel0 = await g(() => window.__game.ship.fuel);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  let maxSpeed = 0;
  for (let i = 0; i < 10; i += 1) {
    await sleep(120);
    maxSpeed = Math.max(maxSpeed, await g(() => Math.hypot(window.__game.ship.vx, window.__game.ship.vy)));
  }
  await page.keyboard.up('Shift');
  await page.keyboard.up('ArrowRight');
  const fuel1 = await g(() => window.__game.ship.fuel);
  check('boost burns fuel and speeds up', maxSpeed > 340 && fuel1 < fuel0, `max ${maxSpeed.toFixed(0)}, fuel ${fuel0.toFixed(1)} -> ${fuel1.toFixed(1)}`);

  // 5. Clicking the map sets an autopilot destination.
  await page.mouse.click(900, 300);
  await sleep(200);
  const nav = await g(() => window.__game.world.navTarget);
  check('click sets autopilot', nav !== null, nav ? nav.label : 'none');
  // Cancel it with manual thrust.
  await page.keyboard.down('ArrowUp');
  await sleep(200);
  await page.keyboard.up('ArrowUp');
  const nav2 = await g(() => window.__game.world.navTarget);
  check('manual thrust cancels autopilot', nav2 === null);

  // 6. Scanning a planet charts it, pays credits and cargo, logs it.
  const auralis = await g(() => { const p = window.__game.debug.planet('auralis'); return { x: p.x, y: p.y, r: p.r }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: auralis.x, y: auralis.y });
  const credits0 = await g(() => window.__game.ship.credits);
  const log0 = await g(() => window.__game.log.length);
  await page.keyboard.down('Space');
  // 6a. The scan readout clears the planet's name label: at r+30 it
  // sat on top of the label on the survey shot (v3). Catch the readout
  // mid-scan and assert its rect does not touch the label's rect.
  const toRect = (l) => ({ x: l.x - l.w / 2, y: l.y - l.h / 2, w: l.w, h: l.h });
  const overlap = (a, b) => {
    const ra = toRect(a);
    const rb = toRect(b);
    return ra.x < rb.x + rb.w && ra.x + ra.w > rb.x && ra.y < rb.y + rb.h && ra.y + ra.h > rb.y;
  };
  let scanFrame = null;
  for (let i = 0; i < 40 && !scanFrame; i += 1) {
    const dbg = await g(() => window.__game.debugLabels());
    if (dbg.scanText) scanFrame = dbg;
    else await sleep(120);
  }
  const auralisLabel = scanFrame ? scanFrame.labels.find((l) => l.text === 'Auralis') : null;
  check('scan readout clears the target label', !!scanFrame && !!auralisLabel && !overlap(auralisLabel, scanFrame.scanText), scanFrame && auralisLabel ? `label y ${auralisLabel.y}, scan y ${scanFrame.scanText.y}` : 'no scan frame');
  await waitFor(page, () => window.__game.charted >= 1, 8000, 'planet charted');
  await page.keyboard.up('Space');
  const credits1 = await g(() => window.__game.ship.credits);
  const log1 = await g(() => window.__game.log.length);
  const cargo = await g(() => window.__game.ship.cargo);
  check('scan charts the planet', (await g(() => window.__game.charted)) === 1, `charted ${await g(() => window.__game.charted)}`);
  check('scan pays credits and cargo', credits1 > credits0 && (cargo.ice > 0 || cargo.xeno > 0), `credits ${credits0} -> ${credits1}, ice ${cargo.ice}`);
  check('scan writes the log', log1 > log0, `log ${log0} -> ${log1}`);
  check('contract First Light completes', await g(() => window.__game.world.contracts.find((c) => c.id === 'first-light').done), '');

  // 6c. A scan knocked out of range PAUSES instead of resetting (v10):
  // the ring holds its progress while the ship is out of range and
  // resumes when the same body is back in range — keep holding SPACE.
  // Cinder is scanned here (it is not one of the 7b–7h worlds), so the
  // charted count rises by one; later checks watch their own targets,
  // and the R restart in section 15 wipes the count anyway.
  const cinder = await g(() => { const p = window.__game.debug.planet('cinder'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: cinder.x, y: cinder.y });
  await page.keyboard.down('Space');
  await waitFor(page, () => {
    const s = window.__game.ship.scanning;
    return s && s.progress > 0.3;
  }, 8000, 'scan partway');
  const progressBefore = await g(() => window.__game.ship.scanning.progress);
  // Teleport far from every body while still holding SPACE: (400, 400)
  // is ~3,300 from Vela Prime, outside every orbit (max 2200) and
  // every belt, so nothing is in scan range there.
  await g(() => window.__game.debug.teleport(400, 400));
  await sleep(600);
  const nearWhilePaused = await g(() => window.__game.nearScan());
  const pausedScan = await g(() => {
    const s = window.__game.ship.scanning;
    return s ? { paused: s.paused, progress: s.progress, name: s.target.name } : null;
  });
  check('scan pauses out of range and holds progress', pausedScan && pausedScan.paused === true && Math.abs(pausedScan.progress - progressBefore) < 0.05 && pausedScan.name === 'Cinder' && nearWhilePaused === null, pausedScan ? `paused=${pausedScan.paused}, progress ${progressBefore.toFixed(2)} -> ${pausedScan.progress.toFixed(2)}, target ${pausedScan.name}, near=${nearWhilePaused}` : 'scan cleared');
  // Teleport back to the parking spot, still holding SPACE: the scan
  // resumes from the held progress. Cinder moves, so re-read its
  // position first.
  const cinder2 = await g(() => { const p = window.__game.debug.planet('cinder'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: cinder2.x, y: cinder2.y });
  // waitFor runs its function in the browser, so it cannot close over
  // the Node-side progressBefore — poll through g() with the value
  // passed as an argument instead.
  let resumed = false;
  const resumeStart = Date.now();
  while (Date.now() - resumeStart < 8000) {
    resumed = await g((pb) => {
      const s = window.__game.ship.scanning;
      return !!(s && s.paused === false && s.progress > pb + 0.1);
    }, progressBefore);
    if (resumed) break;
    await sleep(120);
  }
  check('paused scan resumes from held progress', resumed, `progress was ${progressBefore.toFixed(2)}`);
  // Knock it out a second time, then let go of SPACE: releasing
  // clears a paused scan (the reset rule survives — only the knock
  // itself pauses). Start a fresh scan and let it complete.
  await g(() => window.__game.debug.teleport(400, 400));
  await sleep(600);
  const pausedAgain = await g(() => {
    const s = window.__game.ship.scanning;
    return s ? s.paused === true : false;
  });
  await page.keyboard.up('Space');
  await sleep(300);
  const afterRelease = await g(() => window.__game.ship.scanning);
  check('releasing SPACE clears a paused scan', pausedAgain && afterRelease === null, `paused=${pausedAgain}, scanning=${afterRelease ? 'still set' : 'null'}`);
  const cinder3 = await g(() => { const p = window.__game.debug.planet('cinder'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: cinder3.x, y: cinder3.y });
  await page.keyboard.down('Space');
  await waitFor(page, () => window.__game.debug.planet('cinder').charted, 8000, 'Cinder charted');
  await page.keyboard.up('Space');
  check('fresh scan after release charts Cinder', (await g(() => window.__game.debug.planet('cinder').charted)) === true);

  // 7. Scanning an anomaly finds it.
  const anomaly = await g(() => { const a = window.__game.debug.anomaly('monolith'); return { x: a.x, y: a.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 60), anomaly);
  await page.keyboard.down('Space');
  await waitFor(page, () => window.__game.world.anomalies.find((a) => a.id === 'monolith').found, 8000, 'anomaly found');
  await page.keyboard.up('Space');
  check('scan finds the anomaly', true);

  // 7b. Scanning the new world Pyre charts it and yields platinum.
  // Pyre rides inside belt 1, so its parking can hold a rock: retry
  // if the scan is knocked out of range or charts the wrong world
  // (see scanTargetWithRetry).
  const pyreRes = await scanTargetWithRetry(page, g, async () => {
    const pyre = await g(() => { const p = window.__game.debug.planet('pyre'); return { x: p.x, y: p.y }; });
    await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: pyre.x, y: pyre.y });
  }, 'pyre', null);
  const platinum = pyreRes.after ? pyreRes.after.platinum : 0;
  check('scan charts Pyre', pyreRes.ok && (await g(() => window.__game.debug.planet('pyre').charted)) === true);
  check('Pyre survey yields platinum', platinum > 0, `platinum ${platinum}`);

  // 7c. Scanning the new far world Vesper charts it and yields relics.
  // The wait watches Vesper itself, not the charted count: an earlier
  // scan's retry can chart an extra world, which would satisfy a count
  // wait without charting Vesper (see scanTargetWithRetry). The relic
  // assertion is the scan's own delta, not the cumulative cargo.
  const vesperRes = await scanTargetWithRetry(page, g, async () => {
    const vesper = await g(() => { const p = window.__game.debug.planet('vesper'); return { x: p.x, y: p.y }; });
    await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), { x: vesper.x, y: vesper.y });
  }, 'vesper', null);
  const relics = vesperRes.after ? vesperRes.after.relic - vesperRes.before.relic : 0;
  check('scan charts Vesper', vesperRes.ok && (await g(() => window.__game.debug.planet('vesper').charted)) === true);
  check('Vesper survey yields relics', relics > 0, `relics +${relics}`);

  // 7d. Scanning the new far world Nocturne charts it and yields relics
  // and helium. It is the farthest orbit the world allows (2200): the
  // ship clamps to y 4320, so a 2350 orbit would drift out of the world.
  // Park on Nocturne's far side from its moon Umbra (v8): Umbra rides
  // 130 units off the night world, and the blind "120 below Nocturne"
  // parking put the ship on top of the moon whenever it swung through
  // the bottom of its orbit — the scan then charted Umbra, not
  // Nocturne (relics 4, helium 0, Nocturne uncharted). From the far
  // side Nocturne is nearer than its moon, so the scan targets it.
  // The wait watches Nocturne itself, not the charted count (see 7c),
  // and the relic assertion is the scan's own delta: Nocturne grants
  // 2 relics and 8 helium, so the delta reads relics +2, helium +8.
  const nocturneRes = await scanTargetWithRetry(page, g, async () => {
    const nocturne = await g(() => {
      const p = window.__game.debug.planet('nocturne');
      const u = window.__game.debug.planet('umbra');
      return { nx: p.x, ny: p.y, ux: u.x, uy: u.y };
    });
    const odx = nocturne.nx - nocturne.ux;
    const ody = nocturne.ny - nocturne.uy;
    const od = Math.hypot(odx, ody);
    await g(({ x, y }) => window.__game.debug.teleport(x, y), { x: nocturne.nx + (odx / od) * 120, y: nocturne.ny + (ody / od) * 120 });
  }, 'nocturne', null);
  const relics2 = nocturneRes.after ? nocturneRes.after.relic - nocturneRes.before.relic : 0;
  const heliumN = nocturneRes.after ? nocturneRes.after.helium - nocturneRes.before.helium : 0;
  check('scan charts Nocturne', nocturneRes.ok && (await g(() => window.__game.debug.planet('nocturne').charted)) === true);
  check('Nocturne survey yields relics and helium', relics2 >= 2 && heliumN > 0, `relics +${relics2}, helium +${heliumN}`);

  // 7e. Scanning the new moon Wisp charts it and yields helium and ice.
  // Wisp circles Zephyr, so park on the moon's far side from the giant:
  // from there the moon is nearer than Zephyr itself, so the scan
  // targets the moon, not its host. The hold is emptied first: the
  // moon sits inside Zephyr's scoop range, so the 2.6 s scan also
  // scoops ~8 helium, and with the 44 units already aboard the survey
  // grants would hit the 60-unit cap and the ice would be lost (the
  // grant order is helium first, ice second). The helium delta is a
  // floor, not exact — survey 8 plus at least 7.8 scooped over the
  // scan — while the ice delta is exact.
  // Wisp's parking reaches belt 3, so a rock can knock the scan out
  // of range or onto the wrong world: retry if it does (see
  // scanTargetWithRetry). The hold is emptied per attempt, so the
  // successful attempt's helium and ice deltas are exact.
  const wispRes = await scanTargetWithRetry(page, g, async () => {
    const wisp = await g(() => {
      const w = window.__game.debug.planet('wisp');
      const z = window.__game.debug.planet('zephyr');
      return { wx: w.x, wy: w.y, zx: z.x, zy: z.y };
    });
    const wdx = wisp.wx - wisp.zx;
    const wdy = wisp.wy - wisp.zy;
    const wd = Math.hypot(wdx, wdy);
    await g(({ x, y }) => window.__game.debug.teleport(x, y), { x: wisp.wx + (wdx / wd) * 120, y: wisp.wy + (wdy / wd) * 120 });
  }, 'wisp', async () => {
    await g(() => { for (const k of ['titanium', 'helium', 'ice', 'xeno', 'relic', 'platinum', 'coral']) window.__game.debug.setCargo(k, 0); });
  });
  const heW = wispRes.after ? wispRes.after.helium - wispRes.before.helium : 0;
  const iceW = wispRes.after ? wispRes.after.ice - wispRes.before.ice : 0;
  check('scan charts Wisp', wispRes.ok && (await g(() => window.__game.debug.planet('wisp').charted)) === true);
  check('Wisp survey yields helium and ice', wispRes.ok && heW >= 15 && iceW === 4, `helium +${heW.toFixed(1)}, ice +${iceW}`);

  // 7f. Scanning the new moon Nereid charts it and yields star coral
  // and ice. Like Wisp it is scanned from the far side of its host:
  // from there the moon is nearer than Tethys itself, so the scan
  // targets the moon, not the ocean world. The hold is emptied first
  // so the grants are exact — unlike Wisp, Nereid sits far from
  // Zephyr, so no scooping inflates the helium mid-scan (there is no
  // helium here at all: coral 4, ice 6).
  // Nereid's parking reaches belt 3, so a rock can knock the scan out
  // of range or onto the wrong world: retry if it does (see
  // scanTargetWithRetry). The hold is emptied per attempt, so the
  // successful attempt's coral and ice deltas are exact.
  const nereidRes = await scanTargetWithRetry(page, g, async () => {
    const nereid = await g(() => {
      const n = window.__game.debug.planet('nereid');
      const t = window.__game.debug.planet('tethys');
      return { nx: n.x, ny: n.y, tx: t.x, ty: t.y };
    });
    const ndx = nereid.nx - nereid.tx;
    const ndy = nereid.ny - nereid.ty;
    const nd = Math.hypot(ndx, ndy);
    await g(({ x, y }) => window.__game.debug.teleport(x, y), { x: nereid.nx + (ndx / nd) * 120, y: nereid.ny + (ndy / nd) * 120 });
  }, 'nereid', async () => {
    await g(() => { for (const k of ['titanium', 'helium', 'ice', 'xeno', 'relic', 'platinum', 'coral']) window.__game.debug.setCargo(k, 0); });
  });
  const coN = nereidRes.after ? nereidRes.after.coral - nereidRes.before.coral : 0;
  const iceN = nereidRes.after ? nereidRes.after.ice - nereidRes.before.ice : 0;
  check('scan charts Nereid', nereidRes.ok && (await g(() => window.__game.debug.planet('nereid').charted)) === true);
  check('Nereid survey yields star coral and ice', nereidRes.ok && coN === 4 && iceN === 6, `coral +${coN}, ice +${iceN}`);

  // 7g. Scanning the new moon Umbra charts it and yields relics and
  // platinum. Same far-side pattern as Nereid: from there the moon is
  // nearer than Nocturne itself, so the scan targets the moon, not the
  // night world. The hold is emptied first so the grants are exact —
  // Umbra sits far from Zephyr, so no scooping inflates anything
  // (relic 2, platinum 4: the Reach's second platinum source).
  // This check assumes Umbra is still uncharted: 7d must chart
  // Nocturne, not its moon — if 7d's parking ever steals Umbra, this
  // check charts Nocturne instead and the platinum delta reads 0.
  // The wait watches Umbra itself, not the charted count: an earlier
  // scan's retry can chart an extra world, which would satisfy a count
  // wait without charting Umbra (run 6: 7f's retry charted Tethys, so
  // 7g's count wait returned at once and Umbra stayed uncharted).
  const umbraRes = await scanTargetWithRetry(page, g, async () => {
    const umbra = await g(() => {
      const u = window.__game.debug.planet('umbra');
      const n = window.__game.debug.planet('nocturne');
      return { ux: u.x, uy: u.y, nx: n.x, ny: n.y };
    });
    const udx = umbra.ux - umbra.nx;
    const udy = umbra.uy - umbra.ny;
    const ud = Math.hypot(udx, udy);
    await g(({ x, y }) => window.__game.debug.teleport(x, y), { x: umbra.ux + (udx / ud) * 120, y: umbra.uy + (udy / ud) * 120 });
  }, 'umbra', async () => {
    await g(() => { for (const k of ['titanium', 'helium', 'ice', 'xeno', 'relic', 'platinum', 'coral']) window.__game.debug.setCargo(k, 0); });
  });
  const reU = umbraRes.after ? umbraRes.after.relic - umbraRes.before.relic : 0;
  const ptU = umbraRes.after ? umbraRes.after.platinum - umbraRes.before.platinum : 0;
  check('scan charts Umbra', umbraRes.ok && (await g(() => window.__game.debug.planet('umbra').charted)) === true);
  check('Umbra survey yields relics and platinum', reU === 2 && ptU === 4, `relic +${reU}, platinum +${ptU}`);

  // 7h. Scanning the new moon Mistral charts it and yields xenobio
  // and ice. Same far-side pattern as Wisp: from there the moon is
  // nearer than Zephyr itself, so the scan targets the moon, not the
  // gas giant. Mistral rides 230 units off Zephyr (past Wisp's 150),
  // so the far-side parking puts the ship 350 from Zephyr's centre —
  // inside its scoop range — and the 2.6 s scan scoops helium too,
  // like Wisp. The hold is emptied first; the xeno and ice deltas are
  // exact, the helium delta is a floor. Wisp can sit in the same
  // direction, but it is never nearer: the ship is 120 from Mistral
  // and at least 200 from Wisp, so Mistral always wins the nearest
  // target.
  // Mistral's parking reaches belt 3, so a rock can knock the scan out
  // of range or onto the wrong world: retry if it does (see
  // scanTargetWithRetry). The hold is emptied per attempt, so the
  // successful attempt's xeno and ice deltas are exact.
  const mistralRes = await scanTargetWithRetry(page, g, async () => {
    const mistral = await g(() => {
      const m = window.__game.debug.planet('mistral');
      const z = window.__game.debug.planet('zephyr');
      return { mx: m.x, my: m.y, zx: z.x, zy: z.y };
    });
    const mdx = mistral.mx - mistral.zx;
    const mdy = mistral.my - mistral.zy;
    const md = Math.hypot(mdx, mdy);
    await g(({ x, y }) => window.__game.debug.teleport(x, y), { x: mistral.mx + (mdx / md) * 120, y: mistral.my + (mdy / md) * 120 });
  }, 'mistral', async () => {
    await g(() => { for (const k of ['titanium', 'helium', 'ice', 'xeno', 'relic', 'platinum', 'coral']) window.__game.debug.setCargo(k, 0); });
  });
  const xeM = mistralRes.after ? mistralRes.after.xeno - mistralRes.before.xeno : 0;
  const iceM = mistralRes.after ? mistralRes.after.ice - mistralRes.before.ice : 0;
  const heM = mistralRes.after ? mistralRes.after.helium - mistralRes.before.helium : 0;
  check('scan charts Mistral', mistralRes.ok && (await g(() => window.__game.debug.planet('mistral').charted)) === true);
  check('Mistral survey yields xenobio and ice', mistralRes.ok && xeM === 6 && iceM === 6 && heM >= 5, `xeno +${xeM}, ice +${iceM}, helium +${heM.toFixed(1)} (scooped)`);

  // 8. Gas scooping near Zephyr adds helium-3.
  const zephyr = await g(() => { const p = window.__game.debug.planet('zephyr'); return { x: p.x, y: p.y, r: p.r }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 200), { x: zephyr.x, y: zephyr.y });
  const he0 = await g(() => window.__game.ship.cargo.helium);
  await sleep(2500);
  const he1 = await g(() => window.__game.ship.cargo.helium);
  check('scooping adds helium-3', he1 > he0, `helium ${he0.toFixed(1)} -> ${he1.toFixed(1)}`);

  // 9. An asteroid strike dents the hull. Re-plant the ship on the
  // rock until a hit lands: the rock drifts, and one pass may miss.
  const hull0 = await g(() => window.__game.ship.hull);
  let hull1 = hull0;
  for (let i = 0; i < 12 && hull1 >= hull0; i += 1) {
    await g(() => {
      const r = window.__game.world.asteroids[0];
      window.__game.ship.invuln = 0;
      window.__game.debug.teleport(r.x, r.y);
    });
    await sleep(400);
    hull1 = await g(() => window.__game.ship.hull);
  }
  check('asteroid strike dents the hull', hull1 < hull0, `hull ${hull0} -> ${hull1}`);

  // 10. Solar flare warning fires on schedule. Force the flare idle
  // first: if this section lands inside a warn or active window,
  // setting nextAt is ignored (and overwritten when the active ends),
  // so the warn wait would time out. The warn lasts 5 s and the
  // active 4 s, so idle returns within ~10 s; the natural warn can
  // only help the wait that follows.
  await waitFor(page, () => window.__game.flarePhase() === 'idle', 12000, 'flare idle');
  await g(() => { window.__game.world.flare.nextAt = window.__game.world.time + 0.2; });
  await waitFor(page, () => window.__game.flarePhase() === 'warn', 8000, 'flare warning');
  check('solar flare warning fires', true);
  await waitFor(page, () => window.__game.flarePhase() === 'active', 12000, 'flare active');
  check('solar flare goes active', true);

  // 11. Docking at a station opens the station screen; refuel works.
  const station = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), station);
  await page.keyboard.press('KeyE');
  await sleep(400);
  check('E docks at the station', (await g(() => window.__game.state)) === 'docked', `state=${await g(() => window.__game.state)}`);
  const fuelBefore = await g(() => window.__game.ship.fuel);
  // Click the Refuel button (first button, top-left of the dock panel).
  await page.mouse.click(640 - 300 + 145, 300 + 20);
  await sleep(300);
  const fuelAfter = await g(() => window.__game.ship.fuel);
  check('refuel fills the tank', fuelAfter > fuelBefore, `fuel ${fuelBefore.toFixed(1)} -> ${fuelAfter.toFixed(1)}`);
  // Undock with E.
  await page.keyboard.press('KeyE');
  await sleep(300);
  check('E undocks', (await g(() => window.__game.state)) === 'play', `state=${await g(() => window.__game.state)}`);

  // 11b. The new station docks too.
  const anchorage = await g(() => { const s = window.__game.debug.station('anchorage'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), anchorage);
  await page.keyboard.press('KeyE');
  await sleep(400);
  check('E docks at Tethys Anchorage', (await g(() => window.__game.state)) === 'docked' && (await g(() => window.__game.dockedAt())) === 'anchorage', `state=${await g(() => window.__game.state)}`);
  await page.keyboard.press('KeyE');
  await sleep(300);
  check('E undocks from the Anchorage', (await g(() => window.__game.state)) === 'play');

  // 12. Overlays: contracts, log, help open and close.
  await page.keyboard.press('KeyC');
  await sleep(200);
  check('C opens contracts', (await g(() => window.__game.state)) === 'contracts');
  await page.keyboard.press('KeyC');
  await sleep(200);
  check('C closes contracts', (await g(() => window.__game.state)) === 'play');
  await page.keyboard.press('KeyL');
  await sleep(200);
  check('L opens the log', (await g(() => window.__game.state)) === 'log');
  await page.keyboard.press('Escape');
  await sleep(200);
  check('ESC closes the log', (await g(() => window.__game.state)) === 'play');
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H opens help', (await g(() => window.__game.state)) === 'help');
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H closes help', (await g(() => window.__game.state)) === 'play');

  // 13. P pauses and resumes.
  await page.keyboard.press('KeyP');
  await sleep(200);
  check('P pauses', (await g(() => window.__game.state)) === 'paused');
  await page.keyboard.press('KeyP');
  await sleep(200);
  check('P resumes', (await g(() => window.__game.state)) === 'play');

  // 14. The victory path: chart everything, find the relic, dock at home.
  await g(() => window.__game.debug.chartAll());
  const relic = await g(() => { const a = window.__game.debug.anomaly('relic'); return { x: a.x, y: a.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 60), relic);
  await page.keyboard.down('Space');
  await waitFor(page, () => window.__game.world.anomalies.find((a) => a.id === 'relic').found, 8000, 'relic found');
  await page.keyboard.up('Space');
  check('relic found, survey ready', (await g(() => window.__game.world.won)) === true);
  check('System Master completes at 17 planets', await g(() => window.__game.world.contracts.find((c) => c.id === 'system-master').done));
  const home = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), home);
  await page.keyboard.press('KeyE');
  await waitFor(page, () => window.__game.state === 'victory', 5000, 'victory screen');
  check('docking at home files the victory', true);
  // 14a. No world label shows through the victory stats panel:
  // "▣ Meridian Gate" ghosted through it in v3 (the panel is only
  // 0.88 alpha). The ship is docked at home, so Meridian's label sits
  // squarely behind the panel.
  const panelLabels = await g(() => window.__game.debugLabels().labels);
  const statsPanel = { x: 360, y: 200, w: 560, h: 400 };
  const behindPanel = panelLabels.filter((l) => {
    const r = toRect(l);
    return r.x < statsPanel.x + statsPanel.w && r.x + r.w > statsPanel.x && r.y < statsPanel.y + statsPanel.h && r.y + r.h > statsPanel.y;
  });
  check('no label behind the victory stats panel', behindPanel.length === 0, behindPanel.map((l) => l.text).join(', ') || 'none');
  const stats = await g(() => window.__game.world.stats);
  check('victory stats recorded', stats.scans >= 14 && stats.discoveries >= 15, `scans ${stats.scans}, discoveries ${stats.discoveries}`);
  // 14b. No world label sits behind the victory title: "✓ Auralis"
  // peeked out behind "GRAND SURVEY FILED" in v3. Park the ship so
  // Auralis's label falls squarely in the title band (its label would
  // be drawn there in v3) and assert the band stays clear.
  const auralis2 = await g(() => { const p = window.__game.debug.planet('auralis'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 150), auralis2);
  await sleep(300);
  const victoryLabels = await g(() => window.__game.debugLabels().labels);
  const titleBand = { x: 200, y: 86, w: 880, h: 100 };
  const behindTitle = victoryLabels.filter((l) => {
    const r = toRect(l);
    return r.x < titleBand.x + titleBand.w && r.x + r.w > titleBand.x && r.y < titleBand.y + titleBand.h && r.y + r.h > titleBand.y;
  });
  check('no label behind the victory title', behindTitle.length === 0, behindTitle.map((l) => l.text).join(', ') || 'none');

  // 15. R restarts instantly with a clean state.
  await page.keyboard.press('KeyR');
  await sleep(400);
  check('R restarts with a clean state', (await g(() => window.__game.state)) === 'play' && (await g(() => window.__game.charted)) === 0, `state=${await g(() => window.__game.state)}, charted=${await g(() => window.__game.charted)}`);

  // 15b. The new upgrades: the Tractor Beam extends scan range, the
  // Afterburner cuts boost fuel burn. Fresh state after the restart.
  await g(() => window.__game.debug.giveCredits(2000));
  // Measure a 1 s boost burn with no Afterburner first.
  const fuelB0 = await g(() => window.__game.ship.fuel);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  await sleep(1000);
  await page.keyboard.up('Shift');
  await page.keyboard.up('ArrowRight');
  const fuelB1 = await g(() => window.__game.ship.fuel);
  const burnPlain = fuelB0 - fuelB1;
  // Without the Tractor Beam, Zephyr is out of scan range at 280 units
  // (surface distance). Park 372 from Zephyr's centre in the direction
  // clearest of every other scannable: the restart in section 15 left
  // the whole system uncharted, so Pyre, the moons or any other world
  // near the spot would answer nearScan() instead of nothing (or
  // instead of Zephyr). Twenty-four candidate directions are tried and
  // the one whose nearest other body is farthest wins; it must clear
  // 295 units, so Zephyr at 280 stays the nearest once the beam
  // extends the range to 310, and nothing is in the 250 range without
  // it. Anomalies count too, at centre distance (their range is 170,
  // so 295 is ample margin for them as well).
  const parkClearOfAll = async () => {
    const pos = await g(() => {
      const w = window.__game.world;
      const z = w.planets.find((p) => p.id === 'zephyr');
      const others = w.planets.filter((p) => p.id !== 'zephyr' && !p.charted).map((p) => ({ x: p.x, y: p.y, r: p.r }));
      const anoms = w.anomalies.filter((a) => !a.found).map((a) => ({ x: a.x, y: a.y }));
      return { zx: z.x, zy: z.y, zr: z.r, others, anoms };
    });
    let best = null;
    for (let i = 0; i < 24; i += 1) {
      const a = (i * Math.PI) / 12;
      const x = pos.zx + Math.cos(a) * (pos.zr + 280);
      const y = pos.zy + Math.sin(a) * (pos.zr + 280);
      let minD = Infinity;
      for (const o of pos.others) minD = Math.min(minD, Math.hypot(x - o.x, y - o.y) - o.r);
      for (const an of pos.anoms) minD = Math.min(minD, Math.hypot(x - an.x, y - an.y));
      if (!best || minD > best.minD) best = { x, y, minD };
    }
    if (!best || best.minD < 295) throw new Error(`no clear parking near Zephyr, best ${best ? best.minD.toFixed(0) : 'none'}`);
    await g(({ px, py }) => window.__game.debug.teleport(px, py), { px: best.x, py: best.y });
    return best.minD;
  };
  await parkClearOfAll();
  check('no scan range without the Tractor Beam', (await g(() => window.__game.nearScan())) === null, `near=${await g(() => window.__game.nearScan())}`);
  // Dock at Meridian and buy both upgrades.
  const home2 = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), home2);
  await page.keyboard.press('KeyE');
  await sleep(400);
  await page.mouse.click(640, 629);
  await sleep(300);
  check('Tractor Beam installs', (await g(() => window.__game.world.upgrades.tractor)) === 1);
  await page.mouse.click(640, 663);
  await sleep(300);
  check('Afterburner installs', (await g(() => window.__game.world.upgrades.afterburner)) === 1);
  // Undock and re-check the scan from the same stand-off (280 units
  // from Zephyr, clear of every other body, so no other world is the
  // nearest scannable).
  await page.keyboard.press('KeyE');
  await sleep(300);
  await parkClearOfAll();
  check('Tractor Beam reaches Zephyr at 280 units', (await g(() => window.__game.nearScan())) === 'Zephyr', `near=${await g(() => window.__game.nearScan())}`);
  // Refuel, then measure the boosted burn again.
  const home3 = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), home3);
  await page.keyboard.press('KeyE');
  await sleep(400);
  await page.mouse.click(640 - 300 + 145, 300 + 20);
  await sleep(300);
  await page.keyboard.press('KeyE');
  await sleep(300);
  const fuelA0 = await g(() => window.__game.ship.fuel);
  await page.keyboard.down('ArrowRight');
  await page.keyboard.down('Shift');
  await sleep(1000);
  await page.keyboard.up('Shift');
  await page.keyboard.up('ArrowRight');
  const fuelA1 = await g(() => window.__game.ship.fuel);
  const burnAfter = fuelA0 - fuelA1;
  check('Afterburner cuts boost fuel burn', burnAfter < burnPlain * 0.75, `burn ${burnPlain.toFixed(1)} -> ${burnAfter.toFixed(1)}`);

  // 15c. The Anomaly Hunter contract pays at 8 finds — and the relic
  // contract still waits for the relic itself.
  await g(() => {
    const ids = ['wayfarer', 'asha', 'blackbox', 'frozen-signal', 'crystal', 'relay', 'ghost', 'void-bloom'];
    for (const id of ids) window.__game.debug.findAnomaly(id);
  });
  check('Anomaly Hunter completes at 8 finds', await g(() => window.__game.world.contracts.find((c) => c.id === 'anomaly-hunter').done));
  check('relic contract waits for the relic', !(await g(() => window.__game.world.contracts.find((c) => c.id === 'starfall').done)));
  // The Deep Survey tier pays at 12 finds: the 8 above plus four
  // more make 12 (the Monolith from check 7 was wiped by the R
  // restart in section 15, so it counts again here).
  await g(() => {
    for (const id of ['monolith', 'whisper', 'silence', 'glass']) window.__game.debug.findAnomaly(id);
  });
  check('Deep Survey completes at 12 finds', await g(() => window.__game.world.contracts.find((c) => c.id === 'deep-survey').done));

  // 15e. The Anomaly Master tier pays at 16 finds: the 12 above plus
  // the last four (Archive, Echo, Choir, Relic) make 16. It is not
  // done at 15.
  await g(() => {
    for (const id of ['archive', 'echo', 'choir']) window.__game.debug.findAnomaly(id);
  });
  check('Anomaly Master waits at 15 finds', !(await g(() => window.__game.world.contracts.find((c) => c.id === 'anomaly-master').done)));
  await g(() => window.__game.debug.findAnomaly('relic'));
  check('Anomaly Master completes at 16 finds', await g(() => window.__game.world.contracts.find((c) => c.id === 'anomaly-master').done));

  // 15d. Station discount: Cinder Dock cuts the ION ENGINE 20%.
  // Engine level 1 costs 150 list, 120 at the Dock.
  const dock = await g(() => { const s = window.__game.debug.station('cinder-dock'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), dock);
  await page.keyboard.press('KeyE');
  await sleep(400);
  check('E docks at Cinder Dock', (await g(() => window.__game.state)) === 'docked' && (await g(() => window.__game.dockedAt())) === 'cinder-dock', `state=${await g(() => window.__game.state)}`);
  const creditsD0 = await g(() => window.__game.ship.credits);
  await page.mouse.click(640, 425);
  await sleep(300);
  const creditsD1 = await g(() => window.__game.ship.credits);
  check('Cinder Dock sells the engine 20% off', (await g(() => window.__game.world.upgrades.engine)) === 1 && creditsD0 - creditsD1 === 120, `credits ${creditsD0} -> ${creditsD1}`);
  await page.keyboard.press('KeyE');
  await sleep(300);
  check('E undocks from Cinder Dock', (await g(() => window.__game.state)) === 'play');

  // 16. The v5 label fixes: world labels hide behind every full-screen
  // panel, and a label half or more off the screen is not drawn.
  // Park the ship by Meridian Gate, whose label sits at screen
  // (640, 354) — inside every panel rect below.
  const home4 = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), home4);
  await page.keyboard.press('KeyE');
  await sleep(400);
  const behindRect = (labels, rect) => labels.filter((l) => {
    const r = toRect(l);
    return r.x < rect.x + rect.w && r.x + r.w > rect.x && r.y < rect.y + rect.h && r.y + r.h > rect.y;
  });
  const dockedLabels = await g(() => window.__game.debugLabels().labels);
  const behindDocked = behindRect(dockedLabels, { x: 320, y: 120, w: 640, h: 600 });
  check('no label behind the docked panel', behindDocked.length === 0, behindDocked.map((l) => l.text).join(', ') || 'none');
  await page.keyboard.press('KeyE');
  await sleep(300);
  check('E undocks after the docked-panel check', (await g(() => window.__game.state)) === 'play');
  await page.keyboard.press('KeyC');
  await sleep(200);
  const contractsLabels = await g(() => window.__game.debugLabels().labels);
  const behindContracts = behindRect(contractsLabels, { x: 320, y: 130, w: 640, h: 480 });
  check('no label behind the contracts panel', behindContracts.length === 0, behindContracts.map((l) => l.text).join(', ') || 'none');
  await page.keyboard.press('KeyC');
  await sleep(200);
  await page.keyboard.press('KeyL');
  await sleep(200);
  const logLabels = await g(() => window.__game.debugLabels().labels);
  const behindLog = behindRect(logLabels, { x: 280, y: 90, w: 720, h: 620 });
  check('no label behind the log panel', behindLog.length === 0, behindLog.map((l) => l.text).join(', ') || 'none');
  await page.keyboard.press('Escape');
  await sleep(200);
  await page.keyboard.press('KeyH');
  await sleep(200);
  const helpLabels = await g(() => window.__game.debugLabels().labels);
  const behindHelp = behindRect(helpLabels, { x: 320, y: 110, w: 640, h: 520 });
  check('no label behind the help panel', behindHelp.length === 0, behindHelp.map((l) => l.text).join(', ') || 'none');
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H closes help after the panel check', (await g(() => window.__game.state)) === 'play');

  // 16e. The game-over stats panel hides labels too: die on a rock,
  // then park the ship so Auralis's label lands inside the panel.
  await g(() => {
    window.__game.ship.hull = 1;
    window.__game.ship.invuln = 0;
    const r = window.__game.world.asteroids[0];
    window.__game.debug.teleport(r.x, r.y);
  });
  await waitFor(page, () => window.__game.state === 'over', 8000, 'game over');
  check('asteroid strike ends the run', true);
  const auralis3 = await g(() => { const p = window.__game.debug.planet('auralis'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y - 200), auralis3);
  await sleep(300);
  const overLabels = await g(() => window.__game.debugLabels().labels);
  const behindOver = behindRect(overLabels, { x: 360, y: 230, w: 560, h: 400 });
  check('no label behind the game-over stats panel', behindOver.length === 0, behindOver.map((l) => l.text).join(', ') || 'none');
  await page.keyboard.press('KeyR');
  await sleep(400);
  check('R restarts after game over', (await g(() => window.__game.state)) === 'play' && (await g(() => window.__game.charted)) === 0);

  // 16f. Station buy prices: Cinder Dock pays 1.5x for titanium,
  // Zephyr Rig 1.5x for helium-3, Tethys Anchorage 1.5x for star
  // coral, Meridian Gate pays the list price. Fresh state after the
  // restart; give the ship credits and cargo, dock, sell, compare.
  await g(() => window.__game.debug.giveCredits(2000));
  async function sellAt(stationId) {
    const s = await g((id) => { const st = window.__game.debug.station(id); return { x: st.x, y: st.y }; }, stationId);
    await g(({ x, y }) => window.__game.debug.teleport(x + 100, y), s);
    await page.keyboard.press('KeyE');
    await sleep(400);
    const before = await g(() => window.__game.ship.credits);
    await page.mouse.click(640 - 300 + 145, 354 + 20);
    await sleep(300);
    const after = await g(() => window.__game.ship.credits);
    await page.keyboard.press('KeyE');
    await sleep(300);
    return after - before;
  }
  await g(() => { window.__game.debug.setCargo('titanium', 10); window.__game.debug.setCargo('helium', 10); });
  const cinderGain = await sellAt('cinder-dock');
  check('Cinder Dock pays 1.5x for titanium', cinderGain === 180, `gain ${cinderGain} (10 Ti × 9 + 10 He3 × 9)`);
  await g(() => { window.__game.debug.setCargo('titanium', 10); window.__game.debug.setCargo('helium', 10); });
  const meridianGain = await sellAt('meridian');
  check('Meridian Gate pays the list price', meridianGain === 150, `gain ${meridianGain} (10 Ti × 6 + 10 He3 × 9)`);
  await g(() => { window.__game.debug.setCargo('helium', 10); });
  const zephyrGain = await sellAt('zephyr-rig');
  check('Zephyr Rig pays 1.5x for helium-3', zephyrGain === 135, `gain ${zephyrGain} (10 He3 × 13.5)`);
  await g(() => { window.__game.debug.setCargo('coral', 10); });
  const anchorageGain = await sellAt('anchorage');
  check('Tethys Anchorage pays 1.5x for star coral', anchorageGain === 210, `gain ${anchorageGain} (10 Coral × 21)`);

  // 16g. A label half or more off the screen is not drawn: find the
  // Monolith of Kess so its name label draws, then park the ship so
  // the label sits at the left edge (its centre is at screen x = 0,
  // half the label off-screen), and the same label fully on-screen
  // still draws.
  await g(() => window.__game.debug.findAnomaly('monolith'));
  const kess = await g(() => { const a = window.__game.debug.anomaly('monolith'); return { x: a.x, y: a.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x + 640, y), kess);
  await sleep(300);
  const edgeLabels = await g(() => window.__game.debugLabels().labels);
  check('half-off-screen label is hidden', !edgeLabels.some((l) => l.text === 'Monolith of Kess'), `labels: ${edgeLabels.map((l) => l.text).join(', ')}`);
  await g(({ x, y }) => window.__game.debug.teleport(x + 580, y), kess);
  await sleep(300);
  const inLabels = await g(() => window.__game.debugLabels().labels);
  check('fully on-screen label still draws', inLabels.some((l) => l.text === 'Monolith of Kess'), `labels: ${inLabels.map((l) => l.text).join(', ')}`);

  // 16h. Hard mode: H on the title screen toggles it, and a hard run
  // starts its first flare at 30 s (not 45 s) and burns thrust fuel
  // faster (2.0/s, not 1.4/s).
  await page.goto(BASE + '?seed=7', { waitUntil: 'load' });
  await sleep(600);
  check('title shows after reload', (await g(() => window.__game.state)) === 'title');
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H turns hard mode on', (await g(() => window.__game.hardMode())) === true);
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H turns hard mode off again', (await g(() => window.__game.hardMode())) === false);
  await page.keyboard.press('KeyH');
  await sleep(200);
  check('H turns hard mode back on', (await g(() => window.__game.hardMode())) === true);
  await page.keyboard.press('Enter');
  await sleep(300);
  check('hard run starts its first flare at 30 s', (await g(() => window.__game.world.flare.nextAt)) === 30, `nextAt ${await g(() => window.__game.world.flare.nextAt)}`);
  const fuelH0 = await g(() => window.__game.ship.fuel);
  await page.keyboard.down('ArrowRight');
  await sleep(1000);
  await page.keyboard.up('ArrowRight');
  const fuelH1 = await g(() => window.__game.ship.fuel);
  const burnHard = fuelH0 - fuelH1;
  // The same 1 s thrust burn in standard mode, for the ratio.
  await page.goto(BASE + '?seed=7', { waitUntil: 'load' });
  await sleep(600);
  await page.keyboard.press('Enter');
  await sleep(300);
  check('standard run starts its first flare at 45 s', (await g(() => window.__game.world.flare.nextAt)) === 45, `nextAt ${await g(() => window.__game.world.flare.nextAt)}`);
  const fuelS0 = await g(() => window.__game.ship.fuel);
  await page.keyboard.down('ArrowRight');
  await sleep(1000);
  await page.keyboard.up('ArrowRight');
  const fuelS1 = await g(() => window.__game.ship.fuel);
  const burnStandard = fuelS0 - fuelS1;
  check('hard mode burns thrust fuel faster', burnHard > burnStandard * 1.25, `burn ${burnStandard.toFixed(2)} -> ${burnHard.toFixed(2)}`);

  // 17. The v6 render fixes: the station ring glyph hides behind the
  // hint banner and the log panel, and the early-game controls hint
  // clears the log panel's top edge.
  // 17a. The ring glyph hides behind the hint banner: force a flare
  // warning (the banner shows), then park the ship so Meridian Gate's
  // ring sits at screen (640, 108), squarely inside the banner.
  await g(() => { window.__game.world.flare.nextAt = window.__game.world.time + 0.2; });
  await waitFor(page, () => window.__game.flarePhase() === 'warn', 8000, 'flare warning for the banner check');
  const meridian = await g(() => { const s = window.__game.debug.station('meridian'); return { x: s.x, y: s.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 292), meridian);
  await sleep(300);
  const bannerDbg = await g(() => window.__game.debugLabels());
  const bannerGlyph = bannerDbg.glyphs.filter((gl) => gl.text === 'Meridian Gate');
  check('station ring hides behind the hint banner', bannerGlyph.length === 0, bannerDbg.glyphs.map((gl) => `${gl.text}@${gl.x.toFixed(0)},${gl.y.toFixed(0)}`).join('; ') || 'no glyphs');
  // 17b. The ring glyph hides behind the log panel: park the ship so
  // Meridian Gate's ring sits at screen (200, 700), inside the panel.
  await g(({ x, y }) => window.__game.debug.teleport(x + 440, y - 300), meridian);
  await sleep(300);
  const logDbg = await g(() => window.__game.debugLabels());
  const logGlyph = logDbg.glyphs.filter((gl) => gl.text === 'Meridian Gate');
  check('station ring hides behind the log panel', logGlyph.length === 0, logDbg.glyphs.map((gl) => `${gl.text}@${gl.x.toFixed(0)},${gl.y.toFixed(0)}`).join('; ') || 'no glyphs');
  // 17c. The same ring draws when it is clear of every panel: park
  // the ship 100 below Meridian Gate, so the ring sits at screen
  // (640, 300) — the camera centres the ship at (640, 400), so the
  // station's screen position is the ship's minus the offset. (Parking
  // the ship 400 below the station, as first written, puts the ring at
  // screen y = 0, behind the HUD — the glyph is then correctly hidden
  // and the check fails for the wrong reason.)
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 100), meridian);
  await sleep(300);
  const clearDbg = await g(() => window.__game.debugLabels());
  const clearGlyph = clearDbg.glyphs.filter((gl) => gl.text === 'Meridian Gate');
  check('station ring draws in open space', clearGlyph.length === 1, clearDbg.glyphs.map((gl) => `${gl.text}@${gl.x.toFixed(0)},${gl.y.toFixed(0)}`).join('; ') || 'no glyphs');
  // 17d. The early-game controls hint clears the log panel's top edge:
  // reload for a fresh run (time < 12), scan Auralis so the log grows
  // tall, then the hint's bottom must clear the panel's top by 8 px.
  await page.goto(BASE + '?seed=7', { waitUntil: 'load' });
  await sleep(600);
  await page.keyboard.press('Enter');
  await sleep(300);
  const auralis4 = await g(() => { const p = window.__game.debug.planet('auralis'); return { x: p.x, y: p.y }; });
  await g(({ x, y }) => window.__game.debug.teleport(x, y + 120), auralis4);
  await page.keyboard.down('Space');
  await waitFor(page, () => window.__game.charted >= 1, 8000, 'auralis charted for the hint check');
  await page.keyboard.up('Space');
  const hintDbg = await g(() => window.__game.debugLabels());
  const hintGap = hintDbg.hint && hintDbg.logRect ? hintDbg.logRect.y - (hintDbg.hint.y + 6.5) : null;
  check('controls hint clears the log panel', hintGap !== null && hintGap >= 8, hintDbg.hint && hintDbg.logRect ? `hint y ${hintDbg.hint.y}, log top ${hintDbg.logRect.y}, gap ${hintGap.toFixed(1)}` : 'no hint or log rect');

  // 19. The v7 danger staging: Thalassa's disc does not intersect the
  // staged frame at all. The ship parks at the densest cluster at
  // least 950 from the planet (v6 parked 68 away, on its rim, with
  // two rocks on its face), so no belt rock can sit on the planet in
  // this shot. The belt geometry is unchanged — only the parking spot
  // moved — so the check asserts the frame, not the belt.
  // 19b. The v8 danger nudge: Cinder's disc AND its name label clear
  // the top banners. In v7 the disc sat at screen y 57–149, cut by the
  // HUD (y 12–76) and the flare banner (y 92–124). Pushing the disc
  // below the banner left the name label — its rect top sits 26.5 px
  // above the disc's top — half behind the banner. The staging now
  // targets the label: its rect top clears the banner's bottom (124)
  // by 8 px, so the disc's top sits at 159 and the planet's centre at
  // screen y 205.
  await page.goto(BASE + '?shot=danger&seed=7', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
  const dangerFrame = await g(() => {
    const w = window.__game.world;
    const cam = window.__game.cameraFor();
    const t = w.planets.find((p) => p.id === 'thalassa');
    const sx = t.x - cam.x;
    const sy = t.y - cam.y;
    const offFrame = Math.abs(sx - 640) > 640 + t.r || Math.abs(sy - 400) > 400 + t.r;
    // 19c. The v9 hub rule: Cinder Dock's hub hides behind banners
  // and panels like the ring glyph does. In v8 the hub drew
  // regardless, and the staging's second nudge left it straddling
  // the flare banner (y 92–124) with a cyan arc peeking out above
  // it. The hub now hides whenever it overlaps a banner, so the
  // danger shot must show no Cinder Dock hub at all — and the hub's
  // screen rect must overlap the banner, so the hiding is the rule
  // working, not the hub being off-frame.
  const c = w.planets.find((p) => p.id === 'cinder');
    const cx = c.x - cam.x;
    const cy = c.y - cam.y;
    const dock = w.stations.find((s) => s.name === 'Cinder Dock');
    const dockSy = dock.y - cam.y;
    return {
      offFrame,
      shipToThalassa: Math.hypot(w.ship.x - t.x, w.ship.y - t.y),
      thalassaScreen: { x: sx, y: sy },
      cinderTop: cy - c.r, cinderBottom: cy + c.r, cinderLeft: cx - c.r, cinderRight: cx + c.r,
      dockHubTop: dockSy - 12, dockHubBottom: dockSy + 12,
    };
  });
  check('danger shot frames Thalassa clear of belt rocks', dangerFrame.offFrame, `Thalassa at screen (${dangerFrame.thalassaScreen.x.toFixed(0)}, ${dangerFrame.thalassaScreen.y.toFixed(0)}), ship ${dangerFrame.shipToThalassa.toFixed(0)} away`);
  check('danger shot Cinder disc clears the top banners', dangerFrame.cinderTop >= 158 && dangerFrame.cinderBottom <= 800 && dangerFrame.cinderLeft >= 0 && dangerFrame.cinderRight <= 1280, `Cinder disc y ${dangerFrame.cinderTop.toFixed(0)}–${dangerFrame.cinderBottom.toFixed(0)}, x ${dangerFrame.cinderLeft.toFixed(0)}–${dangerFrame.cinderRight.toFixed(0)}`);
  const dangerHubs = await g(() => window.__game.debugLabels().hubs);
  const cinderHubDrawn = dangerHubs.some((h) => h.text === 'Cinder Dock');
  check('danger shot Cinder Dock hub hides behind the flare banner', !cinderHubDrawn && dangerFrame.dockHubTop < 124 && dangerFrame.dockHubBottom > 92, `Cinder Dock hub y ${dangerFrame.dockHubTop.toFixed(0)}–${dangerFrame.dockHubBottom.toFixed(0)} (banner 92–124), drawn: ${cinderHubDrawn}`);
  const cinderLabel = await g(() => {
    const labels = window.__game.debugLabels().labels;
    const l = labels.find((x) => x.text === 'Cinder');
    return l ? { top: l.y - l.h / 2, bottom: l.y + l.h / 2 } : null;
  });
  check('danger shot Cinder label clears the flare banner', cinderLabel === null || cinderLabel.top >= 132, cinderLabel ? `Cinder label y ${cinderLabel.top.toFixed(1)}–${cinderLabel.bottom.toFixed(1)} (banner bottom 124)` : 'label hidden');

  // 20. The v11 label fix: a world label hides behind the hint banner
  // instead of ghosting through it. In the v10 survey shot the long
  // paused-scan hint ("Scan of Cinder paused — drift back into range
  // to resume") sat over the lower edge of the "Vela Prime" label,
  // because labelHidden did not know about hintRect. The staged
  // survey frame now hides the star label outright, and the paused
  // scan readout still shows.
  await page.goto(BASE + '?shot=survey&seed=7', { waitUntil: 'load' });
  await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 120000 });
  const surveyDbg = await g(() => window.__game.debugLabels());
  const surveyStar = surveyDbg.labels.some((l) => l.text === 'Vela Prime');
  check('survey shot Vela Prime label hides behind the pause hint', !surveyStar, surveyDbg.labels.map((l) => l.text).join(', ') || 'no labels');
  check('survey shot paused scan readout still shows', !!surveyDbg.scanText && surveyDbg.scanText.text.startsWith('SCAN PAUSED'), surveyDbg.scanText ? surveyDbg.scanText.text : 'no scan text');

  // 18. No errors, no failed or external requests.
  check('no console/page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
  check('no failed requests', failedRequests.length === 0, failedRequests.join(', '));
  check('no external requests', externalRequests.length === 0, externalRequests.join(', '));

  await browser.close();
  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length > 0) process.exitCode = 1;
}

main().catch((e) => {
  console.error('PLAY-TEST CRASH:', e);
  process.exit(1);
});
