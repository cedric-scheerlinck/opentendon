// The sound of each ending, worked out from maths, so there is nothing to download: soft fireworks, and an original disco tune for the dance.
// tuneOf("thirty", shells, seconds, rate) promises the wave. It is made in short turns, so the page keeps moving.
const tuneOf = (() => {
  const TAU = 2 * Math.PI,
    BEAT = 0.5,
    note = (n) => 440 * 2 ** ((n - 69) / 12); // 69 is the A above middle C
  let RATE,
    seed = 11;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  // A sound of so many seconds, from f(seconds).
  const sound = (secs, f) => {
    const x = new Float32Array((secs * RATE) | 0),
      end = 0.004 * RATE;
    for (let i = 0; i < x.length; i++) x[i] = f(i / RATE) * Math.min(1, (x.length - i) / end);
    return x;
  };
  // Keep what is below this pitch, or above it. twice: steeper.
  const low = (hz) => {
    const k = 1 - Math.exp((-TAU * hz) / RATE);
    let y = 0,
      z = 0;
    return (x) => ((y += (x - y) * k), (z += (y - z) * k));
  };
  const high = (hz) => {
    const f = low(hz);
    return (x) => x - f(x);
  };
  const saw = (p) => 2 * (p - Math.floor(p + 0.5)),
    pulse = (p, w = 0.5) => (p % 1 < w ? 1 : -1);

  const HITS = {
    kick: () =>
      sound(
        0.3,
        (t) =>
          Math.sin(TAU * (47 * t + 5.2 * (1 - Math.exp(-t * 26)))) * Math.exp(-t * 11) +
          noise() * 0.25 * Math.exp(-t * 400),
      ),
    clap: () => {
      const a = high(900),
        b = low(3200);
      return sound(
        0.26,
        (t) => b(a(noise())) * 1.5 * (t < 0.024 ? Math.exp(-(t % 0.012) * 260) : Math.exp(-(t - 0.024) * 20)),
      );
    },
    hat: () => {
      const f = high(7000);
      return sound(0.05, (t) => f(noise()) * Math.exp(-t * 90));
    },
    open: () => {
      const f = high(6500);
      return sound(0.22, (t) => f(noise()) * Math.exp(-t * 13));
    },
    snare: () => {
      const f = high(1200);
      return sound(
        0.14,
        (t) => f(noise()) * 0.7 * Math.exp(-t * 26) + Math.sin(TAU * 190 * t) * 0.4 * Math.exp(-t * 34),
      );
    },
    crash: () => {
      const f = high(4200);
      return sound(2, (t) => f(noise()) * Math.exp(-t * 2.6));
    },
    bell: () => sound(0.25, (t) => (pulse(545 * t) + pulse(815 * t)) * 0.22 * Math.exp(-t * 17)), // a cowbell
    bass: (n, long) => {
      const f = low(620),
        hz = note(n);
      return sound(
        long,
        (t) => f(saw(hz * t) * 0.8 + Math.sin(TAU * hz * t) * 0.6) * Math.exp(-t * 3.5) * Math.min(1, t * 300),
      );
    },
    strings: (n, long) => {
      const f = low(2600),
        hz = note(n);
      return sound(
        long,
        (t) =>
          f(saw(hz * 0.996 * t) + saw(hz * t + 0.3) + saw(hz * 1.0045 * t + 0.6)) *
          0.33 *
          Math.min(1, t * 45) *
          Math.min(1, (long - t) * 14),
      );
    },
    brass: (n, long) => {
      const f = low(1900),
        hz = note(n);
      return sound(long, (t) => f(saw(hz * t) + saw(hz * 1.003 * t)) * 0.5 * Math.min(1, t * 70) * Math.exp(-t * 7));
    },
    // the tune: it slides in from the note before
    lead: (n, long, from = n) => {
      const f = low(3400);
      let p = 0;
      return sound(long, (t) => {
        const hz =
          note(n + (from - n) * Math.exp(-t * 28)) * (1 + 0.006 * Math.sin(TAU * 5.6 * t) * Math.min(1, t * 5));
        p += hz / RATE;
        return (
          f(pulse(p, 0.36) * 0.5 + Math.sin(TAU * p) * 0.5) *
          Math.min(1, t * 120) *
          Math.min(1, (long - t) * 25) *
          (0.6 + 0.4 * Math.exp(-t * 6))
        );
      });
    },
    // the tube man: one long rubbery note, which flicks up at the end and throws him into the next thing
    rubber: (long) => {
      const f = low(1500);
      let p = 0;
      return sound(long, (t) => {
        const flick = Math.max(0, 1 - (long - t) / 0.3);
        p += note(57 + (9 * Math.sin(TAU * t) + 4 * Math.sin(TAU * 0.5 * t)) * (1 - flick) + 19 * flick * flick) / RATE;
        return f(saw(p) * 0.6 + Math.sin(TAU * p) * 0.5) * Math.min(1, t * 12) * Math.min(1, (long - t) * 20);
      });
    },
    // the way up to the last chord: a siren and a rush of air
    lift: (long) => {
      const f = low(2200),
        g = high(1500);
      let p = 0;
      return sound(long, (t) => {
        const u = t / long;
        p += note(52 + 24 * u * u) / RATE;
        return (f(saw(p)) * 0.5 + g(noise()) * 0.5) * u ** 1.6 * Math.min(1, (long - t) * 40);
      });
    },
    ding: () =>
      sound(
        1.6,
        (t) =>
          (Math.sin(TAU * 1397 * t) * 0.6 * Math.exp(-t * 3.4) + Math.sin(TAU * 3700 * t) * 0.14 * Math.exp(-t * 8)) *
          Math.min(1, t * 500),
      ),
    flap: () => {
      const f = low(900),
        g = high(120);
      return sound(0.16, (t) => g(f(noise())) * 3 * Math.sin((Math.PI * t) / 0.16) ** 2);
    },
    // For the groove: a cymbal that swells, and an electric piano
    swell: (long) => {
      const f = high(4500);
      return sound(long, (t) => f(noise()) * (t / long) ** 3);
    },
    keys: (n, long) => {
      const hz = note(n);
      return sound(long, (t) => {
        const p = TAU * hz * t;
        return (
          Math.sin(p + (0.25 + 1.3 * Math.exp(-t * 7)) * Math.sin(p)) *
          Math.exp(-t * 1.3) *
          (1 + 0.18 * Math.sin(TAU * 4 * t)) *
          Math.min(1, t * 200) *
          Math.min(1, (long - t) * 12)
        );
      });
    },
    // A firework, a round and soft thud. size: 0 to 1. Its tone is one that a phone's small speaker can still play.
    pop: (size) => {
      const f = low(300),
        top = 210 - 50 * size,
        end = 105 - 25 * size;
      let p = 0;
      return sound(1, (t) => {
        p += (end + (top - end) * Math.exp(-t * 16)) / RATE;
        return (
          ((Math.sin(TAU * p) + 0.25 * Math.sin(TAU * 2 * p)) * 0.8 * Math.exp(-t * (8 - 2.5 * size)) +
            f(noise()) * 2.6 * Math.exp(-t * (11 - 4 * size))) *
          Math.sin((Math.min(1, t / 0.014) * Math.PI) / 2) ** 2
        );
      });
    },
    crackle: () => {
      const f = high(2400);
      let on = 0;
      return sound(1.7, (t) => {
        if (noise() > 1 - (90 * 2 * Math.sin(Math.min(1, t / 1.7) * Math.PI)) / RATE)
          on = 0.4 + 0.6 * Math.abs(noise());
        on *= 1 - 700 / RATE;
        return f(noise()) * on;
      });
    },
    rise: (long = 1.1) => {
      const f = low(1500),
        g = high(500);
      return sound(long, (t) => g(f(noise())) * (t / long) ** 1.5 * Math.min(1, (long - t) * 12));
    },
    // The small one: a toy whistle on the way up, and hardly a pop.
    whistle: (from, to, long) => {
      let p = 0;
      return sound(long, (t) => {
        p += (from * (to / from) ** (t / long) * (1 + 0.012 * Math.sin(TAU * 9 * t))) / RATE;
        return Math.sin(TAU * p) * Math.min(1, t * 14) * Math.min(1, (long - t) * 14);
      });
    },
    // Down again without a pop: slow at first and then faster, as it sinks, and gone when its light is.
    droop: (from, to, long) => {
      let p = 0;
      return sound(long, (t) => {
        const u = t / long;
        p += (from * (to / from) ** (0.25 * u + 0.75 * u * u) * (1 + 0.02 * u * Math.sin(TAU * 7 * t))) / RATE;
        return Math.sin(TAU * p) * Math.min(1, t * 14) * (1 - u) ** 1.2;
      });
    },
    pip: () =>
      sound(
        0.09,
        (t) => Math.sin(TAU * (620 * t - 1500 * t * t)) * Math.exp(-t * 42) + noise() * 0.2 * Math.exp(-t * 200),
      ),
  };

  // The disco tune, on a mixer: put(seconds, loudness, hit, ...what). Beats are counted from b0; only those from a up to z are played.
  const CHORDS = [
      [57, 60, 64, 67],
      [54, 57, 60, 62],
      [53, 57, 60, 64],
      [52, 56, 59, 62],
    ], // A minor 7, D 7, F major 7, E 7
    ROOTS = [33, 38, 29, 28],
    // the tune over the hopping: [beat, note, beats long]
    TUNE = [
      [0, 76, 0.5],
      [0.75, 76, 0.25],
      [1, 79, 0.5],
      [1.5, 81, 1],
      [2.75, 79, 0.25],
      [3, 76, 0.5],
      [3.5, 74, 0.5],
      [4, 78, 0.5],
      [4.75, 78, 0.25],
      [5, 81, 0.5],
      [5.5, 84, 0.75],
      [6.5, 83, 0.25],
      [6.75, 81, 0.25],
      [7, 78, 0.5],
      [7.5, 81, 0.5],
    ];
  const chordAt = (b) => (b < 44 ? Math.floor(b / 4) % 4 : [0, 1, 3][Math.min(2, Math.floor(b / 4) - 11)]); // the bridge goes A minor 7, D 7, E 7, and home
  const disco = (put, b0, a, z) => {
    const at = (b, ...x) => b >= a && b < z && put(b0 + b * BEAT, ...x);
    for (let b = 0; b < 56; b++) {
      const in4 = b % 4,
        full = b >= 4,
        thin = b >= 12 && b < 20, // the sprinkler: only drums, bass and a cowbell on every click
        root = ROOTS[chordAt(b)],
        chord = CHORDS[chordAt(b)];
      at(b, b < 54 ? 0.95 : 0.7, "kick");
      if ((in4 % 2 === 1 || b >= 42) && full && b < 54) at(b, 0.5, "clap"); // on every beat in the bridge
      if (b >= 2 && b < 54) at(b + 0.5, full ? 0.3 : 0.16, "open");
      for (const q of [0, 0.25, 0.75]) if (full && b < 54) at(b + q, q ? 0.1 : 0.15, "hat");
      if (full) {
        at(b, 0.62, "bass", root, 0.2);
        at(b + 0.5, 0.56, "bass", root + 12, 0.18);
        if (in4 === 3) at(b + 0.75, 0.42, "bass", root + 10, 0.11);
      }
      if (thin) for (const q of [0, 0.5]) at(b + q, 0.34, "bell");
      if (full && !thin && in4 === 0) for (const n of chord) at(b, 0.1, "strings", n + 12, 1.94);
      if (full && !thin && (b < 36 || (b >= 42 && b < 54)))
        for (const n of chord) at(b + 0.5, 0.13, "brass", n + 12, 0.16);
      if (b >= 20 && b < 28) for (const n of chord) at(b, 0.13, "brass", n + 12, 0.2);
    }
    [69, 71, 72, 74, 76, 77, 80, 81].forEach((n, i) => at(3 + i / 8, 0.2, "strings", n, 0.12)); // a run up into the start
    [81, 79, 76, 74, 76, 79, 81, 84].forEach((n, i) => at(4 + i, 0.17, "lead", n, 0.2)); // pointing: one note a point
    [57, 59, 60, 62, 64, 66, 68, 69].forEach((n, i) => at(27 + i / 8, 0.2, "strings", n + 12, 0.12));
    TUNE.forEach(([b, n, long], i) => at(28 + b, 0.3, "lead", n, long * BEAT * 0.92, TUNE[i - 1]?.[1]));
    // the tube man
    at(36, 0.34, "rubber", 3.05);
    // The bridge: his stretches, and quick notes that climb a step with every beat. He takes off in the last beats, with a drum roll and a siren.
    for (let b = 42; b < 56; b++) {
      const chord = CHORDS[chordAt(b)];
      for (let q = 0; q < 4; q++)
        at(
          b + q / 4,
          0.1 + (b - 42) * 0.006,
          "strings",
          chord[(b + q) % 4] + 12 * (1 + Math.floor((b + q) / 4) - 11) - 12,
          0.11,
        );
    }
    for (const b of [48.5, 49.5, 51.75]) at(b, 0.5, "clap");
    for (const b of [52.3, 53.03, 53.6, 54.08, 54.51, 54.92, 55.33]) at(b, 0.5, "flap"); // his knees come down
    at(52, 0.32, "lift", 2);
    for (const q of [0, 0.25, 0.5, 0.75, 1, 1.125, 1.25, 1.375, 1.5, 1.625, 1.75, 1.875])
      at(54 + q, 0.1 + q * 0.2, "snare");
    at(56, 1, "kick");
    at(56, 0.3, "crash");
    at(56, 0.7, "bass", 33, 0.9);
    for (const n of [57, 64, 69, 72, 76, 81]) at(56, 0.13, "strings", n, 2.1);
    at(61, 0.32, "ding"); // and with his last nod
    if (a <= 4 && z > 4) at(4, 0.16, "crash");
  };
  // The full show's own tune, slow and warm with an electric piano. It keeps the same clock as the fireworks, and ends with the last three at 11, 11.5 and 12. The drums hold their breath just before.
  const SOUL = [
    [38, [57, 61, 64, 66]],
    [35, [57, 61, 62, 66]],
    [31, [57, 59, 62, 66]],
    [33, [55, 59, 61, 66]],
  ]; // D major 9, B minor 9, G major 9, A 13
  const groove = (put) => {
    const late = 0.03, // the off notes lean back
      drum = (t, ...x) => (t < 10.5 || t >= 11) && put(t, ...x);
    for (let bar = 0; bar < 6; bar++) {
      const t = bar * 2,
        [root, chord] = SOUL[(bar + 1) % 4],
        on = bar >= 1,
        full = bar >= 2;
      for (const n of chord) {
        put(t, 0.15, "keys", n, 1.6);
        if (on) put(t + 0.75 + late, 0.1, "keys", n, 0.22);
        if (full) put(t + 1.625 + late, 0.09, "keys", n + 12, 0.3);
      }
      if (!on) continue;
      for (const [q, n, long] of [
        [0, 0, 0.42],
        [0.625, 0, 0.11],
        [0.75, 12, 0.2],
        [1.25, 7, 0.2],
        [1.5, 10, 0.18],
        [1.75, 12, 0.2],
      ])
        put(t + q + (q % 0.5 ? late : 0), 0.55, "bass", root + n - (n === 10 && bar % 4 !== 0 ? 1 : 0), long);
      for (const q of [0, 0.75, 1.25]) drum(t + q + (q % 0.5 ? late : 0), 0.85, "kick");
      for (const q of [0.5, 1.5]) drum(t + q, 0.42, "clap");
      for (let q = 0; q < 2; q += 0.25) drum(t + q + (q % 0.5 ? late : 0), q % 0.5 ? 0.16 : 0.1, "hat");
    }
    [
      [4, 73, 0.45],
      [4.5, 74, 0.45],
      [5, 78, 0.9],
      [6, 81, 0.7],
      [6.75, 78, 0.2],
      [7, 76, 0.9],
      [8, 74, 0.45],
      [8.5, 76, 0.45],
      [9, 78, 0.9],
      [10, 81, 0.45],
      [10.5, 83, 0.45],
      [11, 85, 0.45],
      [11.5, 88, 0.4],
    ].forEach(([t, n, long], i, all) => put(t, 0.2, "lead", n, long, all[i - 1]?.[1]));
    for (const t of [11, 11.5]) for (const n of SOUL[2][1]) put(t, 0.12, "brass", n + 12, 0.3);
    put(10, 0.2, "swell", 2);
    put(12, 0.95, "kick");
    put(12, 0.26, "crash");
    put(12, 0.7, "bass", 26, 1.4);
    for (const n of [57, 61, 64, 66, 69, 74]) put(12, 0.17, "keys", n, 4.4);
    put(12, 0.12, "lead", 86, 2.4, 88);
  };
  const fire = (put, shells, loud) => {
    for (const [t, , , R, kind, , , up] of shells) {
      if (kind === "dud") {
        // up like the small one, and then down with it, thinner and thinner
        put(t - up, 0.085, "whistle", 620, 1750, up - 0.03);
        put(t - 0.09, 0.075, "droop", 1650, 560, 1.05);
        continue;
      }
      if (kind === "sad") {
        const long = up ?? 1.75; // on the way up; it hangs there for 0.28 more
        put(t - 0.25 - long, 0.085, "whistle", 620, 1750, long - 0.03);
        put(t, 0.42, "pip");
        continue;
      }
      const size = Math.min(1, R / 180);
      put(t - (up ?? 1.1) - 0.05, 0.03 * loud, "rise", up);
      put(t + 0.05, (0.3 + 0.45 * size) * loud, "pop", Math.round(size * 4) / 4);
      if (["glitter", "crown", "chrys"].includes(kind)) put(t + 0.45, 0.045 * loud, "crackle");
    }
  };

  return async (name, shells, secs, rate) => {
    RATE = rate;
    const out = new Float32Array(Math.ceil(secs * RATE)),
      parts = [],
      made = {},
      put = (...x) => parts.push(x);
    if (name === "thirty") disco(put, 1, 0, 60);
    if (name === "twenty") disco(put, -7.5, 19, 35.6); // sixteen beats of it, cut off as he stops
    if (name === "fifteen") groove(put);
    fire(put, shells, { thirty: 0.7, fifteen: 0.7 }[name] ?? 1.25);
    let since = performance.now();
    for (const [t, loud, hit, ...what] of parts) {
      const wave = (made[hit + what] ??= HITS[hit](...what)),
        from = Math.round(t * RATE);
      for (let i = Math.max(0, -from); i < wave.length && from + i < out.length; i++) out[from + i] += wave[i] * loud;
      if (performance.now() - since > 6) {
        await new Promise((r) => setTimeout(r));
        since = performance.now();
      }
    }
    // Round off the loudest moments, and fade the end.
    const drive = 0.62,
      fade = 0.8 * RATE;
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * drive) * Math.min(1, (out.length - i) / fade);
    return out;
  };
})();
