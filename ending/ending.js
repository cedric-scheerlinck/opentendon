// The endings: a treat after the last hold that gets better the longer you trained.
//
//   const name = endingFor(minutes)            which one, or null
//   const e = ending(name, { ... })            get it ready, a while before it is needed
//   await e.play()                             runs it over the whole screen; it settles when it is over or stopped
//   e.stop()                                   a quick fade out
//
// It needs figure.js, stretches.js, streak.js, stars.js, sky.js, holds.js, moves.js and tune.js.
const ENDINGS = {
  // least: minutes really trained. secs: how long it runs. night: when it gets dark. day: when it gets light again.
  // say: words under him, and when they come, if any. away: when the camera pulls back to show all of him, and when it returns. part: only so far.
  five: { least: 4.5, secs: 9.6, night: [0.1, 1.2], day: [8.4, 9.6] },
  ten: { least: 6.5, secs: 9.6, night: [0.1, 1.1], day: [8.5, 9.6] },
  fifteen: { least: 11.5, secs: 18, night: [0.1, 1.1], day: [16.8, 18], away: [9, 11, 15, 16.5], part: 0.45 },
  twenty: {
    least: 16,
    secs: 15.3,
    night: [0.1, 1.1],
    day: [14.1, 15.3],
    say: ["You saw nothing.", 11.7],
    away: [0.9, 2.1, 10.8, 11.8],
  },
  thirty: { least: 25, secs: 33.4, night: [0.1, 1], day: [32.2, 33.4], say: ["DOPAMINE", 3], disco: 1 }, // the dance starts at DANCE seconds
};
// How he stands and looks up at the sky.
const WATCHING = {
  alt: "Drawn figure tipping the head back to look up",
  stand: 1,
  close: 2,
  view: [24, 6],
  feel: "throat",
  push: [0.34, 1.52, 0, 0.1, 1, 0],
  from: { ...stand },
  to: { chestUp: [-0.06, 1, 0], headUp: [-0.85, 1, 0], headFront: [1, 0.85, 0] },
};
// A routine is often a little shorter than the time that was picked, so least is set between one time and the next. 45 minutes has the ending of 30.
// Anyone who reaches the end after a minute or more gets the small one.
const endingFor = (minutes) =>
  minutes < 1 ? null : (Object.keys(ENDINGS).findLast((k) => minutes >= ENDINGS[k].least) ?? "five");

// box: the element that it covers, #app. first: a wave to lay over the beginning, like the last chime.
// dark: called once, when nothing behind it shows any more: the time to change what it will fade back to.
// stars: the new stars of the streak, which it ends on: [before, after, the number], or null.
// play(url): plays a sound file and gives the audio element, or null when the sound is off. still: no movement at all.
const ending = (
  name,
  { box, play = () => null, still = false, first, stars, dark = () => {}, hasSound = true, heard: hearOn = false, onHear = () => {} },
) => {
  const E = { ...ENDINGS[name] },
    CODA = E.day[0], // when the stars begin: the ending used to fade out here
    pose = WATCHING,
    DANCE = 1,
    CLOSE = 470, // up close: how big he is, and how far above the bottom edge the middle of his picture is
    LOW = 215,
    shade = Object.assign(document.createElement("meta"), { name: "theme-color", content: "#080c20" }),
    disco = !!E.disco,
    between = (a, z, t) => ease((t - a) / (z - a)),
    layer = document.createElement("div");
  layer.className = "ending";
  layer.innerHTML = `<canvas class="sky"></canvas><canvas class="stars"></canvas><canvas class="him"></canvas><i class="glow"></i><p class="say" aria-live="polite"></p><button class="hear" type="button" aria-label="Ending music" aria-pressed="${hearOn}" ${still || !hasSound ? "hidden" : ""}><svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5Z"/><path class="on" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5M21 9.5l-5 5"/></svg><span class="lbl">${hearOn ? "Sound on" : "Sound off"}</span></button>`;
  const [backdrop, above, him, halo, say, hearBtn] = layer.children;
  if (stars) {
    E.secs += starTime(stars);
    E.day = E.day.map((t) => t + starTime(stars));
  }
  if (disco) say.append(...[...E.say[0]].map((c) => Object.assign(document.createElement("i"), { textContent: c })));
  else say.textContent = E.say?.[0] ?? "";
  say.classList.toggle("big", disco);
  let W,
    H,
    s,
    sky,
    near,
    far,
    over = false,
    hidden = false,
    started,
    done,
    frame,
    sharp = 2, // dots to a point
    slowest = 1,
    times = [];

  const shotAt = ({ around, above, at, size }) => {
    const a = around * DEG,
      e = above * DEG,
      back = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)],
      r = unit(cross([0, 1, 0], back));
    return { at, size, back, r, u: cross(back, r), mat: disco ? [0, 0, 1, 1] : [0, 0, 0.48, 0.36] };
  };
  // Nothing behind it shows. Once only.
  const covered = () => {
    if (!hidden) dark();
    hidden = true;
  };
  // What the phone shows around the page goes dark and light with it.
  const night = (on) => {
    if (on === shade.isConnected) return;
    document.documentElement.classList.toggle("night", on);
    if (on) document.head.prepend(shade);
    else shade.remove();
  };
  // Measure the screen and set the stage: up close he stands at the bottom, with the sky above him.
  const setUp = () => {
    const b = layer.getBoundingClientRect();
    W = b.width;
    H = b.height;
    s = Math.min(W / 393, H / 720);
    const S = viewOf(pose, 1),
      close = CLOSE * s; // points to a metre
    near = {
      around: pose.view[0],
      above: pose.view[1],
      at: add(S.at, S.u, (H / 2 - LOW * s) / close),
      size: H / 2 / close,
    };
    const tall = Math.min((disco ? 200 : 190) * s, H * 0.29); // points to a metre, from further away
    far = { around: disco ? 80 : 20, above: disco ? 13 : 7, at: [0, (H * 0.29) / tall, 0], size: H / 2 / tall };
    backdrop.width = Math.round(W * sharp * 0.75); // the sky is soft, so it gets fewer
    backdrop.height = Math.round(H * sharp * 0.75);
    above.width = Math.round(W * sharp);
    above.height = Math.round(H * sharp);
    // On a taller screen the bursts come down a little, toward him.
    sky ??= skyOf(
      backdrop,
      SHOWS[name].map(([t, x, y, ...z]) => [t, x, y + (disco ? 0 : Math.max(0, H / s - 720) * 0.35), ...z]),
      [W / s, H / s, W / 2 / s],
    );
  };

  const COLORS = [
      [1, 0.16, 0.5],
      [0.1, 0.75, 1],
      [1, 0.62, 0.08],
      [0.55, 0.25, 1],
    ], // the disco's lamps and floor
    lerp = (a, b, t) => ({
      around: a.around + (b.around - a.around) * t,
      above: a.above + (b.above - a.above) * t,
      at: mix(a.at, b.at, t),
      size: a.size * (b.size / a.size) ** t,
    });
  // Draw one moment. Everything depends on the time alone.
  const draw = (t) => {
    const c = stars ? t - CODA : -1, // seconds into the stars
      gone = between(0, 0.5, c),
      back = disco
        ? c < 0.6 && between(0.5, 2.3, t)
        : E.away
          ? (E.part || 1) * between(E.away[0], E.away[1], t) * (1 - between(E.away[2], E.away[3], t))
          : 0,
      on = disco ? between(0.4, 2, t) * (1 - between(0, 1, c)) : 0,
      shot = shotAt(lerp(near, far, back)),
      body = c > (disco ? 0.6 : 0) ? MOVES.at("five", Math.min(6, c + 1)) : MOVES.at(name, disco ? t - DANCE : t), // he looks up at them
      ball = [W / 2 / s, (disco ? 98 : 0) - (1 - between(0.6, 2.6, t) + between(0, 1, c)) * 150, 36, t * 0.7];
    if (!over) {
      layer.style.opacity = between(...E.night, t) * (1 - between(...E.day, t));
      night(t > E.night[0] && t < E.day[0]);
    }
    if (t >= E.night[1] && !still) covered();
    // Lamps on him: the brightest bursts, from where they are in the sky, or the disco's.
    const lampD = [],
      lampC = [],
      metre = H / 2 / shot.size,
      head = sub(body.skull, shot.at),
      hx = W / 2 + dot(head, shot.r) * metre,
      hy = H / 2 - dot(head, shot.u) * metre,
      beat = (t - DANCE) * 2,
      // As he takes off he starts to glow, brightest at the top of the flight. It swells and dies down slowly, so it never flashes.
      shine = disco ? between(52.4, 55.6, beat) ** 1.6 * Math.exp(-Math.max(0, beat - 55.8) * 0.8) : 0,
      heart = sub(mix(body.hip, body.neck, 0.6), shot.at),
      gx = W / 2 + dot(heart, shot.r) * metre,
      gy = H / 2 - dot(heart, shot.u) * metre,
      wide = 1 + 0.5 * between(55.8, 58, beat); // let go as he lands
    sky.draw(t, on, ball, [gx / s, gy / s, 300 * wide, shine > 0.004 ? shine * 0.85 : 0]);
    if (disco) {
      halo.hidden = !shine; // blending costs, also when nothing shows
      halo.style.opacity = shine;
      halo.style.transform = `translate(${gx}px, ${gy}px) scale(${wide * s})`;
    }
    if (c > 0) drawStars(above, stars, c, [W / s, H / s, sharp * s]);
    const lit = sky.lights(t);
    if (disco)
      for (let i = 0; i < 3; i++) {
        const a = [-0.95, 0.95, 0.15][i] + 0.35 * Math.sin(t * 0.9 + i * 2);
        lampD.push(unit(add(add(mul(shot.r, a), shot.u, [0.35, 0.25, 0.9][i]), shot.back, [0.25, 0.3, -0.5][i])));
        lampC.push(mul(COLORS[i], [0.8, 0.45, 0.6][i] * on));
      }
    for (const [x, y, , strength, c] of disco ? lit.slice(0, 1) : lit.slice(0, 4)) {
      const dx = x * s - hx,
        dy = hy - y * s,
        away = Math.hypot(dx, dy) / s;
      lampD.push(unit(add(add(mul(shot.r, dx), shot.u, dy), shot.back, 70 * s)));
      lampC.push(
        mul(
          c.map((v) => v ** 2.2),
          (1.5 * strength) / (1 + (away / 260) ** 2),
        ),
      );
    }
    while (lampD.length < 4) (lampD.push([0, 1, 0]), lampC.push([0, 0, 0]));
    him.key = "";
    paintFigure(
      him,
      {
        dots: sharp,
        shot,
        body,
        night: {
          night: [1, on, -9, 1],
          dim: mix(mix([0.1, 0.125, 0.33], [0.3, 0.22, 0.38], on), [1.45, 1.25, 0.95], shine),
          lampD,
          lampC,
          ball: [1.5, 3.2, 0.6],
          beat: [disco ? (t - DANCE) * 2 : 0, t * 0.7],
          floorC: COLORS.map((c) => [...c.map((v) => v ** 1.6), 0]),
        },
      },
      t,
      0,
      true,
    );
    // paintFigure draws on its own surface, laid over his.
    stage.style.opacity =
      between(E.night[1] - 0.3, E.night[1] + 0.3, t) *
      (1 - between(E.day[0] - 0.5, E.day[0], t)) *
      (disco && c > 0 ? Math.abs(1 - 2 * between(0, 1.2, c)) : 1);
    // The words
    if (disco) {
      const b = beat;
      say.classList.toggle("gold", b > 55.8);
      [...say.children].forEach((el, i) => {
        const u = b - 4 - i, // one letter a beat
          grown = 1 + 2 ** (-7 * u) * Math.sin((u * 5 - 0.35) * 2.1) * -1,
          hop = b < 55.5 ? Math.max(0, Math.sin((b - i * 0.25) * Math.PI)) ** 2 * 7 : 0,
          big = 1 + 0.12 * between(55.7, 56.1, b);
        el.style.opacity = u > 0 ? 1 : 0;
        el.style.transform = `translateY(${-hop}px) scale(${u > 0 ? Math.max(0, grown) * big : 0})`;
      });
    } else if (E.say) say.style.opacity = between(E.say[1], E.say[1] + 0.35, t) * (1 - gone);
    if (disco) say.style.opacity = 1 - gone;
  };

  const finish = () => {
    if (done) {
      covered();
      cancelAnimationFrame(frame);
      layer.remove();
      stage.style.opacity = "";
      sky.end();
      URL.revokeObjectURL(sound);
      night(false);
      done();
      done = null;
    }
  };
  const STILL = { five: 4.75, ten: 5.9, fifteen: 12.4, twenty: 10, thirty: 31.2 }; // one good moment of each
  let sound = null, // the file, once it is made
    ready = null;
  const prepare = () =>
    (ready ??= (async () => {
      MOVES.at(name, 0);
      if (still) return;
      const x = await withBell(
        await tuneOf(name, SHOWS[name], ENDINGS[name].secs, RATE),
        stars && CODA + LANDS,
        E.secs,
      );
      // The first sound rings on while the ending's own comes in under it. One file for both, as a phone may not let a second one start without a tap.
      first?.forEach(
        (v, i) => (x[i] = Math.max(-1, Math.min(1, x[i] * ease(Math.min(1, Math.max(0, i / RATE - 0.2))) + v))),
      );
      sound = wav(x);
    })());
  return {
    prepare,
    draw,
    setUp: () => (box.append(layer), setUp()),
    secs: E.secs,
    get playing() {
      return !!done;
    },
    async play() {
      await prepare();
      box.append(layer);
      layer.style.opacity = 0;
      setUp();
      if (!sky) return layer.remove();
      const end = new Promise((r) => (done = r));
      if (still) {
        draw(stars ? E.day[0] - 0.6 : STILL[name]);
        say.style.opacity = 1;
        layer.style.opacity = 1;
        layer.animate({ opacity: [0, 1] }, 600).onfinish = covered;
        started = setTimeout(this.stop, 7000);
        return end;
      }
      let last = 0,
        t = 0,
        heard = 0, // where the sound was at the last picture
        skipped = false,
        again = false,
        musicOn = hearOn;
      hearBtn.onclick = async () => {
        musicOn = !musicOn;
        hearBtn.setAttribute("aria-pressed", musicOn);
        hearBtn.querySelector(".lbl").textContent = musicOn ? "Sound on" : "Sound off";
        onHear(musicOn);
        if (!musicOn) {
          layer.audio?.pause();
          return;
        }
        const a = layer.audio || (sound ? (layer.audio = await play(sound, t)) : null);
        if (!a || !musicOn || over) return;
        if (Math.abs(a.currentTime - t) > 0.25) a.currentTime = t;
        heard = 0;
        skipped = true;
        a.play().catch(() => {});
      };
      layer.audio = musicOn ? await play(sound) : null;
      const tick = (now) => {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        t += dt;
        // The picture never waits for the sound: a phone can say that it plays while nothing moves.
        // Once the sound does move, small gaps close gently. If it started late, it skips to where the picture is.
        const a = layer.audio;
        if (musicOn && a && !a.paused && !over) {
          const at = a.currentTime,
            gap = at - t;
          if (at > heard) {
            if (gap < -0.25 && !skipped) ((skipped = true), (a.currentTime = t));
            else t += gap > 0.25 ? gap : gap * 0.05;
          } else if (!heard && t > 1.2 && !again) {
            again = true; // stuck at the start: one more try
            a.load();
            a.play().catch(() => {});
          }
          heard = a.currentTime;
        }
        if (t >= E.secs || layer.clientWidth !== Math.round(W)) return this.stop(); // it was made for this screen, so turning the phone ends it
        // A phone that can't even make 27 pictures a second gets fewer dots, as long as that helps. One that saves power is held at 30, and keeps them all.
        // This comes before the drawing, as a new size empties the picture.
        times.push(dt);
        if (times.length === 30) {
          const mean = times.reduce((a, b) => a + b) / 30;
          if (mean > 0.037 && sharp > 1.1 && mean < slowest * 0.9) {
            slowest = mean;
            sharp = Math.max(1, sharp - 0.4);
            setUp();
          }
          times = [];
        }
        draw(t);
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      layer.audio = audio;
      return end;
    },
    stop() {
      if (!done || over) return;
      over = true;
      clearTimeout(started);
      const a = layer.audio,
        quiet = a && setInterval(() => (a.volume = Math.max(0, a.volume - 0.12)), 40); // an iPhone ignores this, and just stops
      const fade = (to, duration, next) => {
        layer.animate({ opacity: [layer.style.opacity, to] }, { duration, fill: "forwards" }).onfinish = next;
        layer.style.opacity = to;
      };
      const out = () => {
        covered();
        night(false);
        fade(0, 420, () => {
          if (a) {
            clearInterval(quiet);
            a.pause();
            a.volume = 1;
          }
          finish();
        });
      };
      hidden ? out() : fade(1, 160, out); // what is behind it changes only once it is dark
    },
  };
};
