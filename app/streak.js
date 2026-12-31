// The streak: on how many days someone has trained without missing two in a row, as tendons need rest. It is kept in this browser only.
// A day runs from four in the morning to the next. Any training in it gives its one star. One day without keeps the streak and adds nothing, a second one puts it back to 0.
const DAY = {
  secs: 4.5 * 60, // a routine this long counts, nine tenths of five minutes
  short: 60, // so does a whole one that is shorter, from this long
  pause: 2 * 36e5, // after a longer pause it is a new routine
  starts: 4, // the hour. Before it, it still belongs to the evening before
  lasts: 2, // how many days after a star there are for the next one
};
// n: the number in the star. star: when the last star came. until: when the last day for the next one ends, by the clock where it came.
// stars: all of them ever, which a missed day doesn't take away. shown: how many of them have been in an ending.
let streak = { n: 0, star: 0, until: 0, stars: 0, shown: 0 },
  run = null; // this routine: when it began, when its timer last ran, for how many seconds, and whether it has given its star
try {
  const saved = JSON.parse(localStorage["opentendon-streak"]);
  for (const k in streak) if (Number.isSafeInteger(saved[k]) && saved[k] >= 0) streak[k] = saved[k]; // anything else would break the star
} catch {}
const keepStreak = () => keep("streak", JSON.stringify(streak));
const dayOf = (time) => Math.floor((time - new Date(time).getTimezoneOffset() * 6e4 - DAY.starts * 36e5) / 864e5);
// How many days the last star is ago: 0 when today is done.
const daysAgo = (time = Date.now()) => {
  const now = Date.now();
  if (streak.star > now) Object.assign(streak, { star: now, until: 0 }); // the clock was ahead and has been put right
  return dayOf(time) - dayOf(streak.star);
};
// The streak lasts through those days after its last star. After a flight, that is the later one of there and here.
const goesOn = (time = Date.now()) => daysAgo(time) <= DAY.lasts || time < streak.until;
const lastDayEnds = (time) => {
  const d = new Date(time);
  return d.setHours(24 * (DAY.lasts + (d.getHours() < DAY.starts ? 0 : 1)) + DAY.starts, 0, 0, 0);
};
// The streak with this routine in it. It counts for the day it began in, or if that one is done, for the day it is now.
const withToday = () => {
  const now = Date.now(),
    began = run?.began ?? now,
    star = daysAgo(began) > 0 ? began : now;
  if (run?.starred || daysAgo(star) < 1) return streak;
  return { ...streak, n: goesOn(star) ? streak.n + 1 : 1, star, until: lastDayEnds(star), stars: streak.stars + 1 };
};
// The timer ran for so many seconds. end: that was the end of the routine.
const stretched = (secs, end) => {
  const now = Date.now();
  if (!run || now - run.last > DAY.pause) run = { began: now, secs: 0, starred: false };
  run.last = now;
  run.secs += secs;
  if (run.secs < DAY.secs && !(end && run.secs >= DAY.short)) return;
  streak = withToday();
  run.starred = true;
};
// The star with the number in it: gold when today is done, grey until then.
// path: in a box of 100. at: the middle of the number. size: of its letters, for one to four digits.
const STAR = {
  path: "M44.5 10.8Q50.0 3.0 55.5 10.8L65.3 24.8Q68.2 28.9 73.1 30.4L89.4 35.4Q98.5 38.2 92.8 45.8L82.5 59.5Q79.5 63.6 79.6 68.6L79.8 85.8Q80.0 95.3 71.0 92.2L54.8 86.6Q50.0 85.0 45.2 86.6L29.0 92.2Q20.0 95.3 20.2 85.8L20.4 68.6Q20.5 63.6 17.5 59.5L7.2 45.8Q1.5 38.2 10.6 35.4L26.9 30.4Q31.8 28.9 34.7 24.8Z",
  at: [50, 54],
  size: [46, 42, 33, 26],
};
const drawStar = () => {
  const n = goesOn() ? streak.n : 0,
    el = $("streak");
  el.classList.toggle("done", n > 0 && daysAgo() < 1);
  el.setAttribute("aria-label", `Streak: ${n} day${n === 1 ? "" : "s"}`);
  el.innerHTML = `<path d="${STAR.path}"/><text x="${STAR.at[0]}" y="${STAR.at[1]}" font-size="${STAR.size[Math.min(4, String(n).length) - 1]}" dy=".355em">${n}</text>`;
};
