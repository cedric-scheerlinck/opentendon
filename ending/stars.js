// The streak in the sky: every day adds a star, at the end of an ending. The first 7 make the Big Dipper, the next 23 someone stretching,
// and the 70 after that the Milky Way. What is finished stays there. Any after that are spread over the whole sky.
//
//   drawStars(canvas, [before, after, the streak], seconds, [width, height, scale])   draws that moment
//   starTime(stars)                                                                   how long it takes
//
// Lengths are in points on a screen 393 wide, y down, as in sky.js.
const LANDS = 3, // when the new star is in its place
  MILESTONES = [7, 30, 100],
  reached = ([from, to]) => MILESTONES.find((m) => from < m && to >= m),
  starTime = (stars) => (reached(stars) ? 7.4 : 4.2);
const drawStars = (() => {
  const DIPPER = [[52, 128], [96, 104], [124, 114], [152, 128], [156, 166], [204, 176], [214, 134]], // prettier-ignore
    // Standing with the feet apart and bending to the side, one arm over the head
    MAN = [
      [256, 592], [274, 588], [288, 522], [300, 456], // one leg, from the toes
      [374, 592], [356, 588], [340, 522], [326, 456], // the other
      [308, 414], [292, 376], [266, 346], // the back
      [252, 364], [288, 334], // the shoulders
      [250, 328], [230, 330], [218, 314], [225, 295], [245, 293], [257, 309], // the head
      [272, 276], [212, 262], // the arm over it
      [250, 420], [290, 440], // and the one on the hip
    ], // prettier-ignore
    LINES = [
      [7, "0-1-2-3-4-5-6-3", DIPPER],
      [30, "0-1-2-3-8-7-6-5-4 3-7 8-9-10-13-14-15-16-17-18-13 10-12-19-20 10-11-21-22", MAN],
    ].map(([n, text, list]) => [
      n,
      text.split(" ").flatMap((run) => run.split("-").flatMap((a, i, all) => (i ? [[list[all[i - 1]], list[a]]] : []))),
    ]);
  const some = (n) => (((Math.sin(n * 91.7) * 43758.5) % 1) + 1) % 1; // the same number each time, 0 to 1
  // Where star i goes, and how big it is.
  const placeOf = (i, w, h) => {
    if (i < 7) return [...DIPPER[i], 3.2];
    if (i < 30) return [...MAN[i - 7], 2.7];
    if (i < 100) {
      const u = (((i - 30) * 0.618) % 1) * 1.06 - 0.03,
        off = (some(i) + some(i + 200) - 1) * 62;
      return [w - u * w + off * 0.62, 78 + u * 330 + off * 0.78, 1 + some(i + 400) * 0.9];
    }
    return [some(i) * w, 30 + some(i + 0.5) * h * 0.72, 0.8 + some(i + 300) * 0.7];
  };
  // Every glow is a stretched copy of one small picture for each color, which is quick to draw.
  const glows = {},
    glowOf = (color) => {
      if (glows[color]) return glows[color];
      const el = Object.assign(document.createElement("canvas"), { width: 128, height: 128 }),
        c = el.getContext("2d"),
        g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (let i = 0; i <= 8; i++) g.addColorStop(i / 8, `rgb(${color} / ${(1 - i / 8) ** 3})`);
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
      return (glows[color] = el);
    };
  const glow = (c, x, y, r, color, strength) => {
    c.globalAlpha = Math.min(1, strength);
    c.drawImage(glowOf(color), x - r, y - r, 2 * r, 2 * r);
    c.globalAlpha = 1;
  };
  const COOL = "214 224 255",
    WARM = "240 186 84"; // the gold of the star on the start card
  const dot = (c, [x, y, r], strength, color = COOL) => {
    if (r > 1.6) glow(c, x, y, r * 5, color, 0.4 * strength);
    c.fillStyle = `rgb(${color} / ${strength})`;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  };
  const shape = new Path2D(STAR.path);
  const between = (a, z, t) => ease((t - a) / (z - a));
  return (canvas, stars, t, [w, h, scale]) => {
    const [from, to, n] = stars,
      c = canvas.getContext("2d"),
      big = reached(stars),
      come = between(0.1, 1, t),
      x0 = (w - 393) / 2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    // The Milky Way's light
    if (to >= 100) {
      const on = big === 100 ? between(LANDS + 0.2, LANDS + 2, t) : come;
      for (let i = 0; i <= 14; i++)
        glow(
          c,
          w - (i / 14) * w,
          78 + (i / 14) * 330,
          74 + 22 * some(i + 50),
          i % 3 ? "120 140 255" : "190 130 230",
          0.2 * on,
        );
    }
    c.translate(x0, 0);
    // The lines, drawn one after the other the first time
    c.lineCap = "round";
    c.lineWidth = 1.5;
    for (const [m, list] of LINES) {
      if (to < m) continue;
      const first = from < m,
        far = first ? between(LANDS + 0.2, LANDS + 2, t) * list.length : list.length;
      c.strokeStyle = `rgb(${COOL} / ${first ? 0.75 : 0.45 * come})`;
      c.beginPath();
      list.forEach(([a, b], i) => {
        const u = Math.min(1, far - i);
        if (u <= 0) return;
        c.moveTo(...a);
        c.lineTo(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u);
      });
      c.stroke();
    }
    c.translate(-x0, 0);
    const at = (i) => {
      const p = placeOf(i, w, h);
      return i < 30 ? [p[0] + x0, p[1], p[2]] : p;
    };
    for (let i = 0; i < to - 1; i++) {
      const twinkle = 0.85 + 0.15 * Math.sin(t * (1.5 + some(i + 9)) + i * 2);
      dot(c, at(i), (i < from ? come : between(1, 1.6, t)) * twinkle);
    }
    // Shooting stars for a hundred
    if (big === 100)
      for (const [when, x, y] of [
        [4.6, 60, 60],
        [5.1, 210, 40],
        [5.5, 20, 190],
      ]) {
        // prettier-ignore
        const u = (t - when) / 0.8;
        if (u <= 0 || u >= 1) continue;
        const X = x + x0 + 190 * u,
          Y = y + 80 * u,
          g = c.createLinearGradient(X, Y, X - 76, Y - 32);
        g.addColorStop(0, `rgb(255 255 255 / ${Math.sin(u * Math.PI)})`);
        g.addColorStop(1, "rgb(255 255 255 / 0)");
        c.strokeStyle = g;
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(X, Y);
        c.lineTo(X - 76, Y - 32);
        c.stroke();
      }
    // Today's: the badge with its number, which shrinks into a star on the way to its place
    const [x, y, r] = at(to - 1),
      grown = between(0.5, 0.9, t) * (1 + 0.12 * Math.sin(Math.min(1, Math.max(0, (t - 0.5) / 0.7)) * Math.PI)),
      fly = between(2, LANDS, t),
      X = w / 2 + (x - w / 2) * fly,
      Y = 300 + (y - 300) * fly - Math.sin(fly * Math.PI) * 40,
      size = (150 * grown * (1 - fly) + r * 4 * fly) / 100;
    if (fly < 1 && grown > 0) {
      glow(c, X, Y, size * 110, WARM, 0.35);
      c.save();
      c.translate(X, Y);
      c.rotate(fly * 2.5);
      c.scale(size, size);
      c.translate(-50, -54);
      c.fillStyle = `rgb(${WARM})`;
      c.fill(shape);
      const text = String(n);
      c.globalAlpha = 1 - between(0, 0.35, fly);
      c.fillStyle = "#131a3a";
      c.font = `600 ${STAR.size[Math.min(4, text.length) - 1]}px Outfit, system-ui, sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.fillText(text, 50, STAR.at[1] + 0.355 * parseFloat(c.font.split(" ")[1]));
      c.restore();
    }
    if (fly === 1) {
      const pop = Math.exp(-(t - LANDS) * 2.2);
      glow(c, x, y, 16 + 34 * pop, WARM, 0.5 + 0.4 * pop);
      dot(c, [x, y, r + 1 + 1.5 * pop], 1, "255 232 205");
    }
  };
})();
// The ending's own sound, made longer, with a soft bell as the new star lands.
const withBell = async (tune, at, secs) => {
  if (!at) return tune;
  const x = new Float32Array(Math.ceil(secs * RATE)),
    from = Math.round(at * RATE);
  x.set(tune);
  chimeWave("Kalimba", RATE).forEach((v, i) => from + i < x.length && (x[from + i] += v * 0.7));
  return x;
};
