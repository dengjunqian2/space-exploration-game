// Boot and the one loop: input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. The game
// moves between nine screens: title, play, paused, docked, contracts,
// log, help, victory and game over.
//
// ?seed=N fixes the star system. ?shot=cover|survey|danger|victory (with
// &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, SHIP, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import {
  ACTION_CANCEL, ACTION_CONFIRM, ACTION_CONTRACTS, ACTION_DOCK, ACTION_HELP,
  ACTION_LOG, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, ACTION_UPGRADES,
  createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_CONTRACTS, SCREEN_DOCKED, SCREEN_HELP, SCREEN_LOG, SCREEN_OVER,
  SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_VICTORY, createRenderer,
} from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

// The debug handle the play-test drives: the live state, the ship, the
// log, and helpers to move the ship and query what is near it.
window.__game = {
  get state() {
    return screen;
  },
  get world() {
    return world.state;
  },
  get ship() {
    return world.state.ship;
  },
  get log() {
    return world.state.log;
  },
  get charted() {
    return world.state.planets.filter((p) => p.charted).length;
  },
  get contractsDone() {
    return world.state.contracts.filter((c) => c.done).length;
  },
  get cargoUsed() {
    return world.cargoUsed();
  },
  debug: world.debug,
  dockedAt() {
    return world.state.dockedAt;
  },
  nearScan() {
    const found = world.nearestScannable();
    return found ? found.target.name : null;
  },
  nearStation() {
    const station = world.nearestStation();
    return station ? station.name : null;
  },
  flarePhase() {
    return world.state.flare.phase;
  },
  // Hard mode, for the play-test: the title-screen H toggle and the
  // flare/fuel effects it switches on.
  hardMode() {
    return world.hardMode();
  },
  setHardMode(on) {
    world.setHardMode(on);
  },
  // The camera the last frame used, for the play-test to assert
  // screen-space framing (see VERIFICATION.md).
  cameraFor() {
    return renderer.cameraFor(world.state);
  },
  // The HUD slots the last frame drew (measured ends of each slot).
  hudLayout() {
    return renderer.hudLayout();
  },
  // The world labels the last frame drew and the scan readout, for the
  // play-test to assert label placement.
  debugLabels() {
    return renderer.debugLabels();
  },
};

let screen = SCREEN_TITLE;
let best = readBest();
let toast = null;

function runShot(name) {
  const scene = stageShot(name, world);
  screen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, screen, {
      time: world.state.seedTime,
      best: scene.best,
      hard: world.hardMode(),
      muted: false,
      cargoUsed: world.cargoUsed(),
      cargoMax: world.cargoMax(),
      maxFuel: world.maxFuel(),
      nearStation: null,
      nearScan: null,
      nearAnomaly: null,
      toast: null,
      overCause: scene.overCause,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let accumulator = 0;
  let last = performance.now();
  let overlayReturn = SCREEN_PLAY;
  let dockedStation = null;

  function announce(message) {
    status.textContent = message;
  }

  function showToast(text, seconds) {
    toast = { text, until: world.state.time + seconds };
  }

  function ui() {
    return {
      time: world.state.seedTime,
      best,
      hard: world.hardMode(),
      muted: audio.isMuted(),
      cargoUsed: world.cargoUsed(),
      cargoMax: world.cargoMax(),
      maxFuel: world.maxFuel(),
      nearStation: world.nearestStation(),
      nearScan: world.nearestScannable(),
      nearAnomaly: null,
      toast,
      overCause: world.state.overCause,
    };
  }

  // Sounds and announcements for the events the last step raised.
  function drainEvents() {
    for (const event of world.events) {
      if (event.type === 'charted') {
        audio.discovered();
        showToast(`Charted ${event.planet.name}! +60 cr`, 3);
        announce(`Charted ${event.planet.name}.`);
      } else if (event.type === 'anomaly') {
        audio.discovered();
        showToast(`Anomaly found: ${event.anomaly.name}!`, 3);
        announce(`Anomaly found: ${event.anomaly.name}.`);
      } else if (event.type === 'hit') {
        audio.thud();
        if (world.state.ship.hull < 30) audio.alarm();
      } else if (event.type === 'contract') {
        audio.contract();
        showToast(`Contract complete: ${event.contract.name} +${event.contract.reward} cr`, 3.5);
      } else if (event.type === 'win-ready') {
        audio.contract();
        showToast('Grand Survey complete — dock at Meridian Gate!', 5);
      } else if (event.type === 'win') {
        audio.victory();
        if (world.state.stats.creditsEarned > best) {
          best = world.state.stats.creditsEarned;
          saveBest(best);
        }
        screen = SCREEN_VICTORY;
        announce('Grand Survey filed. Victory.');
      } else if (event.type === 'over') {
        audio.gameOver();
        world.state.overCause = event.cause;
        if (world.state.stats.creditsEarned > best) {
          best = world.state.stats.creditsEarned;
          saveBest(best);
        }
        screen = SCREEN_OVER;
        announce('Ship lost.');
      } else if (event.type === 'flare-warn') {
        audio.flareWarn();
        announce('Solar flare warning.');
      } else if (event.type === 'scan-tick') {
        audio.scanTick();
      } else if (event.type === 'scoop-start') {
        audio.pickup();
      } else if (event.type === 'docked') {
        audio.dock();
        dockedStation = event.station;
        screen = SCREEN_DOCKED;
        announce(`Docked at ${event.station.name}.`);
      } else if (event.type === 'sold') {
        audio.buy();
        showToast(`Sold cargo for ${event.credits} cr`, 2.5);
      } else if (event.type === 'bought') {
        audio.buy();
        showToast(`${event.upgrade.name} level ${event.level} installed`, 2.5);
      } else if (event.type === 'fuel-low' || event.type === 'hull-low') {
        audio.alarm();
      }
    }
  }

  function startGame() {
    world.reset();
    toast = null;
    dockedStation = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.launch();
    announce('Playing. Chart the seventeen worlds of the Vela Reach.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      showToast(muted ? 'Sound off' : 'Sound on', 1.5);
      return;
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_TITLE) {
      // H flips the difficulty here (it opens help in play, but there
      // is no help overlay on the title screen): hard mode brings
      // faster, hotter flares and thirstier engines, and it survives
      // into the run.
      if (actions & ACTION_HELP) {
        world.setHardMode(!world.hardMode());
        announce(world.hardMode() ? 'Hard mode on: faster flares, thirstier engines.' : 'Standard mode.');
        return;
      }
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_VICTORY) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM | ACTION_CANCEL)) screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_DOCKED) {
      if (actions & (ACTION_DOCK | ACTION_CANCEL)) {
        world.undock();
        screen = SCREEN_PLAY;
        announce('Undocked.');
      }
      return;
    }
    if (screen === SCREEN_CONTRACTS || screen === SCREEN_LOG || screen === SCREEN_HELP) {
      if (actions & (ACTION_CANCEL | ACTION_PAUSE | ACTION_CONTRACTS | ACTION_LOG | ACTION_HELP)) {
        screen = overlayReturn;
      }
      return;
    }
    // SCREEN_PLAY.
    if (actions & ACTION_PAUSE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_DOCK) {
      const station = world.tryDock();
      drainEvents();
      if (!station) showToast('No station in docking range', 2);
      return;
    }
    if (actions & ACTION_CONTRACTS) {
      overlayReturn = SCREEN_PLAY;
      screen = SCREEN_CONTRACTS;
      audio.click();
      return;
    }
    if (actions & ACTION_LOG) {
      overlayReturn = SCREEN_PLAY;
      screen = SCREEN_LOG;
      audio.click();
      return;
    }
    if (actions & ACTION_HELP) {
      overlayReturn = SCREEN_PLAY;
      screen = SCREEN_HELP;
      audio.click();
      return;
    }
    if (actions & ACTION_UPGRADES) {
      showToast('Upgrades are sold at stations — dock with E', 2.5);
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_OVER || screen === SCREEN_VICTORY) {
      startGame();
      return;
    }
    if (screen === SCREEN_DOCKED) {
      for (const button of renderer.dockButtons(world.state, ui())) {
        if (button.disabled) continue;
        if (click.x >= button.x && click.x <= button.x + button.w && click.y >= button.y && click.y <= button.y + button.h) {
          if (button.id === 'refuel') {
            const result = world.refuel();
            if (result.filled > 0) { audio.buy(); showToast(`Refuelled ${result.filled} fuel`, 2); }
            else { audio.denied(); showToast('Cannot refuel — not enough credits', 2); }
          } else if (button.id === 'repair') {
            const result = world.repair();
            if (result.fixed > 0) { audio.buy(); showToast(`Repaired ${result.fixed} hull`, 2); }
            else { audio.denied(); showToast('Cannot repair — not enough credits', 2); }
          } else if (button.id === 'sell') {
            const total = world.sellAll();
            if (total > 0) drainEvents();
            else { audio.denied(); showToast('Nothing to sell', 2); }
          } else if (button.id === 'undock') {
            world.undock();
            screen = SCREEN_PLAY;
            announce('Undocked.');
          } else if (button.id.startsWith('upgrade:')) {
            const ok = world.buyUpgrade(button.id.slice('upgrade:'.length));
            if (ok) drainEvents();
            else { audio.denied(); showToast('Cannot buy — not enough credits', 2); }
          }
          return;
        }
      }
      return;
    }
    if (screen === SCREEN_CONTRACTS || screen === SCREEN_LOG || screen === SCREEN_HELP) {
      screen = overlayReturn;
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    if (screen === SCREEN_PLAY) {
      // Click the map: set an autopilot destination in world space.
      const cam = renderer.cameraFor(world.state);
      const wx = click.x + cam.x;
      const wy = click.y + cam.y;
      // Clicking a planet or station names it in the nav marker.
      let label = 'NAV';
      for (const planet of world.state.planets) {
        if (Math.hypot(planet.x - wx, planet.y - wy) < planet.r + 30) label = planet.name;
      }
      for (const station of world.state.stations) {
        if (Math.hypot(station.x - wx, station.y - wy) < 60) label = station.name;
      }
      for (const anomaly of world.state.anomalies) {
        if (Math.hypot(anomaly.x - wx, anomaly.y - wy) < 40) label = anomaly.found ? anomaly.name : 'Anomaly';
      }
      world.setAutopilot(wx, wy, label);
      audio.click();
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, null, true);
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const thrust = input.thrust();
    const controls = {
      tx: thrust.x,
      ty: thrust.y,
      boost: input.boosting(),
      scan: input.scanning(),
    };
    world.step(STEP, controls, false);
    audio.setEngine(Math.hypot(world.state.ship.vx, world.state.ship.vy) / world.maxSpeed(), true);
    // The scan hum runs only while a scan is actually advancing: a
    // paused scan (knocked out of range) is silent until it resumes.
    audio.setScan(!!world.state.ship.scanning && !world.state.ship.scanning.paused);
    drainEvents();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    audio.unlock();
    handleActions();
    handleClick();
    while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
      step();
      accumulator -= STEP;
    }
    if (screen !== SCREEN_TITLE && screen !== SCREEN_PLAY) accumulator = 0;
    if (screen !== SCREEN_PLAY) {
      audio.setEngine(0, false);
      audio.setScan(false);
    }
    renderer.draw(world.state, screen, ui());
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Starfall Frontier. Press Enter or click to launch.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
