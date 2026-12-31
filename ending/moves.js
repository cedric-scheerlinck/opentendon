// What the person does in each ending. MOVES[name](seconds) gives a finished body for paintFigure.
// The acting is written as keys, in beats of half a second. Springs carry every part from key to key, so nothing jumps.
// Directions are seen from the body: [front, up, out]. Angles are in degrees.
const MOVES = (() => {
  const BEAT = 0.5,
    RATE = 120, // how finely the springs are worked out, per second
    sm = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x)),
    win = (b, a, z, e = 0.5) => sm((b - a) / e) * sm((z - b) / e), // 1 between beats a and z
    cos = (d) => Math.cos(d * DEG),
    sin = (d) => Math.sin(d * DEG);

  // One channel: it chases its keys, a little too eagerly. hz: how fast. damp: below 1 it swings past.
  const spring = (keys, end, hz, damp) => {
    const many = Array.isArray(keys[0][1]),
      to = keys.map(([b, v]) => [b * BEAT, many ? v : [v]]),
      x = [...to[0][1]],
      a = [...x],
      v = x.map(() => 0),
      w = 2 * Math.PI * hz,
      FINE = 2, // steps for each value kept
      h = 1 / RATE / FINE,
      out = [];
    for (let i = 0, k = 0; i <= end * RATE * FINE; i++) {
      while (k + 1 < to.length && to[k + 1][0] <= i * h + 0.165) k++; // each move starts a little before its beat
      for (let c = 0; c < x.length; c++) {
        a[c] += ((to[k][1][c] - a[c]) * h) / 0.022;
        v[c] += (w * w * (a[c] - x[c]) - 2 * damp * w * v[c]) * h;
        x[c] += v[c] * h;
      }
      if (i % FINE === 0) out.push(many ? [...x] : x[0]);
    }
    return out;
  };
  const SPRINGS = {
    hx: [2.6, 0.7],
    hz: [2.6, 0.7],
    hy: [3.2, 0.62],
    yaw: [2.3, 0.85],
    Rw: [3, 1],
    Rh: [3, 1],
    Lh: [3, 1],
    gl: [4, 0.6],
    ny: [3.4, 0.7],
    np: [3.2, 0.65],
    nr: [2.6, 0.55],
    U: [3.8, 0.66],
    F: [3.3, 0.56],
    P: [3.4, 0.95],
    B: [3.4, 0.95],
  };

  // Hands: how far each finger and the thumb bend.
  const FIST = [1.5, 1.5, 1.5, 1.5, 1.1],
    POINTY = [0.04, 1.55, 1.55, 1.55, 1.15],
    OPEN = [0.12, 0.1, 0.1, 0.12, 0.15],
    LOOSE = [0.4, 0.4, 0.42, 0.45, 0.3];
  // Arms: [the way the upper arm points, the forearm, the palm, the hand].
  const ARMS = {
    hang: [[-0.16, -0.97, 0.21], [0.3, -0.95, 0.07], [0, 0, -1], LOOSE],
    side: [[0.3, -0.12, 0.95], [0.35, -0.1, 0.93], [0.3, -1, 0], LOOSE], // on the way up or down
    cheer: [[0.1, 0.72, 0.7], [0.08, 0.95, 0.35], [1, 0, 0.1], OPEN],
    coil: [[-0.25, -0.8, 0.45], [0.75, 0.6, -0.1], [0, 0, -1], FIST],
    mid: [[0.75, -0.25, 0.35], [0.6, 0.55, 0.1], [0, 0, -1], POINTY],
    up: [[0.12, 0.8, 0.62], [0.12, 0.93, 0.42], [1, 0, 0.1], POINTY],
    down: [[0.8, -0.58, 0], [0.66, -0.62, -0.42], [-0.6, -0.4, 0.3], POINTY],
    hip: [
      [-0.28, -0.72, 0.62],
      [0.6, -0.5, -0.62],
      [-0.25, -0.1, -1],
      [0.3, 0.3, 0.3, 0.3, 0.2],
    ],
    head: [[0.05, 0.62, 0.72], [-0.4, 0.3, -0.87], [1, 0.1, 0], OPEN],
    out: [[0.78, 0.05, 0.5], [0.85, 0.16, 0.36], [0, -1, 0.1], OPEN],
    outf: [[0.78, 0, 0.5], [0.74, 0.5, 0.3], [0.3, -1, 0.1], OPEN],
    runf: [[0.72, -0.62, 0.16], [0.45, 0.88, -0.05], [0, 0, -1], FIST],
    runb: [[-0.72, -0.62, 0.3], [0.66, -0.7, 0.05], [0, 0, -1], FIST],
    reach: [[0.95, 0.05, 0.2], [0.98, 0.02, 0.06], [0, -1, 0], OPEN], // straight out in front
    back: [[-0.05, 0.96, 0.28], [-0.12, 0.98, 0.1], [1, 0, 0.1], OPEN],
    over: [[0.12, 0.9, 0.42], [0.1, 0.9, -0.36], [0.2, -0.6, -0.8], OPEN], // over the head, as in Side bend
    high: [[0.1, 0.72, 0.7], [0.15, 0.72, 0.68], [1, 0, 0.1], OPEN], // straight out, up or down
    low: [[0.1, -0.5, 0.86], [0.2, -0.42, 0.88], [0.8, -0.3, 0], OPEN],
    wing: [[0.12, 0.1, 0.98], [0.2, -0.1, 0.97], [0.3, -1, 0], OPEN],
    lasso: [[0.05, 0.75, 0.55], [0.1, 0.98, 0.1], [0.8, 0, -0.4], FIST],
    lift: [[0.35, 0.3, 0.85], [0.35, 0.93, 0.1], [0.8, 0, -0.5], FIST],
  };
  // Feet: a place on the floor (heel: how far it is lifted), or, in the air, a place seen from the hips.
  const plant = (x, z, turn = 0, yaw = 0) => ({ x, z, turn, heel: 0, yaw }),
    HIGH = { air: [0.34, -0.12, 0.09], toe: [0.72, -0.7, 0], bend: [1, 0.55, 0.12] },
    QUAD = { air: [-0.235, -0.085, 0.09], toe: [-0.84, 0.55, 0], bend: [0.25, -1, 0.02] },
    STAR = { air: [0.02, -0.66, 0.42], toe: [0.6, -0.7, 0.3], bend: [1, 0.2, 0.4] },
    // Butterfly, sitting or flying: soles together. The knees flap.
    BUTTERFLY = {
      air: [0.36, -0.04, 0.075],
      toe: [1, 0.12, 0],
      instep: [0, 0.25, 1],
      bend: [0.12, 0.7, 0.85],
      flap: 1,
    };

  // A script collects its keys here, and starts from standing at ease.
  const scriptOf = (write) => {
    const keys = {},
      s = {
        steps: { R: [], L: [] },
        hops: [],
        bounce: [],
        long: 0.857, // how far a leg may reach; dancing knees stay a little bent
        lasso: [-9, -9],
        tube: [-9, -9, -9],
        flap: [-9, -9],
        // body(beat, {channel: value}). hx, hy, hz: the hips. yaw: the way he faces. p, c, n: pelvis, chest and neck, each y (turn), r (lean) and p (bow).
        // gl: the head slides forward. Rh, Lh: that hand rests on the body. Rw: the right hand holds the right foot.
        body(b, o) {
          for (const k in o) (keys[k] ??= []).push([b, o[k]]);
        },
        arm(b, side, name, more = {}) {
          const [U, F, P, B] = ARMS[name];
          for (const [k, v] of Object.entries({ U, F, P, B, ...more })) (keys[side + k] ??= []).push([b, v]);
        },
        step(f, from, to, state, h = 0.06) {
          s.steps[f].push([from, to, state, h]);
        },
        hop(from, to, h) {
          s.hops.push([from, to, h]);
        },
      };
    const zero = Object.fromEntries("hx hz yaw py pr pp cy cr cp ny nr np gl Rw Rh Lh".split(" ").map((k) => [k, 0]));
    s.body(0, { ...zero, hy: 0.942 });
    s.arm(0, "R", "hang");
    s.arm(0, "L", "hang");
    s.stand = { R: plant(0, 0.1, 8), L: plant(0, -0.1, 8) };
    const end = write(s) * BEAT;
    s.end = end;
    s.tracks = {};
    for (const k in keys)
      s.tracks[k] = spring(
        keys[k].sort((a, b) => a[0] - b[0]),
        end,
        ...(SPRINGS[k] || SPRINGS[k.slice(1)] || [3, 0.62]),
      );
    return s;
  };

  // An arm by the way its bones point. Held to the hip, the head or the foot, its hand is kept on the surface (keep).
  const bend = (a, hold, w) => (sh, sd, chest, leg, keep) => {
    const seen = (v) => unit(add(add(mul(chest.f, v[0]), chest.u, v[1]), chest.r, v[2] * sd)),
      U = seen(a.U),
      F = seen(a.F),
      way = unit(add(mul(U, 1.14), F)),
      high = Math.max(0, dot(way, chest.u));
    // the shoulder goes along with the arm
    sh = add(add(add(sh, chest.u, 0.055 * high), chest.r, -0.03 * sd * high), chest.f, 0.045 * dot(way, chest.f));
    const el = add(sh, U, BONE.upper),
      end = add(el, F, BONE.fore);
    let aim = end,
      pole = add(sub(el, mix(sh, end, 0.53)), seen([-0.3, -1, 0.3]), 0.004),
      f = F,
      palm = seen(a.P);
    if (w > 0) {
      // the hand comes to the outer edge of the foot
      aim = mix(end, add(add(add(leg.ankle, leg.out, 0.06), leg.top, -0.083), leg.toe, 0.05), w);
      pole = mix(unit(pole), unit(add(mul(chest.f, -1), chest.r, 0.4 * sd)), w);
      f = unit(mix(f, leg.top, w));
      palm = mix(palm, mul(leg.out, -1), w);
    }
    palm = square(palm, f);
    const to = keep ? add(aim, keep.move) : aim,
      even = keep
        ? Math.max(
            -0.12,
            keep.bends.slice(0, 4).reduce((m, x) => m + x / 4, 0),
          )
        : 0,
      l = reach(sh, to, BONE.upper, BONE.fore, add(square(pole, unit(sub(to, sh))), keep?.turn || [0, 0, 0])),
      touch = Math.max(w, hold),
      B = a.B.map((x) => Math.max(0, x)),
      close = (c, on) => (keep ? Math.min(c, c + (on - c) * touch) : c);
    return {
      sh,
      f,
      palm,
      thumb: mul(cross(f, palm), sd),
      grip: [B[4], 0.3, 0],
      bow: l.p,
      el: l.mid,
      wr: l.end,
      bends: B.slice(0, 4).map((c, i) => close(c, w > 0.5 ? keep?.bends[i] : even)),
      thumbBend: close(B[4], Math.min(keep?.bends[4], B[4])),
      hold: touch,
      short: 0,
    };
  };

  // The pose at a time, before the hands are kept on the body.
  const poseOfScript = (s, sec) => {
    const x = Math.min(s.end, Math.max(0, sec)) * RATE,
      i = Math.min(s.tracks.hy.length - 2, Math.floor(x)),
      b = Math.min(s.end, sec) / BEAT,
      c = {};
    for (const k in s.tracks) {
      const [u, v] = [s.tracks[k][i], s.tracks[k][i + 1]];
      c[k] = Array.isArray(u) ? mix(u, v, x - i) : u + (v - u) * (x - i);
    }
    // the tube man is one long wave: every part does what the part below it did, a little later
    const [t0, t1, t2] = s.tube,
      tw = sm((b - t0 + 0.4) / 0.7) * (1 - sm((b - t1) / (t2 - t1)));
    if (tw > 0) {
      const wave = b - t0,
        S = (late, per = 2) => Math.sin(2 * Math.PI * (wave / per - late)),
        go = (o) => {
          for (const k in o) c[k] += (o[k] - c[k]) * tw;
        };
      go({
        hz: 0.085 * S(0),
        hx: 0.05 * S(0, 3),
        hy: 0.83 - 0.05 * S(0.1, 1),
        py: 8 * S(0),
        pr: 13 * S(0.02),
        pp: 0,
        cy: 12 * S(0.1),
        cr: 30 * S(0.16),
        cp: 4 + 14 * S(0.2, 3),
        nr: 22 * S(0.34),
        np: 2 + 16 * S(0.4, 3),
      });
      // The arms flail out to the sides and up, never across the face.
      ["R", "L"].forEach((n, j) => {
        const side = (d, front) => [front, sin(d), cos(d)];
        c[n + "U"] = mix(c[n + "U"], side(30 + 34 * S(0.3 + j / 2), 0.12), tw);
        c[n + "F"] = mix(c[n + "F"], side(40 + 56 * S(0.46 + j / 2), 0.3), tw);
        c[n + "P"] = mix(c[n + "P"], [1, 0, -0.1], tw);
      });
    }
    const frame = (yaw, roll, pitch) => {
      const f = [cos(yaw), 0, -sin(yaw)],
        r = [sin(yaw), 0, cos(yaw)];
      return {
        f,
        r,
        up: add(add([0, 1, 0], r, Math.tan(roll * DEG)), f, Math.tan(pitch * DEG)),
        front: add(f, [0, 1, 0], -Math.tan(pitch * DEG)),
      };
    };
    let y = c.hy;
    for (const [a, z, much] of s.bounce) y -= (0.5 + 0.5 * Math.cos(2 * Math.PI * b)) * much * win(b, a, z); // knees bounce on every beat
    for (const [a, z, h] of s.hops)
      if (b > a && b < z) {
        const u = (b - a) / (z - a);
        y += 4 * h * u * (1 - u) * sm(u * 4) * sm((1 - u) * 4);
      }
    const pelvis = frame(c.yaw + c.py, c.pr, c.pp),
      chest = frame(c.yaw + c.cy, c.cr, c.cp),
      head = frame(c.yaw + c.ny, c.nr + c.cr * 0.35, c.np + c.cp * 0.25),
      root = frame(c.yaw, 0, 0),
      seen = (v, sd) => add(add(mul(root.f, v[0]), [0, 1, 0], v[1]), root.r, v[2] * sd);
    // Knees and arms flap like wings, faster and faster. On the floor the knees can't go below it.
    const [f0, f1] = s.flap,
      flying = win(b, f0, f1, 0.5),
      n = Math.max(0, b - f0),
      beatsOf = n < 2 ? n * (1 + 0.36 * n) : 3.44 + 2.44 * (n - 2),
      wing = (late) => Math.sin(2 * Math.PI * (beatsOf - late)) * flying,
      wings = wing(0) * 0.85 + 0.25 * flying - 0.55 * sm((y - 0.3) / 0.3) * flying;
    y = Math.max(0.112, y + 0.035 * wing(0.3) * sm((y - 0.15) / 0.2)); // he sits on the floor, and bobs in the air
    ["R", "L"].forEach((k) => {
      const tip = (d, front) => [front, sin(d) * flying, 0];
      c[k + "U"] = add(c[k + "U"], tip(38 * Math.sin(2 * Math.PI * beatsOf), 0));
      c[k + "F"] = add(c[k + "F"], tip(56 * Math.sin(2 * Math.PI * (beatsOf - 0.14)), 0));
    });
    const footAt = (st, sd, hip) => {
      if (st.air)
        return {
          ankle: add(hip, seen(st.air, sd)),
          toe: unit(seen(st.toe, sd)),
          instep: unit(seen(st.instep || [-st.toe[1], st.toe[0], 0], sd)),
          bend: unit(seen(st.flap ? add(st.bend, [0, wings, 0]) : st.bend, sd)),
          tuck: 0,
        };
      const a = st.yaw - st.turn * sd,
        F = [cos(a), 0, -sin(a)],
        toe = add(mul(F, cos(st.heel)), [0, 1, 0], -sin(st.heel)),
        instep = add(mul(F, sin(st.heel)), [0, 1, 0], cos(st.heel));
      return {
        ankle: add(add(add([st.x, 0, st.z], F, 0.1), toe, -0.1), instep, 0.0735),
        toe,
        instep,
        bend: unit(add(F, [0, 1, 0], 0.2)),
        tuck: st.heel * DEG,
      };
    };
    const foot = (n, sd, hip) => {
      const L = s.steps[n],
        k = L.findLastIndex((q) => q[0] <= b);
      if (k < 0) return { ...footAt(s.stand[n], sd, hip), still: 1 };
      const [t0, t1, to, h] = L[k],
        B = footAt(to, sd, hip);
      if (b >= t1) return { ...B, still: to.air ? 0 : 1 };
      const A = footAt(k ? L[k - 1][2] : s.stand[n], sd, hip),
        u = (b - t0) / (t1 - t0),
        o = blend(A, B, sm(u) * 0.6 + 0.4 * ease(u));
      o.ankle = add(o.ankle, [0, h * 16 * u * u * (1 - u) * (1 - u), 0]);
      return { ...o, still: 0 };
    };
    // the hips come down when a leg would not reach
    let hip = [c.hx, y, c.hz],
      feet;
    const P = facing(pelvis.up, pelvis.front);
    for (let n = 0; n < 5; n++) {
      feet = [foot("R", 1, hip), foot("L", -1, hip)];
      const most = feet.map(({ ankle }, i) => {
        const j = add(mul(P.r, i ? -0.088 : 0.088), P.u, -0.01),
          far = Math.hypot(hip[0] + j[0] - ankle[0], hip[2] + j[2] - ankle[2]);
        return ankle[1] - j[1] + Math.sqrt(Math.max(0.01, s.long ** 2 - far * far));
      });
      hip = [c.hx, join(y, Math.min(...most), 0.05), c.hz];
    }
    // the lasso goes round
    const las = win(b, ...s.lasso, 0.4),
      round = (late, r) => [cos(b * 360 - late) * r, 0, sin(b * 360 - late) * r];
    c.LU = add(c.LU, round(0, 0.16), las);
    c.LF = add(c.LF, round(40, 0.62), las);
    const side = (n, i) => ({
      ...feet[i],
      hand: [0, 0, 0],
      pose: bend(
        { U: c[n + "U"], F: c[n + "F"], P: c[n + "P"], B: c[n + "B"] },
        Math.min(1, Math.max(0, c[n + "h"])),
        n === "R" ? sm(c.Rw) : 0,
      ),
    });
    return {
      hip,
      up: pelvis.up,
      front: pelvis.front,
      chestUp: chest.up,
      chestFront: chest.front,
      headUp: head.up,
      headFront: head.front,
      glide: c.gl,
      right: side("R", 0),
      left: side("L", 1),
    };
  };

  // ---- The scripts ----
  // Hopping on one leg in a quad stretch, with a lasso. It starts at beat b0, facing yaw, standing on the left foot at [x, z]. A round is eight beats.
  const quadHop = (s, b0, yaw, spot, hips, rounds = 1) => {
    const c = cos(yaw),
      n = sin(yaw);
    s.hop(b0 - 0.3, b0, 0.05);
    s.step("L", b0 - 0.3, b0, plant(...spot, 0, yaw), 0.05);
    s.step("R", b0 - 0.4, b0 + 0.2, QUAD, 0);
    s.arm(b0 - 0.28, "R", "runb", { U: [-0.1, -0.95, 0.2], F: [0.75, -0.6, 0.05] });
    s.arm(b0 - 0.02, "R", "runb", { U: [-0.72, -0.68, 0.2], F: [-0.35, -0.92, 0] });
    s.body(b0 + 0.22, { Rw: 1 });
    s.arm(b0 - 0.45, "L", "side", { B: FIST });
    s.arm(b0, "L", "lift");
    s.arm(b0 + 0.5, "L", "lasso");
    s.lasso = [b0 + 0.6, b0 + 8 * rounds - 0.7];
    s.body(b0 - 0.2, { hx: hips[0], hz: hips[1], hy: 0.88, cp: 2, pp: 2, py: 0, cy: 0, gl: 0, np: 0, ny: 0 });
    for (let i = 1; i < 8 * rounds; i++) {
      // a hop on every beat; the last four of a round go right round
      const b = b0 + i,
        n8 = i % 8,
        now = yaw + 360 * Math.floor(i / 8) + (n8 >= 4 ? 90 * (n8 - 3) : 0),
        f = n8 < 4 ? (i % 2 ? 0.05 : -0.05) : 0,
        x = spot[0] + f * c,
        z = spot[1] - f * n;
      s.step("L", b - 0.42, b, plant(x, z, 0, now), 0.1);
      s.hop(b - 0.44, b + 0.02, 0.1);
      s.body(b - 0.35, { yaw: now, hx: x, hz: z, hy: 0.93 });
      s.body(b, { hy: 0.8, gl: 0.04, pp: -8 });
      s.body(b + 0.4, { gl: -0.01, pp: 6 });
    }
  };
  // His head goes back to watch the sky.
  const watch = (s, b, much = 1) => s.body(b, { np: -44 * much, cp: -4 * much, ny: 0, nr: 0 });
  // He looks at you. The camera is to his right, so he turns that way.
  const lookAtYou = (s, b) => s.body(b, { ny: -62, cy: -16, np: 4, cp: 0, nr: 0 });

  const SCRIPTS = {
    // One small firework. He watches it, and that was it.
    five(s) {
      watch(s, 5, 0.75);
      watch(s, 7, 1);
      s.body(14.2, { np: 0, cp: 0 });
      return 20;
    },
    // Two, one that never goes off, two big ones and a small one. For the one that fails he gives the smallest of nods.
    ten(s) {
      watch(s, 3.4, 0.85);
      watch(s, 7, 1);
      s.body(9, { np: -30, cp: -3 });
      watch(s, 10.3, 1);
      watch(s, 13.6, 0.8);
      s.body(17.6, { np: 0, cp: 0 });
      return 22;
    },
    // The full show. At the very last one he throws his arms up.
    fifteen(s) {
      watch(s, 3.4);
      watch(s, 9, 0.85);
      watch(s, 15, 1.05);
      // a deep breath in at the first two of the last three, then his arms are up on the last one, with the final note
      s.body(22, { cp: -10, np: -40 });
      for (const n of ["R", "L"]) {
        s.arm(22, n, "hang", { U: [-0.1, -0.93, 0.36] });
        s.arm(22.95, n, "coil", { B: LOOSE });
        s.arm(24, n, "cheer");
        s.arm(30.2, n, "side");
        s.arm(30.6, n, "hang", { U: [0.03, -1, 0.4], F: [0.2, -1, 0.3] });
        s.arm(31, n, "hang");
      }
      s.body(22.95, { hy: 0.86, np: -20, cp: 6 });
      s.body(24, { hy: 0.942 });
      watch(s, 24, 1);
      s.body(32, { np: 0, cp: 0 });
      return 38;
    },
    // Sixteen beats of dancing under the fireworks, which he will not speak of.
    twenty(s) {
      s.body(3.4, { np: 6, gl: 0.04 });
      s.body(4.2, { np: 0, gl: 0, hy: 0.84, cp: 8 });
      quadHop(s, 5, 0, [0, -0.05], [0.01, -0.045], 2);
      // down, arms to the sides, and nothing happened
      s.body(20.5, { Rw: 0 });
      s.arm(20.6, "R", "hang", { U: [-0.2, -1, 0.35] });
      s.arm(21, "R", "hang");
      s.arm(20.5, "L", "lift", { B: LOOSE });
      s.arm(20.75, "L", "side");
      s.arm(21.1, "L", "hang", { U: [0.03, -1, 0.4], F: [0.2, -1, 0.3] });
      s.arm(21.5, "L", "hang");
      s.step("R", 20.65, 21.3, plant(0, 0.1, 8, 720), 0.03);
      s.step("L", 21.4, 21.9, plant(0, -0.1, 8, 720), 0.03);
      s.body(20.8, { hx: 0, hz: 0, hy: 0.942, pp: 0, cp: 0, gl: 0, np: 0 });
      lookAtYou(s, 22.8);
      s.body(28.2, { ny: 0, cy: 0, np: 0 });
      return 31;
    },
    // The whole dance.
    thirty(s) {
      const { body, arm, step, hop } = s;
      s.long = 0.843;
      s.bounce = [
        [1, 3, 0.022],
        [4, 12, 0.05],
        [36, 40.5, 0.03],
      ];
      // two nods, then a crouch
      body(1, { gl: 0.045, np: 6 });
      body(1.45, { gl: -0.005, np: 0 });
      body(2, { gl: 0.05, np: 8 });
      body(2.45, { gl: 0, np: 0 });
      body(3, { hy: 0.76, pp: 12, cp: 22, np: 0 });
      arm(3, "R", "coil");
      arm(3, "L", "coil");
      step("R", 3.45, 3.95, plant(0, 0.25, 22), 0.1);
      step("L", 3.45, 3.95, plant(0, -0.25, 22), 0.1);
      hop(3.4, 4, 0.09);

      // pointing at the ceiling and the floor
      const point = (b0, side) => {
        const k = side === "R" ? 1 : -1,
          other = side === "R" ? "L" : "R";
        arm(b0, other, "hip");
        body(b0, { [other + "h"]: 1, [side + "h"]: 0 });
        for (let i = 0; i < 4; i++) {
          const b = b0 + i,
            up = i % 2 === 0,
            by = i || b0 > 4; // the hand goes from one to the other in front of the chest
          if (by) arm(b - (i ? 0 : 0.14), side, "mid");
          arm(b + (by ? 0.16 : 0), side, up ? "up" : "down");
          body(
            b,
            up
              ? {
                  hz: -0.17 * k,
                  hx: 0.02,
                  hy: 0.86,
                  pr: -15 * k,
                  py: 12 * k,
                  cr: -15 * k,
                  cy: 12 * k,
                  cp: -8,
                  pp: -3,
                  ny: -30 * k,
                  nr: 8 * k,
                  np: -24,
                }
              : {
                  hz: 0.18 * k,
                  hx: -0.05,
                  hy: 0.78,
                  pr: 15 * k,
                  py: -14 * k,
                  cr: -6 * k,
                  cy: 30 * k,
                  cp: 20,
                  pp: 6,
                  ny: 28 * k,
                  nr: -6 * k,
                  np: 26,
                },
          );
        }
      };
      const off = { U: [-0.2, -0.7, 0.75], F: [0.95, 0.1, 0.1] }; // a hand leaves the hip outward first
      arm(7.4, "L", "hip", off);
      arm(11.4, "R", "hip", off);
      body(7.45, { Lh: 0 });
      body(11.45, { Rh: 0 });
      point(4, "R");
      point(8, "L");

      // the sprinkler
      arm(11.72, "L", "lift");
      arm(12.1, "L", "head");
      arm(12, "R", "out");
      body(12, { Lh: 1, Rh: 0, hz: 0, hx: -0.08, hy: 0.8, pr: 0, cr: 0, cp: 14, pp: 22, np: 0, nr: 0 });
      for (const [b0, low] of [
        [12, 0.8],
        [16, 0.7],
      ]) {
        for (let i = 0; i < 7; i++) {
          const b = b0 + i / 2,
            a = -38 + i * 14.5; // from his right round to his left
          body(b, {
            cy: a,
            py: a * 0.42,
            ny: a * 0.95,
            hz: 0.015 * (i - 3),
            hy: low + (i % 2) * 0.05,
            gl: i % 2 ? 0.045 : -0.005,
          });
          arm(b, "R", "outf");
          arm(b + 0.2, "R", "out");
        }
        body(b0 + 3.45, { cy: -34, py: -14, ny: -38, hy: 0.88 });
      }

      // the running man, turned to his left
      const Y = 68,
        at = (f, r) => [f * cos(Y) + r * sin(Y), -f * sin(Y) + r * cos(Y)],
        put = (f, r) => plant(...at(f, r), 5, Y);
      body(19.5, { yaw: Y, cy: 0, py: 0, ny: 0, cr: 0, hy: 0.88, gl: 0, cp: 14, pp: 10, np: 4, hx: 0, hz: 0 });
      hop(19.4, 20, 0.12);
      step("L", 19.45, 19.98, put(0, -0.085), 0.1);
      step("R", 19.45, 19.98, HIGH, 0.02);
      arm(19.1, "L", "lift");
      body(19.1, { Lh: 0 });
      arm(19.6, "L", "runf");
      arm(19.5, "R", "runb");
      for (let i = 0; i < 8; i++) {
        // on the beat one knee is up. Half a beat later both feet land apart.
        const b = 20 + i,
          k = i % 2 ? -1 : 1,
          up = i % 2 ? "L" : "R",
          down = i % 2 ? "R" : "L",
          r = 0.085 * k;
        if (i) {
          arm(b, down, "runf");
          arm(b, up, "runb");
        }
        body(b, { hy: 0.9, cy: 16 * k, py: -10 * k, cp: 8, gl: -0.01, np: 2 });
        arm(b + 0.5, down, "mid", { B: FIST, U: [0.45, -0.9, 0.2], F: [0.7, 0.7, 0] });
        arm(b + 0.5, up, "coil");
        body(b + 0.5, { hy: 0.78, cp: 26, gl: 0.05, cy: 0, py: 0 });
        hop(b + 0.2, b + 0.5, 0.045);
        step(up, b + 0.14, b + 0.5, put(0.25, r), 0.05);
        step(down, b + 0.2, b + 0.5, { ...put(-0.24, -r), heel: 28 }, 0.045);
        if (i === 7) break;
        hop(b + 0.68, b + 0.98, 0.05);
        step(up, b + 0.68, b + 0.98, put(0, r), 0.045);
        step(down, b + 0.6, b + 1.02, HIGH, 0.03);
      }

      quadHop(s, 28, Y, at(0, -0.05), at(0.01, -0.045));

      // the tube man, facing the front again
      body(35.6, { yaw: 360, hx: 0, hz: 0, hy: 0.84, pp: 0, Rw: 0, gl: 0 });
      hop(35.45, 36, 0.12);
      step("L", 35.45, 36, plant(0, -0.24, 24, 360), 0.1);
      step("R", 35.4, 36, plant(0, 0.24, 24, 360), 0.05);
      arm(35.45, "R", "mid", { B: OPEN, U: [0.1, -0.75, 0.65], F: [0.5, -0.5, 0.6] });
      arm(35.8, "R", "lift", { B: LOOSE });
      arm(35.8, "L", "lift", { B: LOOSE });
      body(36, { hy: 0.83, pr: 0, cr: 0, cy: 0, cp: 0, np: 0, nr: 0, ny: 0 });
      s.tube = [36, 41.35, 42];

      // The last wave throws him into his own stretches, far too fast, a new one on every beat. Side bend, both ways:
      arm(41.35, "R", "lift", { B: OPEN });
      arm(41.3, "L", "side");
      arm(41.65, "L", "hip", off);
      body(41.5, { hy: 0.86, cp: 0, pp: 0, np: 0, Lh: 0 });
      for (const [b, k, up, down] of [
        [42, 1, "R", "L"],
        [43, -1, "L", "R"],
      ]) {
        arm(b, up, "over");
        arm(b, down, "hip");
        body(b, { [down + "h"]: 1, hz: 0.13 * k, hy: 0.9, pr: -12 * k, cr: -34 * k, nr: -14 * k });
      }
      body(42.3, { Lh: 0 });
      arm(42.45, "L", "hip", off);
      arm(42.6, "L", "lift", { B: OPEN });
      arm(42.35, "R", "lift", { B: OPEN });
      arm(42.55, "R", "side");
      arm(42.8, "R", "hip", off);
      // standing quad: the right foot comes up into the hand
      body(43.25, { Rh: 0 });
      arm(43.4, "R", "hip", off);
      arm(43.65, "R", "runb", { U: [-0.35, -0.7, 0.65], F: [-0.2, -0.85, 0.5] });
      arm(43.95, "R", "runb", { U: [-0.72, -0.68, 0.2], F: [-0.35, -0.92, 0] });
      arm(43.6, "L", "high");
      step("L", 43.35, 43.75, plant(0, -0.06, 10, 360), 0.05);
      step("R", 43.55, 44.05, QUAD, 0);
      body(44, { hz: -0.045, hx: 0.01, hy: 0.93, pr: 0, cr: 0, nr: 0, cp: 2, Rw: 1 });
      body(44.5, { Rw: 0 });
      // deep squat, arms out in front
      step("R", 44.5, 45, plant(0, 0.27, 34, 360), 0.04);
      step("L", 44.6, 45, plant(0, -0.27, 34, 360), 0.06);
      arm(44.65, "R", "runb", { U: [-0.3, -0.85, 0.45], F: [0.4, -0.85, 0.3] });
      for (const n of ["R", "L"]) arm(45, n, "reach");
      body(45, { hz: 0, hx: -0.1, hy: 0.45, cp: 30, pp: 12, np: -12 });
      // up into standing backbend, and down into a forward fold
      for (const n of ["R", "L"]) {
        arm(46, n, "back");
        arm(46.6, n, "reach");
        arm(47, n, "reach", { U: [0.97, -0.12, 0.2], F: [0.97, -0.2, 0.1] });
        arm(47.5, n, "low");
      }
      body(46, { hx: 0.07, hy: 0.93, cp: -26, pp: -10, np: -22 });
      body(47, { hx: -0.17, hy: 0.89, cp: 79, pp: 52, np: 14 });
      // side lunges with the arms swinging
      hop(47.45, 48, 0.08);
      step("R", 47.45, 48, plant(0, 0.47, 38, 360), 0.05);
      step("L", 47.45, 48, plant(0, -0.47, 38, 360), 0.05);
      body(47.6, { hx: 0, pp: 0, np: 0 });
      for (const [b, k] of [
        [48, 1],
        [48.5, -1],
        [49, 1],
        [49.5, -1],
      ]) {
        body(b, { hz: 0.23 * k, hy: 0.62, pr: 0, cr: 16 * k, cp: 6, nr: -8 * k });
        arm(b, "R", k > 0 ? "low" : "high");
        arm(b, "L", k > 0 ? "high" : "low");
      }
      // a star in the air, and down on his behind in Butterfly
      body(50.35, { hz: 0, hy: 0.66, cr: 0, cp: 14, nr: 0, np: 0 });
      for (const n of ["R", "L"]) {
        arm(50.35, n, "low");
        arm(50.9, n, "high");
        arm(51.8, n, "wing");
        step(n, 50.5, 50.95, STAR, 0);
        step(n, 51.2, 51.8, BUTTERFLY, 0);
      }
      hop(50.5, 51.9, 0.34);
      body(50.9, { hy: 0.93, cp: -4 });
      body(51.75, { hy: 0.112, cp: 4 });
      body(52, { np: 14, cp: 14 });
      body(52.4, { np: 0, cp: 4 });
      // His knees flap. One try, and then he flies, round and round through the drum roll.
      s.flap = [52.2, 55.4];
      hop(52.95, 53.35, 0.07);
      [
        [53.5, 0.112],
        [54, 0.36],
        [54.5, 0.78],
        [55, 1.12],
        [55.35, 1.18],
      ].forEach(([b, hy]) => body(b, { hy }));
      [
        [53.9, 360],
        [54.2, 460],
        [54.5, 620],
        [54.8, 780],
        [55.1, 930],
        [55.4, 1040],
        [55.6, 1080],
      ].forEach(([b, yaw]) => body(b, { yaw }));
      // land in the pose, hold it, and slowly look at you
      step("R", 55.4, 56, plant(0.02, 0.33, 42, 360), 0);
      step("L", 55.4, 56, plant(-0.02, -0.42, 28, 360), 0);
      body(55.6, {
        hz: 0.17,
        hx: 0.02,
        hy: 0.7,
        pr: -4,
        py: -8,
        cr: 9,
        cy: -10,
        cp: -4,
        pp: 0,
        nr: 0,
        np: -26,
        ny: 38,
      });
      arm(55.6, "R", "mid");
      arm(55.76, "R", "up", { U: [0.12, 0.84, 0.5], F: [0.12, 0.9, 0.42] });
      arm(55.7, "L", "side"); // round the leg that comes down
      arm(56.05, "L", "hip");
      body(56.1, { Lh: 1 });
      body(58.5, { ny: 2, np: 4 });
      body(61, { gl: 0.04, np: 9 });
      body(61.45, { gl: 0, np: 2 });
      return 68;
    },
  };

  // ---- Hands on the body ----
  // What keepOn in figure.js works out for a script takes seconds, so it is stored: HOLDS is made by tools/hands.js, 15 times a second.
  // After changing a script, run that again.
  const KEEPS = 15,
    SCALE = [1000, 1000, 1000, 250, 250, 250, 60, 60, 60, 60, 60],
    ready = {};
  const unpack = (text) => {
    const raw = atob(text),
      n = raw.length / 22;
    return Array.from({ length: n }, (_, i) =>
      [0, 11].map((from) => {
        const v = SCALE.map((k, c) => (((raw.charCodeAt((from + c) * n + i) + 128) % 256) - 128) / k);
        return { move: v.slice(0, 3), turn: v.slice(3, 6), bends: v.slice(6) };
      }),
    );
  };
  const start = (name) =>
    (ready[name] ??= { ...scriptOf(SCRIPTS[name]), keeps: typeof HOLDS === "undefined" ? null : unpack(HOLDS[name]) });
  const bodyAt = (name, sec) => {
    const s = start(name),
      p = poseOfScript(s, sec);
    if (!s.keeps) return solve(p);
    const x = Math.min(s.end, sec) * KEEPS,
      i = Math.floor(x),
      t = x - i,
      [a, b, c, d] = [-1, 0, 1, 2].map((k) => s.keeps[Math.min(s.keeps.length - 1, Math.max(0, i + k))]);
    const curve = (a, b, c, d) =>
      b.map(
        (v, k) =>
          v + (t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k])))) / 2,
      );
    p.keep = [0, 1].map((j) =>
      Object.fromEntries(["move", "turn", "bends"].map((k) => [k, curve(a[j][k], b[j][k], c[j][k], d[j][k])])),
    );
    return Object.assign(solve(p), { feet: [p.right, p.left] });
  };
  return {
    start,
    at: bodyAt,
    names: Object.keys(SCRIPTS),
    raw: (name, sec) => poseOfScript(start(name), sec),
    KEEPS,
    SCALE,
  };
})();
