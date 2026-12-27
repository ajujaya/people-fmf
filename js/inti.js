/* inti.js — jaringan, cache data, sesi, antrean absen, dan utilitas. Pola gas-scale-turbo2. */
'use strict';
var CFG = window.APP_CONFIG || {}, VERSI = '1.1.0';
var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function acakId() { var u = new Uint8Array(12); crypto.getRandomValues(u); return Array.from(u, function (b) { return b.toString(36); }).join('').slice(0, 20); }
function hashData(d) { var s = JSON.stringify(d) || '', h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
var Simpan = {   // localStorage/sessionStorage bisa diblokir browser → jangan sampai aplikasi mati
  baca: function (k, sesi) { try { return JSON.parse((sesi ? sessionStorage : localStorage).getItem('fmf_' + k)); } catch (e) { return null; } },
  tulis: function (k, v, sesi) { try { (sesi ? sessionStorage : localStorage).setItem('fmf_' + k, JSON.stringify(v)); } catch (e) { } },
  hapus: function (k, sesi) { try { (sesi ? sessionStorage : localStorage).removeItem('fmf_' + k); } catch (e) { } }
};

/* ============================================================ waktu WIB (mengikuti jam server) */
var Jam = {
  geser: 0, rtt: 1e9,
  cocokkan: function (tServer, kirim, terima) { var r = terima - kirim; if (r < this.rtt * 1.5) { this.rtt = Math.min(this.rtt, r); this.geser = tServer - terima + Math.min(r, 600) / 4; } },
  ms: function () { return Date.now() + this.geser; },
  teks: function () { return new Date(this.ms() + 7 * 3600e3).toISOString().slice(0, 19).replace('T', ' '); },
  hariIni: function () { return this.teks().slice(0, 10); }
};
function utc(t) { var a = String(t).slice(0, 10).split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])); }
function geserHari(t, n) { return new Date(utc(t).getTime() + n * 864e5).toISOString().slice(0, 10); }
function selisihT(a, b) { return Math.round((utc(b) - utc(a)) / 864e5); }
function geserBulan(b, n) { var a = b.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1 + n, 1)); return d.toISOString().slice(0, 7); }
var F = {
  tgl: function (t) { if (!t) return '—'; var d = utc(t), w = Bahasa.w(), a = d.getUTCDate(), b = d.getUTCMonth(), y = d.getUTCFullYear(); return w.bln ? a + ' ' + w.bln[b] + ' ' + y : y + '年' + (b + 1) + '月' + a + '日'; },
  /** Tanpa tahun: "Sen, 5 Jan" */
  tglS: function (t) { var d = utc(t), w = Bahasa.w(); return w.bln ? w.hr[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + w.bln[d.getUTCMonth()] : (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日 ' + w.hr[d.getUTCDay()]; },
  tglH: function (t) { if (!t) return '—'; var w = Bahasa.w(), h = w.hr[utc(t).getUTCDay()]; return w.bln ? h + ', ' + F.tgl(t) : F.tgl(t) + ' ' + h; },
  tglP: function (t) { var d = utc(t), w = Bahasa.w(), h = w.hari[d.getUTCDay()]; return w.bln ? h + ', ' + d.getUTCDate() + ' ' + w.bulan[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : F.tgl(t) + ' ' + h; },
  hari3: function (i) { return Bahasa.w().hr[i]; },
  rentang: function (a, b) { return !b || a === b ? F.tgl(a) : a.slice(0, 7) === b.slice(0, 7) ? (Bahasa.w().bln ? utc(a).getUTCDate() + '–' + F.tgl(b) : F.tgl(a) + '–' + utc(b).getUTCDate() + '日') : F.tgl(a) + ' – ' + F.tgl(b); },
  bulan: function (b) { var a = b.split('-'), w = Bahasa.w(); return w.bulan ? w.bulan[+a[1] - 1] + ' ' + a[0] : a[0] + '年' + (+a[1]) + '月'; },
  jam: function (w) { return w ? String(w).slice(11, 16) : '—'; },
  rp: function (n) { return 'Rp' + Math.round(n || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  rpS: function (n) { n = Math.round(n || 0); var id = Bahasa.kode === 'id', k = function (x) { var s = String(parseFloat(x.toFixed(x < 10 ? 2 : x < 100 ? 1 : 0))); return id ? s.replace('.', ',') : s; }; return n >= 1e6 ? 'Rp' + k(n / 1e6) + (id ? 'jt' : 'M') : n >= 1e3 ? 'Rp' + k(n / 1e3) + (id ? 'rb' : 'K') : 'Rp' + n; },
  angka: function (n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
  menit: function (m) { m = Math.round(m || 0); var j = Math.floor(m / 60), w = Bahasa.w(); return !m ? '0' + w.m : (j ? j + w.j : '') + (m % 60 ? (j ? w.s : '') + (m % 60) + w.m : ''); },
  sisa: function (n) { return n < 0 ? L('Lewat ' + -n + ' hari') : n === 0 ? L('Hari ini') : Bahasa.kode === 'zh' ? '剩' + n + '天' : (Bahasa.kode === 'en' ? 'D-' : 'H-') + n; },
  mb: function (b) { return b >= 1e9 ? (b / 1073741824).toFixed(1) + ' GB' : Math.round(b / 1048576) + ' MB'; }
};

/* ============================================================ API */
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
var BACA = {}; 'auth.boot absen.hariIni absensi.harian ajukan.saya setuju.daftar karyawan.daftar karyawan.detail karyawan.mini berkas.ambil profil.saya beranda.data rekap.data rekap.rinci rekap.orang atur.data kalender.data bahasa.terjemah data.ringkas akun.daftar akses.get log.daftar'.split(' ').forEach(function (a) { BACA[a] = 1; });
var Muat = { n: 0, mulai: function () { if (++this.n === 1) $('#bilah').classList.add('on'); }, selesai: function () { if (--this.n <= 0) { this.n = 0; $('#bilah').classList.remove('on'); } } };

var API = {
  token: '', putus: false,
  /** o: { diam, sesudah:[[aksi,payload]], lengkap, idem (aman diulang walau aksi tulis) } */
  panggil: function (action, payload, o) {
    o = o || {}; var self = this, p = Object.assign({}, payload || {}); if (o.sesudah) p._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim({ action: action, token: this.token, payload: p }, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) Sesi.token(res.tokenBaru);
      if (!res.ok) { var er = res.error || {}; tanganiGalat(er, action); throw new ApiError(er.code, er.message, er.fields); }
      if (!BACA[action] && action !== 'batch' && action !== 'auth.masuk' && !o.simulasi) Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (e) { if (!o.diam) Muat.selesai(); throw e; });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null, batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batas || 45000), ulangi = BACA[req.action] || req.action === 'batch' || o.idem, t0 = Date.now();
    return fetch(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { clearTimeout(batas); try { return JSON.parse(t); } catch (e) { throw new Error('BUKAN_JSON'); } })
      .then(function (res) {
        if (self.putus) { self.putus = false; Status.gambar(); } if (res.t) Jam.cocokkan(res.t, t0, Date.now());
        if (!res.ok && res.error && res.error.code === 'SERVER_SIBUK' && coba < 3) return jeda(900 * (coba + 1) + Math.random() * 600).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (ulangi && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true; Status.gambar();
        throw new ApiError('JARINGAN', err && err.message === 'BUKAN_JSON' ? 'Server membalas tidak valid. Periksa URL di js/config.js dan akses deployment "Siapa saja".' : err && err.name === 'AbortError' ? 'Server terlalu lama merespons. Coba lagi.' : 'Tidak bisa terhubung. Periksa internet Anda.');
      });
  }
};
var bootTerakhir = 0;
function tanganiGalat(er, action) {
  if (er.code === 'SESI_HABIS' && action !== 'auth.masuk') Sesi.berakhir(er.message);
  else if (er.code === 'GANTI_PASSWORD' && Sesi.boot) App.gantiPassword(true);
  else if (er.code === 'AKSES_DITOLAK' && Date.now() - bootTerakhir > 15000) { bootTerakhir = Date.now(); Sesi.segarkanBoot(); }     // hak akses baru diubah Superadmin → menu ikut menyesuaikan
}

/* ============================================================ DATA: tampil dari cache dulu, segarkan di latar */
var Data = {
  c: {}, jalan: {}, epoch: 0, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ada: function (a, p) { return !!this.c[this.kunci(a, p)]; },
  intip: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : null; },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k];
    if (e && !o.paksa) { if (e.basi || Date.now() - e.t > (o.ttl == null ? this.SEGAR : o.ttl)) this._net(a, p, k, true); return Promise.resolve(e.d); }
    return this._net(a, p, k, false);
  },
  _net: function (a, p, k, latar) {
    var self = this; if (this.jalan[k]) return this.jalan[k]; var ep = this.epoch;
    var pr = this._antre(a, p, latar).then(function (d) {
      if (self.jalan[k] === pr) delete self.jalan[k];
      if (ep !== self.epoch) { if (latar || self.c[k]) { if (self.c[k] && !self.c[k].basi) return self.c[k].d; } }                  // ada tulisan baru saat menunggu
      var lama = self.c[k], h = hashData(d); self.c[k] = { d: d, t: Date.now(), h: h, basi: ep !== self.epoch }; self.simpanSesi();
      if (latar && lama && lama.h !== h) App.dataBerubah(a, p);
      return d;
    }, function (er) { if (self.jalan[k] === pr) delete self.jalan[k]; if (latar) return null; throw er; });
    return this.jalan[k] = pr;
  },
  _antre: function (a, p, diam) {                                          // semua baca pada tik yang sama → satu perjalanan
    var self = this; return new Promise(function (ok, no) { if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); } self.antre.push({ a: a, p: p || {}, ok: ok, no: no, diam: diam }); });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) (function (paket) {
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.no); return; }
      API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (h) {
        paket.forEach(function (j, i) { var r = h[i] || {}; if (r.tokenBaru) Sesi.token(r.tokenBaru); if (r.ok) j.ok(r.data); else { var e = r.error || {}; tanganiGalat(e, j.a); j.no(new ApiError(e.code, e.message)); } });
      }, function (er) { paket.forEach(function (j) { j.no(er); }); });
    })(q.splice(0, 10));
  },
  /** Setelah menyimpan: hasil _sesudah langsung dipakai, sisanya diambil ulang di latar dalam satu panggilan. */
  setelahTulis: function (minta, hasil) {
    this.epoch++; var self = this; Object.keys(this.c).forEach(function (k) { self.c[k].basi = true; }); this.jalan = {};
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) { var k = self.kunci(q[0], q[1]); self.c[k] = { d: r.data, t: Date.now(), h: hashData(r.data) }; if (q[0] === 'auth.boot') Sesi.terapkan(r.data); } });
    this.simpanSesi(); this._susul();
  },
  _susul: debounce(function () {
    var self = this, k = Object.keys(this.c).filter(function (x) { return self.c[x].basi && !/^(karyawan\.detail|rekap\.orang|rekap\.rinci|akses|log|data)/.test(x); }).sort(function (a, b) { return self.c[b].t - self.c[a].t; }).slice(0, 8);
    k.forEach(function (x) { var i = x.indexOf('|'); self._net(x.slice(0, i), JSON.parse(x.slice(i + 1)), x, true); });
    Object.keys(this.c).forEach(function (x) { if (self.c[x].basi && k.indexOf(x) < 0) delete self.c[x]; });
  }, 60),
  /** Ubah cache langsung (tampilan optimis) sebelum server menjawab. */
  tambal: function (a, p, fn) { var e = this.c[this.kunci(a, p)]; if (e) { e.d = JSON.parse(JSON.stringify(e.d)); fn(e.d); e.h = 0; } },
  siapkan: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.jalan[k]) self._net(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 1500 }); else setTimeout(f, 400);
  },
  simpanSesi: debounce(function () {
    if (!Sesi.uid) return; var o = {}, n = 0; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).forEach(function (k) { if (n < 25 && !/^(berkas|rekap\.rinci|akses|log)/.test(k)) { o[k] = Data.c[k]; n++; } });
    Simpan.tulis('data_' + Sesi.uid, o, true); var hi = Data.c['absen.hariIni|{}']; if (hi) Simpan.tulis('absen_' + Sesi.uid, hi);     // hanya jadwal & absen sendiri yang bertahan setelah aplikasi ditutup
  }, 800),
  pulihkan: function () { var o = Simpan.baca('data_' + Sesi.uid, true) || {}, a = Simpan.baca('absen_' + Sesi.uid); if (a && !o['absen.hariIni|{}']) o['absen.hariIni|{}'] = a; Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); },
  kosongkan: function () { this.c = {}; this.jalan = {}; this.epoch++; if (Sesi.uid) { Simpan.hapus('data_' + Sesi.uid, true); Simpan.hapus('absen_' + Sesi.uid); } },
  /** Tombol Segarkan: paksa server menghitung ulang untuk halaman ini. */
  segarkan: function (daftar) { var self = this; return Promise.all(daftar.map(function (x) { return self._antre(x[0], Object.assign({ _segar: 1 }, x[1]), false).then(function (d) { self.c[self.kunci(x[0], x[1])] = { d: d, t: Date.now(), h: hashData(d) }; }); })); }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

/* ============================================================ SESI */
var Sesi = {
  uid: '', boot: null,
  token: function (t) { API.token = t; Simpan.tulis('sesi', { t: t, u: this.uid }); },
  mulai: function () { var s = Simpan.baca('sesi'); if (!s || !s.t) return false; this.uid = s.u; API.token = s.t; return true; },
  terapkan: function (b) { this.boot = b; Simpan.tulis('boot_' + this.uid, b); },
  bootLama: function () { return Simpan.baca('boot_' + this.uid); },
  segarkanBoot: function () { return API.panggil('auth.boot', {}, { diam: true }).then(function (b) { var beda = hashData(b) !== hashData(Sesi.boot); Sesi.terapkan(b); if (beda) App.bootBerubah(); return b; }, function () { }); },
  hapus: function () { Data.kosongkan(); if (this.uid) Simpan.hapus('boot_' + this.uid); Simpan.hapus('sesi'); this.uid = ''; this.boot = null; API.token = ''; },
  berakhir: function (m) { if (!this.boot && !this.uid) return; this.hapus(); App.layarMasuk(m || 'Sesi berakhir. Silakan masuk lagi.'); }
};
function boleh(fitur, ubah) { var l = Sesi.boot && Sesi.boot.akses[fitur]; return ubah ? l === 'crud' : !!l && l !== 'tidak'; }

/* ============================================================ ANTREAN ABSEN: tersimpan di HP sampai server menjawab, jadi aman saat sinyal jelek */
var Kotak = {
  isi: [], db: null, sibuk: false, pendengar: null,
  buka: function () { var self = this; return this.db ? Promise.resolve(this.db) : new Promise(function (ok, no) { var r = indexedDB.open('fmf', 1); r.onupgradeneeded = function () { r.result.createObjectStore('absen', { keyPath: 'kiriman' }); }; r.onsuccess = function () { self.db = r.result; ok(self.db); }; r.onerror = function () { no(r.error); }; }); },
  _ops: function (mode, fn) { return this.buka().then(function (db) { return new Promise(function (ok, no) { var t = db.transaction('absen', mode), r = fn(t.objectStore('absen')); t.oncomplete = function () { ok(r && r.result); }; t.onerror = function () { no(t.error); }; }); }); },
  muat: function () { var self = this; return this._ops('readonly', function (s) { return s.getAll(); }).then(function (a) { a = (a || []).filter(function (x) { return x.uid === Sesi.uid; }); a.forEach(function (x) { if (!self.isi.some(function (y) { return y.kiriman === x.kiriman; })) self.isi.push(x); }); }, function () { }); },
  punya: function (sisi) { return this.isi.filter(function (x) { return x.uid === Sesi.uid && (!sisi || x.sisi === sisi); })[0] || null; },
  tambah: function (p) { p.uid = Sesi.uid; this.isi.push(p); var self = this; this._ops('readwrite', function (s) { s.put(p); }).catch(function () { }); this.kirim(); },
  buang: function (p) { this.isi = this.isi.filter(function (x) { return x !== p; }); this._ops('readwrite', function (s) { s.delete(p.kiriman); }).catch(function () { }); },
  lapor: function (jenis, p, x) { if (this.pendengar) this.pendengar(jenis, p, x); Status.gambar(); },
  kirim: function () {
    var self = this, p = this.punya(); if (!p || this.sibuk || !API.token) return; this.sibuk = true; this.lapor('mulai', p);
    var data = { kiriman: p.kiriman, foto: p.foto, lat: p.lat, lng: p.lng, akurasi: p.akurasi, jam_ambil: p.jam_ambil, sisi: p.sisi, ikut_driver_id: p.ikut_driver_id || '', tanpa_masuk: p.tanpa_masuk ? 1 : 0, mini: p.mini || '' };
    T('absen.kirim', data, { diam: true, idem: true, batas: 60000, sesudah: [['absen.hariIni', {}]] }).then(function (d) { self.sibuk = false; self.buang(p); self.lapor('ok', p, d); self.kirim(); }, function (e) {
      self.sibuk = false; if (/^(JARINGAN|SERVER_SIBUK|SERVER|SESI_HABIS|GANTI_PASSWORD|BELUM_SETUP)$/.test(e.code)) { self.lapor('tunda', p, e); setTimeout(function () { self.kirim(); }, 15000); } else { self.buang(p); self.lapor('gagal', p, e); }
    });
  }
};
window.addEventListener('online', function () { API.putus = false; Status.gambar(); Kotak.kirim(); });
window.addEventListener('offline', function () { Status.gambar(); });

/* pita kecil di atas halaman: offline / absen belum terkirim */
var Status = { gambar: function () {
  var el = $('#pita'); if (!el) return; var p = Kotak.punya(), off = navigator.onLine === false;
  el.hidden = !(off || API.putus || p); el.innerHTML = p ? ikon('cloud-upload') + '<span>' + (Kotak.sibuk ? 'Absen ' + p.sisi + ' sedang dikirim…' : 'Absen ' + p.sisi + ' tersimpan di HP, dikirim otomatis saat ada sinyal.') + '</span>' : ikon('wifi-off') + '<span>' + (off ? 'Tidak ada internet. Yang tampil adalah data terakhir.' : 'Server tidak terjangkau. Yang tampil adalah data terakhir.') + '</span><button data-aksi="_segarkan">Coba lagi</button>';
} };

/* ============================================================ berkas & gambar */
function muatSkrip(src) { muatSkrip.c = muatSkrip.c || {}; return muatSkrip.c[src] = muatSkrip.c[src] || new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete muatSkrip.c[src]; no(new Error('Gagal memuat modul. Periksa internet.')); }; document.head.appendChild(s); }); }
function bacaBerkas(f, cara) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = function () { no(new Error('Berkas tidak bisa dibaca.')); }; r[cara || 'readAsDataURL'](f); }); }
/** Kecilkan gambar; persegi=true memotong bagian tengah. Hasil JPEG. */
function kecilkan(sumber, maks, mutu, persegi) {
  var jadi = function (im) { var w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, sx = 0, sy = 0; if (persegi) { var s = Math.min(w, h); sx = (w - s) / 2; sy = (h - s) / 2.6; w = h = s; } var k = Math.min(1, maks / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, sx, sy, w, h, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', mutu || .75); };
  if (typeof sumber !== 'string') return Promise.resolve(jadi(sumber));
  return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(jadi(im)); }; im.onerror = function () { no(new Error('Gambar tidak bisa dibaca.')); }; im.src = sumber; });
}
/** Lampiran: foto dikecilkan, PDF apa adanya (maks 5 MB). */
function siapkanLampiran(f) { if (f.type === 'application/pdf') { if (f.size > 5 * 1048576) return Promise.reject(new Error('PDF maksimal 5 MB.')); return bacaBerkas(f); } if (/^image\//.test(f.type)) return bacaBerkas(f).then(function (u) { return kecilkan(u, 1600, .78); }); return Promise.reject(new Error('Berkas harus foto atau PDF.')); }
function unduh(blob, nama) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); }
