// The end-of-hold chimes, made from maths the first time each is played, so there are no sound files to download. None is longer than 1.5 seconds.
// Each is a thing that rings (a bell, a bar) when struck, made of its overtones: [times the pitch, loudness, seconds to fall silent].
// The overtones of the bell, marimba and kalimba were measured from recordings of real ones.
const TONES = {
  bell: [
    [1, 0.37, 1.9],
    [0.987, 0.03, 2.6],
    [2.637, 0.02, 1.5],
    [2.65, 0.09, 1.1],
    [2.77, 0.1, 0.8],
    [3.34, 0.012, 0.8],
    [5.55, 0.012, 0.35],
  ],
  kalimba: [
    [1, 0.6, 1.3],
    [1.004, 0.12, 1.6],
    [0.75, 0.05, 1.2],
    [1.19, 0.03, 0.4],
    [5.24, 0.03, 0.35],
    [5.77, 0.05, 0.16],
    [6.7, 0.02, 0.2],
  ],
  pan: [
    [1, 0.5, 1.5],
    [1.003, 0.1, 1.9],
    [2, 0.3, 1.2],
    [2.008, 0.05, 1],
    [3.01, 0.13, 0.8],
    [4.1, 0.03, 0.3],
    [5.3, 0.02, 0.2],
    [1.5, 0.03, 1],
  ],
  // These two ring in the "hall" below: [times the pitch, loudness, seconds to fade].
  bowl: [
    [1, 0.6, 4],
    [2.71, 0.3, 2.5],
    [5.06, 0.08, 1.2],
    [8.1, 0.02, 0.5],
  ],
  marimba: [
    [1, 0.7, 2.2],
    [4.01, 0.05, 0.5],
    [9.2, 0.014, 0.15],
  ],
};
// name: [seconds long, room, ...notes]. A note is [what, pitch, starts after, loudness].
const CHIMES = {
  "Singing bowl": [1.5, "hall", ["bowl", 311, 0, 1]],
  "Soft bell": [1.5, 0.5, ["bell", 698, 0, 1]],
  Marimba: [1.5, "hall", ["marimba", 392, 0, 0.9], ["marimba", 523, 0.14, 0.9], ["marimba", 659, 0.28, 1]],
  Kalimba: [1.5, 0.35, ["kalimba", 330, 0, 0.9], ["kalimba", 494, 0.17, 0.8], ["kalimba", 415, 0.36, 1]],
  "Hand pan": [1.5, 0.5, ["pan", 220, 0, 1], ["pan", 330, 0.24, 0.75]],
  "Water drop": [0.25, 0, [480, 0.8, 0.13, 0, 1250], [620, 0.75, 0.15, 0.1, 1600]],
};
// The mallet, finger or stick itself: [loudness, seconds, brightness 0..1, seconds the blow takes].
const TOUCH = {
  bell: [0.1, 0.012, 0.25, 0.0035],
  kalimba: [0.12, 0.008, 0.2, 0.0015],
  pan: [0.14, 0.02, 0.06, 0.005],
  bowl: [0.2, 0.009, 0.12, 0.03],
  marimba: [0.64, 0.009, 0.12, 0.002],
};
const chimeWave = (name, RATE) => {
  const [secs, room, ...notes] = CHIMES[name],
    N = (secs * RATE) | 0,
    x = new Float32Array(N);
  let seed = name.length * 991 + 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    noise = () => rnd() * 2 - 1;
  // A steady tone is two multiplications a sample: each value follows from the last two. fall is how much fades each sample.
  const tone = (f, v, fall, from, soft, turn = 0) => {
    const w = (2 * Math.PI * f) / RATE,
      p = 2 * fall * Math.cos(w),
      q = fall * fall,
      S = Math.max(1, soft * RATE);
    if (f > RATE * 0.45) return;
    let one = v * Math.sin(turn),
      two = (v * Math.sin(turn - w)) / fall;
    const end = Math.min(N, from + Math.log(1e-5) / Math.log(fall)); // silent from here on
    for (let i = from, n = 0; i < end; i++, n++) {
      x[i] += n < S ? (one * n) / S : one;
      const y = p * one - q * two;
      two = one;
      one = y;
    }
  };
  // A tone that slides in pitch has to be worked out in full.
  const slide = ([f, v, d, at, to]) => {
    const from = (at * RATE) | 0,
      end = Math.min(N - from, d * RATE);
    let turn = 0;
    for (let i = 0; i < end; i++) {
      const t = i / RATE;
      turn += (2 * Math.PI * f * (to / f) ** Math.min(1, t / (d * 0.6))) / RATE;
      x[from + i] += Math.sin(turn) * v * (t < 0.008 ? t / 0.008 : (1e-4 / v) ** ((t - 0.008) / (d - 0.008)));
    }
  };
  const touch = (what, from, v) => {
    const [loud, long, bright] = TOUCH[what];
    let low = 0;
    for (let i = 0; i < RATE * long * 6 && from + i < N; i++) {
      low += (noise() - low) * bright;
      x[from + i] += low * loud * v * Math.min(1, i / RATE / 0.001) * Math.exp(-i / RATE / long);
    }
  };
  for (const n of notes) {
    if (typeof n[0] === "number") {
      slide(n);
      continue;
    }
    const [what, f, at, v] = n,
      from = (at * RATE) | 0;
    if (room === "hall") {
      for (const [m, a, d] of TONES[what]) {
        const long = d * Math.min(1.2, (440 / f) ** 0.35),
          off = what === "bowl" ? 0.7 : 0.04;
        for (const [g, s] of [
          [-off, 0.6],
          [off, 0.4],
        ])
          tone(f * m + g, v * a * s, (1e-4 / (v * a * s)) ** (1 / long / RATE), from, TOUCH[what][3]);
      }
      touch(what, from, v);
      continue;
    }
    // No two blows are alike: every overtone starts at its own point of its swing and is a touch louder or softer.
    for (const [m, a, d] of TONES[what])
      tone(
        f * m,
        v * a * (0.8 + 0.4 * rnd()),
        10 ** (-3 / d / RATE),
        from,
        TOUCH[what][3] * (m > 1.2 ? 0.5 : 1),
        rnd() * 6.28,
      );
    touch(what, from, v);
  }
  const out = new Float32Array(N);
  if (room === "hall") {
    // Six damped echoes that repeat, then two passes that smear them together.
    let r = new Float32Array(N);
    for (const ms of [29.7, 37.1, 41.1, 43.7, 31.3, 47.9]) {
      const D = ((ms * RATE) / 1000) | 0,
        b = new Float32Array(D),
        g = 10 ** ((-3 * ms) / 1000 / 1.3);
      let s = 0;
      for (let i = 0, j = 0; i < N; i++, j = (j + 1) % D) {
        const o = b[j];
        s += (o - s) * 0.45;
        b[j] = x[i] + s * g;
        r[i] += o / 6;
      }
    }
    for (const ms of [5.3, 12.7]) {
      const D = ((ms * RATE) / 1000) | 0,
        b = new Float32Array(D);
      r = r.map((v, i) => {
        const o = b[i % D],
          y = o - 0.6 * v;
        b[i % D] = v + 0.6 * y;
        return y;
      });
    }
    const wet = name === "Marimba" ? 0.35 : 0.4;
    for (let i = 0; i < N; i++) out[i] = x[i] + r[i] * wet;
  } else if (room) {
    // A real room is hundreds of faint echoes at uneven times, each duller than the sound itself. Even spacing is what makes one ring like a pipe.
    const dull = new Float32Array(N);
    let s = 0,
      z = 0;
    for (let i = 0; i < N; i++) {
      s += (x[i] - s) * 0.3;
      z += (s - z) * 0.5;
      dull[i] = z;
    }
    out.set(x);
    const E = 300;
    for (let e = 0; e < E; e++) {
      const t = 0.007 + 0.6 * ((e + rnd()) / E) ** 1.3,
        D = (t * RATE) | 0,
        g = (rnd() < 0.5 ? -1 : 1) * room * 0.16 * 10 ** ((-3 * t) / 0.75);
      for (let i = D; i < N; i++) out[i] += dull[i - D] * g;
    }
  } else return level(x, 0);
  return level(out, 1);
};
// Fade out the end and bring the loudest point to the top.
const level = (x, fade) => {
  const N = x.length,
    F = N * 0.28;
  if (fade) x = x.map((v, i) => (N - i < F ? v * Math.sin((((N - i) / F) * Math.PI) / 2) ** 2 : v));
  const top = x.reduce((m, s) => Math.max(m, Math.abs(s)), 0) || 1;
  return x.map((s) => (s / top) * 0.95);
};
