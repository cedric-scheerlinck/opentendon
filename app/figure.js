// Draws the person and what they lift: a small 3D figure. Poses live in exercises.js; this file bends the body into them and draws it with the graphics chip.
// Lengths are in metres: x to the person's front (to the right in most pictures), y up from the floor, z to their right.

// The colors.
const LOOK = {
  skin: "#f0b491",
  shirt: "#1fa35c",
  shorts: "#0f3d2a",
  hair: "#38241f",
  mat: "#8fd9ab",
  back: "#dcf5e4",
  wall: "#c6f2d6",
  hot: "#ff4f24",
  towel: "#fff4e2",
};
// And of what they lift.
const GEAR = { iron: "#2e2c28", steel: "#bdbdb8", cable: "#6d6a60" };

// ---- The skeleton ----
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  sub = (a, b) => add(a, b, -1),
  mul = (a, k) => a.map((x) => x * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)),
  mix = (a, b, t) => a.map((x, i) => (typeof x === "string" ? x : x + (b[i] - x) * t)),
  square = (a, to) => unit(add(a, to, -dot(a, to))); // a, turned to stand at a right angle to the unit vector to
const DEG = Math.PI / 180,
  BONE = { thigh: 0.44, shin: 0.42, upper: 0.285, fore: 0.25 },
  POINT = 160, // how far a foot can point: the angle at the ankle between the shin and the tips of the toes
  TOES = [-0.056, 0.146]; // where the toes end, seen from the ankle: down, forward
// up, front and right of a part of the body
const facing = (up, front) => {
  const u = unit(up),
    f = square(front, u);
  return { u, f, r: cross(f, u) };
};
// Two bones from a to b. bend is the way the knee or elbow points.
// Past SOFT an arm or leg slows down as it gets straight, so the joint doesn't snap.
const SOFT = 0.985;
const reach = (a, b, A, B, bend) => {
  const d = sub(b, a),
    far = Math.hypot(...d) / (A + B),
    l = (far > SOFT ? 1 - (1 - SOFT) * Math.exp((SOFT - far) / (1 - SOFT)) : far) * (A + B),
    u = unit(d),
    x = (l * l + A * A - B * B) / (2 * l),
    p = square(bend, u);
  return { mid: add(add(a, u, x), p, Math.sqrt(Math.max(0, A * A - x * x))), end: add(a, u, l), p };
};
// toe: the way the toes point. n: the way its top faces. A foot that points too far is brought back.
const holdFoot = (shin, toe, n) => {
  let a = Math.atan2(dot(shin, n), dot(shin, toe));
  if (a < -Math.PI / 3) a += 2 * Math.PI;
  const over = Math.max(0, a - Math.atan2(...TOES) - POINT * DEG),
    c = Math.cos(over),
    s = Math.sin(over);
  return [add(mul(toe, c), n, s), add(mul(n, c), toe, -s)];
};
// ---- Keeping hands and arms on the body's surface ----
// How far a point is from a part of the body, below 0 inside it. These are the main shapes of the shader below, in plain numbers.
const cone = (p, a, b, r, s) => {
    const d = sub(b, a),
      t = Math.min(1, Math.max(0, dot(sub(p, a), d) / dot(d, d)));
    return Math.hypot(p[0] - a[0] - d[0] * t, p[1] - a[1] - d[1] * t, p[2] - a[2] - d[2] * t) - r - (s - r) * t;
  },
  join = (a, b, k) => {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * h * k) / 6;
  },
  egg = (p, c, u, up, r) => {
    const d = add(sub(p, c), u.u, -up[0]),
      q = [dot(d, u.r), dot(d, u.u), dot(d, u.f) - up[1]],
      k = Math.hypot(...q.map((x, i) => x / r[i])) || 1e-6;
    return (k * (k - 1)) / Math.hypot(...q.map((x, i) => x / r[i] / r[i]));
  };
const legSkin = (l) => (p) => {
    const at = (x, y) => add(add(l.ankle, l.top, x), l.toe, y),
      thigh = join(
        cone(p, l.hip, l.knee, 0.08, 0.0465),
        cone(
          p,
          add(mix(l.hip, l.knee, 0.3), l.kneecap, 0.012),
          add(mix(l.hip, l.knee, 0.72), l.kneecap, 0.009),
          0.066,
          0.05,
        ),
        0.05,
      ),
      calf = join(
        cone(p, l.knee, l.ankle, 0.0435, 0.0295),
        cone(
          p,
          add(mix(l.knee, l.ankle, 0.2), l.kneecap, -0.013),
          add(mix(l.knee, l.ankle, 0.44), l.kneecap, -0.013),
          0.0425,
          0.0385,
        ),
        0.07,
      ),
      foot = Math.min(
        cone(p, at(-0.036, -0.03), at(-0.052, 0.13), 0.038, 0.024),
        cone(p, at(-0.01, -0.004), at(-0.046, 0.075), 0.034, 0.024),
      );
    return join(join(thigh, calf, 0.04), foot, 0.03);
  },
  legCloth = (l) => (p) => {
    const d = unit(sub(l.knee, l.hip));
    return Math.max(cone(p, l.hip, mix(l.hip, l.knee, 0.62), 0.098, 0.083), dot(sub(p, l.thigh), d));
  },
  headSkin = (b) => (p) =>
    Math.min(
      egg(p, b.skull, b.head, [0.031, -0.018], [0.107, 0.117, 0.123]),
      egg(p, b.skull, b.head, [0.11, 0.02], [0.096, 0.076, 0.112]),
      egg(p, b.skull, b.head, [-0.05, 0.025], [0.07, 0.077, 0.078]),
    ),
  trunk = (b) => (p) =>
    Math.min(
      egg(p, b.ribs, b.chest, [0.02, 0], [0.158, 0.18, 0.118]),
      egg(p, b.waist, b.pelvis, [0, 0], [0.138, 0.15, 0.104]),
      egg(p, b.hip, b.pelvis, [0.05, 0], [0.156, 0.125, 0.115]),
    ),
  armSkin = (a, withHand) => {
    const at = (q) => inHand(a, q),
      hand = [
        [at([0.018, 0, 0]), at([0.02, 0.08, 0]), 0.017, 0.013],
        [at([-0.018, 0, 0]), at([-0.02, 0.08, 0]), 0.017, 0.013],
      ];
    [...a.bends, a.thumbBend].forEach((c, j) => {
      const [, B, , D] = fingerAt(j, c, a.grip[1], a.grip[2]).map(at);
      hand.push(
        [at(j === 4 ? [0.02, 0.016, 0.006] : [(1.5 - j) * 0.0178, 0.083, 0]), B, 0.0105, 0.01],
        [B, D, 0.01, 0.0085],
      );
    });
    if (!withHand) hand.length = 0; // hands that are linked or pressed together may touch
    return (p) =>
      Math.min(
        cone(p, a.sh, mix(a.sh, a.el, 0.53), 0.0605, 0.0595),
        cone(p, a.sh, a.el, 0.047, 0.037),
        cone(p, a.el, a.wr, 0.041, 0.0245),
        ...hand.map((h) => cone(p, ...h)),
      );
  };
const outOf = (f, p) =>
  unit([0, 1, 2].map((i) => f(p.map((x, k) => x + (k === i) * 0.002)) - f(p.map((x, k) => x - (k === i) * 0.002))));
// The points of a hand that are looked at: [across to the thumb, along the fingers, out of the palm, thickness].
const PALM = [
  [0, 0, 0, 0.025],
  [0.018, 0.045, 0, 0.021],
  [-0.018, 0.045, 0, 0.021],
  [0.022, 0.083, 0, 0.016],
  [-0.022, 0.083, 0, 0.016],
];
const inHand = (h, q) => add(add(add(h.wr, h.thumb, q[0]), h.f, q[1]), h.palm, q[2]);
// Finger 0 to 3, or the thumb (4), bent by c: the middle and end of its two bones. The shader bends them the same way.
const fingerAt = (j, c, t, w) => {
  const u = j - 1.5,
    a = c * (0.9 + 0.03 * j),
    b = a + c * 1.1,
    l = [0.043, 0.048, 0.045, 0.036][j],
    A = j === 4 ? [0.02, 0.016, 0.006] : [-u * 0.0178, 0.083, 0],
    B =
      j === 4
        ? add(A, unit([0.35 + 0.75 * t, 1, 0.35 + 0.4 * c]), 0.046)
        : add(A, [-u * w * 0.5, Math.cos(a), Math.sin(a)], l),
    D =
      j === 4
        ? add(B, unit([0.05 + 0.55 * t, 1, 0.3 + 0.7 * c]), 0.034)
        : add(B, [-u * w * 0.4, Math.cos(b), Math.sin(b)], l * 0.82),
    r = j === 4 ? 0.012 : 0.0092;
  return [mix(A, B, 0.5), B, mix(B, D, 0.5), D].map((q) => [...q, r]);
};
const LET = 0.002; // how far skin may press in
// Move a hand that is inside the body out to its surface. A hand that holds on to the body (hold: 1) also comes down to it.
const raise = (h, near) => {
  for (let i = 0; i < 4; i++) {
    let low = 9,
      f,
      p;
    for (const q of PALM) {
      const at = inHand(h, q);
      for (const g of near) {
        const d = g(at) - q[3] + LET;
        if (d < low) [low, f, p] = [d, g, at];
      }
    }
    if (low > 0) low = low < 0.05 ? low * h.hold : 0;
    if (Math.abs(low) < 0.0005) return;
    h.wr = add(h.wr, outOf(f, p), -low);
  }
};
// Bend each finger as far as asked, or until it touches.
const wrap = (h, near) =>
  [0, 1, 2, 3, 4].map((j) => {
    const [c, t, w] = h.grip,
      clear = (c) => fingerAt(j, c, t, w).every((q) => near.every((g) => g(inHand(h, q)) > q[3] - LET));
    if (clear(c)) return c;
    let bad = c,
      good = c;
    while (good > -0.7 && !clear(good)) ((bad = good), (good -= 0.12));
    for (let i = 0; i < 5; i++) {
      const m = (bad + good) / 2;
      clear(m) ? (good = m) : (bad = m);
    }
    return good;
  });
// The elbow goes round the arm's line until the arm is clear too: the push it needs.
const nudge = (a, near) => {
  let low = 0,
    g,
    at;
  for (const [q, r] of [
    [a.el, 0.036],
    [mix(a.sh, a.el, 0.75), 0.04],
    [mix(a.el, a.wr, 0.35), 0.036],
    [mix(a.el, a.wr, 0.7), 0.029],
  ])
    for (const n of near) {
      const d = n(q) - r + LET;
      if (d < low) [low, g, at] = [d, n, q];
    }
  return low ? mul(outOf(g, at), -low * 7) : [0, 0, 0];
};
// Work out a whole movement at once, at a few moments of it, so that hands glide over the body instead of jumping. poses: those moments.
const keepOn = (poses) => {
  const zero = [0, 0, 0],
    keep = poses.map((p) =>
      [p.right, p.left].map((s) => ({ move: zero, turn: zero, bends: Array(5).fill(s.curl ?? 0.3) })),
    ),
    smooth = (k) =>
      [0, 1].forEach((j) => {
        const was = keep.map((q) => q[j][k]);
        keep.forEach((q, i) => (q[j][k] = mix(was[i], mix(was[i - 1] || was[i], was[i + 1] || was[i], 0.5), 0.5)));
      });
  for (let round = 0; round < 9; round++) {
    poses.forEach((p, i) => {
      const b = solve({ ...p, keep: keep[i] }),
        skins = [...b.legs.flatMap((l) => [legSkin(l), legCloth(l)]), headSkin(b), trunk(b), (q) => q[1]]; // the last one is the floor
      b.arms.forEach((a, j) => {
        const other = armSkin(b.arms[1 - j], a.hold),
          near = skins.filter((g) => g(a.wr) < 0.22),
          arms = b.arms[1 - j].hold > a.hold || (j === 0 && b.arms[1].hold === a.hold) ? [] : [other],
          h = { ...a },
          k = keep[i][j];
        if (round === 8) return (k.bends = wrap(h, [...near, ...arms]));
        raise(h, [...near, ...arms]);
        k.move = add(k.move, sub(h.wr, a.wr));
        k.turn = add(k.turn, nudge(a, [...skins.slice(0, -1).filter((g) => g(a.el) < 0.3), ...arms]));
      });
    });
    if (round < 6) (smooth("move"), smooth("turn"));
  }
  const free = keep.map((q) => q.map((a) => a.bends));
  (smooth("move"), smooth("turn"), smooth("bends"));
  // fingers may open a moment early, but never close early: that would push them in
  keep.forEach((q, i) => q.forEach((a, j) => (a.bends = a.bends.map((c, n) => Math.min(c, free[i][j][n])))));
  return keep;
};
const solve = (p) => {
  const pelvis = facing(p.up, p.front),
    chest = facing(p.chestUp, p.chestFront),
    head = facing(p.headUp, p.headFront),
    joint = (sd) => add(add(hip, pelvis.r, 0.088 * sd), pelvis.u, -0.01),
    sides = [p.right, p.left];
  // A knee on the floor (knee) stays there, and the hips swing over it.
  let hip = p.hip;
  const down = sides.filter((s) => s.knee).length;
  for (let i = 0; i < 6; i++)
    sides.forEach((s, j) => {
      if (!s.knee) return;
      const d = sub(joint(j ? -1 : 1), s.knee);
      hip = add(hip, d, (BONE.thigh / Math.hypot(...d) - 1) / down);
    });
  const bow = unit(add(pelvis.u, chest.u)),
    waist = add(add(hip, pelvis.u, 0.1), bow, 0.07),
    ribs = add(add(waist, bow, 0.06), chest.u, 0.1),
    neck = add(ribs, chest.u, 0.165),
    skull = add(
      add(add(neck, chest.f, p.glide || 0), unit(add(add(chest.u, head.u), chest.f, 0.35)), 0.064),
      head.u,
      0.128,
    );
  const legs = sides.map((s, j) => {
    const sd = j ? -1 : 1,
      top = joint(sd);
    let l;
    if (s.knee) {
      const down = unit(sub(s.ankle, s.knee));
      l = { mid: s.knee, end: add(s.knee, down, BONE.shin), p: unit(sub(unit(sub(s.knee, top)), down)) };
    } else l = reach(top, s.ankle, BONE.thigh, BONE.shin, s.bend);
    const n0 = unit(s.instep),
      t0 = square(s.toe, n0);
    let t, n;
    const hold = () => ([t, n] = holdFoot(unit(sub(l.mid, l.end)), t0, n0));
    hold();
    // A foot lying on its top: the ankle rises until the toes just rest on the floor.
    for (let i = 0; s.rest && i < 12; i++) {
      const low = add(add(l.end, t, TOES[1]), n, TOES[0])[1] - 0.011,
        d = sub(l.end, l.mid);
      l.end = add(l.mid, unit([d[0], d[1] - low * 0.8, d[2]]), BONE.shin);
      hold();
    }
    return {
      hip: top,
      thigh: mix(top, l.mid, 0.5),
      knee: l.mid,
      shin: mix(l.mid, l.end, 0.5),
      ankle: l.end,
      kneecap: l.p,
      toe: t,
      top: n,
      out: mul(cross(t, n), sd),
      tuck: s.tuck || 0,
    };
  });
  const arms = [];
  // A hand can hold on to the body: ["right.knee", x, y, z] is a place beside that joint, while "head" and "right.thigh" count along the head or thigh.
  // "chest" and "hips" count from the middle of the ribs or the hips: to the front, up, and to the right. "down" counts from this arm's own shoulder.
  const place = (h, sh) => {
    if (typeof h[0] !== "string") return h;
    const [side, part] = h[0].split("."),
      j = +(side === "left"),
      v = h.slice(1);
    if (side === "down") return add(sh, v);
    if (side === "chest") return add(add(add(ribs, chest.f, v[0]), chest.u, v[1]), chest.r, v[2]);
    if (side === "hips") return add(add(add(hip, pelvis.f, v[0]), pelvis.u, v[1]), pelvis.r, v[2]);
    if (side === "head") return add(add(add(skull, head.f, v[0]), head.u, v[1]), head.r, v[2]);
    if (part === "elbow") return add(arms[j].el, v);
    if (part === "hand") return inHand(arms[j], v);
    const l = legs[j];
    if (part === "foot") return add(add(add(l.ankle, l.out, v[0]), l.top, v[1]), l.toe, v[2]);
    return part === "thigh"
      ? add(add(add(l.thigh, unit(sub(l.knee, l.hip)), v[0]), l.kneecap, v[1]), [0, 0, v[2]])
      : add(l[part], v);
  };
  const arm = (s, j) => {
    const sd = j ? -1 : 1;
    let sh = add(add(neck, chest.u, -0.064), chest.r, 0.154 * sd);
    if (s.pose) return (arms[j] = s.pose(sh, sd, chest, legs[j], p.keep?.[j])); // a dancing arm brings its own way to bend
    let to = s.grab ? mix(place(s.grab[0], sh), place(s.grab[1], sh), s.grab[2]) : place(s.hand, sh);
    if (s.aside) to = add(to, legs[+/left/.test(s.grab[1][0])].out, s.aside);
    const way = unit(s.swing || sub(to, sh)),
      high = Math.max(0, dot(way, chest.u));
    // the shoulder goes along with the arm
    sh = add(add(add(sh, chest.u, 0.055 * high), chest.r, -0.03 * sd * high), chest.f, 0.045 * dot(way, chest.f));
    const aim = s.swing ? add(sh, s.swing) : to,
      foot = /foot/.test(s.hand[0]) && legs[+/left/.test(s.hand[0])], // a hand that holds a foot turns with it
      f = foot ? mul(foot.top, s.hand[2] < -0.04 ? 1 : -1) : unit(s.fingers || sub(aim, sh)),
      palm = foot ? mul(foot.out, -1) : square(s.palm || [0, -1, 0], f),
      h = {
        sh,
        wr: aim,
        f,
        palm,
        thumb: mul(cross(f, palm), sd),
        grip: [s.curl ?? 0.3, s.thumb ?? 0.4, s.spread ?? 0.15],
      },
      held = (h) => +/head|right|left/.test(h[0]),
      fix = p.keep?.[j], // what keeps this arm on the surface
      to2 = fix ? add(aim, fix.move) : aim,
      l = reach(sh, to2, BONE.upper, BONE.fore, add(square(s.elbow, unit(sub(to2, sh))), fix?.turn || [0, 0, 0]));
    // A hand on a bar or a dumbbell carries on the line of the forearm and closes round it. rod: the way the thumb points along it.
    if (s.rod) {
      const T = unit(mul(s.rod, sd));
      h.f = square(unit(sub(l.end, l.mid)), T);
      h.palm = cross(T, h.f);
      h.thumb = mul(T, sd);
    }
    arms[j] = {
      ...h,
      bow: l.p,
      el: l.mid,
      wr: l.end,
      bends: fix?.bends.slice(0, 4) || Array(4).fill(h.grip[0]),
      thumbBend: fix ? fix.bends[4] : h.grip[0],
      hold: s.aside ? 0 : s.grab ? held(s.grab[0]) * (1 - s.grab[2]) + held(s.grab[1]) * s.grab[2] : held(s.hand),
      short: Math.hypot(...sub(l.end, to2)),
    };
  };
  const first = +/elbow|hand/.test(p.right.hand + p.right.grab); // an arm that is held comes before the one that holds it
  arm(sides[first], first);
  arm(sides[1 - first], 1 - first);
  return { hip, waist, ribs, neck, skull, pelvis, chest, head, legs, arms };
};

// ---- Between the two ends of an exercise ----
const ease = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * x * (x * (6 * x - 15) + 10));
// The movement flows out from the hips: the chest follows them a touch later, and the head after that.
const LATE = { chestUp: 0.05, chestFront: 0.05, headUp: 0.09, headFront: 0.09 };
const full = (q) => ({
  chestUp: q.up,
  chestFront: q.front,
  headUp: q.chestUp || q.up,
  headFront: q.chestFront || q.front,
  ...q,
});
const blend = (a, b, t) =>
  Array.isArray(a)
    ? mix(a, b, t)
    : typeof a === "number"
      ? a + (b - a) * t
      : Object.fromEntries(Object.keys({ ...a, ...b }).map((k) => [k, blend(a[k] ?? b[k], b[k] ?? a[k], t)]));
const endsOf = (P) => {
  if (P.ends) return P.ends;
  const to = { ...P.from, ...P.to };
  for (const s of ["right", "left"]) to[s] = { ...P.from[s], ...P.to[s] };
  return (P.ends = [full(P.from), full(to)]);
};
const MOMENTS = 14;
const poseAt = (P, x) => {
  const p = poseOf(P, x),
    keep = (P.keep ??= keepOn(Array.from({ length: MOMENTS + 1 }, (_, i) => poseOf(P, i / MOMENTS)))),
    i = Math.min(MOMENTS - 1, Math.floor(x * MOMENTS)),
    t = x * MOMENTS - i,
    [a, b, c, d] = [-1, 0, 1, 2].map((k) => keep[Math.min(MOMENTS, Math.max(0, i + k))]);
  // a smooth curve through the moments
  const curve = (a, b, c, d) =>
    b.map(
      (v, k) =>
        v + (t * (c[k] - a[k] + t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * (v - c[k]) + d[k] - a[k])))) / 2,
    );
  p.keep = [0, 1].map((j) =>
    Object.fromEntries(["move", "turn", "bends"].map((k) => [k, curve(a[j][k], b[j][k], c[j][k], d[j][k])])),
  );
  return p;
};
const swing = (u, v, t) => {
  const a = unit(u),
    b = unit(v),
    turn = Math.acos(Math.max(-1, Math.min(1, dot(a, b)))),
    way = turn < 0.01 ? mix(a, b, t) : add(mul(a, Math.sin((1 - t) * turn)), b, Math.sin(t * turn));
  return mul(unit(way), Math.hypot(...u) * (1 - t) + Math.hypot(...v) * t);
};
const poseOf = (P, x) => {
  const [a, b] = endsOf(P),
    o = {};
  for (const k in a) o[k] = blend(a[k], b[k], ease((x - (LATE[k] || 0)) / 0.88));
  // A straight leg swings round its hip.
  for (const s of ["right", "left"])
    if (a[s].arc) o[s].ankle = add(o.hip, swing(...[a, b].map((q) => sub(q[s].ankle, q.hip)), ease(x / 0.88)));
  // A foot that takes a step is lifted on the way.
  for (const s of ["right", "left"]) {
    const t = ease(x / 0.88);
    if (b[s].lift) o[s].ankle = add(o[s].ankle, [0, 1, 0], b[s].lift * 4 * t * (1 - t));
  }
  // A hand that moves freely swings round its shoulder; one on the floor slides along it.
  P.arms ??= [solve(a).arms, solve(b).arms];
  ["right", "left"].forEach((s, j) => {
    const h = [a[s].hand, b[s].hand],
      t = ease(x / 0.88),
      round = (k) => swing(...[a, b].map((q, i) => sub(q[s][k], P.arms[i][j].sh)), t);
    // so does the foot it holds
    if (/foot/.test(h[0][0])) o[s].ankle = add(P.arms[0][j].sh, round("ankle"));
    if (h[0].every((v, i) => v === h[1][i]) || h.every((q) => typeof q[0] === "number" && q[1] < 0.06)) return;
    // One that reaches for a foot comes in beside it, and turns and closes only when it is there.
    if (/foot/.test(h[1][0])) {
      for (const k of ["fingers", "palm", "curl"]) o[s][k] = blend(a[s][k], b[s][k], t ** 5);
      o[s].aside = 0.07 * t * (1 - t ** 8) * Math.sign(h[1][1]);
    }
    if (h.some((q) => typeof q[0] === "string") || (a[s].rod && !a[s].round)) return (o[s].grab = [...h, t]);
    o[s].swing = round("hand");
    if (dot(a[s].fingers || [0, 0, 0], b[s].fingers || [0, 0, 0]) < 0)
      o[s].fingers = swing(a[s].fingers, b[s].fingers, t); // the hand turns with it
  });
  return o;
};
// The other side: the same movement in a mirror that stands along the middle of the body.
const swapSides = { right: "left", left: "right" };
const flip = (v) =>
  Array.isArray(v)
    ? /chest|hips|down/.test(v[0])
      ? [v[0], v[1], v[2], -v[3]]
      : typeof v[0] === "string"
        ? [v[0].replace(/right|left/, (s) => swapSides[s]), v[1], v[2], /foot|hand/.test(v[0]) ? v[3] : -v[3]]
        : v.map((x, i) => (i % 3 === 2 && x ? -x : x))
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [swapSides[k] || k, flip(x)]))
      : v;
const otherOf = (P) =>
  (P.other ??= {
    ...P,
    first: P.first || P,
    ends: null,
    arms: null,
    keep: null,
    from: flip(P.from),
    to: flip(P.to),
    push: P.push && flip(P.push),
    walls: P.walls?.map((w) => [w[0], w[1], -w[2], ...w.slice(3)]),
    push2: P.push2 && flip(P.push2),
    rolls: P.rolls?.map(([a, b, r]) => [flip(a), flip(b), r]),
    // turn: the camera changes sides with the body, for a pose beside a wall, so the wall stays behind it
    ...(P.turn && { view: [180 - P.view[0], P.view[1]], shot: null }),
    cable: P.cable && flip(P.cable),
    gear: P.gear?.map((g) =>
      typeof g === "string"
        ? g.replace(/^right|Right$/, (q) => (q === "right" ? "left" : "Left"))
        : [flip(g[0]), flip(g[1]), ...g.slice(2)],
    ),
    feel: P.feel.replace(/right|left/g, (s) => swapSides[s]),
  });
// The second lean of an exercise that has one.
const secondOf = (P) => {
  const { from = {}, ...rest } = P.second,
    legs = Object.fromEntries(["right", "left"].map((s) => [s, { ...P.from[s], ...from[s] }]));
  return (P.lean2 ??= {
    ...P,
    ...rest,
    first: P,
    from: { ...P.from, ...from, ...legs },
    ends: null,
    arms: null,
    keep: null,
    other: null,
  });
};

// Where an exercise is felt: the ends of a line along the tendon, then how wide it glows.
const along = (a, b, from, to, out, k) => [add(mix(a, b, from), out, k), add(mix(a, b, to), out, k)];
const MUSCLE = {
  sole: (l) => [add(l.ankle, l.top, -0.07), add(add(l.ankle, l.top, -0.07), l.toe, 0.1), 0.05],
  hip: (l, b) => [
    add(add(l.hip, b.pelvis.f, 0.09), b.pelvis.u, 0.01),
    add(mix(l.hip, l.knee, 0.45), l.kneecap, 0.08),
    0.08,
  ], // the front of it
  seat: (l, b, sd) => [
    add(add(l.hip, b.pelvis.f, -0.09), b.pelvis.r, 0.02 * sd),
    add(add(l.hip, b.pelvis.r, 0.07 * sd), b.pelvis.f, -0.05),
    0.09,
  ],
  // Tendons
  hamknee: (l) => [...along(l.hip, l.knee, 0.7, 0.98, l.kneecap, -0.045), 0.06],
  handback: (l, b, sd, a) => [add(a.wr, a.palm, -0.02), add(add(a.wr, a.palm, -0.02), a.f, 0.09), 0.045],
  thumbside: (l, b, sd, a) => [
    add(mix(a.wr, a.el, 0.3), a.thumb, 0.02),
    add(add(a.wr, a.thumb, 0.03), a.f, 0.04),
    0.04,
  ],
  achilles: (l) => [...along(l.knee, l.ankle, 0.68, 1.02, l.kneecap, -0.03), 0.055],
  patellar: (l) => [...along(l.knee, l.ankle, 0.04, 0.17, l.kneecap, 0.045), 0.056],
  quadtendon: (l) => [...along(l.hip, l.knee, 0.76, 0.93, l.kneecap, 0.055), 0.055],
  sitbone: (l, b) => [
    add(add(l.hip, b.pelvis.f, -0.1), b.pelvis.u, -0.04),
    add(mix(l.hip, l.knee, 0.35), l.kneecap, -0.08),
    0.075,
  ],
  groin: (l, b, sd) => [
    ...along(l.hip, l.knee, 0.12, 0.5, mul(cross(unit(sub(l.knee, l.hip)), l.kneecap), sd), -0.07),
    0.075,
  ],
  hipside: (l, b, sd) => [
    add(add(l.hip, b.pelvis.r, 0.08 * sd), b.pelvis.u, 0.05),
    add(mix(l.hip, l.knee, 0.2), b.pelvis.r, 0.08 * sd),
    0.092,
  ],
  ankleout: (l) => [add(mix(l.ankle, l.knee, 0.16), l.out, 0.03), add(add(l.ankle, l.out, 0.045), l.toe, 0.05), 0.045],
  anklein: (l) => [add(mix(l.ankle, l.knee, 0.16), l.out, -0.03), add(add(l.ankle, l.out, -0.04), l.toe, 0.05), 0.045],
  anklefront: (l) => [
    add(mix(l.ankle, l.knee, 0.22), l.kneecap, 0.03),
    add(add(l.ankle, l.toe, 0.05), l.top, 0.01),
    0.045,
  ],
  cuffback: (l, b, sd, a) => [
    add(a.sh, b.chest.f, -0.05),
    add(add(a.sh, b.chest.r, 0.045 * sd), b.chest.u, 0.01),
    0.06,
  ],
  cufffront: (l, b, sd, a) => [add(a.sh, b.chest.f, 0.05), add(add(a.sh, b.chest.f, 0.05), b.chest.u, -0.05), 0.055],
  cufftop: (l, b, sd, a) => [
    add(add(a.sh, b.chest.u, 0.05), b.chest.r, -0.02 * sd),
    add(a.sh, b.chest.r, 0.05 * sd),
    0.055,
  ],
  elbowfront: (l, b, sd, a) => [
    add(mix(a.el, a.sh, 0.42), a.bow, -0.04),
    add(mix(a.el, a.wr, 0.1), a.bow, -0.025),
    0.055,
  ],
  elbowback: (l, b, sd, a) => [add(mix(a.el, a.sh, 0.3), a.bow, 0.035), add(a.el, a.bow, 0.02), 0.06],
  elbowout: (l, b, sd, a) => [add(a.el, b.chest.r, 0.035 * sd), add(mix(a.el, a.wr, 0.3), b.chest.r, 0.03 * sd), 0.045],
  elbowin: (l, b, sd, a) => [
    add(add(a.el, b.chest.r, -0.03 * sd), a.bow, -0.02),
    add(add(mix(a.el, a.wr, 0.5), b.chest.r, -0.02 * sd), a.bow, -0.015),
    0.045,
  ],
  fingers: (l, b, sd, a) => [mix(a.el, a.wr, 0.55), add(a.wr, a.f, 0.09), 0.045],
  throat: (l, b) => [
    add(add(b.neck, b.chest.f, 0.05), b.chest.u, 0.045),
    add(add(b.skull, b.head.f, 0.02), b.head.u, -0.13),
    0.05,
  ],
};
const feelOf = (P, b) =>
  P.feel.split(", ").map((x) => {
    const [side, name] = x.includes(" ") ? x.split(" ") : ["right", x],
      j = +(side === "left");
    return MUSCLE[name](b.legs[j], b, j ? -1 : 1, b.arms[j]);
  });

// ---- What they lift ----
// Everything is made of round rods: [from, to, thickness, color, how rounded the ends are (0 to 1), far]. A far one, like a cable, may leave the picture.
// gear: a list of names, worked out from where the hands are, or rods that stay where they are.
const HOLD = [0, 0.074, 0.029]; // the middle of what a closed hand holds
const RODS = {
  dumbbell: (b, j, k = 1) => {
    const a = b.arms[j],
      c = inHand(a, HOLD),
      at = (x) => add(c, a.thumb, x);
    return [
      [at(-0.07), at(0.07), 0.014, "steel", 0],
      [at(-0.145 * k), at(-0.062), 0.052 * k, "iron", 0.2],
      [at(0.062), at(0.145 * k), 0.052 * k, "iron", 0.2],
    ];
  },
  dumbbells: (b) => [0, 1].flatMap((j) => RODS.dumbbell(b, j)),
  // A pull-up bar on two posts.
  high: () =>
    [
      [
        [0.03, 2.2, -0.62],
        [0.03, 2.2, 0.62],
      ],
      [
        [0.03, 0, -0.62],
        [0.03, 2.2, -0.62],
      ],
      [
        [0.03, 0, 0.62],
        [0.03, 2.2, 0.62],
      ],
    ].map((q) => [...q, 0.018, "steel", 0.3]),
  bar: (b, P, half = 0.24) => {
    const [c, d] = b.arms.map((a) => inHand(a, HOLD)),
      u = unit(sub(c, d)),
      m = mix(c, d, 0.5);
    return [[add(m, u, -half), add(m, u, half), 0.014, "steel", 0.3]];
  },
  barbell: (b, P, half = 0.66, big = 0.17, small = 0.12) => {
    const rod = RODS.bar(b, P, half),
      [p, q] = rod[0],
      u = unit(sub(q, p));
    return [
      ...rod,
      ...[
        [0.05, 0.085, big],
        [0.09, 0.115, small],
      ].flatMap(([from, to, r]) => [
        [add(p, u, from), add(p, u, to), r, "iron", 0.12],
        [add(q, u, -from), add(q, u, -to), r, "iron", 0.12],
      ]),
    ];
  },
  // Two parallel bars on posts.
  dipBars: () =>
    [1, -1].flatMap((s) => [
      [[-0.32, 1.1, 0.29 * s], [0.42, 1.1, 0.29 * s], 0.02, "steel", 0.3],
      [[-0.28, 0, 0.29 * s], [-0.28, 1.1, 0.29 * s], 0.02, "iron", 0.3],
      [[0.38, 0, 0.29 * s], [0.38, 1.1, 0.29 * s], 0.02, "iron", 0.3],
    ]),
  // Big dumbbells
  heavies: (b) => [0, 1].flatMap((j) => RODS.dumbbell(b, j, 1.5)),
  heavyRight: (b) => RODS.dumbbell(b, 0, 1.5),
  heavyLeft: (b) => RODS.dumbbell(b, 1, 1.5),
  // A cuff round an ankle, for a cable
  strapRight: (b, P, j = 0) => {
    const l = b.legs[j],
      at = (t) => mix(l.ankle, l.knee, t);
    return [[at(0.1), at(0.24), 0.05, "iron", 0.25]];
  },
  strapLeft: (b, P) => RODS.strapRight(b, P, 1),
  // A handle in one hand, for a cable
  handleRight: (b, P, j = 0) => {
    const a = b.arms[j],
      c = inHand(a, HOLD);
    return [[add(c, a.thumb, -0.06), add(c, a.thumb, 0.06), 0.015, "steel", 0.3]];
  },
  handleLeft: (b, P) => RODS.handleRight(b, P, 1),
  // A kettlebell that hangs from the top of a foot, near the toes
  footbellRight: (b, P, j = 0) => {
    const l = b.legs[j],
      m = add(add(l.ankle, l.toe, 0.12), l.top, 0.012),
      at = (x, y) => add(add(m, l.out, x), [0, -1, 0], y);
    return [
      [at(-0.06, 0), at(0.06, 0), 0.014, "iron", 0.5],
      [at(-0.058, 0.004), at(-0.05, 0.14), 0.014, "iron", 0.5],
      [at(0.058, 0.004), at(0.05, 0.14), 0.014, "iron", 0.5],
      [at(0, 0.115), at(0, 0.295), 0.089, "iron", 1],
    ];
  },
  footbellLeft: (b, P) => RODS.footbellRight(b, P, 1),
};
// cable: where it comes from. It ends at the middle of what the hands hold.
const rodsOf = (P, b) => [
  ...(P.gear || []).flatMap((g) => (typeof g === "string" ? RODS[g](b, P) : [g])),
  ...(P.cable
    ? [
        [
          P.gear.some((g) => /^(strap|handle)/.test(g))
            ? [0, 1].flatMap((j) =>
                P.gear.includes(j ? "strapLeft" : "strapRight")
                  ? [mix(b.legs[j].ankle, b.legs[j].knee, 0.12)]
                  : P.gear.includes(j ? "handleLeft" : "handleRight")
                    ? [inHand(b.arms[j], HOLD)]
                    : [],
              )[0]
            : mix(...b.arms.map((a) => inHand(a, HOLD)), 0.5),
          P.cable,
          0.007,
          "cable",
          0,
          true,
        ],
      ]
    : []),
];

// ---- The body, drawn by the graphics chip ----
// The body is a set of soft shapes: capsule, cone (a capsule with two sizes) and egg, with join to melt two into one skin and cut to take one from another.
// A net of points is laid round every bone. For each point, the chip walks out from the bone until it leaves the body (surface), so the skin fits every pose,
// and the triangles between the points have sharp, smooth edges at any size.
const NAMES = `#version 300 es
precision highp float;precision highp int;
uniform vec3 eye,ray,su,sr,sun;uniform float zoom,wide,glow;
uniform vec3 hip,waist,ribs,neck,skull,pu,pf,pr,cu,cf,cr,hu,hf,hr,warm;
uniform vec3 top[2],knee[2],ankle[2],cap[2],toe[2],up[2],side[2],sh[2],el[2],wr[2],bow[2],fin[2],palm[2],thumb[2],grip[2];uniform vec4 bends[2];
uniform float tuck[2];
uniform vec4 mat,feelA[4],feelB[4],arrow[2];uniform vec3 wallC[6],wallS[6];uniform float wallT[6];
vec3 tilt(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);}
uniform vec3 skin,shirt,shorts,hair,matC,back,wall,hot,towel;
uniform vec4 rollA[3],rollB[3]; // rolled towels: both ends and how thick
// At night (the endings): how much is left of the day's light, up to four colored lamps, and where the picture fades out at the bottom.
uniform vec4 night;uniform vec3 dim,lampD[4],lampC[4],ball;uniform vec4 floorC[4]; // night: on, disco, bottom of the fade, its height
uniform vec2 beat; // the time, for the lit floor, and how far the disco ball has turned
uniform vec4 rodA,rodB;uniform vec3 rodC; // a rod: its ends, its thickness and how rounded it is, its color
uniform ivec3 part; // which piece, which side or number, which finger, toe or face
float capsule(vec3 p,vec3 a,vec3 b,float r){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-r;}
vec3 in3(vec3 p,vec3 x,vec3 y,vec3 z){return vec3(dot(p,x),dot(p,y),dot(p,z));}
float join(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k/6.;}
float cut(float a,float b,float k){return -join(-a,b,k);}
// Where hair grows (below 0): behind the forehead, above the nape and round the ears.
float hairline(vec3 q){
  float d=join(q.z-.012,.08+.01*cos(q.x*26.)-.12*q.x-q.y,.01);
  d=cut(cut(d,q.y+.037-.2*(q.z+.03),.012),max(q.y+.002,-.03-q.z),.01);
  return cut(d,length(vec3((abs(q.x)-.088)*.6,q.y+.01,q.z+.004))-.031,.008);}`;
const NET = `${NAMES}
layout(location=0)in vec3 q;layout(location=1)in vec3 m;out vec3 P,N;out vec2 light;
float cone(vec3 p,vec3 a,vec3 b,float r,float s){
  p-=a;b-=a;float l=dot(b,b),d=r-s,c=l-d*d,y=dot(p,b),z=y-l;vec3 q=p*l-b*y;
  float x=dot(q,q),k=sign(d)*d*d*x;
  if(sign(z)*c*z*z*l>k)return sqrt(x+z*z*l)/l-s;
  if(sign(y)*c*y*y*l<k)return sqrt(x+y*y*l)/l-r;
  return (sqrt(x*c/l)+y*d)/l-r;}
float egg(vec3 p,vec3 r){float k=length(p/r);return k*(k-1.)/length(p/(r*r));}
float hand(vec3 p,int i){
  vec3 q=in3(p-wr[i],thumb[i],fin[i],palm[i]);
  float far=capsule(q,vec3(0),vec3(.008,.11,.025),.062);if(far>.03)return far;
  float c=grip[i].x,t=grip[i].y,s=grip[i].z,d,f=9.;
  vec3 e=abs(q-vec3(0,.052,0))-vec3(.026,.03,.004);
  d=length(max(e,0.))+min(max(e.x,max(e.y,e.z)),0.)-.0125;
  d=join(d,cone(q,vec3(0,-.012,0),vec3(0,.04,0),.0225,.022),.03);
  for(int j=0;j<4;j++){
    float u=float(j)-1.5,l=j==0?.043:j==1?.048:j==2?.045:.036,a=bends[i][j]*(.9+.03*float(j)),b=a+bends[i][j]*1.1;
    vec3 A=vec3(-u*.0178,.083,0),B=A+l*vec3(-u*s*.5,cos(a),sin(a)),C=B+l*.82*vec3(-u*s*.4,cos(b),sin(b));
    f=join(f,min(capsule(q,A,B,.0104),cone(q,B,C,.0102,.0083)),.0035);}
  vec3 A=vec3(.02,.016,.006),B=A+.046*normalize(vec3(.35+.75*t,1.,.35+.4*c)),C=B+.034*normalize(vec3(.05+.55*t,1.,.3+.7*c));
  return join(join(d,f,.014),min(cone(q,A,B,.0165,.0122),cone(q,B,C,.0122,.0095)),.014);}
float foot(vec3 p,int i){
  vec3 q=in3(p-ankle[i],side[i],up[i],toe[i]),w=vec3(q.x/1.28,q.yz);
  float far=capsule(q,vec3(0,-.03,-.02),vec3(0,-.045,.12),.062);if(far>.03)return far;
  float d=join(cone(w,vec3(0,-.036,-.03),vec3(0,-.052,.088),.034,.021),cone(w,vec3(0,-.01,-.004),vec3(-.004,-.046,.075),.031,.02),.03),f=9.;
  for(int j=0;j<5;j++){
    float u=float(j),r=j==0?.0148:.0108-.0004*u,l=j==0?.044:.04-.0045*u;
    vec3 A=vec3(-.03+u*.0152,-.056,.102-u*u*.0016);
    f=join(f,capsule(q,A,A+l*vec3(.02,sin(tuck[i]),cos(tuck[i])),r),.004);}
  return cut(join(d,f,.018),q.y+.0735,.006);}
float face(vec3 q){
  float d=join(egg(q-vec3(0,.018,-.008),vec3(.083,.098,.098)),egg(q-vec3(0,-.045,.022),vec3(.062,.068,.066)),.06);
  d=join(d,cone(q,vec3(0,.004,.086),vec3(0,-.022,.099),.0075,.0125),.018);
  return join(d,egg(vec3(abs(q.x)-.084,q.y+.008,q.z+.008),vec3(.01,.026,.017)),.01);}
float hairs(vec3 q){
  float d=egg(q-vec3(0,.028,-.016),vec3(.0905,.1,.105)),t=join(egg(q-vec3(.006,.09,.012),vec3(.078,.05,.092)),egg(q-vec3(.016,.112,.05),vec3(.056,.034,.05)),.035);
  t+=.0016*sin((q.x-q.z*.45)*150.+3.*sin(q.z*38.))*smoothstep(.07,.11,q.y);
  d=join(d,t,.022);
  return cut(d,-.0015-hairline(q),.008);}
float rough(vec3 p){
  float d=min(capsule(p,hip,ribs,.125),min(capsule(p,ribs,skull,.07),length(p-skull)-.105));
  for(int i=0;i<2;i++){
    d=min(d,min(min(capsule(p,top[i],knee[i],.062),capsule(p,knee[i],ankle[i],.04)),min(capsule(p,sh[i],el[i],.043),capsule(p,el[i],wr[i],.028))));
    d=min(d,min(capsule(p,ankle[i]-up[i]*.035-toe[i]*.02,ankle[i]-up[i]*.05+toe[i]*.12,.026),capsule(p,wr[i],wr[i]+fin[i]*.09+palm[i]*.02,.022)));}
  for(int i=0;i<3;i++)if(rollA[i].w>0.)d=min(d,capsule(p,rollA[i].xyz,rollB[i].xyz,rollA[i].w*.9));
  return min(d,capsule(p,sh[0],sh[1],.06));}
float box(vec3 p,vec3 s,float r){p=abs(p)-s+r;return length(max(p,0.))+min(max(p.x,max(p.y,p.z)),0.)-r;}
vec2 room(vec3 p){
  vec2 c=abs(p.xz-mat.xy)-mat.zw+.05,w=vec2(length(max(c,0.))+min(max(c.x,c.y),0.)-.05,abs(p.y+.012)-.012)+.006;
  vec2 r=vec2(length(max(w,0.))+min(max(w.x,w.y),0.)-.006,5);
  if(p.y+.024<r.x)r=vec2(p.y+.024,6);
  for(int i=0;i<6&&wallS[i].x>0.;i++){float d=box(tilt(p-wallC[i],-wallT[i]),wallS[i],.012);if(d<r.x)r=vec2(d,7);}
  return r;}
float leg(vec3 p,int i){
  vec3 a=top[i],k=knee[i],n=ankle[i],b=cap[i];
  float l=join(cone(p,a,k,.08,.0465),cone(p,mix(a,k,.3)+b*.012,mix(a,k,.72)+b*.009,.066,.05),.05);
  float c=join(cone(p,k,n,.0435,.0295),cone(p,mix(k,n,.2)-b*.013,mix(k,n,.44)-b*.013,.0425,.0385),.07);
  return join(join(join(l,c,.04),length(p-k-b*.014)-.036,.04),foot(p,i),.03);}
float arm(vec3 p,int i){
  vec3 e=el[i],w=wr[i],A=sh[i],F=normalize(w-e);
  return join(join(cone(p,A,e,.047,.036),join(cone(p,e,w,.036,.0235),cone(p,e+F*.03,e+F*.1,.0385,.034),.03),.022),hand(p,i),.022);}
float head(vec3 p){return join(face(in3(p-skull,hr,hu,hf)/1.13)*1.13,cone(p,neck-cu*.03,skull-hu*.05-hf*.022,.052,.045),.028);}
float shirts(vec3 p){
  vec3 u=normalize(pu+cu),a=in3(p-ribs,cr,cu,cf),c=in3(p-hip,pr,pu,pf);
  float b=join(egg(a-vec3(0,.02,-.004),vec3(.158,.18,.112)),egg(in3(p-waist,normalize(pr+cr),u,normalize(pf+cf)),vec3(.134,.15,.1)),.09),t=9.;
  b=join(b,egg(c-vec3(0,.055,.004),vec3(.156,.125,.113)),.09);
  b=join(b,capsule(p,mix(sh[0],sh[1],.1)-cu*.004,mix(sh[1],sh[0],.1)-cu*.004,.052),.085);
  b=join(b,cone(p,neck-cu*.045,neck+cu*.02,.086,.05),.075);
  for(int i=0;i<2;i++){
    vec3 d=normalize(el[i]-sh[i]);float v=cone(p,sh[i],sh[i]+d*.19,.0605,.0595);
    if(part.x==9)v=cut(v,dot(sh[i]+d*.11-p,d),.01); // the net of the chest stops short of the sleeve's edge
    t=join(t,v,.045);
    // under a raised arm, the side of the chest runs up into the sleeve
    float g=smoothstep(-.3,.5,dot(d,cu)),r=.06*g;
    if(g>0.)b=join(b,cone(p,ribs+cr*(i==0?.095:-.095)-cu*.05,sh[i]+d*.03,r*.75,r),.08*g+.001);}
  return join(b,t,.045);}
float pants(vec3 p){
  vec3 c=in3(p-hip,pr,pu,pf);float o=9.;
  for(int i=0;i<2;i++){
    vec3 a=top[i],d=knee[i]-a;float v=cone(p,a,a+d*.62,.098,.083);
    if(part.x==11)v=cut(v,dot(a+d*.38-p,normalize(d)),.01);
    o=join(o,v,.045);}
  o=join(o,join(egg(c-vec3(0,.035,.004),vec3(.152,.125,.108)),length(vec3(abs(c.x)-.068,c.y+.022,c.z+.05))-.08,.06),.05);
  return part.x==11?cut(o,.125-c.y,.01):o;}
float shape(vec3 p){
  int k=part.x,i=part.y;
  if(k==0||k==1)return leg(p,i);
  if(k==2)return foot(p,i);
  if(k==3||k==4)return arm(p,i);
  if(k==5)return hand(p,i);
  if(k==6)return face(in3(p-skull,hr,hu,hf)/1.13)*1.13; // the neck's net melts the two together
  if(k==7)return head(p);
  if(k==8)return hairs(in3(p-skull,hr,hu,hf)/1.13)*1.13;
  if(k<11)return shirts(p);
  return pants(p);}
// Along two bones, a to b to c, rounded at the joint. s goes from 0 to 1. C: the place on the bone, T: along it, X: toward pole.
void bones(vec3 a,vec3 b,vec3 c,vec3 pole,float s,float w,out vec3 C,out vec3 T,out vec3 X){
  vec3 A=normalize(b-a),B=normalize(c-b);float l=length(b-a),d=s*(l+length(c-b)),u=clamp((d-l+w)/(2.*w),0.,1.);
  C=d<l-w?a+A*d:d>l+w?b+B*(d-l):mix(mix(b-A*w,b,u),mix(b,b+B*w,u),u);
  T=normalize(mix(A,B,u));X=normalize(pole-T*dot(pole,T));}
// far: how far out to look. from: where to start looking.
void bone(float s,out vec3 C,out vec3 T,out vec3 X,out float far,out float from){
  int k=part.x,i=part.y,j=part.z;from=.03;
  if(k==0){vec3 a=top[i],n=ankle[i];bones(a,knee[i],n+normalize(n-knee[i])*.012,cap[i],s,.05,C,T,X);far=mix(.12,.065,smoothstep(.3,.6,s));from=mix(.07,.035,s);}
  else if(k==1){C=ankle[i]+up[i]*mix(-.036,-.05,s)+toe[i]*mix(-.03,.085,s);T=toe[i];X=up[i];far=.062;from=.03;}
  else if(k==2){float u=float(j),l=j==0?.044:.04-.0045*u;vec3 A=vec3(-.03+u*.0152,-.056,.102-u*u*.0016),B=A+l*vec3(.02,sin(tuck[i]),cos(tuck[i]));
    A=mix(A,B,s);C=ankle[i]+side[i]*A.x+up[i]*A.y+toe[i]*A.z;T=normalize(toe[i]*cos(tuck[i])+up[i]*sin(tuck[i]));X=side[i];far=j==0?.02:.0145;from=.005;}
  else if(k==3){bones(sh[i],el[i],wr[i],bow[i],s,.04,C,T,X);far=.06;from=.036;}
  else if(k==4){C=wr[i]+fin[i]*mix(-.004,.078,s);T=fin[i];X=thumb[i];far=.055;from=.016;}
  else if(k==5){
    float c=grip[i].x,t=grip[i].y,w=grip[i].z,u=float(j)-1.5,l=j==0?.043:j==1?.048:j==2?.045:.036,e=j<4?bends[i][j]:0.,a=e*(.9+.03*float(j)),b=a+e*1.1;
    vec3 A=vec3(-u*.0178,.083,0),B=A+l*vec3(-u*w*.5,cos(a),sin(a)),D=B+l*.82*vec3(-u*w*.4,cos(b),sin(b)),x=vec3(1,0,0);far=.0145;from=.009;
    if(j==4){A=vec3(.02,.016,.006);B=A+.046*normalize(vec3(.35+.75*t,1.,.35+.4*c));D=B+.034*normalize(vec3(.05+.55*t,1.,.3+.7*c));x=vec3(0,0,1);far=.022;}
    bones(A,B,D,x,s,.008,C,T,X);
    C=wr[i]+thumb[i]*C.x+fin[i]*C.y+palm[i]*C.z;T=thumb[i]*T.x+fin[i]*T.y+palm[i]*T.z;X=thumb[i]*X.x+fin[i]*X.y+palm[i]*X.z;}
  else if(k==6){C=skull;T=hu;X=hf;far=.19;from=.04;}
  else if(k==7){vec3 a=neck-cu*.04,b=skull-hu*.07-hf*.02;C=mix(a,b,s);T=normalize(b-a);X=normalize(hf-T*dot(hf,T));far=.075;}
  else if(k==8){C=skull+hu*.1+hf*.005;T=hu;X=hf;far=.24;from=.04;}
  else if(k==9){vec3 a=hip+pu*.035,b=a+pu*.1,c=ribs-cu*.02,d=ribs+cu*.1;float r=1.-s;
    C=r*r*r*a+3.*r*r*s*b+3.*r*s*s*c+s*s*s*d;T=normalize(r*r*(b-a)+2.*r*s*(c-b)+s*s*(d-c));X=normalize(mix(pr,cr,s));X=normalize(X-T*dot(X,T));far=.21;from=.1;}
  else if(k==10){T=normalize(el[i]-sh[i]);C=sh[i]+T*(.15*s);X=normalize(bow[i]-T*dot(bow[i],T));far=.1;from=.058;}
  else if(k==11){C=hip+pu*mix(-.03,.06,s);T=pu;X=pr;far=.2;from=.12;}
  else{vec3 a=top[i],b=mix(a,knee[i],.5);C=mix(a,b,s);T=normalize(b-a);X=normalize(cap[i]-T*dot(cap[i],T));far=.13;from=.085;}}
void main(){
  int k=part.x;
  if(part.z==9){P=skull+hr*q.x+hu*q.y+hf*q.z;N=hr*m.x+hu*m.y+hf*m.z;} // the head keeps its shape, so it is worked out once
  else if(k<13){
    vec3 C,T,X;float far,t;bone(q.y,C,T,X,far,t);
    vec3 d=cos(q.x)*X+sin(q.x)*cross(T,X);
    float hem=k==10||k==12?max(q.z,0.):k==9?max(-q.z,0.):0.;
    float z=q.z;
    if(k==8){float x=.1*dot(d,hr);z+=(.1*cos(x*26.)-1.2*x-.07)*(1.-abs(z)/1.571)*smoothstep(0.,.3,dot(d,hf));} // a row along the edge of the fringe
    if(hem==0.&&z!=0.)d=d*cos(z)+T*sin(z);
    if(k==9)C+=pu*.012*cos(dot(d,pr)*1.4)*(1.-q.y)*(1.-q.y);
    for(int n=0;n<(k==6||k==8?24:7);n++){float f=shape(C+d*t);t=clamp(t-f,0.,far);if(abs(f)<.0002)break;}
    P=C+d*t;N=vec3(0);
    for(int n=0;n<4;n++){vec3 e=(n==0?vec3(1,-1,-1):n==1?vec3(-1,-1,1):n==2?vec3(-1,1,-1):vec3(1))*.0012;N+=e*shape(P+e);}
    N=normalize(N);
    if(hem>0.){if(k!=9&&t>(k==10?.072:.11))P=C+d*t*.6;vec3 o=T*sign(q.z);N=normalize(mix(N,o,min(1.,hem*2.)));P+=-d*t*.35*max(0.,hem-.4)+o*.004*min(1.,hem*2.5);} // the edge of a sleeve, a leg or the shirt
  }else if(k==13){vec2 z=q.xy*(.35+.65*abs(q.xy))*2.1;P=vec3(mat.x+z.x,-.024*(1.-night.y),mat.y+z.y);N=vec3(0,1,0);}
  else if(k==14){
    vec2 v=clamp(q.xy,-1.,1.),e=max(abs(v)-.8,0.)*5.,o=e;float m=max(abs(q.x),abs(q.y));
    if(min(e.x,e.y)>0.)e*=max(e.x,e.y)/length(e);
    vec2 z=sign(v)*(min(abs(v)/.8,1.)*(mat.zw-.05)+e*.05);
    P=vec3(mat.x+z.x,m>1.3?-.024:0.,mat.y+z.y);N=m>1.1?normalize(vec3(sign(v)*o*step(.99,max(o.x,o.y)),0).xzy):vec3(0,1,0);
  }else if(k==15){
    vec3 n=part.z==0?vec3(1,0,0):part.z==1?vec3(-1,0,0):part.z==2?vec3(0,0,1):part.z==3?vec3(0,0,-1):vec3(0,1,0),x=n.yzx,y=n.zxy;
    N=tilt(n,wallT[part.y]);P=wallC[part.y]+tilt((n+x*q.x+y*q.y)*wallS[part.y],wallT[part.y]);
  }else if(k==17){ // a rod: the middle of its end, the edge of that, then its side
    vec3 A=q.y<.5?rodA.xyz:rodB.xyz,T=normalize(rodB.xyz-rodA.xyz),X=normalize(cross(T,abs(T.y)<.9?vec3(0,1,0):vec3(1,0,0)));
    vec3 d=cos(q.x)*X+sin(q.x)*cross(T,X);float r=rodA.w,e=rodB.w*r,o=q.y<.5?-1.:1.,l=length(rodB.xyz-rodA.xyz);
    float a=clamp(q.z,0.,1.)*1.5708;
    if(q.z<0.){P=A+d*(r-e)*(1.+q.z);N=T*o;}
    else{P=A-T*o*min(e*(1.-cos(a)),l*.5)+d*(r-e+e*sin(a));N=normalize(d*sin(a)+T*o*cos(a)+d*.0001);}
  }else if(k==18){ // a rolled towel, with flat ends
    int i=part.y;vec3 T=normalize(rollB[i].xyz-rollA[i].xyz),X=normalize(cross(T,abs(T.y)>.9?vec3(1,0,0):vec3(0,1,0))),d=cos(q.x)*X+sin(q.x)*cross(T,X);
    P=mix(rollA[i].xyz,rollB[i].xyz,q.y)+d*rollA[i].w*cos(q.z)+T*sin(q.z)*.006;N=normalize(mix(d,T*sign(q.z),smoothstep(.05,.4,abs(q.z))));
  }else{ // the arrow: three round strokes
    vec3 A=arrow[0].xyz,B=arrow[1].xyz,w=normalize(B-A),v=normalize(cross(w,ray));float r=arrow[0].w;
    if(part.z>0){A=B;B+=-w*r*4.2+v*r*3.6*(part.z==1?1.:-1.);}
    vec3 T=normalize(B-A),X=normalize(cross(T,ray));N=(cos(q.x)*X+sin(q.x)*cross(T,X))*cos(q.z)+T*sin(q.z);P=mix(A,B,q.y)+N*r;}
  vec3 v=P-eye;float w=dot(v,ray);
  gl_Position=vec4(dot(v,sr)*zoom/wide,dot(v,su)*zoom,w*2.-15.,w);
  // Soft shadows and the dark of corners, from a rough body of a few capsules.
  light=vec2(1);
  if(k!=16&&dot(N,v)<.25*w&&abs(gl_Position.x)<1.2*w&&abs(gl_Position.y)<1.2*w){ // only where it can be seen
    float s=k<13?.05:k>17?.04:.015,f=1.;
    if(dot(N,sun)>-.4)for(int i=0;i<11;i++){float h=rough(P+N*.012+sun*s);light.x=min(light.x,.5+.5*h/(.14*s));if(light.x<0.)break;s+=clamp(h,.025,.3);if(s>1.4)break;}
    light.x=max(light.x,0.);light.x*=light.x*(3.-2.*light.x);
    float o=0.;for(int i=0;i<3;i++){float h=.012+.05*float(i);vec3 a=P+N*h;o+=max(0.,h-min(k<15?room(a).x:9.,rough(a)))*f;f*=.7;}
    light.y=clamp(1.-3.*o,0.,1.);}}`;
const PAINT = `${NAMES}
in vec3 P,N;in vec2 light;out vec4 O;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
// The spots a mirror ball throws, seen from it in direction d.
float spots(vec3 d){
  float row=floor(asin(clamp(d.y,-1.,1.))/.17),n=max(5.,floor(36.*cos((row+.5)*.17))),lon=(atan(d.z,d.x)+beat.y)/6.2832*n;
  vec2 q=vec2(fract(lon)-.5,asin(clamp(d.y,-1.,1.))/.17-row-.5);
  return smoothstep(.3,.12,length(q))*step(.55,hash(vec2(mod(floor(lon),n),row)));}
// The dance floor: tiles that slowly trade colors, all about equally bright, so the floor never flashes.
vec4 tiles(vec3 p){
  vec2 q=(p.xz-mat.xy)/.4+.5,i=floor(q),e=abs(fract(q)-.5);
  float k=hash(i)*4.+beat.x*.5+i.x*.5,f=smoothstep(.55,1.,fract(k)),w=.012+length(fwidth(q))*.7;
  vec3 c=mix(floorC[int(mod(floor(k),4.))].rgb,floorC[int(mod(floor(k)+1.,4.))].rgb,f);
  float in2=smoothstep(.5,.5-w,max(e.x,e.y)+.03);
  vec2 far=abs(p.xz-mat.xy);
  return vec4(mix(vec3(.012,.008,.03),c*(.75-.5*dot(fract(q)-.5,fract(q)-.5)),in2),1.-step(1.4,max(far.x,far.y)));}
void main(){
  int k=part.x;vec3 rd=normalize(P-eye),n=normalize(N),bg=lin(back),c;
  float lit=dot(n,sun),shade=light.x,open=light.y;
  if(k<13){
    bool bare=k<8;
    vec3 a=lin(bare?skin:k==8?hair:k<11?shirt:shorts);
    float wrap=bare?.42:.28,shine=bare?.1:k==8?.22:0.,g=0.;
    if(k==6||k==7){ // eyes, brows, smile and cheeks
      vec3 q=in3(P-skull,hr,hu,hf)/1.13;
      if(q.z>0.){
        float x=abs(q.x),e=max(abs(length(vec2(x-.034,q.y-.018))-.0155)-.0021,q.y-.0165);
        e=min(e,length(vec2(max(abs(x-.035)-.0125,0.),q.y-.043+7.*(x-.032)*(x-.032)))-.0027);
        e=min(e,max(abs(length(vec2(q.x,q.y+.03))-.03)-.0019,q.y+.0545));
        a=mix(a,a*vec3(1.05,.72,.66),.55*smoothstep(.022,0.,length(vec2(x-.05,q.y+.02))));
        float w=clamp(length(fwidth(q.xy))*.7,.0002,.002);
        a=mix(a,lin(hair)*1.2,smoothstep(w,-w,e-.0002));}
      float e=hairline(q),w=clamp(fwidth(e),.0002,.003);a=mix(a,lin(hair),smoothstep(w,-w,e));} // the hair's edge, finer than its net
    if(k!=8)for(int i=0;i<4;i++)if(feelA[i].w>0.)g=max(g,smoothstep(1.25,.25,capsule(P,feelA[i].xyz,feelB[i].xyz,0.)/feelA[i].w));
    if(!bare)g=smoothstep(.2,.8,g); // a clear edge on the clothes
    float key=clamp((lit+wrap)/(1.+wrap),0.,1.)*mix(.2,1.,shade),sky=.5+.5*n.y,rim=pow(1.-max(dot(n,-rd),0.),3.);
    a=mix(a,lin(hot),g*glow*.92);
    c=a*(vec3(.95,.9,.85)*key+vec3(.7,.72,.84)*mix(.38,.6,sky)*mix(.35,1.,open)+warm*max(dot(n,normalize(sr*.9+su*.1+ray*.2)),0.)*open)+lin(hot)*g*glow*.14;
    if(bare)c+=a*vec3(.12,.035,.018)*(1.-key)*open;
    c+=rim*.16*mix(a,vec3(.75,.82,1),.55)*open*(.4+.6*sky)+shine*pow(max(dot(n,normalize(sun-rd)),0.),28.)*shade*.7;
  }else if(k==13)c=bg*mix(vec3(.55,.6,.86),vec3(1),mix(.8,1.,shade)*mix(.62,1.,open));
  else if(k==14)c=lin(matC)*mix(vec3(.3,.34,.62),vec3(1),mix(.52,1.,shade)*mix(.55,1.,open))*(n.y>.6?1.:.78);
  else if(k==15)c=lin(wall)*mix(vec3(.45,.5,.8),vec3(1),mix(.6,1.,shade)*mix(.7,1.,open))*mix(.8,1.,clamp(lit,0.,1.));
  else if(k==17){
    vec3 a=lin(rodC);float key=clamp((lit+.3)/1.3,0.,1.)*mix(.25,1.,shade);
    c=a*(vec3(.95,.9,.85)*key+vec3(.7,.72,.84)*mix(.4,.65,.5+.5*n.y)*mix(.4,1.,open))+.25*pow(max(dot(n,normalize(sun-rd)),0.),24.)*shade;
  }else if(k>17){
    vec3 a=lin(towel);
    if(k==18){vec3 A=rollA[part.y].xyz,T=normalize(rollB[part.y].xyz-A),X=normalize(cross(T,abs(T.y)>.9?vec3(1,0,0):vec3(0,1,0))),p=P-A;p-=T*dot(p,T);
      float r=length(p)/rollA[part.y].w,e=abs(fract(r*3.6-atan(dot(p,cross(T,X)),dot(p,X))/6.2832)-.5);
      if(abs(dot(n,T))>.8)a*=mix(.62,1.,smoothstep(.05,.2,e));}
    c=a*(vec3(.95,.9,.85)*clamp((lit+.35)/1.35,0.,1.)*mix(.35,1.,shade)+vec3(.66,.7,.86)*mix(.4,.62,.5+.5*n.y)*mix(.4,1.,open));
  }else c=lin(hot);
  float seen=1.;
  if(night.x>0.){
    vec3 a=c;c*=dim;
    if(k<13){
      float edge=pow(1.-max(dot(n,-rd),0.),2.5);a=pow(a,vec3(.9));
      for(int i=0;i<4;i++)c+=a*lampC[i]*(max(dot(n,lampD[i])+.25,0.)/1.25*mix(.45,1.,open)+edge*.5*max(dot(n,lampD[i])+.5,0.));
      vec3 d=normalize(P-ball);c+=a*night.y*.9*spots(d)*max(dot(n,-d),0.);
    }else if(k==13&&night.y>0.){
      vec4 t=tiles(P);c=t.rgb*mix(.3,1.,shade)*mix(.45,1.,open)*.5+t.rgb*spots(normalize(P-ball))*.7;seen=t.a;
    }else if(k==13){seen=.9*smoothstep(1.5,.2,length((P.xz-mat.xy)*vec2(1,1.4)));c=vec3(.012,.017,.062)*mix(.35,1.,shade)*mix(.5,1.,open);}
    seen*=night.w>0.?clamp((gl_FragCoord.y-night.z)/night.w,0.,1.):1.;
  }
  O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*seen,seen);}`;

// The nets. round: points round the bone. along: rows from one end to the other. ends: rows over each rounded end, or a hem.
const span = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
// along can also be a list of places: more of them round a knee or an elbow.
const tube = (round, along, start = 0, end = start) => {
  const cap = (n, d) =>
    (n === "hem" ? [0.02, 0.4, 1] : span(n, (x) => (x * Math.PI) / 2).slice(1)).map((t) => [d > 0 ? 1 : 0, t * d]);
  return [
    span(round, (x) => x * 2 * Math.PI),
    [...cap(start, -1).reverse(), ...(along.map ? along : span(along, (x) => x)).map((x) => [x, 0]), ...cap(end, 1)],
  ];
};
const sheet = (n, lines = span(n, (x) => x * 2 - 1)) => [lines, lines.map((y) => [y, 0])];
const edge = [0.8, 0.84, 0.88, 0.92, 0.96, 1, 1.2, 1.5]; // the mat's round corners and its side
const joint = (x) => [
  ...span(16, (t) => t * (x - 0.07)),
  ...span(22, (t) => x - 0.065 + t * 0.13),
  ...span(18, (t) => x + 0.07 + t * (0.93 - x)),
];
const PIECES = [
  // [net, piece, how many of it, fingers, toes or faces on each]
  [tube(32, joint(0.505)), 0, 2],
  [tube(24, 12, 6), 1, 2],
  [tube(10, 4, 4), 2, 2, 5],
  [tube(26, joint(0.533)), 3, 2],
  [tube(26, 12, 5), 4, 2],
  [tube(12, 12, 4), 5, 2, 5],
  [tube(96, 0, 34), 6],
  [tube(32, 12, 0), 7],
  [tube(112, 0, 40), 8],
  [tube(76, 42, "hem", 16), 9],
  [tube(36, 18, 8, "hem"), 10, 2],
  [tube(56, 12, 14), 11],
  [tube(40, 16, 0, "hem"), 12, 2],
  [sheet(0, [...edge.map((x) => -x).reverse(), ...span(48, (x) => x * 1.6 - 0.8).slice(1, -1), ...edge]), 14],
  [sheet(64), 13],
  [sheet(20), 15, 6, 5],
];
const ROLL = [tube(40, 1, 10), 18];
const ROD = [
  [
    span(28, (x) => x * 2 * Math.PI),
    [
      ...[-1, 0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((z) => [0, z]),
      ...[1, 0.83, 0.67, 0.5, 0.33, 0.17, 0, -1].map((z) => [1, z]),
    ],
  ],
  17,
];
const STROKE = [tube(20, 1, 6), 16, 1, 3];

// One drawing surface for the whole app. It lies over the slide on screen; the others hold a copy of what it drew for them.
const stage = document.createElement("canvas");
stage.className = "live";
let gl, // unset: not started. null: this device can't draw it. false: the phone took the chip away for a moment
  spots,
  shown = false, // the page itself comes first
  finest = 3; // dots per point; a device that can't keep up gets fewer
requestAnimationFrame(() => setTimeout(() => (shown = true)));
const slower = (ms) => {
  if (finest > 1.5) finest -= finest > 2 ? 1 : 0.5;
  else if (ms > 150) paintFigure.slow = true;
};
const start = () => {
  gl = stage.getContext("webgl2", { antialias: true });
  if (!gl) return;
  const pr = gl.createProgram();
  [
    [gl.VERTEX_SHADER, NET],
    [gl.FRAGMENT_SHADER, PAINT],
  ].forEach(([type, text]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, text);
    gl.compileShader(s);
    gl.attachShader(pr, s);
  });
  gl.transformFeedbackVaryings(pr, ["P", "N"], gl.INTERLEAVED_ATTRIBS); // lets it hand back the places it worked out
  gl.linkProgram(pr);
  spots = { program: pr, nets: new Map(), later: gl.getExtension("KHR_parallel_shader_compile") };
};
stage.addEventListener("webglcontextlost", (e) => {
  e.preventDefault(); // asks for it back
  gl = false;
});
stage.addEventListener("webglcontextrestored", () => (gl = undefined));
// True once it can draw. Preparing takes a moment, so the page shows first.
const canDraw = () => {
  if (!shown) return false;
  if (gl === undefined) start();
  if (!gl) return false;
  if (spots.ready) return true;
  if (spots.later && !gl.getProgramParameter(spots.program, spots.later.COMPLETION_STATUS_KHR)) return false;
  if (!gl.getProgramParameter(spots.program, gl.LINK_STATUS)) {
    console.warn(
      gl.getProgramInfoLog(spots.program),
      ...gl.getAttachedShaders(spots.program).map((s) => gl.getShaderInfoLog(s)),
    );
    gl = null;
    return false;
  }
  gl.useProgram(spots.program);
  gl.enable(gl.DEPTH_TEST);
  const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  for (const k in LOOK) set({ mat: "matC" }[k] || k, rgb(LOOK[k]));
  gl.clearColor(...rgb(LOOK.back), 1);
  set("warm", [0.13, 0.11, 0.1]);
  // The head and the hair, worked out once, standing at zero.
  Object.entries({ hr: [1, 0, 0], hu: [0, 1, 0], hf: [0, 0, 1], skull: [0, 0, 0] }).forEach((x) => set(...x));
  for (const p of PIECES) if (p[1] === 6 || p[1] === 8) bake(p);
  return (spots.ready = true);
};
const spot = (name) => (spots[name] ??= gl.getUniformLocation(spots.program, name));
// Hand the shader numbers: v in groups of n.
const set = (name, v, n = 3) => gl[`uniform${n}fv`](spot(name), v.flat());
// The first time a net is used, it goes to the chip.
const netOf = (net) => {
  let n = spots.nets.get(net);
  if (!n) {
    const [rows, cols] = net,
      w = cols.length,
      at = gl.createVertexArray(),
      put = (kind, data) => {
        const b = gl.createBuffer();
        gl.bindBuffer(kind, b);
        gl.bufferData(kind, data, gl.STATIC_DRAW);
        return b;
      };
    gl.bindVertexArray(at);
    put(gl.ARRAY_BUFFER, new Float32Array(rows.flatMap((a) => cols.flatMap((b) => [a, ...b]))));
    // Triangles in narrow bands, so the chip still has the points of the row before at hand and works each out only once.
    const corners = [];
    for (let from = 0; from < w - 1; from += 8)
      for (let i = 0; i < rows.length - 1; i++)
        for (let j = from; j < Math.min(from + 8, w - 1); j++) {
          const k = i * w + j;
          corners.push(k, k + 1, k + w, k + 1, k + w + 1, k + w);
        }
    put(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners));
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    spots.nets.set(net, (n = { at, count: corners.length, points: rows.length * w }));
  }
  gl.bindVertexArray(n.at);
  return n;
};
// Work out a piece that never changes shape, and keep its places and directions in place of the net.
const bake = ([net, piece]) => {
  const n = netOf(net),
    b = gl.createBuffer();
  gl.uniform3i(spot("part"), piece, 0, 0);
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, b);
  gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, n.points * 24, gl.STATIC_DRAW);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b);
  gl.enable(gl.RASTERIZER_DISCARD);
  gl.beginTransformFeedback(gl.POINTS);
  gl.drawArrays(gl.POINTS, 0, n.points);
  gl.endTransformFeedback();
  gl.disable(gl.RASTERIZER_DISCARD);
  gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
  gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null);
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  for (const i of [0, 1]) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
  }
  n.baked = true;
};
// Draw a piece, all its copies.
const lay = ([net, piece, sides = 1, each = 1]) => {
  const n = netOf(net);
  for (let i = 0; i < sides; i++)
    for (let j = 0; j < each; j++) {
      gl.uniform3i(spot("part"), piece, i, n.baked ? 9 : j);
      gl.drawElements(gl.TRIANGLES, n.count, gl.UNSIGNED_SHORT, 0);
    }
};

// Where the camera stands: far enough for the whole movement, on both sides and with both leans, to fit the picture.
const AWAY = 9;
const viewOf = (P, wide) => {
  if (P.shot?.wide === wide) return P.shot;
  const [around, above] = P.view.map((x) => x * DEG),
    back = [Math.sin(around) * Math.cos(above), Math.sin(above), Math.cos(around) * Math.cos(above)],
    r = unit(cross([0, 1, 0], back)),
    u = cross(back, r),
    lo = [9, 9],
    hi = [-9, -9],
    fit = (p, pad) =>
      [r, u].forEach((a, i) => {
        lo[i] = Math.min(lo[i], dot(p, a) - pad);
        hi[i] = Math.max(hi[i], dot(p, a) + pad);
      }),
    floor = [];
  const first = P.first || P,
    leans = first.second ? [first, secondOf(first)] : [first];
  for (const Q of leans.flatMap((Q) => (Q.feel.match(/right|left/) ? [Q, otherOf(Q)] : [Q])))
    for (const x of [0, 0.35, 0.5, 0.65, 1]) {
      const b = solve(poseAt(Q, x));
      fit(b.skull, 0.17);
      fit(P.close ? add(b.waist, b.chest.u, -0.02) : b.hip, P.close ? 0.1 : 0.14);
      for (const a of b.arms) (fit(a.sh, 0.07), fit(a.el, 0.06), P.close === 2 || fit(add(a.wr, a.f, 0.1), 0.07));
      for (const l of b.legs) {
        if (!P.close) (fit(l.knee, 0.07), fit(l.ankle, 0.08), fit(add(l.ankle, l.toe, 0.12), 0.05));
        floor.push(l.ankle, l.knee);
      }
      for (const q of [Q.push, Q.push2])
        if (q) (fit(q.slice(0, 3), 0.05), fit(add(q.slice(0, 3), unit(q.slice(3)), 0.28), 0.07));
      for (const [from, to, thick, , , far] of rodsOf(Q, b)) if (!far) (fit(from, thick + 0.02), fit(to, thick + 0.02));
      floor.push(b.hip, b.skull, ...b.arms.map((a) => a.wr));
    }
  for (const p of P.fit || []) fit(p, 0.03);
  const at = add(mul(r, (lo[0] + hi[0]) / 2), u, (lo[1] + hi[1]) / 2),
    size = Math.max((hi[1] - lo[1]) / 2, (hi[0] - lo[0]) / 2 / wide) * 1.07;
  // The mat lies under everything near the floor: long for an exercise down there, small for a standing one.
  const lie = floor.concat(P.ground || []).filter((p) => p[1] < 0.75),
    mid = (i) => (Math.min(...lie.map((p) => p[i])) + Math.max(...lie.map((p) => p[i]))) / 2,
    long = P.stand ? 0.48 : 0.95,
    turned = Math.abs(Math.sin(around)) > 0.7,
    half = (i, least) => Math.max(least, Math.max(...lie.map((p) => Math.abs(p[i] - mid(i)))) + 0.14);
  return (P.shot = {
    wide,
    at,
    size,
    back,
    r,
    u,
    mat: [mid(0), mid(2), half(0, turned ? 0.36 : long), half(2, turned ? long : 0.36)],
  });
};

// Draw pose P for a canvas. x: how far into the hold, from 0 to 1. arrow: how much of the arrow shows.
// live: show it straight away on the surface that lies over the canvas. Otherwise the canvas gets a copy.
// It answers false while it isn't ready, so the caller can try again.
const paintFigure = (canvas, P, x, arrow = 0, live = false) => {
  if (!canDraw()) return false;
  const W = Math.round(canvas.clientWidth * (P.dots || Math.min(finest, Math.max(2, devicePixelRatio || 1)))),
    H = Math.round((W / canvas.clientWidth) * canvas.clientHeight),
    to = live ? stage : canvas,
    key = [x.toFixed(4), arrow.toFixed(2), W, H].join();
  if (!W || !H) return false;
  if (live && stage.parentNode !== canvas.parentNode) canvas.after(stage);
  if (to.key === key && to.pose === P) return true; // holding still costs nothing
  const S = P.body ? P.shot : viewOf(P, W / H),
    b = P.body || solve(poseAt(P, x)),
    night = P.night; // an ending hands over a finished body and its own light
  if (stage.width !== W || stage.height !== H) [stage.width, stage.height] = [W, H];
  gl.viewport(0, 0, W, H);
  if (night) gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  if (night) {
    gl.clearColor(...LOOK.back.match(/\w\w/g).map((c) => parseInt(c, 16) / 255), 1);
    for (const k in night) set(k, night[k], { night: 4, beat: 2, floorC: 4 }[k]);
  } else set("night", [0, 0, 0, 0], 4);
  const all = (list, names) => {
    for (const k in names)
      set(
        names[k],
        list.flatMap((z) => z[k]),
        list[0][k].length,
      );
  };
  set("eye", add(S.at, S.back, AWAY));
  set("ray", mul(S.back, -1));
  set("su", S.u);
  set("sr", S.r);
  set("sun", unit(add(add(mul(S.r, -0.45), [0, 1, 0], 0.75), S.back, 0.75)));
  set("zoom", [AWAY / S.size], 1);
  set("wide", [W / H], 1);
  set("glow", [0.12 + 0.88 * ease(x)], 1);
  for (const k of ["hip", "waist", "ribs", "neck", "skull"]) set(k, b[k]);
  for (const k of ["pelvis", "chest", "head"]) for (const a of ["u", "f", "r"]) set(k[0] + a, b[k][a]);
  all(b.legs, { hip: "top", knee: "knee", ankle: "ankle", kneecap: "cap", toe: "toe", top: "up", out: "side" });
  all(b.arms, { sh: "sh", el: "el", wr: "wr", bow: "bow", f: "fin", palm: "palm", thumb: "thumb", bends: "bends" });
  set(
    "grip",
    b.arms.flatMap((a) => [a.thumbBend, a.grip[1], a.grip[2]]),
  );
  set(
    "tuck",
    b.legs.map((l) => l.tuck),
    1,
  );
  set("mat", S.mat, 4);
  const walls = P.walls || [],
    feel = [...(P.feel ? feelOf(P, b) : []), 0, 0, 0, 0].slice(0, 4).map((f) => f || [[0, 0, 0], [0, 0, 0], 0]);
  const boxes = [0, 1, 2, 3, 4, 5].map((i) => walls[i] || [0, 0, 0, 0, 0, 0]);
  set(
    "wallC",
    boxes.flatMap((w) => w.slice(0, 3)),
  );
  set(
    "wallS",
    boxes.flatMap((w) => w.slice(3, 6)),
  );
  set(
    "wallT",
    boxes.map((w) => (w[6] || 0) * DEG),
    1,
  );
  set(
    "feelA",
    feel.flatMap((f) => [...f[0], f[2]]),
    4,
  );
  set(
    "feelB",
    feel.flatMap((f) => [...f[1], 0]),
    4,
  );
  for (const [from, to, thick, color, round] of night ? [] : rodsOf(P, b)) {
    set("rodA", [...from, thick], 4);
    set("rodB", [...to, round], 4);
    set(
      "rodC",
      [1, 3, 5].map((i) => parseInt(GEAR[color].slice(i, i + 2), 16) / 255),
    );
    lay(ROD);
  }
  // towels: rolls lists [one end, other end, how thick].
  // An end can be a place that goes along with a hand or a foot: ["right.hand", thumb, fingers, palm] or ["right.foot", out, up, toes].
  const endOf = (h) => {
      if (typeof h[0] !== "string") return h;
      const j = +/left/.test(h[0]),
        l = b.legs[j],
        v = h.slice(1);
      return /hand/.test(h[0]) ? inHand(b.arms[j], v) : add(add(add(l.ankle, l.out, v[0]), l.top, v[1]), l.toe, v[2]);
    },
    rolls = (P.rolls || []).map(([p, q, r]) => [endOf(p), endOf(q), r]);
  set(
    "rollA",
    [0, 1, 2].flatMap((i) => (rolls[i] ? [...rolls[i][0], rolls[i][2]] : [0, 0, 0, 0])),
    4,
  );
  set(
    "rollB",
    [0, 1, 2].flatMap((i) => (rolls[i] ? [...rolls[i][1], 0] : [0, 0, 0, 0])),
    4,
  );
  for (const p of PIECES)
    if (night?.night[1] && p[1] === 14)
      continue; // no mat on the dance floor
    else if (p[1] !== 15) lay(p);
    else if (walls[0]) lay([p[0], 15, walls.length, 5]);
  if (rolls[0]) lay([...ROLL, rolls.length]);
  // push2: a second arrow, for two sides that push at once
  for (const push of [P.push, P.push2]) {
    if (!push || !arrow) continue;
    const from = push.slice(0, 3),
      way = unit(push.slice(3)),
      flat = add(way, S.back, -dot(way, S.back)); // it lies flat in the picture
    set("arrow", [...from, 0.028 * S.size * Math.min(1, W / H) * arrow, ...add(from, flat, 0.28 * arrow), 0], 4);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    lay(STROKE);
  }
  if (!live) {
    if (canvas.width !== W || canvas.height !== H) [canvas.width, canvas.height] = [W, H];
    canvas.getContext("2d").drawImage(stage, 0, 0);
    stage.key = "";
  } else stage.count = (stage.count || 0) + 1;
  to.key = key;
  to.pose = P;
  return true;
};

// One loop, in seconds: into the hold, stay there, out of it, rest.
const LOOP = [2.6, 2, 2.4, 0.5];
const loopAt = (sec) => {
  const [i, h, o, r] = LOOP;
  let s = sec % (i + h + o + r);
  if (s < i) return { t: s / i, arrow: Math.min(1, s * 2) };
  s -= i;
  if (s < h) return { t: 1, arrow: Math.max(0, 1 - s * 2) };
  s -= h;
  return { t: Math.max(0, 1 - s / o), arrow: 0 };
};
const enter = (sec) => loopAt(Math.min(sec, LOOP[0] + 0.5)); // the start of a loop, without the way back
