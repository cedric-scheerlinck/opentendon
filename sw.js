// Lets the app open offline: the newest files when there is a connection, the saved copy when there isn't.
// no-cache asks the server whether each file has changed. Otherwise the browser may keep an old one for ten minutes and mix it with new ones.
const FILES = [
  "./",
  "app/style.css",
  "app/exercises.js",
  "app/figure.js",
  "app/chimes.js",
  "app/mix.js",
  "app/streak.js",
  "app/app.js",
  "ending/ending.js",
  "ending/stars.js",
  "ending/ending.css",
  "ending/sky.js",
  "ending/moves.js",
  "ending/holds.js",
  "ending/tune.js",
  "manifest.webmanifest",
  "images/icon.png",
  "images/icon-android.png",
  "images/qr.svg",
  "font/outfit.woff2",
];
oninstall = (e) => {
  skipWaiting();
  e.waitUntil(caches.open("opentendon").then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "no-cache" })))));
};
onactivate = (e) => e.waitUntil(clients.claim());
onfetch = (e) => {
  if (e.request.method !== "GET") return;
  const name = e.request.url.split("?")[0]; // one saved copy of each file, whatever its v=
  if (!name.startsWith(registration.scope)) return; // only what is in this app's own folder
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => {
        const copy = r.clone();
        if (r.ok) e.waitUntil(caches.open("opentendon").then((c) => c.put(name, copy)));
        return r;
      })
      .catch(() => caches.open("opentendon").then((c) => c.match(name))),
  );
};
