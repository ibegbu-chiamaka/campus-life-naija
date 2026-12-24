// Procedural background music — no audio files needed.
// A warm, Afrobeats-inspired loop generated with WebAudio:
// soft kick + shaker + clap, a log-drum-style bassline and gentle
// chord plucks over Fmaj7 – Em7 – Dm7 – Cmaj7.
//
// Browsers block audio before a user gesture, so startMusic() is only
// called from gesture handlers / settings toggles in the app.

const TEMPO = 96; // bpm
const STEPS_PER_BAR = 16; // 16th notes
const STEP_SECONDS = 60 / TEMPO / 4;

// Chord roots + chord tones (Hz). One bar per chord.
const CHORDS: { bass: number; tones: number[] }[] = [
  { bass: 87.31, tones: [174.61, 220.0, 261.63, 329.63] }, // Fmaj7  (F A C E)
  { bass: 82.41, tones: [164.81, 196.0, 246.94, 293.66] }, // Em7    (E G B D)
  { bass: 73.42, tones: [146.83, 174.61, 220.0, 261.63] }, // Dm7    (D F A C)
  { bass: 65.41, tones: [130.81, 164.81, 196.0, 246.94] }, // Cmaj7  (C E G B)
];

// Bass rhythm within a bar (16th-note steps) — syncopated, log-drum feel.
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
// Which chord tone the pluck plays on a given step (sparse arpeggio).
const PLUCK_PATTERN: Record<number, number> = { 0: 0, 4: 2, 7: 1, 10: 3, 12: 2, 14: 1 };

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let timer: number | null = null;
let nextStepTime = 0;
let step = 0; // global 16th-note counter
let playing = false;

function ensureContext(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext
        || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      // Gentle low-pass so everything sits warmly in the background.
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 5200;
      master.connect(filter);
      filter.connect(ctx.destination);
      // Shared noise buffer for shaker/clap.
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  } catch {
    return null; // WebAudio unavailable — music is optional.
  }
}

function kick(t: number) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(130, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  gain.gain.setValueAtTime(0.5, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + 0.18);
}

function noiseHit(t: number, { freq, q, gainPeak, decay }: {
  freq: number; q: number; gainPeak: number; decay: number;
}) {
  if (!ctx || !master || !noiseBuffer) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t, Math.random()); src.stop(t + decay + 0.02);
}

function tone(t: number, freq: number, { type, gainPeak, decay }: {
  type: OscillatorType; gainPeak: number; decay: number;
}) {
  if (!ctx || !master) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + decay + 0.02);
}

function scheduleStep(globalStep: number, t: number) {
  const bar = Math.floor(globalStep / STEPS_PER_BAR) % CHORDS.length;
  const s = globalStep % STEPS_PER_BAR;
  const chord = CHORDS[bar];

  // Kick on the downbeats, with a little bounce before bar 4 resolves.
  if (s === 0 || s === 8 || (bar === 3 && s === 14)) kick(t);
  // Clap/snare on 2 and 4.
  if (s === 4 || s === 12) noiseHit(t, { freq: 1800, q: 1.2, gainPeak: 0.12, decay: 0.11 });
  // Shaker on every 8th, accented off-beats.
  if (s % 2 === 0) {
    const accent = s % 4 === 2;
    noiseHit(t, { freq: 7500, q: 0.8, gainPeak: accent ? 0.055 : 0.03, decay: 0.05 });
  }
  // Log-drum bass: sine with a pitch drop, plus a soft harmonic.
  if (BASS_STEPS.includes(s)) {
    const octave = s === 11 ? 2 : 1;
    tone(t, chord.bass * octave, { type: 'sine', gainPeak: 0.34, decay: 0.24 });
    tone(t, chord.bass * octave * 2, { type: 'triangle', gainPeak: 0.06, decay: 0.12 });
  }
  // Chord plucks.
  const pluck = PLUCK_PATTERN[s];
  if (pluck !== undefined) {
    tone(t, chord.tones[pluck] * 2, { type: 'triangle', gainPeak: 0.075, decay: 0.5 });
  }
  // Soft pad swell at the start of each bar.
  if (s === 0) {
    for (const f of chord.tones) {
      tone(t, f, { type: 'sine', gainPeak: 0.028, decay: STEP_SECONDS * STEPS_PER_BAR });
    }
  }
}

// Lookahead scheduler: a light timer schedules notes slightly ahead of
// time so the loop stays tight without per-note timers.
function scheduler() {
  if (!ctx) return;
  while (nextStepTime < ctx.currentTime + 0.14) {
    scheduleStep(step, nextStepTime);
    nextStepTime += STEP_SECONDS;
    step += 1;
  }
}

export function startMusic(): void {
  const audio = ensureContext();
  if (!audio || playing) {
    if (audio && audio.state === 'suspended') void audio.resume().catch(() => undefined);
    return;
  }
  void audio.resume().catch(() => undefined);
  playing = true;
  step = 0;
  nextStepTime = audio.currentTime + 0.06;
  scheduler();
  timer = window.setInterval(scheduler, 27);
}

export function stopMusic(): void {
  playing = false;
  if (timer !== null) {
    window.clearInterval(timer);
    timer = null;
  }
  if (ctx && ctx.state === 'running') void ctx.suspend().catch(() => undefined);
}

export function isMusicPlaying(): boolean {
  return playing;
}
