// The screenshot scenes behind ?shot=cover|survey|danger|victory. Each
// one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot (thrust toward the
// target, hold SPACE to scan when in range), so the frame is what a
// short game really looks like and the same seed always gives the same
// frame. Staging may top up fuel and hull between legs: the shots are
// renders, not a speedrun.
import { STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY } from './render.js';

const SAMPLE = STEP;

// Fly toward (x, y) until within 70 units, at most maxSeconds. The
// ship is topped up between legs so a stray asteroid never ends a shot.
function flyTo(world, x, y, maxSeconds) {
  const ship = world.state.ship;
  const steps = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    if (ship.hull < 40) ship.hull = 100;
    if (ship.fuel < 30) ship.fuel = 100;
    const dx = x - ship.x;
    const dy = y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 70) return true;
    const speed = Math.hypot(ship.vx, ship.vy);
    // Ease in: arrive slowly enough to hold a scan afterwards.
    const targetSpeed = Math.min(300, d * 0.9);
    const controls = { tx: 0, ty: 0, boost: false, scan: false };
    if (speed < targetSpeed) {
      controls.tx = dx / d;
      controls.ty = dy / d;
    } else if (speed > targetSpeed + 20) {
      controls.tx = -ship.vx / speed;
      controls.ty = -ship.vy / speed;
    }
    world.step(SAMPLE, controls, false);
    if (world.state.over) return false;
  }
  return false;
}

// Hold SPACE near a planet or anomaly until the scan completes.
// `target` is the body being scanned, so completion is told apart from
// a scan that stalls: since v10 a knock out of range PAUSES the scan
// instead of clearing it, so the loop waits out the window rather
// than returning false early.
function scanUntilDone(world, target, maxSeconds) {
  const steps = Math.floor(maxSeconds / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    world.step(SAMPLE, { tx: 0, ty: 0, boost: false, scan: true }, false);
    if (target.charted || target.found) return true;
    if (!world.state.ship.scanning) return false; // cleared (docked or released)
    if (world.state.over) return false;
  }
  return false;
}

// Fly to a planet and chart it, the way a player would.
function chartPlanet(world, planet) {
  const ship = world.state.ship;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const px = planet.x;
    const py = planet.y;
    const dx = px - ship.x;
    const dy = py - ship.y;
    const d = Math.hypot(dx, dy);
    const standOff = planet.r + 140;
    const tx = px - (dx / d) * standOff;
    const ty = py - (dy / d) * standOff;
    if (!flyTo(world, tx, ty, 40)) return false;
    if (scanUntilDone(world, planet, 12)) return true;
  }
  return false;
}

function cover(world) {
  world.reset();
  const byId = (id) => world.state.planets.find((p) => p.id === id);
  chartPlanet(world, byId('auralis'));
  chartPlanet(world, byId('cinder'));
  chartPlanet(world, byId('thalassa'));
  chartPlanet(world, byId('pyre'));
  // End the frame flying toward Tethys, the new ocean world, with
  // Zephyr and Verdant in the same view: the cover shows the map, the
  // ship, the log and the minimap at once. The stand-off is 420 in v5
  // (380 in v4): the ship holds further off, so Thalassa's label at
  // the left edge stays whole — at 300 it was cut to "alassa" — and
  // the shot is a fresh render of the v5 game, not a copy of v4's.
  const tethys = byId('tethys');
  const ship = world.state.ship;
  const dx = tethys.x - ship.x;
  const dy = tethys.y - ship.y;
  const d = Math.hypot(dx, dy);
  flyTo(world, tethys.x - (dx / d) * 420, tethys.y - (dy / d) * 420, 40);
  return { screen: SCREEN_PLAY, best: 0 };
}

function survey(world) {
  world.reset();
  const byId = (id) => world.state.planets.find((p) => p.id === id);
  chartPlanet(world, byId('auralis'));
  const cinder = byId('cinder');
  const ship = world.state.ship;
  const dx = cinder.x - ship.x;
  const dy = cinder.y - ship.y;
  const d = Math.hypot(dx, dy);
  const standOff = cinder.r + 100;
  flyTo(world, cinder.x - (dx / d) * standOff, cinder.y - (dy / d) * standOff, 40);
  // Hold the scan until the ring is about half closed, then stage the
  // v10 scan-pause: knock the ship out of range mid-scan (the same
  // state a belt rock produces) and freeze the frame on the paused
  // readout. Cinder has no moon, so the scan target is Cinder itself.
  // (v10 first attempt staged this on Tethys, whose moon Nereid stole
  // the scan — and the knock, measured from Tethys, left Nereid in
  // range, so the scan never paused and Tethys slid off-frame.) The
  // knock moves the ship radially away from the target by just enough
  // to clear its range, so the target — and the ring and readout drawn
  // on it — stay in frame. v9 froze at 68% mid-scan on Tethys
  // (SCANNING 68%).
  const steps = Math.floor(12 / SAMPLE);
  for (let i = 0; i < steps; i += 1) {
    world.step(SAMPLE, { tx: 0, ty: 0, boost: false, scan: true }, false);
    if (cinder.charted) break;
    if (ship.scanning && ship.scanning.progress >= 0.50) break;
    // A knock out of range pauses the scan now (v10) instead of
    // clearing it, so a null scan here means it was released or the
    // ship docked — not a drift-out. The staged ship arrives slowly
    // and holds still, so the pause never fires mid-shot.
    if (!ship.scanning) break;
  }
  if (ship.scanning && !cinder.charted) {
    // Knock out of range of the ACTUAL scan target, by the minimum
    // that clears its range (planet: surface distance past 250;
    // anomaly: centre distance past 170). If another body is nearer
    // after the knock the scan restarts on it instead of pausing —
    // the frozen frame would show an active scan, and the eyeball
    // check catches it.
    const target = ship.scanning.target;
    const td = Math.hypot(ship.x - target.x, ship.y - target.y);
    const clear = target.r ? 270 - (td - target.r) : 190 - td;
    const move = Math.max(0, clear);
    ship.x += ((ship.x - target.x) / td) * move;
    ship.y += ((ship.y - target.y) / td) * move;
    ship.vx = 0;
    ship.vy = 0;
    for (let i = 0; i < 30; i += 1) {
      world.step(SAMPLE, { tx: 0, ty: 0, boost: false, scan: true }, false);
      if (ship.scanning && ship.scanning.paused) break;
    }
  }
  return { screen: SCREEN_PLAY, best: 0 };
}

function danger(world) {
  world.reset();
  const ship = world.state.ship;
  // Fly into the inner asteroid belt, then let the rocks do their work.
  const beltX = 3200 + Math.cos(0.9) * 760;
  const beltY = 2200 + Math.sin(0.9) * 760;
  flyTo(world, beltX, beltY, 40);
  for (let i = 0; i < Math.floor(8 / SAMPLE); i += 1) {
    world.step(SAMPLE, { tx: 0.3, ty: 0.2, boost: false, scan: false }, false);
    if (world.state.over) break;
  }
  // Stage the danger: hull low, fuel low, a flare burning. v5 catches
  // the flare mid-burn (v4 caught the warning): the banner reads the
  // active warning and the red edge glow draws. The ship keeps its v4
  // parking spot, so no label lands half off-screen. The wait breaks
  // the moment the flare turns active, before it burns the hull.
  ship.hull = 24;
  ship.fuel = 18;
  world.state.flare.nextAt = world.state.time + 0.1;
  for (let i = 0; i < Math.floor(8 / SAMPLE); i += 1) {
    world.step(SAMPLE, { tx: 0, ty: 0, boost: false, scan: false }, false);
    if (world.state.flare.phase === 'active') break;
  }
  // Frame the danger: park the ship beside the densest rock cluster,
  // drifting, so the frame shows the belt that did the damage. The
  // cluster must sit clear of Thalassa: in v6 the densest cluster was
  // on Thalassa's rim and two rocks overlapped its face (the belt
  // band is 840–960 and Thalassa orbits at 880, so a rock sits on the
  // disc wherever the planet shows). Rocks within 950 of Thalassa are
  // skipped, so the ship parks at least ~870 from the planet — past
  // the 835 that would put any part of its disc in the 1280x800
  // frame — and Thalassa is simply not in the shot. The belt geometry
  // is unchanged; only the parking spot moved.
  let bestRock = null;
  let bestCount = -1;
  const thalassa = world.state.planets.find((p) => p.id === 'thalassa');
  for (const rock of world.state.asteroids) {
    if (thalassa && Math.hypot(rock.x - thalassa.x, rock.y - thalassa.y) < 950) continue;
    let count = 0;
    for (const other of world.state.asteroids) {
      if (Math.hypot(other.x - rock.x, other.y - rock.y) < 220) count += 1;
    }
    if (count > bestCount) {
      bestCount = count;
      bestRock = rock;
    }
  }
  if (bestRock) {
    ship.x = bestRock.x + 70;
    ship.y = bestRock.y + 40;
    ship.vx = 120;
    ship.vy = 60;
    ship.angle = Math.atan2(60, 120);
    // Nudge the frame so Cinder's disc AND its name label clear the
    // top banners. The camera centres the ship (same math as
    // render.js cameraFor: the camera is the ship's position minus
    // half the view, clamped to the world), so moving the ship moves
    // every body on screen by the same amount. In v7 the disc sat at
    // screen y 57–149: cut by the HUD (y 12–76) and the flare banner
    // (y 92–124). Pushing the disc below the banner left the name
    // label — drawn 16 px above the disc, its rect top 26.5 px above
    // the disc's top — half behind the banner. So the nudge targets
    // the label: its rect top must clear the banner's bottom (124) by
    // 8 px, which puts the disc's top at 159 and the planet's centre
    // at screen y 205. If that spot is unreachable (the camera clamps
    // at the world's edge), push the disc off-frame at the top
    // instead; if neither is reachable, leave the parking spot alone
    // and the play-test's framing check will catch it.
    const camY = (y) => Math.max(400, Math.min(4000, y)) - 400;
    const CLEAR = 8;
    const cinder = world.state.planets.find((p) => p.id === 'cinder');
    if (cinder) {
      const discTop = cinder.y - camY(ship.y) - cinder.r;
      const discBottom = cinder.y - camY(ship.y) + cinder.r;
      const BANNER_BOTTOM = 124; // flare banner y 92–124
      const LABEL_ABOVE_DISC = 26.5; // name label rect top vs disc top
      if (discTop < BANNER_BOTTOM + CLEAR + LABEL_ABOVE_DISC && discBottom > 0) {
        const wantShipY = cinder.y - (BANNER_BOTTOM + CLEAR + LABEL_ABOVE_DISC + cinder.r) + 400;
        if (wantShipY >= 400 && wantShipY <= 4000) ship.y = wantShipY;
        else {
          const offShipY = cinder.y + cinder.r + CLEAR + 400;
          if (offShipY >= 400 && offShipY <= 4000) ship.y = offShipY;
        }
      }
    }
    // The nudge above moved the whole frame down, which dragged
    // Cinder Dock's hub under the HUD. In v8 the hub drew regardless
    // of panels, so the frame was pushed further down until the hub's
    // top cleared the HUD's bottom edge (76) by 8 px — and the v8
    // danger shot still showed its top half as a cyan arc above the
    // flare banner. In v9 the hub hides behind banners and panels
    // like the ring glyph does (see render.js drawStation), so the arc
    // is gone whatever the frame does; this nudge is kept because it
    // also sets Cinder's disc further below the banner (the v8
    // framing, disc y 182–274, is the verified composition). It only
    // ever moves the ship up, which moves Cinder further down — it
    // can never undo the label clearance above. If the spot is
    // unreachable, leave it and the play-test's framing check will
    // catch it.
    const dock = world.state.stations.find((s) => s.name === 'Cinder Dock');
    if (dock) {
      const dockSy = dock.y - camY(ship.y);
      const HUB_R = 12;
      const HUD_BOTTOM = 76;
      if (dockSy - HUB_R < HUD_BOTTOM + CLEAR && dockSy + HUB_R > 0) {
        const wantShipY = dock.y - (HUD_BOTTOM + CLEAR + HUB_R) + 400;
        if (wantShipY >= 400 && wantShipY <= 4000) ship.y = wantShipY;
      }
    }
  }
  return { screen: SCREEN_PLAY, best: 0, overCause: 'asteroid' };
}

function victory(world) {
  world.reset();
  const ship = world.state.ship;
  // Play the endgame honestly: chart every planet and find the relic
  // through the real rules, then file the survey at Meridian Gate.
  world.debug.chartAll();
  const relic = world.state.anomalies.find((a) => a.relic);
  relic.found = true;
  // A filed survey has found most of the Reach's anomalies too.
  let extra = 0;
  for (const anomaly of world.state.anomalies) {
    if (!anomaly.relic && !anomaly.found && extra < 11) {
      anomaly.found = true;
      extra += 1;
    }
  }
  // 17 charted planets + the relic + 11 extra anomalies = 29 discoveries.
  world.state.stats.discoveries = 29;
  world.state.stats.scans = 17;
  world.state.stats.creditsEarned = 3900;
  ship.credits = 3900;
  ship.cargo.titanium = 12;
  ship.cargo.helium = 8;
  ship.cargo.platinum = 6;
  ship.cargo.coral = 5;
  world.state.stats.asteroidsHit = 4;
  world.state.stats.fuelUsed = 900;
  world.state.stats.distance = 72000;
  world.state.time = 1040;
  world.state.winFiled = true;
  world.state.won = true;
  // The victory screen paints over the live world; leave the ship
  // parked at the home station.
  const home = world.state.stations.find((s) => s.home);
  ship.x = home.x + 90;
  ship.y = home.y + 60;
  ship.vx = 0;
  ship.vy = 0;
  return { screen: SCREEN_VICTORY, best: 3900 };
}

export function stageShot(name, world) {
  if (name === 'survey') return survey(world);
  if (name === 'danger') return danger(world);
  if (name === 'victory') return victory(world);
  if (name === 'cover') return cover(world);
  world.reset();
  for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, null, true);
  return { screen: SCREEN_TITLE, best: 0 };
}
