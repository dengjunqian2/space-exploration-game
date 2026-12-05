// Every sound is synthesised with the Web Audio API: no audio files,
// no network. Audio starts only after the player's first key press or
// click, and M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let engineOsc = null;
  let engineGain = null;
  let scanOsc = null;
  let scanGain = null;

  function ensure() {
    if (ctx !== null) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (muted) {
        this.setEngine(0, false);
        this.setScan(false);
      }
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.06, 'square', 0.05);
    },
    launch() {
      tone(220, 0.5, 'sawtooth', 0.08, 660);
      noise(0.4, 0.08, 1200);
    },
    // Engine hum: a low oscillator whose pitch follows speed. Called
    // every frame while flying; silent on the title screen.
    setEngine(speedFrac, flying) {
      const c = ensure();
      if (!c) return;
      if (muted || !flying || speedFrac <= 0.02) {
        if (engineOsc) {
          try { engineOsc.stop(); } catch { /* already stopped */ }
          engineOsc = null;
          engineGain = null;
        }
        return;
      }
      if (!engineOsc) {
        engineOsc = c.createOscillator();
        engineGain = c.createGain();
        engineOsc.type = 'sawtooth';
        engineGain.gain.value = 0.0;
        const filter = c.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 420;
        engineOsc.connect(filter).connect(engineGain).connect(c.destination);
        engineOsc.start();
      }
      engineOsc.frequency.setTargetAtTime(52 + speedFrac * 130, c.currentTime, 0.08);
      engineGain.gain.setTargetAtTime(0.028 + speedFrac * 0.03, c.currentTime, 0.1);
    },
    // Scan loop: a soft pulsing blip while a scan runs.
    setScan(on) {
      const c = ensure();
      if (!c) return;
      if (muted || !on) {
        if (scanOsc) {
          try { scanOsc.stop(); } catch { /* already stopped */ }
          scanOsc = null;
          scanGain = null;
        }
        return;
      }
      if (!scanOsc) {
        scanOsc = c.createOscillator();
        scanGain = c.createGain();
        scanOsc.type = 'sine';
        scanOsc.frequency.value = 1180;
        scanGain.gain.value = 0.0;
        const lfo = c.createOscillator();
        const lfoGain = c.createGain();
        lfo.frequency.value = 7;
        lfoGain.gain.value = 0.02;
        lfo.connect(lfoGain).connect(scanGain.gain);
        scanOsc.connect(scanGain).connect(c.destination);
        scanOsc.start();
        lfo.start();
        scanGain.gain.setTargetAtTime(0.035, c.currentTime, 0.05);
      }
    },
    scanTick() {
      tone(1180, 0.07, 'sine', 0.06, 1560);
    },
    discovered() {
      tone(523, 0.12, 'sine', 0.09);
      setTimeout(() => tone(659, 0.12, 'sine', 0.09), 110);
      setTimeout(() => tone(784, 0.22, 'sine', 0.1), 220);
    },
    pickup() {
      tone(880, 0.09, 'triangle', 0.07, 1320);
    },
    thud() {
      noise(0.18, 0.16, 300);
      tone(90, 0.18, 'sine', 0.14, 55);
    },
    alarm() {
      tone(440, 0.16, 'square', 0.06, 330);
    },
    dock() {
      tone(196, 0.12, 'triangle', 0.09);
      setTimeout(() => tone(262, 0.18, 'triangle', 0.09), 120);
    },
    buy() {
      tone(1046, 0.1, 'sine', 0.08);
      setTimeout(() => tone(1318, 0.14, 'sine', 0.08), 90);
    },
    denied() {
      tone(180, 0.16, 'square', 0.06, 140);
    },
    flareWarn() {
      tone(330, 0.3, 'sawtooth', 0.07, 495);
    },
    contract() {
      tone(392, 0.1, 'sine', 0.08);
      setTimeout(() => tone(523, 0.1, 'sine', 0.08), 100);
      setTimeout(() => tone(659, 0.2, 'sine', 0.09), 200);
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32, 'triangle', 0.1), i * 150));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'sawtooth', 0.06), i * 170));
    },
  };
}
