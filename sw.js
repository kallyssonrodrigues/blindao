// Service worker: guarda o app no celular para abrir sem internet.
const VERSAO = "blindao-v2";
const ARQUIVOS = ["./", "./index.html", "./app.js", "./data.js", "./store-firebase.js", "./manifest.webmanifest",
  "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png"];
const FB = ["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"]
  .map(f => `https://www.gstatic.com/firebasejs/11.0.2/${f}`);

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSAO);
    await c.addAll(ARQUIVOS);
    await Promise.all(FB.map(u => c.add(new Request(u, { mode: "cors" })).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSAO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const local = url.origin === self.location.origin;
  const fb = url.hostname === "www.gstatic.com" && url.pathname.startsWith("/firebasejs/");
  if (!local && !fb) return; // login e banco de dados vão direto para o Firebase
  e.respondWith((async () => {
    const c = await caches.open(VERSAO);
    const hit = await c.match(req, { ignoreSearch: local });
    const rede = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => null);
    if (hit) { if (local) e.waitUntil(rede); return hit; }   // abre na hora e atualiza em segundo plano
    const r = await rede;
    return r || (req.mode === "navigate" ? c.match("./index.html") : Response.error());
  })());
});
