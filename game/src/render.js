// Starfall Frontier — all drawing: the star system, the ship, the HUD,
// the exploration log, the minimap, and every screen. No images, no
// assets: every picture is drawn in code on one canvas.
import { COLORS, FLARE, SHIP, VIEW, WORLD } from './config.js';
import { ANOMALIES, PLANETS, STAR, STATIONS, cargoSellValue, planetPosition, stationDiscount } from './data.js';
import { createRandom } from './random.js';
import { RESOURCES, UPGRADES } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_DOCKED = 'docked';
export const SCREEN_CONTRACTS = 'contracts';
export const SCREEN_LOG = 'log';
export const SCREEN_HELP = 'help';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_OVER = 'over';

const LOG_COLORS = { info: '#dfe9f5', discover: '#ffd76a', cargo: '#8dff9e', warn: '#ff6b6b', contract: '#7fe7ff', lore: '#b9a8d8' };

// The screen-space panels that world labels must never sit behind: the
// top HUD bar and the minimap (both drawn over the world, so a label
// under them shows through as clutter). The log panel is computed per
// frame in drawWorld and stored in `logRect` for the same check. The
// overlay title band (title, victory, game-over and paused screens) is
// set per frame in draw() and stored in `titleRect`: those titles are
// drawn on the dimmed world, not on a panel, so a label behind one
// shows through the title text itself ("✓ Auralis" did exactly that
// behind "GRAND SURVEY FILED" in v3). Every full-screen panel — the
// docked, contracts, log and help panels, and the victory and game-over
// stats panels — is likewise set per frame in draw() and stored in
// `panelRect`: they are drawn over the dimmed world, and a world label
// under one ghosts through ("▣ Meridian Gate" did exactly that through
// the victory stats panel in v3, and the docked/contracts/log/help
// panels had the same hole in v4).
const HUD_RECT = { x: 12, y: 12, w: 740, h: 64 };
const MINIMAP_RECT = { x: VIEW.width - 220 - 12, y: VIEW.height - 150 - 12, w: 220, h: 150 };
// The HUD bar plus a 12 px clearance band under it: a label sitting
// right at the bar's bottom edge reads as clutter even without
// touching the bar (Vela Prime's label did exactly that in v3).
const LABEL_HUD_RECT = { x: 12, y: 12, w: 740, h: 76 };
let logRect = null;
let titleRect = null;
// The hint banner (y 92–124) and the toast banner (y 132–166), both
// centred: they are drawn over the world after it, so a world glyph
// under one ghosts through it just like a label under a panel. They
// are computed per frame in draw(), before the world is drawn, from
// the same hint text drawHint() will paint — so the glyph check and
// the painted banner always agree on the rect.
let hintRect = null;
let toastRect = null;
// The victory stats panel (360, 200, 560, 400): it is only 0.88
// alpha, so a world label under it ghosts through ("▣ Meridian Gate"
// did exactly that in v3, despite the panel's own comment saying it
// stops labels bleeding through). Labels hide behind it like any
// other panel. The game-over stats panel is the same panel at
// (360, 230, 560, 400) and gets the same treatment.
let panelRect = null;
// The world labels the last frame actually drew, and the scan readout
// (if any), for the play-test: { text, x, y, w, h } in screen space.
// drawnGlyphs records the station ring glyphs actually drawn, drawnHubs
// the station hub discs actually drawn, and lastHint the early-game
// controls hint, for the same reason.
let drawnLabels = [];
let drawnGlyphs = [];
let drawnHubs = [];
let lastScanText = null;
let lastHint = null;

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function fmtTime(seconds) {
  const s = Math.floor(seconds);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtCredits(n) {
  return `${Math.floor(n).toLocaleString('en-US')} cr`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;

  // The starfield: fixed for a seed, drawn with parallax so the camera
  // feels like it moves through space.
  const starRand = createRandom(7);
  const stars = [];
  for (let i = 0; i < 260; i += 1) {
    stars.push({
      x: starRand.next() * VIEW.width,
      y: starRand.next() * VIEW.height,
      depth: 0.15 + starRand.next() * 0.45,
      size: starRand.next() < 0.85 ? 1 : 2,
      twinkle: starRand.next() * Math.PI * 2,
    });
  }

  function panel(x, y, w, h, alpha) {
    ctx.fillStyle = `rgba(8, 16, 34, ${alpha ?? 0.82})`;
    ctx.strokeStyle = COLORS.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
  }

  function bar(x, y, w, h, frac, color, bg) {
    ctx.fillStyle = bg || 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(0, w * Math.max(0, Math.min(1, frac))), h, 4);
    ctx.fill();
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.font = `${weight || 'normal'} ${size}px system-ui, sans-serif`;
    ctx.fillStyle = color || COLORS.text;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // True when a centred world label at (x, y) would sit behind the HUD,
  // the minimap, the log panel, an overlay title band, a full-screen
  // panel, or the hint or toast banner. The caller skips drawing it
  // instead. (The banners were the hole until v11: the paused-scan hint
  // in the survey shot sat over the lower edge of the "Vela Prime"
  // label, because labelHidden did not know about hintRect — the same
  // ghost-through a panel that the v3/v4 fixes closed everywhere else.)
  // A label that is half
  // or more off the screen is also hidden: it is unreadable clutter,
  // not information ("Monolith of Kess" sat half off the left edge of
  // the victory shot in v4).
  function labelHidden(x, y, str, size, weight) {
    ctx.font = `${weight || 'normal'} ${size}px system-ui, sans-serif`;
    const w = ctx.measureText(str).width;
    const rect = { x: x - w / 2 - 4, y: y - size / 2 - 4, w: w + 8, h: size + 8 };
    const visW = Math.min(rect.x + rect.w, VIEW.width) - Math.max(rect.x, 0);
    const visH = Math.min(rect.y + rect.h, VIEW.height) - Math.max(rect.y, 0);
    if (visW * 2 <= rect.w || visH * 2 <= rect.h) return true;
    if (rectsOverlap(rect, LABEL_HUD_RECT)) return true;
    if (rectsOverlap(rect, MINIMAP_RECT)) return true;
    if (logRect && rectsOverlap(rect, logRect)) return true;
    if (titleRect && rectsOverlap(rect, titleRect)) return true;
    if (panelRect && rectsOverlap(rect, panelRect)) return true;
    if (hintRect && rectsOverlap(rect, hintRect)) return true;
    if (toastRect && rectsOverlap(rect, toastRect)) return true;
    return false;
  }

  // Record a world label the frame actually drew, with its measured
  // rect, so the play-test can assert label placement.
  function noteLabel(str, x, y, size, weight) {
    ctx.font = `${weight || 'normal'} ${size}px system-ui, sans-serif`;
    const w = ctx.measureText(str).width;
    drawnLabels.push({ text: str, x, y, w: w + 8, h: size + 8 });
  }

  // True when a station's rotating ring glyph (a circle of radius r
  // around (x, y)) would sit behind a panel or a banner. It is the
  // same class of defect as a label ghosting through a panel: the ring
  // and cross are drawn on the world, the banner and the log panel are
  // drawn over it afterwards, and the glyph shows through (the station
  // crosshair sat behind the flare banner in the v5 danger shot). The
  // check covers every rect labelHidden covers, including the hint and
  // toast banners since v11.
  function glyphHidden(x, y, r) {
    const rect = { x: x - r - 4, y: y - r - 4, w: (r + 4) * 2, h: (r + 4) * 2 };
    if (rectsOverlap(rect, LABEL_HUD_RECT)) return true;
    if (rectsOverlap(rect, MINIMAP_RECT)) return true;
    if (logRect && rectsOverlap(rect, logRect)) return true;
    if (titleRect && rectsOverlap(rect, titleRect)) return true;
    if (panelRect && rectsOverlap(rect, panelRect)) return true;
    if (hintRect && rectsOverlap(rect, hintRect)) return true;
    if (toastRect && rectsOverlap(rect, toastRect)) return true;
    return false;
  }

  // Record a station ring glyph the frame actually drew, so the
  // play-test can assert it never sits behind a banner or a panel.
  function noteGlyph(name, x, y, r) {
    drawnGlyphs.push({ kind: 'station-ring', text: name, x, y, w: (r + 4) * 2, h: (r + 4) * 2 });
  }

  function cameraFor(ship) {
    const x = Math.max(VIEW.width / 2, Math.min(WORLD.width - VIEW.width / 2, ship.x));
    const y = Math.max(VIEW.height / 2, Math.min(WORLD.height - VIEW.height / 2, ship.y));
    return { x: x - VIEW.width / 2, y: y - VIEW.height / 2 };
  }

  function drawStarfield(cam, time) {
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const star of stars) {
      const sx = (((star.x - cam.x * star.depth) % VIEW.width) + VIEW.width) % VIEW.width;
      const sy = (((star.y - cam.y * star.depth) % VIEW.height) + VIEW.height) % VIEW.height;
      const a = 0.45 + 0.35 * Math.sin(time * 1.5 + star.twinkle);
      ctx.fillStyle = `rgba(220, 235, 255, ${a.toFixed(2)})`;
      ctx.fillRect(sx, sy, star.size, star.size);
    }
    // A faint nebula wash, fixed in world space.
    const neb = ctx.createRadialGradient(900, 300, 50, 900, 300, 700);
    neb.addColorStop(0, 'rgba(90, 60, 140, 0.16)');
    neb.addColorStop(1, 'rgba(90, 60, 140, 0)');
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawSun(cam, state, time) {
    const sx = STAR.x - cam.x;
    const sy = STAR.y - cam.y;
    const flare = state.flare.phase !== 'idle';
    const pulse = flare ? 1 + 0.12 * Math.sin(time * 9) : 1;
    const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, STAR.r * 2.4 * pulse);
    glow.addColorStop(0, flare ? 'rgba(255, 190, 90, 0.95)' : 'rgba(255, 220, 130, 0.9)');
    glow.addColorStop(0.35, 'rgba(255, 160, 60, 0.35)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, STAR.r * 2.4 * pulse, 0, Math.PI * 2);
    ctx.fill();
    const body = ctx.createRadialGradient(sx - 20, sy - 20, 10, sx, sy, STAR.r);
    body.addColorStop(0, '#fff6c9');
    body.addColorStop(0.6, '#ffd76a');
    body.addColorStop(1, '#ff9a3c');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(sx, sy, STAR.r, 0, Math.PI * 2);
    ctx.fill();
    // The star's label hides like any other world label: when Vela
    // Prime is near the top of the frame its name used to sit right at
    // the HUD bar's bottom edge.
    if (!labelHidden(sx, sy + STAR.r + 18, STAR.name, 13, 'bold')) {
      text(STAR.name, sx, sy + STAR.r + 18, 13, '#ffd76a', 'center', 'bold');
      noteLabel(STAR.name, sx, sy + STAR.r + 18, 13, 'bold');
    }
  }

  function drawOrbitRings(cam, time) {
    ctx.strokeStyle = 'rgba(140, 170, 220, 0.13)';
    ctx.lineWidth = 1;
    for (const planet of PLANETS) {
      // A moon has no orbit around the star: its ring circles its
      // host planet instead (drawn below), so it must not get a
      // star-centred ring at an undefined radius.
      if (planet.moonOf) continue;
      ctx.beginPath();
      ctx.arc(STAR.x - cam.x, STAR.y - cam.y, planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
    // A moon's ring circles its host planet.
    for (const planet of PLANETS) {
      if (!planet.moonOf) continue;
      const host = PLANETS.find((p) => p.id === planet.moonOf);
      const hp = planetPosition(host, time);
      const hx = hp.x - cam.x;
      const hy = hp.y - cam.y;
      if (hx < -planet.moonOrbit || hx > VIEW.width + planet.moonOrbit || hy < -planet.moonOrbit || hy > VIEW.height + planet.moonOrbit) continue;
      ctx.beginPath();
      ctx.arc(hx, hy, planet.moonOrbit, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPlanet(cam, planet) {
    const x = planet.x - cam.x;
    const y = planet.y - cam.y;
    if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
    const grad = ctx.createRadialGradient(x - planet.r * 0.35, y - planet.r * 0.35, planet.r * 0.1, x, y, planet.r);
    grad.addColorStop(0, planet.colors[2]);
    grad.addColorStop(0.55, planet.colors[0]);
    grad.addColorStop(1, planet.colors[1]);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, planet.r, 0, Math.PI * 2);
    ctx.fill();
    // Atmosphere glow.
    ctx.strokeStyle = planet.colors[2] + '55';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, planet.r + 3, 0, Math.PI * 2);
    ctx.stroke();
    // Surface bands for the gas giant, craters for the rock worlds.
    if (planet.id === 'zephyr') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 5;
      for (const off of [-planet.r * 0.5, 0, planet.r * 0.5]) {
        ctx.beginPath();
        ctx.ellipse(x, y + off, planet.r * 0.92, planet.r * 0.16, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    if (planet.id === 'halo') {
      ctx.strokeStyle = 'rgba(200, 170, 230, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(x, y, planet.r * 1.7, planet.r * 0.42, -0.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 170, 230, 0.3)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y, planet.r * 1.95, planet.r * 0.5, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    }
    const labelColor = planet.charted ? COLORS.gold : COLORS.text;
    const label = planet.charted ? `✓ ${planet.name}` : planet.name;
    if (!labelHidden(x, y - planet.r - 16, label, 13, 'bold')) {
      text(label, x, y - planet.r - 16, 13, labelColor, 'center', 'bold');
      noteLabel(label, x, y - planet.r - 16, 13, 'bold');
    }
    if (!planet.charted && !labelHidden(x, y - planet.r - 2, 'UNSCANNED', 10)) {
      text('UNSCANNED', x, y - planet.r - 2, 10, COLORS.dim, 'center');
      noteLabel('UNSCANNED', x, y - planet.r - 2, 10);
    }
  }

  function drawStation(cam, station) {
    const x = station.x - cam.x;
    const y = station.y - cam.y;
    if (x < -120 || x > VIEW.width + 120 || y < -120 || y > VIEW.height + 120) return;
    // The rotating ring glyph hides behind a banner or a panel, like
    // a label does: in the v5 danger shot the station crosshair sat
    // behind the flare banner. The hub hides the same way (v9): it is
    // a 12 px disc, and when it straddles a banner's edge only a cyan
    // arc peeks out — the v8 danger shot showed exactly that above the
    // flare banner. The name label has its own hiding rule. A hidden
    // hub loses nothing: its ring and label hide in the same region,
    // and the minimap still shows the station.
    if (!glyphHidden(x, y, 38)) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(stateTime * 0.2);
      ctx.strokeStyle = '#7fe7ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-34, 0);
      ctx.lineTo(34, 0);
      ctx.moveTo(0, -34);
      ctx.lineTo(0, 34);
      ctx.stroke();
      ctx.restore();
      noteGlyph(station.name, x, y, 38);
    }
    if (!glyphHidden(x, y, 12)) {
      ctx.fillStyle = '#0a2036';
      ctx.beginPath();
      ctx.arc(x, y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7fe7ff';
      ctx.stroke();
      drawnHubs.push({ kind: 'station-hub', text: station.name, x, y, w: 24, h: 24 });
    }
    const stationLabel = `▣ ${station.name}`;
    if (!labelHidden(x, y - 46, stationLabel, 13, 'bold')) {
      text(stationLabel, x, y - 46, 13, '#7fe7ff', 'center', 'bold');
      noteLabel(stationLabel, x, y - 46, 13, 'bold');
    }
  }

  function drawAnomaly(cam, anomaly) {
    const x = anomaly.x - cam.x;
    const y = anomaly.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
    const pulse = 1 + 0.15 * Math.sin(stateTime * 3 + anomaly.orbit);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = anomaly.found ? 'rgba(185, 168, 216, 0.9)' : `rgba(157, 120, 255, ${0.55 + 0.25 * Math.sin(stateTime * 3)})`;
    const s = 9 * pulse;
    ctx.fillRect(-s, -s, s * 2, s * 2);
    ctx.restore();
    const anomalyLabel = anomaly.found ? anomaly.name : '? anomaly';
    if (!labelHidden(x, y - 22, anomalyLabel, 11)) {
      text(anomalyLabel, x, y - 22, 11, anomaly.found ? '#b9a8d8' : '#9d78ff', 'center');
      noteLabel(anomalyLabel, x, y - 22, 11);
    }
  }

  function drawAsteroids(cam, state) {
    ctx.fillStyle = '#8a8f98';
    for (const rock of state.asteroids) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.rot);
      ctx.beginPath();
      for (let i = 0; i < rock.verts.length; i += 1) {
        const a = (i / rock.verts.length) * Math.PI * 2;
        const r = rock.r * rock.verts[i];
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = '#7d838d';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawShip(cam, state, time) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ship.angle + Math.PI / 2);
    // Engine flame while thrusting.
    if (ship.thrusting) {
      const flick = 14 + Math.sin(time * 40) * 5 + (ship.boosting ? 12 : 0);
      const flame = ctx.createLinearGradient(0, 10, 0, 10 + flick + 14);
      flame.addColorStop(0, '#ffe9a8');
      flame.addColorStop(0.5, '#ff9a3c');
      flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
      ctx.fillStyle = flame;
      ctx.beginPath();
      ctx.moveTo(-6, 10);
      ctx.lineTo(0, 10 + flick + 12);
      ctx.lineTo(6, 10);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: a survey vessel, cyan with a gold stripe.
    ctx.fillStyle = '#7fe7ff';
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(11, 10);
    ctx.lineTo(5, 14);
    ctx.lineTo(-5, 14);
    ctx.lineTo(-11, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd76a';
    ctx.fillRect(-5, -2, 10, 3);
    ctx.fillStyle = '#0a2036';
    ctx.beginPath();
    ctx.arc(0, -6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Shield shimmer while invulnerable.
    if (ship.invuln > 0) {
      ctx.strokeStyle = `rgba(127, 231, 255, ${(ship.invuln % 0.3 > 0.15 ? 0.7 : 0.25).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, SHIP.radius + 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Scan ring over the target.
    if (ship.scanning) {
      const t = ship.scanning.target;
      const tx = t.x - cam.x;
      const ty = t.y - cam.y;
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, (t.r || 20) + 18, -Math.PI / 2, -Math.PI / 2 + ship.scanning.progress * Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(tx, ty, (t.r || 20) + 18, 0, Math.PI * 2);
      ctx.stroke();
      // The scan readout sits well above the target's name label, with
      // a clear gap: at r+30 it touched the label (the label sits at
      // r+16, so the two ran together on the survey shot). If the spot
      // above is behind a panel, the readout goes below the target
      // instead of hiding.
      // A paused scan keeps its ring frozen at the held progress and
      // reads SCAN PAUSED, so the player can tell it apart from a
      // running scan at a glance.
      const scanText = ship.scanning.paused
        ? `SCAN PAUSED ${Math.floor(ship.scanning.progress * 100)}%`
        : `SCANNING ${Math.floor(ship.scanning.progress * 100)}%`;
      let scanY = ty - (t.r || 20) - 44;
      if (labelHidden(tx, scanY, scanText, 13, 'bold')) scanY = ty + (t.r || 20) + 30;
      text(scanText, tx, scanY, 13, ship.scanning.paused ? COLORS.dim : COLORS.gold, 'center', 'bold');
      ctx.font = 'bold 13px system-ui, sans-serif';
      lastScanText = { text: scanText, x: tx, y: scanY, w: ctx.measureText(scanText).width + 8, h: 21 };
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.5)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Autopilot marker.
    if (state.navTarget) {
      const nx = state.navTarget.x - cam.x;
      const ny = state.navTarget.y - cam.y;
      ctx.strokeStyle = 'rgba(127, 231, 255, 0.8)';
      ctx.lineWidth = 2;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-8, -8, 16, 16);
      ctx.restore();
      if (!labelHidden(nx, ny - 20, state.navTarget.label, 11)) {
        text(state.navTarget.label, nx, ny - 20, 11, '#7fe7ff', 'center');
        noteLabel(state.navTarget.label, nx, ny - 20, 11);
      }
    }
  }

  let stateTime = 0;
  let lastHUD = null;

  function drawWorld(state, cam, time) {
    stateTime = time;
    // The log panel's rect for this frame, so world labels can hide
    // behind it (computed here because the world is drawn first).
    const logEntries = state.log.slice(0, 6);
    logRect = logEntries.length === 0 ? null : {
      x: 12,
      y: VIEW.height - 34 - logEntries.length * 20 - 12,
      w: 560,
      h: logEntries.length * 20 + 34,
    };
    drawStarfield(cam, time);
    drawOrbitRings(cam, time);
    drawSun(cam, state, time);
    for (const planet of state.planets) drawPlanet(cam, planet);
    for (const station of state.stations) drawStation(cam, station);
    for (const anomaly of state.anomalies) drawAnomaly(cam, anomaly);
    drawAsteroids(cam, state);
    drawShip(cam, state, time);
  }

  function drawHUD(state, ui) {
    const ship = state.ship;
    panel(HUD_RECT.x, HUD_RECT.y, HUD_RECT.w, HUD_RECT.h, 0.82);
    text(`◈ ${fmtCredits(ship.credits)}`, 26, 30, 17, COLORS.gold, 'left', 'bold');
    const charted = state.planets.filter((p) => p.charted).length;
    const contractsDone = state.contracts.filter((c) => c.done).length;
    const planetsText = `Planets ${charted}/${PLANETS.length}`;
    const contractsText = `Contracts ${contractsDone}/14`;
    const timeText = `Time ${fmtTime(state.time)}`;
    // Row 2 is three fixed columns, so the clock has its own slot and
    // can never run into the contracts count (v1/v2 drew Time at x=200,
    // under the end of the Planets/Contracts line, so the two ran
    // together as "Contracts X/13Time HH:MM").
    const planetsX = 26;
    const contractsX = 170;
    const timeX = 330;
    text(planetsText, planetsX, 54, 13, COLORS.text);
    text(contractsText, contractsX, 54, 13, COLORS.text);
    text(timeText, timeX, 54, 13, COLORS.dim);
    // Cargo line: totals per resource, truncated to fit before the
    // FUEL label at x=530 instead of running under it.
    const cargoBits = [];
    for (const key of Object.keys(RESOURCES)) {
      const qty = Math.floor(ship.cargo[key]);
      if (qty > 0) cargoBits.push(`${RESOURCES[key].short} ${qty}`);
    }
    const cargoX = 240;
    let cargoText = `Cargo ${Math.floor(ui.cargoUsed)}/${ui.cargoMax}  ${cargoBits.join(' · ') || 'empty'}`;
    ctx.font = '13px system-ui, sans-serif';
    while (cargoBits.length > 0 && ctx.measureText(cargoText).width > 280) {
      cargoBits.pop();
      cargoText = `Cargo ${Math.floor(ui.cargoUsed)}/${ui.cargoMax}  ${cargoBits.join(' · ')} …`;
    }
    text(cargoText, cargoX, 30, 13, COLORS.text);
    // Fuel and hull bars.
    text('FUEL', 530, 30, 12, COLORS.dim);
    bar(580, 22, 130, 14, ship.fuel / ui.maxFuel, ship.fuel < 20 ? COLORS.red : '#7fe7ff');
    text('HULL', 530, 56, 12, COLORS.dim);
    bar(580, 48, 130, 14, ship.hull / SHIP.hullMax, ship.hull < 30 ? COLORS.red : '#8dff9e');
    text(`${Math.floor(ship.fuel)}`, 716, 30, 12, COLORS.text);
    text(`${Math.floor(ship.hull)}`, 716, 56, 12, COLORS.text);
    // Speed, top-right.
    const speed = Math.hypot(ship.vx, ship.vy);
    text(`${Math.floor(speed)} u/s${ship.boosting ? '  BOOST' : ''}${ship.scooping ? '  SCOOPING' : ''}`, VIEW.width - 250, 30, 14, ship.boosting ? COLORS.amber : COLORS.text, 'right', 'bold');
    text(ui.muted ? 'M: sound off' : 'M: sound on', VIEW.width - 250, 54, 12, COLORS.dim, 'right');
    // The layout the play-test checks: every slot's measured end, so a
    // longer count can never silently run into the next slot.
    const planetsEnd = planetsX + ctx.measureText(planetsText).width;
    const contractsEnd = contractsX + ctx.measureText(contractsText).width;
    const cargoEnd = cargoX + ctx.measureText(cargoText).width;
    lastHUD = { planetsX, planetsEnd, contractsX, contractsEnd, timeX, cargoX, cargoEnd, fuelX: 530 };
  }

  function drawLogPanel(state) {
    const entries = state.log.slice(0, 6);
    if (entries.length === 0) return;
    panel(12, VIEW.height - 34 - entries.length * 20 - 12, 560, entries.length * 20 + 34);
    text('— EXPLORATION LOG —', 26, VIEW.height - 34 - entries.length * 20 + 2, 12, COLORS.dim, 'left', 'bold');
    entries.forEach((entry, i) => {
      text(`[${fmtTime(entry.t)}] ${entry.text}`, 26, VIEW.height - 34 - entries.length * 20 + 24 + i * 20, 13, LOG_COLORS[entry.kind] || COLORS.text);
    });
  }

  function drawMinimap(state, cam) {
    const mw = 220;
    const mh = 150;
    const mx = VIEW.width - mw - 12;
    const my = VIEW.height - mh - 12;
    panel(mx, my, mw, mh, 0.82);
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(mx + STAR.x * sx, my + STAR.y * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of state.planets) {
      ctx.fillStyle = planet.charted ? COLORS.gold : '#8fa8c4';
      ctx.beginPath();
      ctx.arc(mx + planet.x * sx, my + planet.y * sy, planet.charted ? 4 : 3, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const station of state.stations) {
      ctx.fillStyle = '#7fe7ff';
      ctx.fillRect(mx + station.x * sx - 3, my + station.y * sy - 3, 6, 6);
    }
    for (const anomaly of state.anomalies) {
      if (!anomaly.found) continue;
      ctx.fillStyle = '#b9a8d8';
      ctx.beginPath();
      ctx.arc(mx + anomaly.x * sx, my + anomaly.y * sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The ship.
    const ship = state.ship;
    ctx.fillStyle = '#ffffff';
    ctx.save();
    ctx.translate(mx + ship.x * sx, my + ship.y * sy);
    ctx.rotate(ship.angle + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Camera view rectangle.
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, VIEW.width * sx, VIEW.height * sy);
    text('VELA REACH', mx + 8, my + 12, 10, COLORS.dim, 'left', 'bold');
  }

  // The hint line for this frame, or null/'' when none shows. Factored
  // out of drawHint so draw() can compute the hint banner's rect before
  // the world is drawn — the station ring glyphs hide behind it.
  function hintFor(state, ui) {
    const ship = state.ship;
    if (state.flare.phase === 'warn') return '⚠ SOLAR FLARE INCOMING — keep clear of Vela Prime!';
    if (state.flare.phase === 'active') return '⚠ SOLAR FLARE — too close to the star burns the hull!';
    if (state.won && !state.winFiled) return '★ Grand Survey complete — dock at Meridian Gate to file it!';
    if (state.dockedAt) return '';
    const station = ui.nearStation;
    if (station) return `Press E to dock at ${station.name}`;
    if (ship.scanning) return ship.scanning.paused
      ? `Scan of ${ship.scanning.target.name} paused — drift back into range to resume`
      : `Scanning ${ship.scanning.target.name}… keep holding SPACE`;
    if (ui.nearScan) return `Hold SPACE to scan ${ui.nearScan.target.name}`;
    if (ui.nearAnomaly) return `Hold SPACE to investigate the anomaly`;
    return null;
  }

  function drawHint(state, ui) {
    const hint = hintFor(state, ui);
    if (hint) {
      ctx.font = 'bold 15px system-ui, sans-serif';
      const tw = ctx.measureText(hint).width;
      panel(VIEW.width / 2 - tw / 2 - 16, 92, tw + 32, 32, 0.82);
      text(hint, VIEW.width / 2, 108, 15, hint.startsWith('⚠') ? COLORS.red : hint.startsWith('★') ? COLORS.gold : COLORS.text, 'center', 'bold');
    }
    if (ui.toast && ui.toast.until > state.time) {
      ctx.font = 'bold 16px system-ui, sans-serif';
      const tw = ctx.measureText(ui.toast.text).width;
      panel(VIEW.width / 2 - tw / 2 - 16, 132, tw + 32, 34, 0.9);
      text(ui.toast.text, VIEW.width / 2, 149, 16, COLORS.gold, 'center', 'bold');
    }
    if (state.time < 12 && !state.dockedAt) {
      // The controls hint sits above the log panel, never on its top
      // edge: at a fixed y = height − 176 it ran along the panel
      // border once the log grew to six entries (panel top 634, hint
      // baseline 624). Anchored 16 px above the panel's top edge, the
      // text clears it by 9.5 px at any log height; with no log at all
      // it keeps the old spot.
      const hintY = logRect ? logRect.y - 16 : VIEW.height - 176;
      text('WASD / arrows: thrust · SHIFT: boost · SPACE: scan · E: dock · C: contracts · L: log · H: help', VIEW.width / 2, hintY, 13, COLORS.dim, 'center');
      lastHint = { text: 'controls', x: VIEW.width / 2, y: hintY };
    }
  }

  function drawTitle(state, ui) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('STARFALL FRONTIER', VIEW.width / 2, 150, 64, '#dfe9f5', 'center', 'bold');
    text('A survey ship. Seventeen worlds. One Grand Survey.', VIEW.width / 2, 205, 20, COLORS.gold, 'center');
    text('Chart every planet of the Vela Reach, find the Starfall Relic,', VIEW.width / 2, 250, 16, COLORS.text, 'center');
    text('and file the survey at Meridian Gate — before your fuel runs out.', VIEW.width / 2, 274, 16, COLORS.text, 'center');
    panel(VIEW.width / 2 - 330, 310, 660, 190, 0.85);
    text('THE VELA REACH — 17 WORLDS', VIEW.width / 2, 336, 14, COLORS.dim, 'center', 'bold');
    const names = state.planets.map((p) => p.name);
    // Seventeen names now, so the two title rows split 9 and 8 (8 and 8
    // in v8): the 9-name row is ~715 px at 15 px type, which would sit
    // 2 px from the panel's edges, so the name rows run at 14 px type
    // instead (~667 px, ~26 px clear each side).
    text(names.slice(0, 9).join('   ·   '), VIEW.width / 2, 366, 14, COLORS.text, 'center');
    text(names.slice(9).join('   ·   '), VIEW.width / 2, 392, 14, COLORS.text, 'center');
    text('16 anomaly sites  ·  4 stations  ·  14 contracts  ·  8 ship upgrades', VIEW.width / 2, 424, 14, COLORS.text, 'center');
    text('Asteroid belts and solar flares guard the good survey sites.', VIEW.width / 2, 450, 13, COLORS.dim, 'center');
    text('WASD / ARROWS thrust      SHIFT boost      SPACE hold to scan', VIEW.width / 2, 478, 14, COLORS.text, 'center');
    text('E dock      CLICK map: autopilot      C contracts      L log      H help', VIEW.width / 2, 502, 14, COLORS.text, 'center');
    if (ui.best > 0) text(`Best survey: ${fmtCredits(ui.best)} earned`, VIEW.width / 2, 540, 14, COLORS.gold, 'center');
    // The difficulty toggle lives here: H flips between standard and
    // hard mode (flares sooner and hotter, engines drink faster).
    // The mode survives into the run; the play-test asserts the toggle.
    const modeText = ui.hard
      ? 'Difficulty: HARD — flares strike sooner and harder, engines drink faster · press H for STANDARD'
      : 'Difficulty: STANDARD · press H for HARD MODE';
    text(modeText, VIEW.width / 2, 566, 14, ui.hard ? COLORS.amber : COLORS.dim, 'center');
    const pulse = 0.6 + 0.4 * Math.sin(ui.time * 4);
    ctx.globalAlpha = pulse;
    text('— ENTER or CLICK to launch —', VIEW.width / 2, 590, 20, '#ffffff', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  function drawPaused(state) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('PAUSED', VIEW.width / 2, 360, 48, '#ffffff', 'center', 'bold');
    text('P or ESC to resume · R to restart the survey', VIEW.width / 2, 420, 16, COLORS.text, 'center');
  }

  function dockButtons(state, ui) {
    const ship = state.ship;
    const station = state.stations.find((s) => s.id === state.dockedAt);
    const buttons = [];
    const bx = VIEW.width / 2 - 300;
    let y = 300;
    const fuelMissing = ui.maxFuel - ship.fuel;
    const fuelCost = Math.ceil(fuelMissing / 2) * 1;
    buttons.push({ id: 'refuel', x: bx, y, w: 290, h: 40, label: `Refuel — ${fuelCost} cr`, disabled: fuelMissing <= 0.01 || ship.credits < 1 });
    buttons.push({ id: 'repair', x: bx + 310, y, w: 290, h: 40, label: `Repair hull — ${Math.ceil((100 - ship.hull) * 2)} cr`, disabled: ship.hull >= 100 || ship.credits < 2 });
    y += 54;
    // The sell price at this station: its favourite cargo pays 1.5x
    // (Cinder Dock buys titanium, Zephyr Rig helium-3, Tethys
    // Anchorage star coral), so the button shows what sellAll() pays.
    const cargoValue = cargoSellValue(state.dockedAt, ship.cargo);
    buttons.push({ id: 'sell', x: bx, y, w: 290, h: 40, label: `Sell all cargo — ${cargoValue} cr`, disabled: cargoValue <= 0 });
    buttons.push({ id: 'undock', x: bx + 310, y, w: 290, h: 40, label: 'Undock (E)', disabled: false });
    y += 56;
    for (const upgrade of UPGRADES) {
      const level = state.upgrades[upgrade.id];
      const maxed = level >= upgrade.costs.length;
      // The docked station may discount this upgrade (see data.js).
      const cost = maxed ? 0 : Math.ceil(upgrade.costs[level] * stationDiscount(state.dockedAt, upgrade.id));
      buttons.push({
        id: `upgrade:${upgrade.id}`, x: bx, y, w: 600, h: 30,
        label: `${upgrade.name}  ${'●'.repeat(level)}${'○'.repeat(3 - level)}  —  ${upgrade.desc}  ${maxed ? 'MAX' : `next ${cost} cr`}`,
        disabled: maxed || ship.credits < cost,
      });
      y += 34;
    }
    return { station, buttons };
  }

  function drawDocked(state, ui) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const { station, buttons } = dockButtons(state, ui);
    panel(VIEW.width / 2 - 320, 120, 640, 600, 0.92);
    text(`▣ ${station.name}`, VIEW.width / 2, 152, 28, '#7fe7ff', 'center', 'bold');
    text(station.blurb, VIEW.width / 2, 184, 14, COLORS.dim, 'center');
    text(`Credits ${fmtCredits(state.ship.credits)}   ·   Cargo ${Math.floor(ui.cargoUsed)}/${ui.cargoMax}   ·   Fuel ${Math.floor(state.ship.fuel)}/${ui.maxFuel}   ·   Hull ${Math.floor(state.ship.hull)}/100`, VIEW.width / 2, 214, 14, COLORS.text, 'center');
    // The station's perks, if it has any: an upgrade discount and/or
    // a cargo buy premium, on one line so the button rows below never
    // move (the soak driver clicks them by position).
    const perks = [];
    if (station.discount) {
      const discountedId = Object.keys(station.discount)[0];
      const discounted = UPGRADES.find((u) => u.id === discountedId);
      const pct = Math.round((1 - station.discount[discountedId]) * 100);
      perks.push(`${discounted.name} −${pct}% here`);
    }
    if (station.buy) {
      const buyKey = Object.keys(station.buy)[0];
      perks.push(`pays ×${station.buy[buyKey]} for ${RESOURCES[buyKey].name}`);
    }
    if (perks.length > 0) {
      text(`Station perks: ${perks.join(' · ')}`, VIEW.width / 2, 240, 13, COLORS.gold, 'center');
    }
    // Contracts progress line.
    const done = state.contracts.filter((c) => c.done).length;
    text(`Contracts ${done}/14 done — press C for the full list`, VIEW.width / 2, 264, 13, COLORS.text, 'center');
    for (const button of buttons) {
      ctx.fillStyle = button.disabled ? 'rgba(255,255,255,0.06)' : 'rgba(127, 231, 255, 0.14)';
      ctx.strokeStyle = button.disabled ? 'rgba(255,255,255,0.15)' : '#2a4a72';
      ctx.beginPath();
      ctx.roundRect(button.x, button.y, button.w, button.h, 6);
      ctx.fill();
      ctx.stroke();
      text(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, button.id.startsWith('upgrade:') ? 13 : 15, button.disabled ? COLORS.dim : COLORS.text, 'center', button.id.startsWith('upgrade:') ? 'normal' : 'bold');
    }
    text('Click a button, or press E to undock', VIEW.width / 2, 706, 13, COLORS.dim, 'center');
  }

  function drawContracts(state) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 320, 130, 640, 480, 0.94);
    text('CONTRACTS', VIEW.width / 2, 164, 26, COLORS.gold, 'center', 'bold');
    text('Stations pay on the scan, on docking with the cargo, or on the find.', VIEW.width / 2, 194, 13, COLORS.dim, 'center');
    state.contracts.forEach((contract, i) => {
      const y = 212 + i * 26;
      text(contract.done ? '✓' : '○', VIEW.width / 2 - 290, y, 18, contract.done ? COLORS.green : COLORS.dim, 'center', 'bold');
      text(contract.name, VIEW.width / 2 - 260, y, 15, contract.done ? COLORS.dim : COLORS.text, 'left', 'bold');
      text(contract.desc, VIEW.width / 2 - 60, y, 13, COLORS.dim, 'left');
      text(`${contract.reward} cr`, VIEW.width / 2 + 290, y, 14, contract.done ? COLORS.dim : COLORS.gold, 'right', 'bold');
    });
    text('C or ESC to close', VIEW.width / 2, 590, 13, COLORS.dim, 'center');
  }

  function drawLog(state) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 360, 90, 720, 620, 0.94);
    text('EXPLORATION LOG', VIEW.width / 2, 124, 26, COLORS.gold, 'center', 'bold');
    const entries = state.log.slice(0, 26);
    entries.forEach((entry, i) => {
      text(`[${fmtTime(entry.t)}] ${entry.text}`, VIEW.width / 2 - 340, 156 + i * 20, 13, LOG_COLORS[entry.kind] || COLORS.text);
    });
    if (entries.length === 0) text('Nothing found yet. Fly out and scan something.', VIEW.width / 2, 160, 14, COLORS.dim, 'center');
    text('L or ESC to close', VIEW.width / 2, 682, 13, COLORS.dim, 'center');
  }

  function drawHelp() {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    panel(VIEW.width / 2 - 320, 110, 640, 520, 0.94);
    text('HOW TO EXPLORE', VIEW.width / 2, 164, 26, COLORS.gold, 'center', 'bold');
    const lines = [
      ['Goal', 'Chart all 17 planets, find the Starfall Relic, dock at Meridian Gate.'],
      ['Fly', 'WASD or arrows thrust. SHIFT boosts (drinks fuel). Click the map to autopilot.'],
      ['Scan', 'Fly within range of a planet or anomaly and hold SPACE until the ring closes.'],
      ['', 'If a rock knocks you out of range, the scan pauses and resumes when you drift back —'],
      ['', 'keep holding SPACE. Letting go of SPACE clears the scan.'],
      ['Fuel', 'Thrust and boost burn fuel. Refuel at stations — or scoop helium-3 near Zephyr.'],
      ['Cargo', 'Scans pay in resources. Sell them at any station;'],
      ['', 'Cinder Dock pays ×1.5 for titanium, Zephyr Rig ×1.5 for helium-3,'],
      ['', 'Tethys Anchorage ×1.5 for star coral. Some contracts want cargo aboard.'],
      ['Hazards', 'Asteroids dent the hull. Solar flares burn ships near the star. Dock to repair.'],
      ['Upgrades', 'Dock to buy engines, scanners, cargo, shields,'],
      ['', 'tanks, scoops, tractor beams and afterburners. Some stations discount them:'],
      ['', 'Cinder Dock cuts engines, Zephyr Rig cuts scoops, Tethys Anchorage cuts tractor beams.'],
      ['Keys', 'P pause · M mute · C contracts · L log · H help · R restart · E dock/undock'],
    ];
    lines.forEach(([head, body], i) => {
      const y = 205 + i * 34;
      text(head, VIEW.width / 2 - 290, y, 15, COLORS.cyan, 'left', 'bold');
      text(body, VIEW.width / 2 - 190, y, 13, COLORS.text, 'left');
    });
    text('H or ESC to close', VIEW.width / 2, 600, 13, COLORS.dim, 'center');
  }

  function drawStats(state, ui, y0) {
    const stats = state.stats;
    const charted = state.planets.filter((p) => p.charted).length;
    const found = state.anomalies.filter((a) => a.found).length;
    const rows = [
      `Planets charted  ${charted} / ${state.planets.length}`,
      `Anomalies found  ${found} / 16`,
      `Discoveries  ${stats.discoveries}`,
      `Contracts done  ${state.contracts.filter((c) => c.done).length} / 14`,
      `Credits earned  ${fmtCredits(stats.creditsEarned)}`,
      `Scans completed  ${stats.scans}`,
      `Asteroid strikes  ${stats.asteroidsHit}`,
      `Fuel burned  ${Math.floor(stats.fuelUsed)}`,
      `Distance flown  ${Math.floor(stats.distance).toLocaleString('en-US')} u`,
      `Mission time  ${fmtTime(state.time)}`,
    ];
    rows.forEach((row, i) => {
      text(row, VIEW.width / 2, y0 + i * 28, 15, COLORS.text, 'center');
    });
    return y0 + rows.length * 28;
  }

  function drawVictory(state, ui) {
    ctx.fillStyle = 'rgba(3, 5, 12, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('★ GRAND SURVEY FILED ★', VIEW.width / 2, 120, 44, COLORS.gold, 'center', 'bold');
    text('Every world charted. The Starfall Relic aboard. The Vela Reach is yours.', VIEW.width / 2, 170, 17, COLORS.text, 'center');
    // A solid panel behind the stats, so world labels behind the
    // victory screen do not show through the stats (v1/v2 left the
    // stats on the dimmed world, and labels bled through).
    panel(VIEW.width / 2 - 280, 200, 560, 400, 0.88);
    const yEnd = drawStats(state, ui, 220);
    if (state.stats.creditsEarned > ui.best) text(`New best survey: ${fmtCredits(state.stats.creditsEarned)} earned!`, VIEW.width / 2, yEnd + 16, 16, COLORS.gold, 'center', 'bold');
    else text(`Best survey: ${fmtCredits(ui.best)} earned`, VIEW.width / 2, yEnd + 16, 15, COLORS.dim, 'center');
    const pulse = 0.6 + 0.4 * Math.sin(ui.time * 4);
    ctx.globalAlpha = pulse;
    text('— R to survey again —', VIEW.width / 2, yEnd + 64, 18, '#ffffff', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  function drawOver(state, ui) {
    ctx.fillStyle = 'rgba(12, 3, 5, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text('SHIP LOST', VIEW.width / 2, 150, 48, COLORS.red, 'center', 'bold');
    text(ui.overCause === 'flare' ? 'The solar flare caught you too close to Vela Prime.' : 'An asteroid tore the hull apart.', VIEW.width / 2, 205, 16, COLORS.text, 'center');
    // A solid panel behind the stats, as on the victory screen.
    panel(VIEW.width / 2 - 280, 230, 560, 400, 0.88);
    const yEnd = drawStats(state, ui, 250);
    text(`Best survey: ${fmtCredits(ui.best)} earned`, VIEW.width / 2, yEnd + 16, 15, COLORS.dim, 'center');
    const pulse = 0.6 + 0.4 * Math.sin(ui.time * 4);
    ctx.globalAlpha = pulse;
    text('— R or ENTER to launch again —', VIEW.width / 2, yEnd + 64, 18, '#ffffff', 'center', 'bold');
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, screen, ui) {
      const cam = cameraFor(state.ship);
      const time = ui.time;
      // Overlay title bands (drawn on the dimmed world, not on a panel):
      // world labels must hide behind them, as they already do behind the
      // HUD, minimap and log panel. Each band covers the title line and
      // the subtitle under it, with a little margin. The victory stats
      // panel gets the same treatment: it is only 0.88 alpha, so labels
      // under it ghost through.
      if (screen === SCREEN_TITLE) titleRect = { x: 140, y: 108, w: 1000, h: 116 };
      else if (screen === SCREEN_VICTORY) titleRect = { x: 200, y: 86, w: 880, h: 100 };
      else if (screen === SCREEN_OVER) titleRect = { x: 200, y: 116, w: 880, h: 104 };
      else if (screen === SCREEN_PAUSED) titleRect = { x: 340, y: 326, w: 600, h: 104 };
      else titleRect = null;
      // Every full-screen panel hides world labels behind it, like the
      // victory stats panel already did: the docked, contracts, log
      // and help panels are all drawn over the dimmed world, and the
      // game-over stats panel is the same 0.88-alpha panel as the
      // victory one. The rects match the panels drawn below.
      if (screen === SCREEN_VICTORY) panelRect = { x: 360, y: 200, w: 560, h: 400 };
      else if (screen === SCREEN_OVER) panelRect = { x: 360, y: 230, w: 560, h: 400 };
      else if (screen === SCREEN_DOCKED) panelRect = { x: 320, y: 120, w: 640, h: 600 };
      else if (screen === SCREEN_CONTRACTS) panelRect = { x: 320, y: 130, w: 640, h: 480 };
      else if (screen === SCREEN_LOG) panelRect = { x: 280, y: 90, w: 720, h: 620 };
      else if (screen === SCREEN_HELP) panelRect = { x: 320, y: 110, w: 640, h: 520 };
      else panelRect = null;
      // The hint and toast banners are drawn over the world, so their
      // rects must be known before the world is drawn: a station ring
      // glyph under one would ghost through it. The rects are computed
      // from the same hint text drawHint() will paint, with the same
      // fonts, so the check and the painted banner always agree.
      const hint = hintFor(state, ui);
      if (hint) {
        ctx.font = 'bold 15px system-ui, sans-serif';
        const tw = ctx.measureText(hint).width;
        hintRect = { x: VIEW.width / 2 - tw / 2 - 16, y: 92, w: tw + 32, h: 32 };
      } else hintRect = null;
      if (ui.toast && ui.toast.until > state.time) {
        ctx.font = 'bold 16px system-ui, sans-serif';
        const tw = ctx.measureText(ui.toast.text).width;
        toastRect = { x: VIEW.width / 2 - tw / 2 - 16, y: 132, w: tw + 32, h: 34 };
      } else toastRect = null;
      drawnLabels = [];
      drawnGlyphs = [];
      drawnHubs = [];
      lastScanText = null;
      lastHint = null;
      drawWorld(state, cam, time);
      if (screen === SCREEN_TITLE) {
        drawTitle(state, ui);
        return;
      }
      drawHUD(state, ui);
      drawLogPanel(state);
      drawMinimap(state, cam);
      drawHint(state, ui);
      if (screen === SCREEN_PAUSED) drawPaused(state);
      else if (screen === SCREEN_DOCKED) drawDocked(state, ui);
      else if (screen === SCREEN_CONTRACTS) drawContracts(state);
      else if (screen === SCREEN_LOG) drawLog(state);
      else if (screen === SCREEN_HELP) drawHelp();
      else if (screen === SCREEN_VICTORY) drawVictory(state, ui);
      else if (screen === SCREEN_OVER) drawOver(state, ui);
      // A red edge glow while a flare burns or warns.
      if (state.flare.phase !== 'idle' && screen === SCREEN_PLAY) {
        const a = state.flare.phase === 'warn' ? 0.12 + 0.06 * Math.sin(time * 6) : 0.22;
        ctx.strokeStyle = `rgba(255, 90, 40, ${a.toFixed(2)})`;
        ctx.lineWidth = 14;
        ctx.strokeRect(7, 7, VIEW.width - 14, VIEW.height - 14);
      }
    },
    // The clickable buttons of the docked screen, in screen space, for
    // main.js to dispatch clicks against.
    dockButtons(state, ui) {
      return dockButtons(state, ui).buttons;
    },
    cameraFor(state) {
      return cameraFor(state.ship);
    },
    // The HUD slots the last frame drew, for the play-test: measured
    // ends of each slot, so it can assert the clock never runs into
    // the contracts count and the cargo never runs under FUEL.
    hudLayout() {
      return lastHUD;
    },
    // The world labels the last frame drew and the scan readout, for
    // the play-test to assert label placement (see VERIFICATION.md).
    // Also the station ring glyphs and hub discs drawn, the early-game
    // controls hint, and the log panel's rect, for the same reason.
    debugLabels() {
      return {
        labels: drawnLabels.slice(),
        scanText: lastScanText,
        glyphs: drawnGlyphs.slice(),
        hubs: drawnHubs.slice(),
        hint: lastHint,
        logRect: logRect ? { ...logRect } : null,
      };
    },
  };
}
