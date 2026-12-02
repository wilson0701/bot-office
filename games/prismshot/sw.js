// Serves this game's images and music from base64 packs (pack*.json), because the site is updated through a text-only tool.
const IDX = {"icon.png": 0, "music/arena.ogg": 0, "music/menu.ogg": 0, "music/range.ogg": 0};
const TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", ogg: "audio/ogg" };
const base = new URL("./", location.href).pathname;
const packs = {};
const getPack = (i) => packs[i] || (packs[i] = fetch(base + "pack" + i + ".json").then((r) => r.json()));
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || !u.pathname.startsWith(base)) return;
  const rel = decodeURIComponent(u.pathname.slice(base.length));
  if (!(rel in IDX)) return;
  const ext = rel.split(".").pop().toLowerCase();
  e.respondWith(getPack(IDX[rel]).then((pk) => {
    const bin = atob(pk[rel]); const buf = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    return new Response(buf, { headers: { "Content-Type": TYPES[ext] || "application/octet-stream", "Content-Length": String(buf.length) } });
  }).catch(() => fetch(e.request)));
});
