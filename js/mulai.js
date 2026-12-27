/* mulai.js — titik mulai: tampilkan dari simpanan dulu, periksa server di latar */
'use strict';
Bahasa.mulai(function () {
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.TANPA_SW) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').then(function (r) { setInterval(function () { r.update().catch(function () { }); }, 36e5); }, function () { }); });
  window.addEventListener('hashchange', function () { App.buka(); });
  if (!Sesi.mulai()) { App.layarMasuk(); return; }
  var b = Sesi.bootLama();
  if (b && !b.me.wajib_ganti) { Sesi.boot = b; Data.pulihkan(); App.lanjut(); Sesi.segarkanBoot(); }
  else { $('#app').innerHTML = '<div class="gerbang"><img src="./ikon/ikon-192.png" width="88" height="88" alt="" style="border-radius:22px"></div>'; API.panggil('auth.boot').then(function (x) { Sesi.terapkan(x); if (x.me.wajib_ganti) { App.layarMasuk(); App.gantiPassword(true); } else App.lanjut(); }, function (e) { if (e.code !== 'SESI_HABIS') App.layarMasuk(e.message); }); }
  /* cek ringan hanya saat layar dilihat: 60 dtk saat aktif, 3 menit saat diam */
  var gerak = Date.now(), cek = Date.now(); ['pointerdown', 'keydown'].forEach(function (x) { document.addEventListener(x, function () { gerak = Date.now(); }, { passive: true }); });
  var periksa = function () { if (document.hidden || !Sesi.boot || Sesi.boot.me.wajib_ganti) return; var t = Date.now(); if (t - cek < (t - gerak < 120000 ? 60000 : 180000)) return; cek = t; var c = App.ctx; Q('auth.boot', {}, { ttl: 0 }).then(function () { }, function () { }); if (c && c.req) c.req.forEach(function (x) { if (!/detail|orang|akses|log|atur/.test(x[0])) Q(x[0], x[1], { ttl: 20000 }); }); };
  setInterval(periksa, 15000); document.addEventListener('visibilitychange', function () { if (!document.hidden) { periksa(); Kotak.kirim(); App.susulan(); } });
});
