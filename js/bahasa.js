/* bahasa.js — Indonesia, Inggris, China (Sederhana). Kode aplikasi tetap ditulis dalam Bahasa Indonesia; teks yang tampil diterjemahkan dari kamus.
   Kamus: js/kamus-en.js dan js/kamus-zh.js. Kunci = teks Indonesia persis. {n} = angka, {t} = jam, {x} {y} = teks apa pun.
   Nama orang, alasan, dan alamat yang diketik pengguna tidak diterjemahkan. */
'use strict';
var KAMUS = {};
var Bahasa = {
  kode: 'id', DAFTAR: [['id', 'Indonesia', 'ID'], ['en', 'English', 'EN'], ['zh', '中文', '中文']], LOKAL: { id: 'id-ID', en: 'en-GB', zh: 'zh-CN' }, _c: {}, _p: {}, _n: 0, _o: null,
  WAKTU: {
    id: { hari: ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], hr: ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'], bln: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], bulan: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], j: ' jam', m: ' mnt', s: ' ' },
    en: { hari: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], hr: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], bln: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], bulan: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], j: ' h', m: ' min', s: ' ' },
    zh: { hari: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'], hr: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'], j: '小时', m: '分钟', s: '' }
  },
  w: function () { return this.WAKTU[this.kode]; },
  /** Bahasa awal: pilihan terakhir di perangkat ini, atau China bila HP-nya berbahasa China. */
  awal: function () { var k = null; try { k = localStorage.getItem('fmf_bahasa'); } catch (e) { } return this.WAKTU[k] ? k : /^zh/i.test(navigator.language || '') ? 'zh' : 'id'; },
  muat: function (k) { var s = this; if (k === 'id' || s._p[k]) return Promise.resolve(); if (KAMUS[k]) { s._susun(k); return Promise.resolve(); } return muatSkrip('./js/kamus-' + k + '.js?v=' + VERSI).then(function () { s._susun(k); }); },
  _susun: function (k) {
    var K = KAMUS[k], P = []; Object.keys(K).forEach(function (a) {
      if (a.indexOf('{') < 0) return; var nm = [], re = a.split(/(\{\w\})/).map(function (x) { var m = x.match(/^\{(\w)\}$/); if (!m) return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); nm.push(m[1]); return m[1] === 'n' ? '([\\d.,]+)' : m[1] === 't' ? '(\\d\\d:\\d\\d)' : '([\\s\\S]+?)'; }).join('');
      P.push({ r: new RegExp('^' + re + '$'), n: nm, h: K[a], l: a.replace(/\{\w\}/g, '').length });
    });
    this._p[k] = P.sort(function (a, b) { return b.l - a.l; });
  },
  teks: function (s, k) {
    k = k || this.kode; if (k === 'id' || !s || !KAMUS[k]) return s; var c = this._c[k] = this._c[k] || {}; if (c[s] !== undefined) return c[s];
    var m = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/), o = s; if (/[A-Za-z]/.test(m[2])) { var h = this._cari(m[2].replace(/\s+/g, ' '), k, 0); if (h !== null) o = m[1] + h + m[3]; }
    if (++this._n > 6000) { this._c = {}; this._n = 0; c = this._c[k] = {}; } return c[s] = o;
  },
  _cari: function (t, k, d) {
    var K = KAMUS[k], s = this; if (Object.prototype.hasOwnProperty.call(K, t)) return K[t]; if (d > 3) return null;
    if (t.indexOf(' · ') > -1) { var ada = false, b = t.split(' · ').map(function (x) { var h = s._cari(x, k, d + 1); if (h !== null) ada = true; return h === null ? x : h; }); if (ada) return b.join(' · '); }
    var P = this._p[k]; for (var i = 0; i < P.length; i++) { var m = P[i].r.exec(t); if (!m) continue; var v = {}; P[i].n.forEach(function (n, j) { var h = /[A-Za-z]/.test(m[j + 1]) ? s._cari(m[j + 1], k, d + 1) : null; (v[n] = v[n] || []).push(h === null ? m[j + 1] : h); }); return P[i].h.replace(/\{(\w)\}/g, function (x, n) { return v[n] && v[n].length ? (v[n].length > 1 ? v[n].shift() : v[n][0]) : x; }); }
    return null;
  },
  /** Teks yang diketik pengguna (alasan, keterangan) diterjemahkan server. Elemen bertanda data-tj; teks asli tetap terlihat saat ditunjuk/ditahan. */
  _tj: {}, _tjQ: [],
  minta: function (daftar, k) { var s = this, kurang = daftar.filter(function (t, i) { return t && s._tj[k + t] === undefined && daftar.indexOf(t) === i; }), p = []; for (var i = 0; i < kurang.length; i += 80) p.push(kurang.slice(i, i + 80)); return Promise.all(p.map(function (b) { return API.panggil('bahasa.terjemah', { ke: k, teks: b }, { diam: true }).then(function (r) { b.forEach(function (t, i) { s._tj[k + t] = r.hasil[i] || t; }); }, function () { }); })).then(function () { return daftar.map(function (t) { return s._tj[k + t] || t; }); }); },
  _tjSatu: function (n) {
    var s = this, k = this.kode, t = n.textContent.trim(); if (!t || n.dataset.asal || !/[A-Za-z]{2}/.test(t) || !Sesi.boot) return; var pasang = function () { var h = s._tj[k + t]; if (h && h !== t && n.isConnected !== false) { n.dataset.asal = t; n.title = t; n.textContent = h; } };
    if (s._tj[k + t] !== undefined) { pasang(); return; } this._tjQ.push([t, pasang]); clearTimeout(this._tjT); this._tjT = setTimeout(function () { var q = s._tjQ; s._tjQ = []; s.minta(q.map(function (x) { return x[0]; }), k).then(function () { if (s.kode === k) q.forEach(function (x) { x[1](); }); }); }, 60);
  },
  /** Jalankan fn seolah aplikasi memakai bahasa k (untuk laporan dalam bahasa lain). fn harus langsung selesai. */
  pakai: function (k, fn) { var a = this.kode; this.kode = k; try { return fn(); } finally { this.kode = a; } },
  ATR: ['placeholder', 'aria-label', 'title', 'alt', 'data-l'],
  _satu: function (n) {
    if (n.nodeType === 3) { var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|CODE)$/.test(p.nodeName) || (p.closest && p.closest('[data-asli],[data-tj]'))) return; var t = Bahasa.teks(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; return; }
    if (n.nodeType !== 1) return; if (n.hasAttribute('data-tj')) this._tjSatu(n); for (var i = 0; i < 5; i++) { var a = n.getAttribute(this.ATR[i]); if (a) { var h = Bahasa.teks(a); if (h !== a) n.setAttribute(this.ATR[i], h); } }
  },
  dom: function (akar) { if (this.kode === 'id' || !akar) return; this._satu(akar); if (akar.nodeType !== 1) return; var w = document.createTreeWalker(akar, 5), n; while ((n = w.nextNode())) this._satu(n); },
  pasang: function () {
    var s = this; if (this._o) this._o.disconnect(); this._o = null; document.documentElement.lang = this.kode === 'zh' ? 'zh-Hans' : this.kode; if (this.kode === 'id') return;
    this._o = new MutationObserver(function (L) { L.forEach(function (m) { m.addedNodes.forEach(function (n) { s.dom(n); }); }); }); this._o.observe(document.body, { childList: true, subtree: true });
  },
  /** Dipanggil sekali saat aplikasi dibuka. Bahasa Indonesia langsung jalan tanpa menunggu apa pun. */
  mulai: function (lanjut) { var s = this, k = this.awal(); if (k === 'id') { lanjut(); return; } this.muat(k).then(function () { s.kode = k; }, function () { }).then(function () { s.pasang(); lanjut(); }); },
  ganti: function (k) {
    var s = this; if (k === this.kode) return Promise.resolve(); return this.muat(k).then(function () { s.kode = k; try { localStorage.setItem('fmf_bahasa', k); } catch (e) { } s.pasang(); Jendela.tutupSemua(); if (Sesi.boot && $('.menu')) { App.gambarKerangka(); App.buka(); } else App.layarMasuk(); }, function (e) { galat(e); });
  },
  tombol: function (kls) { var s = this; return '<div class="bhs ' + (kls || '') + '" role="group" aria-label="Bahasa" data-asli>' + this.DAFTAR.map(function (b) { return '<button type="button" data-aksi="_bahasa" data-v="' + b[0] + '" lang="' + b[0] + '" class="' + (b[0] === s.kode ? 'on' : '') + '" aria-pressed="' + (b[0] === s.kode) + '" aria-label="' + b[1] + '">' + b[kls ? 1 : 2] + '</button>'; }).join('') + '</div>'; }
};
function L(s, k) { return Bahasa.teks(s, k); }
