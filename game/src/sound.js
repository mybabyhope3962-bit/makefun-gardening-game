// Sunpatch sounds: small WebAudio syntheses, no audio files at all.
// A pop for a seed, a splash of filtered noise for the watering can, a
// two-note chime for a coin, and a slow pentatonic pluck that loops as
// garden music until muted. Audio wakes on the first pointer press,
// as browsers require.

let ctx = null;
let musicTimer = null;
let musicStep = 0;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, gain) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

function splash() {
  const ac = audio();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * 0.35);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1400;
  const amp = ac.createGain();
  amp.gain.value = 0.12;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

/** One named sound effect: plant, water, harvest, clear, coin, error, sleep, start. */
export function sfx(name) {
  if (!audio()) return;
  if (name === 'plant') { tone(300, 0, 0.12, 'sine', 0.16); tone(190, 0.05, 0.14, 'sine', 0.12); }
  else if (name === 'water') splash();
  else if (name === 'harvest') { tone(660, 0, 0.1, 'triangle', 0.14); tone(880, 0.07, 0.12, 'triangle', 0.14); tone(1320, 0.14, 0.16, 'triangle', 0.1); }
  else if (name === 'clear') tone(160, 0, 0.16, 'square', 0.06);
  else if (name === 'coin') { tone(988, 0, 0.08, 'square', 0.07); tone(1319, 0.07, 0.18, 'square', 0.07); }
  else if (name === 'error') tone(120, 0, 0.15, 'sawtooth', 0.05);
  else if (name === 'sleep') { tone(392, 0, 0.3, 'sine', 0.1); tone(330, 0.18, 0.3, 'sine', 0.1); tone(262, 0.36, 0.44, 'sine', 0.1); }
  else if (name === 'start') { tone(523, 0, 0.12, 'triangle', 0.12); tone(659, 0.1, 0.12, 'triangle', 0.12); tone(784, 0.2, 0.2, 'triangle', 0.12); }
}

/** The garden music: a gentle C-pentatonic pluck, one note every 0.42 s. */
const MELODY = [523, 587, 659, 784, 659, 587, 440, 587, 523, 659, 784, 880, 784, 659, 587, 523];

export function startMusic() {
  if (musicTimer !== null || !audio()) return;
  musicTimer = window.setInterval(() => {
    const note = MELODY[musicStep % MELODY.length];
    musicStep += 1;
    tone(note, 0, 0.5, 'triangle', 0.035);
    if (musicStep % 4 === 0) tone(note / 2, 0, 0.9, 'sine', 0.03);
  }, 420);
}

export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
