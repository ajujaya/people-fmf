/* sw.js — membuat aplikasi terbuka seketika dan bisa dipasang. Data dari server TIDAK pernah disimpan di sini. */
const CACHE = 'fmf-1.0.0', ASET = ["./","./index.html","./css/app.css?v=1.0.0","./font/jakarta.woff2","./manifest.json","./ikon/ikon-192.png","./js/config.js?v=1.0.0","./js/ikon.js?v=1.0.0","./js/inti.js?v=1.0.0","./js/ui.js?v=1.0.0","./js/app.js?v=1.0.0","./js/hal-beranda.js?v=1.0.0","./js/hal-absen.js?v=1.0.0","./js/hal-pengajuan.js?v=1.0.0","./js/hal-karyawan.js?v=1.0.0","./js/hal-rekap.js?v=1.0.0","./js/hal-pengaturan.js?v=1.0.0","./js/hal-akun.js?v=1.0.0","./js/mulai.js?v=1.0.0","./js/xlsx.js?v=1.0.0"];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASET.map((u) => c.add(new Request(u, { cache: 'reload' }))))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('fmf-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate' || u.pathname.endsWith('/js/config.js')) {   // halaman & alamat server: jaringan dulu (maks 2,5 dtk), simpanan bila offline
    e.respondWith(new Promise((ok) => { let s = false; const simpan = () => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : undefined)), t = setTimeout(() => simpan().then((r) => { if (r && !s) { s = true; ok(r); } }), 2500); fetch(e.request).then((r) => { clearTimeout(t); if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } if (!s) { s = true; ok(r); } }, () => { clearTimeout(t); simpan().then((r) => { if (!s) { s = true; ok(r || Response.error()); } }); }); })); return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then((j) => { if (j.ok) { const c = j.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return j; })));
});
