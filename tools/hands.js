// node tools/hands.js: works out how the hands stay on the body in every script, and writes ending/holds.js.
const e = require("./env.js")(false),
  { MOVES, keepOn, solve, add, mul, inHand } = e,
  FINE = 2; // worked out twice as finely as it is stored
let most = 0;
// keepOn smooths over time, which can let a quick hand dip into the body for a moment. Push it out there, easing in and out over a few pictures.
const pushOut = (poses, keep) => {
  for (let round = 0; round < 6; round++) {
    const push = poses.map((p, i) => {
      const o = solve({ ...p, keep: keep[i] }),
        skins = [e.headSkin(o), e.trunk(o), ...o.legs.flatMap((l) => [e.legSkin(l), e.legCloth(l)])];
      return o.arms.map((a) => {
        let deep = 0.002,
          out = [0, 0, 0];
        for (const [p, r] of [
          [a.wr, 0.024],
          [inHand(a, [0, 0.05, 0]), 0.014],
          [inHand(a, [0, 0.09, 0.01]), 0.012],
        ])
          for (const f of skins) {
            const d = r - f(p);
            if (d <= deep) continue;
            deep = d;
            const g = [0, 1, 2].map(
              (i) => f(p.map((x, k) => x + (k === i) * 0.002)) - f(p.map((x, k) => x - (k === i) * 0.002)),
            );
            out = mul(g, d / Math.hypot(...g));
          }
        return out;
      });
    });
    const long = (v) => Math.hypot(...v);
    keep.forEach((q, i) =>
      q.forEach((a, j) => {
        let best = [0, 0, 0];
        for (let n = -6; n <= 6; n++) {
          const v = push[i + n]?.[j];
          if (!v) continue;
          const w = mul(v, 0.5 + 0.5 * Math.cos((n / 7) * Math.PI));
          if (long(w) > long(best)) best = w;
        }
        a.move = add(a.move, best);
      }),
    );
  }
  return keep;
};
const text = MOVES.names.map((name) => {
  const s = MOVES.start(name),
    n = Math.ceil(s.end * MOVES.KEEPS) + 1,
    poses = Array.from({ length: n * FINE }, (_, i) => MOVES.raw(name, i / FINE / MOVES.KEEPS)),
    keep = pushOut(poses, keepOn(poses)).filter((_, i) => i % FINE === 0),
    out = new Uint8Array(n * 22);
  keep.forEach((q, i) =>
    q.forEach((a, j) =>
      [...a.move, ...a.turn, ...a.bends].forEach((v, c) => {
        const x = Math.round(v * MOVES.SCALE[c]);
        most = Math.max(most, Math.abs(x));
        out[(j * 11 + c) * n + i] = Math.max(-127, Math.min(127, x)) & 255;
      }),
    ),
  );
  return `  ${name}: "${Buffer.from(out).toString("base64")}",\n`;
});
require("fs").writeFileSync(
  __dirname + "/../ending/holds.js",
  `// Made by tools/hands.js. See moves.js.\nconst HOLDS = {\n${text.join("")}};\n`,
);
console.log("largest number", most, "of 127");
