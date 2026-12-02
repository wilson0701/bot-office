// Serves this game's images and music from base64 packs (pack*.json), because the site is updated through a text-only tool.
const IDX = {"art/decal-banana.png": 0, "art/decal-coconut.png": 0, "art/decal-pineapple.png": 0, "art/decal-plum.png": 0, "art/decal-prickly.png": 0, "art/decal-twin1.png": 1, "art/decal-twin2.png": 1, "art/face-banana.jpg": 1, "art/face-coconut.jpg": 1, "art/face-meilin.jpg": 1, "art/face-pineapple.jpg": 1, "art/face-plum.jpg": 1, "art/face-prickly.jpg": 1, "art/face-twins.jpg": 1, "art/scare-banana.jpg": 1, "art/scare-coconut.jpg": 1, "art/scare-pineapple.jpg": 1, "art/scare-plum.jpg": 1, "art/scare-prickly.jpg": 1, "art/scare-twins.jpg": 1, "art/skin-apron.jpg": 1, "art/skin-cherry.jpg": 1, "art/skin-prickly.jpg": 1, "art/title.jpg": 2, "icon.png": 2, "music/boss.ogg": 2, "music/ch-cold.ogg": 2, "music/ch-gate.ogg": 2, "music/ch-halls.ogg": 3, "music/ch-line.ogg": 3, "music/ch-orchard.ogg": 3, "music/ch-vats.ogg": 4, "music/chase.ogg": 4, "music/credits.ogg": 4, "music/end-drain.ogg": 4, "music/end-sweet.ogg": 5, "music/menu.ogg": 5};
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
