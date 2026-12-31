// Which exercises a routine holds. Everyone gets a mix that lets each tendon rest, and that covers the body over a few days.

// How long these take in a row, in seconds, with the time to get into each one.
const lengthOf = (list) =>
  list.reduce(
    (sum, s, i) => sum + (i ? moveSecs(list[i - 1], s) : MOVE.up) + s.plan.reduce((n, p) => n + p.secs, 0),
    0,
  );
// Take the best one that still fits, again and again: a tendon that isn't in the mix yet and didn't work yesterday, then the tendon rested longest, then the exercise done
// longest ago, mixing hard ones (with an easier version) and mild ones, then the area with the fewest so far. They play in the usual order.
// At the gym the few home ones with gymToo take turns with the gym ones, but most of the routine stays on gym equipment.
// It uses two stations (like the cables), three from 15 minutes, four in 30.
// all: the ones that may be picked. done: the day each exercise was last finished.
const mixOf = (all, minutes, done) => {
  if (!minutes) return all;
  const last = (tendon) => Math.max(...EXERCISES.filter((x) => x.tendon === tendon).map((x) => done[x.id] || 0)),
    gym = all.filter((x) => x.gym);
  let mix = [];
  const stations = (list) => new Set(list.map((x) => x.gym).filter(Boolean)).size,
    join = (...more) => all.filter((x) => mix.includes(x) || more.includes(x)),
    fit = (list) => lengthOf(list) <= minutes * 60 && stations(list) <= 2 + minutes / 15,
    tired = (s) => mix.filter((x) => x.tendon === s.tendon).length + (last(s.tendon) === dayNow() - 1 ? 1 : 0),
    // With this many tendons a routine ends early rather than repeat one or take one from yesterday. A few body parts have too few for that.
    plenty = new Set(all.map((x) => x.tendon)).size > 15,
    // Whether a home one leaves the gym ones ahead: they are already, or one more rested gym one still fits. The one done longest ago of all may also make it even, or be the only one in 5 minutes.
    leads = (s) => {
      const ahead = 2 * mix.filter((x) => x.gym).length - mix.length;
      return (
        ahead > 1 ||
        (ahead === (minutes > 5 ? 1 : 0) &&
          (!all.some((x) => (done[x.id] || 0) < (done[s.id] || 0)) ||
            gym.some((x) => !mix.includes(x) && x.tendon !== s.tendon && !tired(x) && fit(join(s, x)))))
      );
    };
  for (;;) {
    const score = (s) => [
        tired(s),
        gym.length && !s.gym && !leads(s) ? 1 : 0,
        last(s.tendon),
        (done[s.id] || 0) + 3 * mix.filter((x) => !x.easier === !s.easier).length + (s.easier ? 0 : 1),
        mix.filter((x) => x.area.some((a) => s.area.includes(a))).length,
      ],
      fits = all
        .filter((s) => !mix.includes(s) && fit(join(s)) && !(plenty && mix.length && tired(s)))
        .map((s) => [score(s), s])
        .sort(([a], [b]) => a.map((x, i) => x - b[i]).find((x) => x) || 0);
    if (!fits.length) return mix;
    mix = join(fits[0][1]);
  }
};
