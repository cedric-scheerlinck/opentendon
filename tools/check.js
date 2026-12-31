// node tools/check.js [script...]: the worst moments of each script, as value@second. Watch for hands inside the body, feet that slide and joints that bend too far.
const e = require("./env.js")(),
  { sub, dot, unit, add, mul, mix, inHand } = e,
  H = (v) => Math.hypot(...v),
  angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 57.3;
for (const name of process.argv[2] ? process.argv.slice(2) : e.MOVES.names) {
  const worst = {},
    end = e.MOVES.start(name).end;
  let was, was2;
  for (let t = 0; t <= end; t += 1 / 60) {
    const note = (k, v) => (worst[k] ??= []).push([v, t]),
      o = e.MOVES.at(name, t),
      J = { hip: o.hip, neck: o.neck, skull: o.skull },
      still = o.feet?.map((f) => f.still) || [];
    o.legs.forEach((l, j) => {
      const s = "RL"[j];
      Object.assign(J, { [s + "knee"]: l.knee, [s + "ankle"]: l.ankle });
      if (still[j] && was?.still[j]) note(s + " foot slides, mm", H(sub(l.ankle, was.J[s + "ankle"])) * 1000);
      note(s + " ankle under the floor, mm", (0.0735 - l.ankle[1]) * 1000);
      note(s + " knee bend", angle(sub(l.knee, l.hip), sub(l.ankle, l.knee)));
      note(s + " foot toward shin", -angle(sub(l.knee, l.ankle), l.toe));
    });
    o.arms.forEach((a, j) => {
      const s = "RL"[j],
        sd = j ? -1 : 1;
      Object.assign(J, { [s + "elbow"]: a.el, [s + "wrist"]: a.wr });
      note(s + " elbow bend", angle(sub(a.el, a.sh), sub(a.wr, a.el)));
      note(s + " wrist bend", angle(sub(a.wr, a.el), a.f));
      const skins = {
        head: e.headSkin(o),
        trunk: e.trunk(o),
        "right leg": e.legSkin(o.legs[0]),
        "left leg": e.legSkin(o.legs[1]),
        "right shorts": e.legCloth(o.legs[0]),
        "left shorts": e.legCloth(o.legs[1]),
        "other arm": e.armSkin(o.arms[1 - j]),
      };
      for (const k in skins)
        for (const [p, r, w] of [
          [a.wr, 0.024, "hand"],
          [inHand(a, [0, 0.05, 0]), 0.014, "hand"],
          [inHand(a, [0, 0.09, 0.01]), 0.012, "hand"],
          [mix(a.el, a.wr, 0.6), 0.029, "forearm"],
          [mix(a.el, a.wr, 0.25), 0.036, "forearm"],
          [a.el, 0.036, "elbow"],
        ])
          note(`${s} ${w} in ${k}, mm`, (r - skins[k](p)) * 1000);
      const U = unit(sub(a.el, a.sh)),
        F = unit(sub(a.wr, a.el)),
        back = unit(add(mul(o.chest.r, sd * (0.5 + 0.5 * Math.max(0, -dot(U, o.chest.u)))), o.chest.f, -1));
      note(s + " elbow bends backwards, %", dot(add(F, U, -dot(F, U)), back) * 100);
    });
    if (was2)
      for (const k in J)
        note("jerk of " + k + ", m/s2", H(J[k].map((x, q) => x - 2 * was.J[k][q] + was2.J[k][q])) * 3600);
    was2 = was;
    was = { J, still };
  }
  console.log("\n" + name, end, "s");
  for (const k in worst) {
    const top = [];
    for (const [v, t] of worst[k].sort((a, b) => b[0] - a[0]))
      if (top.length < 5 && top.every((q) => Math.abs(q[1] - t) > 0.3)) top.push([v, t]);
    if (/ mm$/.test(k) && top[0][0] < 3) continue;
    console.log(" ", k.padEnd(32), top.map(([v, t]) => v.toFixed(0) + "@" + t.toFixed(2)).join("  "));
  }
}
