/* laporan.js — Laporan Harian untuk pimpinan (tidak hadir + foto) dan Daftar Hadir sebulan (jabatan/nama × tanggal). Unduhan: PDF, gambar, Excel, teks. */
'use strict';
var URUT_JABATAN = ['Manager', 'HR', 'Admin', 'Satpam', 'Motoris', 'Helper', 'Driver', 'Event/SPG', 'SPV', 'Sales'];
/** Kode sel daftar hadir: [huruf, warna latar, warna huruf, gaya Excel, arti] */
var KODE_H = { H: ['h', '#C6E0B4', '#1D3B12', 'kh', 'Hadir'], T: ['h', '#C6E0B4', '#1D3B12', 'kh', 'Hadir'], C: ['c', '#FCE8C3', '#5B3A00', 'kc', 'Cuti'], S: ['s', '#FFE45C', '#4A3A00', 'ks', 'Sakit'], I: ['i', '#F7A85A', '#4A2300', 'ki', 'Izin'], A: ['a', '#F0454F', '#FFFFFF', 'ka', 'Alfa'], M: ['tm', '#FFC7CE', '#9C0006', 'kk', 'Tidak absen masuk'], P: ['tp', '#FFC7CE', '#9C0006', 'kk', 'Tidak absen pulang'], L: ['', '#D9D9D9', '#555555', 'kl', 'Libur'], '-': ['', '#FFFFFF', '#555555', 'ko', ''] };
var KODE_URUT = ['H', 'C', 'S', 'I', 'A', 'M', 'P', 'L'];

/* ------------------------------------------------------------ daftar hadir */
var DaftarHadir = {
  /** Kelompok jabatan berurutan: [{ jabatan, orang:[baris] }] */
  grup: function (baris) { var g = {}; baris.forEach(function (b) { (g[b.posisi] = g[b.posisi] || []).push(b); }); return Object.keys(g).sort(function (a, b) { var x = URUT_JABATAN.indexOf(a), y = URUT_JABATAN.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }).map(function (j) { return { jabatan: j, orang: g[j].sort(function (a, b) { return a.nama.localeCompare(b.nama); }) }; }); },
  hari: function (d) { var n = new Date(Date.UTC(+d.bulan.slice(0, 4), +d.bulan.slice(5), 0)).getUTCDate(), o = []; for (var i = 1; i <= n; i++) { var t = d.bulan + '-' + ('0' + i).slice(-2), l = d.libur[i]; o.push({ n: i, t: t, minggu: utc(t).getUTCDay() === 0, libur: l && !l.info ? l.ket : '', info: l && l.info ? l.ket : '' }); } return o; },
  total: function (b) { return [b.hadir, b.cuti, b.sakit, b.izin, b.alpa, b.tanpa_masuk + b.lupa]; }, KT: ['h', 'c', 's', 'i', 'a', 'tm/tp'],
  legenda: function () { return '<div class="lgd">' + KODE_URUT.map(function (k) { var c = KODE_H[k]; return '<span><i class="kd" style="background:' + c[1] + ';color:' + c[2] + '" data-asli>' + c[0] + '</i>' + c[4] + '</span>'; }).join('') + '</div>'; },
  html: function (d, baris) {
    var H = this.hari(d), s = this, no = 0, kini = Jam.hariIni();
    return '<div class="dh-w"><table class="dh"><thead><tr><th class="dn">Nama</th>' + H.map(function (h) { return '<th class="' + (h.minggu || h.libur ? 'mr' : '') + (h.t === kini ? ' kini' : '') + '" title="' + esc(F.tglP(h.t) + (h.libur || h.info ? ' · ' + L(h.libur || h.info) : '')) + '" data-asli><small>' + F.hari3(utc(h.t).getUTCDay()).slice(Bahasa.kode === 'zh' ? 1 : 0, Bahasa.kode === 'zh' ? 2 : 3) + '</small>' + h.n + '</th>'; }).join('') + this.KT.map(function (k) { return '<th class="dt" data-asli>' + k + '</th>'; }).join('') + '</tr></thead>' +
      this.grup(baris).map(function (g) { return '<tbody><tr class="dj"><th colspan="' + (H.length + 7) + '"><span>' + esc(g.jabatan) + '</span> (' + g.orang.length + ')</th></tr>' + g.orang.map(function (b) { no++; return '<tr data-aksi="orang" data-id="' + esc(b.id) + '" tabindex="0"><th class="dn" data-asli>' + esc(b.nama) + '</th>' + H.map(function (h, i) { var c = KODE_H[b.hari.charAt(i)] || KODE_H['-']; return '<td style="background:' + c[1] + ';color:' + c[2] + '">' + c[0] + '</td>'; }).join('') + s.total(b).map(function (v) { return '<td class="dt">' + (v || '') + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody>'; }).join('') + '</table></div>';
  },
  judul: function (d) { return L('Daftar Hadir Karyawan') + ' · ' + F.bulan(d.bulan); },
  excel: function (d, baris) {
    var H = this.hari(d), s = this, r = [], gb = [], n = H.length, kol = XLSXMini.kol, akhir = kol(n + 8), y = 5;
    r.push([{ v: this.judul(d), g: 'judul' }], ['PT Fulida Merry Food'], [], ['No', L('Jabatan'), L('Nama')].map(function (v) { return { v: v, g: 'kt' }; }).concat(H.map(function (h) { return { v: h.n, g: h.minggu || h.libur ? 'ka' : 'kt' }; }), this.KT.map(function (k) { return { v: k, g: 'kt' }; }))); var no = 0;
    this.grup(baris).forEach(function (g) { if (g.orang.length > 1) gb.push('B' + y + ':B' + (y + g.orang.length - 1)); g.orang.forEach(function (b, i) { no++; y++; r.push([{ v: no, g: 'ko' }, { v: i ? '' : L(g.jabatan), g: 'jb' }, { v: b.nama, g: 'nm' }].concat(H.map(function (h, j) { var c = KODE_H[b.hari.charAt(j)] || KODE_H['-']; return { v: c[0], g: c[3] }; }), s.total(b).map(function (v) { return { v: v, g: 'ko' }; }))); }); });
    r.push([], ['', '', L('Keterangan')]); KODE_URUT.forEach(function (k) { var c = KODE_H[k]; r.push(['', { v: c[0], g: c[3] }, L(c[4])]); }); H.filter(function (h) { return h.libur || h.info; }).forEach(function (h) { r.push(['', { v: h.n, g: h.libur ? 'ka' : 'ko' }, L(h.libur || h.info) + (h.info ? ' (' + L('Tetap masuk') + ')' : '')]); });
    return { nama: L('Daftar Hadir').slice(0, 31), beku: 4, bekuKol: 3, polos: true, lanskap: true, gabung: ['A1:' + akhir + '1'].concat(gb), lebar: [5, 13, 27].concat(H.map(function () { return 3.7; }), [5, 5, 5, 5, 5, 7]), baris: r };
  },
  /** Blok gambar untuk Kertas. */
  kertas: function (d, baris, k, tinggi) {
    var s = this; return Bahasa.pakai(k, function () {
      var H = s.hari(d), W, M = 36, no = 0, xN = M, wN = 38, wJ = 118, wO = 262, wH = 33, wT = 42, rB = 31, xJ = xN + wN, xO = xJ + wJ, xH = xO + wO, xT = xH + H.length * wH, bl = []; W = xT + 6 * wT + M; var  jd = s.judul(d), kpl = ['No', L('Jabatan'), L('Nama')], arti = KODE_URUT.map(function (c) { return L(KODE_H[c][4]); }), hr = H.map(function (h) { var a = F.hari3(utc(h.t).getUTCDay()); return k === 'zh' ? a.slice(1) : a.slice(0, 3); }), ket = H.filter(function (h) { return h.libur || h.info; }).map(function (h) { return h.n + ' ' + L(h.libur || h.info) + (h.info ? ' (' + L('Tetap masuk') + ')' : ''); }).join('  ·  ');
      var kepala = { t: 104, g: function (c, y) { Kertas.pita(c, W, jd, 'PT Fulida Merry Food', 84); } };
      var kop = { t: 46, g: function (c, y) { var sel = function (x, w, t, m) { Kertas.kotak(c, x, y, w, 46, m ? '#C40C3C' : '#470011', '#B7A9AD'); if (t) Kertas.teks(c, t, x + w / 2, y + 23, { f: 17, b: 700, w: w - 6, warna: '#fff', rata: 'center' }); }; sel(xN, wN, kpl[0]); sel(xJ, wJ, kpl[1]); sel(xO, wO, kpl[2]); H.forEach(function (h, i) { var x = xH + i * wH; sel(x, wH, '', h.minggu || h.libur); Kertas.teks(c, hr[i], x + wH / 2, y + 13, { f: 11, b: 600, warna: '#fff', rata: 'center' }); Kertas.teks(c, h.n, x + wH / 2, y + 31, { f: 17, b: 700, warna: '#fff', rata: 'center' }); }); s.KT.forEach(function (t, i) { sel(xT + i * wT, wT, ''); Kertas.teks(c, t, xT + (i + .5) * wT, y + 23, { f: t.length > 2 ? 12 : 17, b: 700, warna: '#fff', rata: 'center' }); }); } };
      s.grup(baris).forEach(function (g) { var nj = L(g.jabatan); g.orang.forEach(function (b, i) { no++; var nn = no, tot = s.total(b); bl.push({ t: rB, g: function (c, y, awal) {
        Kertas.kotak(c, xN, y, wN, rB, '#fff', '#B7A9AD'); Kertas.teks(c, nn, xN + wN / 2, y + rB / 2, { f: 15, rata: 'center' }); c.fillStyle = '#FBF1F3'; c.fillRect(xJ, y, wJ, rB); c.strokeStyle = '#B7A9AD'; c.lineWidth = 1; c.beginPath(); c.moveTo(xJ + .5, y); c.lineTo(xJ + .5, y + rB); if (!i || awal) { c.moveTo(xJ, y + .5); c.lineTo(xJ + wJ, y + .5); } if (i === g.orang.length - 1) { c.moveTo(xJ, y + rB + .5); c.lineTo(xJ + wJ, y + rB + .5); } c.stroke(); if (!i || awal) Kertas.teks(c, nj, xJ + 8, y + rB / 2, { f: 16, b: 700, w: wJ - 12, warna: '#470011' });
        Kertas.kotak(c, xO, y, wO, rB, '#fff', '#B7A9AD'); Kertas.teks(c, b.nama, xO + 8, y + rB / 2, { f: 16, w: wO - 14 }); H.forEach(function (h, j) { var q = KODE_H[b.hari.charAt(j)] || KODE_H['-']; Kertas.kotak(c, xH + j * wH, y, wH, rB, q[1], '#B7A9AD'); if (q[0]) Kertas.teks(c, q[0], xH + (j + .5) * wH, y + rB / 2, { f: 16, b: 600, warna: q[2], rata: 'center' }); }); tot.forEach(function (v, j) { Kertas.kotak(c, xT + j * wT, y, wT, rB, '#fff', '#B7A9AD'); if (v) Kertas.teks(c, v, xT + (j + .5) * wT, y + rB / 2, { f: 15, b: 600, rata: 'center' }); });
      } }); }); });
      bl.push({ t: ket ? 84 : 52, g: function (c, y) { var x = M; KODE_URUT.forEach(function (a, i) { var q = KODE_H[a]; Kertas.kotak(c, x, y + 14, 32, 24, q[1], '#B7A9AD'); if (q[0]) Kertas.teks(c, q[0], x + 16, y + 26, { f: 14, b: 700, warna: q[2], rata: 'center' }); x += 40; Kertas.teks(c, arti[i], x, y + 26, { f: 16 }); x += c.measureText(arti[i]).width + 26; }); if (ket) Kertas.teks(c, ket, M, y + 62, { f: 16, warna: '#C40C3C', w: W - 2 * M }); } });
      return Kertas.susun(bl, { w: W, h: tinggi ? Math.round(W / 1.4142) : 0, kepala: kepala, kop: kop, k: k });
    });
  }
};

/* ------------------------------------------------------------ kanvas berhalaman; huruf sistem dipakai supaya aksara China tampil benar */
var Kertas = {
  HURUF: '"Plus Jakarta Sans","PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif',
  siap: function () { return document.fonts ? Promise.all(['400 16px "Plus Jakarta Sans"', '700 16px "Plus Jakarta Sans"'].map(function (f) { return document.fonts.load(f); })).catch(function () { }) : Promise.resolve(); },
  kotak: function (c, x, y, w, h, isi, garis) { c.fillStyle = isi; c.fillRect(x, y, w, h); if (garis) { c.strokeStyle = garis; c.lineWidth = 1; c.strokeRect(x + .5, y + .5, w, h); } },
  bulat: function (c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); },
  teks: function (c, t, x, y, o) { o = o || {}; t = String(t); c.font = (o.b || 400) + ' ' + (o.f || 16) + 'px ' + this.HURUF; c.fillStyle = o.warna || '#2B0A12'; c.textAlign = o.rata || 'left'; c.textBaseline = 'middle'; if (o.w && c.measureText(t).width > o.w) { while (t.length > 1 && c.measureText(t + '…').width > o.w) t = t.slice(0, -1); t = t.trim() + '…'; } c.fillText(t, x, y); },
  /** Pecah teks jadi beberapa baris; aksara China dipecah per huruf. */
  baris: function (c, t, o) { c.font = (o.b || 400) + ' ' + o.f + 'px ' + this.HURUF; var a = String(t).match(/[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+\s*|\s+/g) || [], r = [], s = ''; a.forEach(function (k) { if (s && c.measureText((s + k).trim()).width > o.w) { r.push(s.trim()); s = k; } else s += k; }); if (s.trim()) r.push(s.trim()); if (r.length > o.n) { r = r.slice(0, o.n); r[o.n - 1] += '…'; } return r; },
  pita: function (c, W, judul, kanan, t) { c.fillStyle = '#470011'; c.fillRect(0, 0, W, t); c.fillStyle = '#FE0048'; c.fillRect(0, t, W, 5); this.teks(c, judul, 36, t / 2, { f: 30, b: 700, warna: '#F6EBD0', w: W - 420 }); this.teks(c, kanan, W - 36, t / 2, { f: 19, warna: '#F6EBD0', rata: 'right' }); },
  /** bl: [{ t: tinggi, g(c, y, awalHalaman), ikut: jangan terpisah dari blok berikutnya }]. h = 0 → satu gambar panjang. */
  susun: function (bl, o) {
    var hal = [], isi = [], kaki = 44, atas = o.kepala.t + (o.kop ? o.kop.t : 0), y = atas; bl.forEach(function (b, i) { var perlu = b.t + (b.ikut && bl[i + 1] ? bl[i + 1].t : 0); if (o.h && isi.length && y + perlu > o.h - kaki) { hal.push(isi); isi = []; y = atas; } isi.push([b, y]); y += b.t; }); hal.push(isi); var H = o.h || Math.min(16000, y + kaki), stempel = L('Dibuat') + ' ' + F.tgl(Jam.hariIni()) + ' ' + Jam.teks().slice(11, 16) + ' · ' + Sesi.boot.me.nama, s = this, nh = L('Halaman');
    return hal.map(function (p, n) { var v = document.createElement('canvas'), c = v.getContext('2d'); v.width = o.w; v.height = H; c.fillStyle = '#fff'; c.fillRect(0, 0, o.w, H); o.kepala.g(c, 0); if (o.kop) o.kop.g(c, o.kepala.t); p.forEach(function (x, i) { x[0].g(c, x[1], !i); }); s.teks(c, stempel, 36, H - 22, { f: 14, warna: '#7A5A62' }); if (hal.length > 1) s.teks(c, nh + ' ' + (n + 1) + '/' + hal.length, o.w - 36, H - 22, { f: 14, warna: '#7A5A62', rata: 'right' }); return v; });
  },
  pdf: function (kanvas, nama) {
    return muatSkrip('./vendor/jspdf.umd.min.js').then(function () { var P = null; kanvas.forEach(function (v) { var l = v.width > v.height; if (!P) P = new window.jspdf.jsPDF({ orientation: l ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true }); else P.addPage('a4', l ? 'landscape' : 'portrait'); var w = P.internal.pageSize.getWidth(), h = P.internal.pageSize.getHeight(), t = Math.min(h, w * v.height / v.width); P.addImage(v.toDataURL('image/jpeg', .9), 'JPEG', 0, 0, w, t); }); unduh(P.output('blob'), nama + '.pdf'); });
  },
  gambar: function (kanvas, nama) { return kanvas.reduce(function (p, v, i) { return p.then(function () { return new Promise(function (ok, no) { v.toBlob(function (b) { if (!b) { no(new Error('Gambar terlalu besar untuk perangkat ini. Pakai PDF.')); return; } unduh(b, nama + (kanvas.length > 1 ? ' ' + (i + 1) : '') + '.jpg'); setTimeout(ok, 350); }, 'image/jpeg', .92); }); }); }, Promise.resolve()); },
  /** Tabel biasa ke kanvas (dipakai PDF rekap saat bahasa China). kolom: [{ n, w, r }], baris: [[teks]], total: [teks] */
  tabel: function (o) {
    var W = 1860, M = 36, jm = o.kolom.reduce(function (a, k) { return a + k.w; }, 0), sk = (W - 2 * M) / jm, s = this, r = function (c, y, isi, bg, warna, b, t) { var x = M; o.kolom.forEach(function (k, i) { var w = k.w * sk; s.kotak(c, x, y, w, t, bg, '#E3CDD3'); s.teks(c, isi[i] === undefined ? '' : isi[i], k.r ? x + w - 8 : x + 8, y + t / 2, { f: 16, b: b, w: w - 14, warna: warna, rata: k.r ? 'right' : 'left' }); x += w; }); };
    var bl = [{ t: 48, g: function (c, y) { s.teks(c, o.ringkas, M, y + 20, { f: 18, b: 600, w: W - 2 * M }); } }]; bl.push({ t: 38, ikut: 1, g: function (c, y) { r(c, y, o.kolom.map(function (k) { return k.n; }), '#C40C3C', '#fff', 700, 38); } });
    o.baris.forEach(function (b, i) { bl.push({ t: 32, g: function (c, y) { r(c, y, b, i % 2 ? '#FBF5F6' : '#fff', '#2B0A12', 400, 32); } }); }); if (o.total) bl.push({ t: 36, g: function (c, y) { r(c, y, o.total, '#FFE3EA', '#470011', 700, 36); } });
    return this.susun(bl, { w: W, h: 1315, kepala: { t: 104, g: function (c) { s.pita(c, W, o.judul, o.sub, 84); } } });
  }
};

/* ------------------------------------------------------------ laporan harian */
var Laporan = {
  /** Pilah satu hari: hadir, izin (dengan keterangan), absen (belum absen / Alfa). */
  pilah: function (d) { var o = { hadir: [], izin: [], absen: [], telat: 0 }, x = d.sembunyi || []; d.baris.filter(function (b) { return x.indexOf(b.id) < 0; }).forEach(function (b) { if ('HTMP'.indexOf(b.h) > -1) { o.hadir.push(b); if (b.a && b.a.telat) o.telat++; } else if ('CSI'.indexOf(b.h) > -1) o.izin.push(b); else if (b.h === 'A' || b.status === 'Belum absen') o.absen.push(b); }); o.total = o.hadir.length + o.izin.length + o.absen.length; return o; },
  foto: function (orangL) {
    var antre = orangL.filter(function (b) { return Mini[b.id]; }).slice(0, 80), h = {}, muatG = function (u) { return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = u; }); }, satu = function () { var b = antre.shift(); if (!b) return Promise.resolve(); return Promise.race([ambilBerkas({ jenis: 'foto', ref: b.id }).then(function (f) { return 'data:' + f.mime + ';base64,' + f.data; }), new Promise(function (ok) { setTimeout(function () { ok(Mini[b.id]); }, 12000); })]).catch(function () { return Mini[b.id]; }).then(muatG).then(function (im) { h[b.id] = im; return im ? null : muatG(Mini[b.id]).then(function (i2) { h[b.id] = i2; }); }).then(satu); };
    return Promise.all([satu(), satu(), satu(), satu()]).then(function () { return h; });
  },
  kertas: function (d, p, foto, ket, k, tinggi) {
    return Bahasa.pakai(k, function () {
      var W = 1240, M = 36, n = 4, sela = 20, lb = (W - 2 * M - (n - 1) * sela) / n, tk = 418, bl = [], stat = [[p.total, L('Total karyawan'), '#FBF1F3', '#470011'], [p.hadir.length, L('Hadir'), '#DCFCE7', '#166534'], [p.izin.length, L('Dengan keterangan'), '#FEF3C7', '#854D0E'], [p.absen.length, L(d.tanggal === Jam.hariIni() ? 'Belum absen' : 'Alfa'), '#FEE2E2', '#991B1B']], jd = L('Laporan Kehadiran Harian'), tg = F.tglP(d.tanggal), kosongT = L('Semua karyawan hadir.');
      bl.push({ t: 150, g: function (c, y) { stat.forEach(function (s, i) { var x = M + i * (lb + sela); c.fillStyle = s[2]; Kertas.bulat(c, x, y + 18, lb, 108, 16); c.fill(); Kertas.teks(c, s[0], x + 20, y + 60, { f: 42, b: 700, warna: s[3] }); Kertas.teks(c, s[1], x + 20, y + 102, { f: 18, b: 600, warna: s[3], w: lb - 34 }); }); } });
      [[L('Tidak hadir dengan keterangan'), p.izin], [stat[3][1], p.absen]].forEach(function (g) {
        if (!g[1].length) return; bl.push({ t: 52, ikut: 1, g: function (c, y) { Kertas.teks(c, g[0] + ' (' + g[1].length + ')', M, y + 26, { f: 24, b: 700, warna: '#470011' }); } });
        for (var i = 0; i < g[1].length; i += n) (function (br, awal) { var info = br.map(function (b) { return { st: L(b.status), ps: L(b.posisi) + (b.departemen && b.departemen !== b.posisi ? ' · ' + L(b.departemen) : ''), kt: ket[b.id] || '' }; }); bl.push({ t: tk + 18, g: function (c, y) { br.forEach(function (b, j) {
          var x = M + j * (lb + sela), im = foto[b.id], hf = 252, w = b.izin ? (b.h === 'C' ? ['#DDE6FB', '#27418A'] : ['#FEF3C7', '#854D0E']) : ['#FEE2E2', '#991B1B']; c.fillStyle = '#fff'; c.strokeStyle = '#F0D9DF'; c.lineWidth = 2; Kertas.bulat(c, x, y, lb, tk, 16); c.fill(); c.stroke();
          c.save(); Kertas.bulat(c, x + 1, y + 1, lb - 2, hf, 15); c.clip(); c.fillStyle = '#FFE3EA'; c.fillRect(x, y, lb, hf); if (im) { var r = Math.max(lb / im.width, hf / im.height), iw = im.width * r, ih = im.height * r; c.drawImage(im, x + (lb - iw) / 2, y + (hf - ih) / 2, iw, ih); } else Kertas.teks(c, inisial(b.nama), x + lb / 2, y + hf / 2, { f: 84, b: 700, warna: '#C40C3C', rata: 'center' }); c.restore();
          Kertas.teks(c, (awal + j + 1) + '. ' + b.nama, x + 14, y + hf + 24, { f: 19, b: 700, w: lb - 28 }); Kertas.teks(c, info[j].ps, x + 14, y + hf + 50, { f: 15, warna: '#7A5A62', w: lb - 28 }); c.font = '700 15px ' + Kertas.HURUF; var ws = Math.min(lb - 28, c.measureText(info[j].st).width + 24); c.fillStyle = w[0]; Kertas.bulat(c, x + 14, y + hf + 68, ws, 30, 15); c.fill(); Kertas.teks(c, info[j].st, x + 26, y + hf + 84, { f: 15, b: 700, warna: w[1], w: ws - 22 });
          Kertas.baris(c, info[j].kt, { f: 16, w: lb - 28, n: 2 }).forEach(function (t, q) { Kertas.teks(c, t, x + 14, y + hf + 120 + q * 23, { f: 16 }); });
        }); } }); })(g[1].slice(i, i + n), i);
      });
      if (!p.izin.length && !p.absen.length) bl.push({ t: 120, g: function (c, y) { Kertas.teks(c, kosongT, W / 2, y + 60, { f: 26, b: 700, warna: '#166534', rata: 'center' }); } });
      return Kertas.susun(bl, { w: W, h: tinggi ? 1754 : 0, k: k, kepala: { t: 112, g: function (c) { Kertas.pita(c, W, jd, tg, 92); } } });
    });
  },
  teks: function (d, p, ket, k) {
    return Bahasa.pakai(k, function () {
      var ini = d.tanggal === Jam.hariIni(), titik = k === 'zh' ? '：' : ': ', koma = k === 'zh' ? '，' : ', ', b = function (x, i) { var q = ket[x.id]; return (i + 1) + '. ' + x.nama + ' (' + L(x.posisi) + ')' + titik + L(x.status) + (q && x.h !== 'A' ? koma + q : ''); };
      return [L('Laporan Kehadiran Harian') + ' · ' + F.tglP(d.tanggal), L('Hadir') + ' ' + p.hadir.length + ' / ' + p.total, ''].concat(p.izin.length ? [L(ini ? 'Berikut karyawan yang tidak hadir hari ini:' : 'Berikut karyawan yang tidak hadir:')].concat(p.izin.map(b), ['']) : [], p.absen.length ? [L(ini ? 'Belum absen' : 'Alfa') + titik].concat(p.absen.map(function (x, i) { return (i + 1) + '. ' + x.nama + ' (' + L(x.posisi) + ')'; })) : [], !p.izin.length && !p.absen.length ? [L('Semua karyawan hadir.')] : []).join('\n').trim();
    });
  }
};
function salinTeks(t) { var kuno = function () { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); var ok = document.execCommand('copy'); a.remove(); return ok ? Promise.resolve() : Promise.reject(new Error('Tidak bisa menyalin otomatis.')); }; return navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).catch(kuno) : kuno(); }

/** Centang nama yang tidak ditampilkan di laporan harian. Tersimpan di server, jadi berlaku setiap hari dan di semua perangkat. */
function pilihSembunyi(d, tgl, selesai) {
  var x = d.sembunyi || [], ada = {}; d.baris.forEach(function (b) { ada[b.id] = 1; });
  var urut = d.baris.map(function (b) { return { id: b.id, nama: b.nama, posisi: b.posisi }; }).sort(function (a, b) { return (x.indexOf(b.id) > -1) - (x.indexOf(a.id) > -1) || a.nama.localeCompare(b.nama); }), hitung = function (j) { $('#jmS', j.form).textContent = L($$('[name=id]:checked', j.form).length + ' nama dicentang'); };
  var j = Jendela.buka({ judul: 'Nama yang tidak ditampilkan', kelas: 'kecil-j', isi: '<div class="tumpuk" style="gap:12px"><p>Centang nama yang tidak mau dimasukkan ke laporan harian.</p>' + catatan('Hanya hilang dari laporan yang diunduh atau disalin, termasuk jumlah totalnya. Absen, denda, dan menu Rekap tetap lengkap.', 'in-f') + '<div>' + pilihOrang('id', urut, x) + '</div><b class="tebal" id="jmS"></b></div>', kaki: '<button type="button" class="tb h" data-aksi="kosong">Hapus semua centang</button><button class="tb u">Simpan</button>',
    ubah: function (el, j) { if (!saringOrang(el, j)) hitung(j); }, aksi: { kosong: function (b, j) { $$('[name=id]', j.form).forEach(function (c) { c.checked = false; }); hitung(j); } },
    kirim: function (v, j) { kerja(tbKirim(j), T('laporan.sembunyi', { id: (v.id || []).concat(x.filter(function (i) { return !ada[i]; })) }, { sesudah: [['absensi.harian', { tanggal: tgl }]] })).then(function () { j.tutup(); roti('Daftar nama tersimpan.', 'ok'); selesai(); }, function () { }); } }); hitung(j);
}
/** Jendela Laporan Harian: pilih tanggal, bahasa, dan isi; pratinjau langsung terlihat. */
function bukaLaporan(tgl) {
  var st = { tgl: tgl || Jam.hariIni(), k: Bahasa.kode, a: true, b: boleh('rekap') }, urut = 0, bahan = null; try { st.k = localStorage.getItem('fmf_lap_bahasa') || st.k; } catch (e) { } if (!Bahasa.WAKTU[st.k]) st.k = 'id';
  var j = Jendela.buka({
    judul: 'Laporan harian', kelas: 'lebar-j lap', laci: true,
    isi: '<div class="form2">' + isian('Tanggal', inp('tgl', st.tgl, 'type="date" max="' + Jam.hariIni() + '"')) + isian('Bahasa laporan', '<select class="in" name="k" data-asli>' + opsi(Bahasa.DAFTAR.map(function (x) { return { id: x[0], nama: x[1] }; }), st.k) + '</select>') + '</div><div class="tumpuk8"><label class="cek"><input type="checkbox" name="a" checked> <span>Daftar tidak hadir + foto</span></label>' + (st.b ? '<label class="cek"><input type="checkbox" name="b" checked> <span>Daftar hadir sebulan</span></label>' : '') + '</div><div class="baris" id="lapS"></div><div id="lapP" class="lapp"></div>',
    kaki: '<button type="button" class="tb h" data-aksi="salin">' + ikon('copy') + 'Salin teks</button><button type="button" class="tb g" data-aksi="gambar">' + ikon('image') + 'Gambar</button><button type="button" class="tb u" data-aksi="pdf">' + ikon('file-down') + 'Unduh PDF</button>',
    ubah: function (el) { if (el.type === 'checkbox') st[el.name] = el.checked; else if (el.value) st[el.name] = el.name === 'tgl' && el.value > Jam.hariIni() ? Jam.hariIni() : el.value; if (el.name === 'k') try { localStorage.setItem('fmf_lap_bahasa', st.k); } catch (e) { } susun(); },
    aksi: {
      nama: function () { if (bahan) pilihSembunyi(bahan.d, st.tgl, susun); },
      salin: function (b) { if (!bahan) return; salinTeks(Laporan.teks(bahan.d, bahan.p, bahan.ket, st.k)).then(function () { roti('Teks laporan tersalin. Tinggal tempel di chat.', 'ok'); }, galat); },
      pdf: function (b) { if (!bahan) return; kerja(b, Promise.resolve().then(function () { return Kertas.pdf(lembar(true), nama()); })).then(function () { roti('PDF diunduh.', 'ok'); }, function () { }); },
      gambar: function (b) { if (!bahan) return; kerja(b, Promise.resolve().then(function () { return Kertas.gambar(lembar(false), nama()); })).then(function () { roti('Gambar diunduh.', 'ok'); }, function () { }); }
    }
  }), kotak = $('#lapP', j.el), nama = function () { return 'Laporan FMF ' + st.tgl; };
  var lembar = function (hal) { var o = []; if (st.a) o = o.concat(Laporan.kertas(bahan.d, bahan.p, bahan.foto, bahan.ket, st.k, hal)); if (st.b && bahan.r) o = o.concat(DaftarHadir.kertas(bahan.r, bahan.r.baris.filter(function (b) { return (bahan.d.sembunyi || []).indexOf(b.id) < 0; }), st.k, hal)); if (!o.length) throw new Error('Centang isi laporannya dulu.'); return o; };
  var susun = function () {
    var ke = ++urut; bahan = null; $$('.jf .tb', j.el).forEach(function (b) { b.disabled = true; }); kotak.innerHTML = '<div class="sk" style="height:360px"></div>';
    Promise.all([Q('absensi.harian', { tanggal: st.tgl }), boleh('rekap') ? Q('rekap.data', { bulan: st.tgl.slice(0, 7) }) : null, Bahasa.muat(st.k), Kertas.siap(), Q('karyawan.mini', {}).then(function (m) { Object.assign(Mini, m); }, function () { })]).then(function (h) {
      if (ke !== urut) return; var d = h[0], p = Laporan.pilah(d), tk = p.izin.concat(p.absen), al = tk.map(function (b) { return b.izin ? b.ket : ''; });
      return Promise.all([Laporan.foto(tk), st.k === 'id' ? al : Bahasa.minta(al, st.k)]).then(function (x) { if (ke !== urut) return; var ket = {}; tk.forEach(function (b, i) { ket[b.id] = x[1][i] || ''; }); bahan = { d: d, r: h[1], p: p, foto: x[0], ket: ket }; var ns = (d.sembunyi || []).length; $('#lapS', j.el).innerHTML = d.bolehKoreksi ? '<button type="button" class="tb g s" data-aksi="nama">' + ikon('eye-off') + 'Nama yang tidak ditampilkan</button>' + (ns ? pil(ns + ' nama disembunyikan', 'aw') : '') : ns ? pil(ns + ' nama disembunyikan', 'aw') : ''; kotak.innerHTML = ''; if (!st.a && !st.b) { kotak.innerHTML = kosong('file-text', 'Belum ada isi', 'Centang isi laporannya dulu.'); return; } lembar(false).forEach(function (v) { kotak.appendChild(v); }); $$('.jf .tb', j.el).forEach(function (b) { b.disabled = false; }); });
    }).catch(function (e) { if (ke === urut) kotak.innerHTML = kosong('circle-alert', 'Laporan belum bisa dibuat', e.message); });
  };
  susun();
}
