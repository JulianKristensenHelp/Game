// The intro video's music (Endringsprompt 11): an original chiptune track made in code, sample by sample (no audio
// files, no samples from anywhere). Pulse waves, a triangle bass and noise drums, like an 8-bit console.
// Deterministic: the same script gives exactly the same track.
//
// Structure follows the script's sections: 'intro' (pad and a soft hi-hat, building up with a riser), 'drop' (the
// title: everything starts with a crash), 'main', 'lift' (bosses and chaos: up a whole tone, 16th hi-hats, four on the
// floor), 'break' (drums out: a low drone under the countdown), 'outro', and a final hit near the end.

/** A minor: i – VI – III – VII (Am F C G), one chord per bar. Root notes as MIDI numbers, and chord tones. */
const CHORDS = [
  { root: 45, tones: [57, 60, 64] }, // Am
  { root: 41, tones: [53, 57, 60] }, // F
  { root: 48, tones: [55, 60, 64] }, // C
  { root: 43, tones: [55, 59, 62] }, // G
];
/** The lead melody, eighth notes over four bars (MIDI, null = hold the note before, 0 = rest). */
const MELODY = [
  [76, null, 76, 74, 72, null, 69, 72],
  [74, null, 72, 69, 65, null, 69, 72],
  [67, null, 72, 76, 79, null, 76, 72],
  [74, null, 71, 67, 71, null, 74, 0],
];
/** A second, higher answer phrase (used every other time round in 'lift' and 'outro'). */
const ANSWER = [
  [81, null, 79, 76, 79, null, 81, 84],
  [81, null, 77, 72, 77, null, 81, 77],
  [79, null, 76, 72, 76, null, 79, 84],
  [83, null, 79, 74, 79, null, 83, 0],
];

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/**
 * @param {{duration: number, bpm: number, sampleRate: number, sections: {start: number, end: number, music: string}[], hitAt: number}} o
 * @returns {[Float32Array, Float32Array]} left and right channel
 */
export function renderMusic(o) {
  const sr = o.sampleRate, n = Math.ceil(o.duration * sr);
  const L = new Float32Array(n), R = new Float32Array(n);
  const beat = 60 / o.bpm, bar = beat * 4, e8 = beat / 2, e16 = beat / 4;
  const drop = (o.sections.find((s) => s.music === 'drop') ?? o.sections[0]).start;
  const kindAt = (t) => (o.sections.find((s) => t >= s.start && t < s.end) ?? o.sections[o.sections.length - 1]).music;
  const sectionOf = (t) => o.sections.find((s) => t >= s.start && t < s.end) ?? o.sections[o.sections.length - 1];

  // deterministic noise
  let seed = 0x2f6b1a3d;
  const noise = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };

  /** Adds a voice: f(t) → sample, from t0 for len seconds, with gain and pan (−1 left … 1 right). */
  const add = (t0, len, gain, pan, f) => {
    const i0 = Math.max(0, Math.floor(t0 * sr)), i1 = Math.min(n, Math.floor((t0 + len) * sr));
    const gl = gain * Math.min(1, 1 - pan), gr = gain * Math.min(1, 1 + pan);
    for (let i = i0; i < i1; i++) {
      const v = f((i - i0) / sr);
      L[i] += v * gl;
      R[i] += v * gr;
    }
  };
  const pulse = (freq, duty) => (t) => ((t * freq) % 1 < duty ? 1 : -1);
  const tri = (freq) => (t) => 1 - 4 * Math.abs(((t * freq) % 1) - 0.5);
  /** A short attack and an exponential-ish release, so nothing clicks. */
  const env = (len, a = 0.004, r = 0.04) => (t) => Math.min(1, t / a, Math.max(0, (len - t) / r));

  // kick: a sine that falls from 155 Hz to 45 Hz (the phase is the integral of that frequency)
  const kick = (t0, g = 1) => add(t0, 0.16, 0.9 * g, 0, (t) =>
    Math.sin(2 * Math.PI * (45 * t + (110 / 40) * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 18) * Math.min(1, t / 0.002));
  const snare = (t0, g = 1) => {
    let prev = 0;
    add(t0, 0.16, 0.42 * g, 0.05, (t) => {
      const x = noise(), hp = x - prev * 0.6;
      prev = x;
      return (hp * 0.8 + Math.sin(2 * Math.PI * 190 * t) * 0.5) * Math.exp(-t * 22);
    });
  };
  const hat = (t0, g = 1, open = false) => {
    let prev = 0;
    add(t0, open ? 0.12 : 0.035, 0.16 * g, -0.25, (t) => {
      const x = noise(), hp = x - prev;
      prev = x;
      return hp * 0.5 * Math.exp(-t * (open ? 30 : 90));
    });
  };
  const crash = (t0, len = 1.6, g = 1) => {
    let prev = 0;
    add(t0, len, 0.22 * g, 0.2, (t) => {
      const x = noise(), hp = x - prev * 0.3;
      prev = x;
      return hp * Math.exp(-t * (3 / len));
    });
  };
  const note = (t0, len, m, g, pan, duty = 0.5) => {
    const e = env(len, 0.003, 0.03);
    const f = hz(m);
    add(t0, len, g, pan, (t) => {
      const vib = t > 0.12 ? 1 + Math.sin(t * 34) * 0.004 : 1;
      return ((t * f * vib) % 1 < duty ? 1 : -1) * e(t) * (0.75 + 0.25 * Math.exp(-t * 6));
    });
  };

  // ---- Intro: a soft pad chord and a hi-hat that grows, a riser into the drop ----
  const intro = o.sections.filter((s) => s.music === 'intro');
  for (const s of intro) {
    for (let t = s.start; t < s.end - 1e-6; t += bar) {
      const len = Math.min(bar, s.end - t);
      for (const m of CHORDS[0].tones) {
        const e = env(len, 0.25, 0.3);
        add(t, len, 0.05, m % 2 ? -0.4 : 0.4, (x) => tri(hz(m))(x) * e(x));
      }
      const e2 = env(len, 0.02, 0.2);
      add(t, len, 0.12, 0, (x) => tri(hz(CHORDS[0].root - 12))(x) * e2(x));
    }
    // quarter-note ticking hi-hat from the clock, then eighths in the last third
    for (let t = s.start; t < s.end - 1e-6; t += beat) {
      const p = (t - s.start) / (s.end - s.start);
      hat(t, 0.4 + 0.6 * p);
      if (p > 0.66) hat(t + e8, 0.5 + 0.5 * p);
      if (p > 0.45 && Math.round((t - s.start) / beat) % 2 === 0) kick(t, 0.35 + 0.4 * p);
    }
    // riser: filtered noise and a rising pulse over the last two bars
    const r0 = Math.max(s.start, s.end - bar * 2), rl = s.end - r0;
    let prev = 0;
    add(r0, rl, 0.16, 0, (t) => {
      const x = noise(), hp = x - prev * 0.2;
      prev = x;
      return hp * Math.pow(t / rl, 2.2);
    });
    add(r0, rl, 0.05, 0, (t) => pulse(hz(57) * Math.pow(2, (2 * t) / rl), 0.25)(t) * (t / rl));
  }

  // ---- From the drop: the band (bars counted from the drop, so the chords line up with the title) ----
  const last = o.sections[o.sections.length - 1].end;
  for (let k = 0; drop + k * e16 < last - 1e-6; k++) {
    const t = drop + k * e16;
    const kind = kindAt(t);
    if (kind === 'intro') continue;
    const sec = sectionOf(t);
    const step = k % 16, barNo = Math.floor(k / 16), chord = CHORDS[barNo % 4];
    const up = kind === 'lift' ? 2 : 0;
    const fadeOut = t >= o.hitAt - 1e-6;
    if (fadeOut) continue;
    const intoSection = t - sec.start;

    // Drums
    if (kind === 'break') {
      // the countdown: only a heartbeat kick on every beat, getting closer to the end
      if (step % 4 === 0) kick(t, 0.5);
    } else {
      const fourFloor = kind === 'lift';
      if (step % 8 === 0 || (fourFloor && step % 4 === 0) || (kind !== 'outro' && step === 10)) kick(t, kind === 'outro' ? 0.7 : 1);
      if (step % 8 === 4) snare(t, kind === 'outro' ? 0.7 : 1);
      if (kind === 'lift' ? true : step % 2 === 0) hat(t, step % 4 === 2 ? 1 : 0.6, step % 8 === 6 && kind !== 'lift');
      // a short snare fill at the end of every fourth bar
      if (barNo % 4 === 3 && step >= 12 && kind !== 'outro') snare(t, 0.45 + (step - 12) * 0.12);
    }
    // a crash on the first 16th of the drop and of each lift section
    if (intoSection >= -1e-6 && intoSection < e16 - 1e-6 && (kind === 'drop' || kind === 'lift')) crash(t, 1.8);

    // Bass: eighths on the root, the octave on the off-beat (triangle, like a console's bass channel)
    if (step % 2 === 0) {
      const m = chord.root + up + (step % 4 === 2 ? 12 : 0) - (kind === 'break' ? 12 : 0);
      const len = kind === 'break' ? e8 * 1.9 : e8 * 0.85;
      const e = env(len, 0.003, 0.02);
      const f = hz(m);
      add(t, len, kind === 'break' ? 0.3 : 0.34, 0, (x) => tri(f)(x) * e(x));
    }

    // Arpeggio: 16ths over the chord tones, quiet, panned right (not in the break)
    if (kind !== 'break') {
      const tones = chord.tones;
      const m = tones[step % 3] + up + (step % 6 >= 3 ? 12 : 0);
      note(t, e16 * 0.8, m, kind === 'outro' ? 0.05 : 0.065, 0.45, 0.125);
    }

    // Lead: the melody on eighths (in 'main' only every other four-bar round, so the texts get room)
    if (step % 2 === 0 && kind !== 'break') {
      const round = Math.floor(barNo / 4);
      const play = kind === 'drop' || kind === 'lift' || kind === 'outro' || round % 2 === 1;
      if (play) {
        const phrase = (kind === 'lift' || kind === 'outro') && round % 2 === 1 ? ANSWER : MELODY;
        const row = phrase[barNo % 4];
        const i = step / 2;
        const m = row[i];
        if (m) {
          let len = e8;
          for (let j = i + 1; j < 8 && row[j] === null; j++) len += e8;
          note(t, len * 0.92, m + up, kind === 'main' ? 0.085 : 0.1, -0.35, 0.5);
          // an echo an eighth later, softer, on the other side
          note(t + e8 * 1.5, len * 0.6, m + up, 0.03, 0.5, 0.25);
        }
      }
    }
  }

  // ---- The final hit: a big chord, a kick and a crash, then it rings out ----
  {
    const t = o.hitAt;
    kick(t, 1.1);
    crash(t, 2.2, 1.2);
    for (const m of [45, 57, 64, 69, 72, 76]) {
      const len = Math.min(2.4, o.duration - t);
      const e = env(len, 0.004, len * 0.9);
      add(t, len, 0.07, m % 2 ? -0.3 : 0.3, (x) => pulse(hz(m), 0.5)(x) * e(x) * Math.exp(-x * 1.4));
    }
  }

  // ---- Master: gentle soft clip, and the last half second fades to silence ----
  const fade = Math.floor(0.5 * sr);
  for (let i = 0; i < n; i++) {
    let g = 1;
    if (i > n - fade) g = (n - i) / fade;
    L[i] = Math.tanh(L[i] * 1.1) * g;
    R[i] = Math.tanh(R[i] * 1.1) * g;
  }
  return [L, R];
}
