/* ui.js — komponen tampilan bersama */
'use strict';
function ikon(n, k) { return '<svg class="i ' + (k || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }
var Mini = {};                                                    // foto kecil karyawan { id: dataURL }
function inisial(n) { var a = String(n || '?').trim().split(/\s+/); return (a[0][0] + (a.length > 1 ? a[a.length - 1][0] : '')).toUpperCase(); }
function ava(id, nama, k) { return Mini[id] ? '<img class="ava ' + (k || '') + '" src="' + esc(Mini[id]) + '" alt="">' : '<span class="ava ' + (k || '') + '" aria-hidden="true">' + esc(inisial(nama)) + '</span>'; }
function orang(id, nama, sub, k) { return '<div class="orang">' + ava(id, nama, k) + '<div><b data-asli>' + esc(nama) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div></div>'; }
function pil(t, w) { return '<span class="pil ' + (w || '') + '">' + esc(t) + '</span>'; }
var WARNA_ST = { 'Disetujui': 'ok', 'Aktif': 'ok', 'Hadir': 'ok', 'Menunggu SPV': 'aw', 'Menunggu HR': 'aw', 'Menunggu': 'aw', 'Telat': 'aw', 'Belum absen': 'er', 'Ditolak': 'er', 'Alfa': 'er', 'Tidak absen masuk': 'er', 'Tidak absen pulang': 'er', 'Sakit': 'aw', 'Izin': 'aw' };
function pilSt(s) { return pil(s, WARNA_ST[s] || (/^(Cuti|Sakit|Izin|Melahirkan)/.test(s) ? 'pk' : '')); }
function pilKontrak(k) { if (!k) return '<span class="redup-t">—</span>'; if (k.sisa === null) return '<span class="redup-t">Tetap</span>'; return k.sisa <= 30 ? pil(F.tgl(k.selesai) + ' (' + F.sisa(k.sisa) + ')', k.sisa <= 14 ? 'er' : 'aw') : esc(F.tgl(k.selesai)); }
function kosong(ic, judul, teks, aksi) { return '<div class="kosong"><span class="pi">' + ikon(ic, 'i24') + '</span><b>' + esc(judul) + '</b>' + (teks ? '<span>' + esc(teks) + '</span>' : '') + (aksi || '') + '</div>'; }
function catatan(t, k, ic) { return '<div class="cat ' + (k || '') + '">' + ikon(ic || (k === 'in-f' ? 'info' : k === 'ok' ? 'circle-check' : 'triangle-alert')) + '<div>' + t + '</div></div>'; }
function kerangka(n) { var o = '<div class="sk" style="height:150px"></div>'; for (var i = 0; i < (n || 3); i++) o += '<div class="sk" style="height:' + (i ? 64 : 90) + 'px"></div>'; return o; }
function opsi(a, v, awal) { return (awal !== undefined ? '<option value="">' + esc(awal) + '</option>' : '') + a.map(function (x) { var k = typeof x === 'object' ? x.id : x, n = typeof x === 'object' ? x.nama : x; return '<option value="' + esc(k) + '"' + (String(k) === String(v === undefined ? '' : v) ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join(''); }
function isian(label, isi, ket, nama, k) { return '<label class="isian ' + (k || '') + '"' + (nama ? ' data-f="' + nama + '"' : '') + '><span>' + label + '</span>' + isi + (ket ? '<small>' + ket + '</small>' : '') + '</label>'; }
function inp(nama, v, a) { return '<input class="in" name="' + nama + '" value="' + esc(v) + '" ' + (a || '') + '>'; }
function inpJam(nama, v, a) { return '<input class="in angka" name="' + nama + '" value="' + esc(v) + '" data-jam inputmode="numeric" maxlength="5" placeholder="08:00" autocomplete="off" ' + (a || '') + '>'; }
function pilih(nama, daftar, v, awal, a) { return '<select class="in" name="' + nama + '" ' + (a || '') + '>' + opsi(daftar, v, awal) + '</select>'; }
function tab(daftar, aktif, aksi) { return '<div class="tab" role="tablist">' + daftar.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (t[0] === aktif) + '" class="' + (t[0] === aktif ? 'on' : '') + '" data-aksi="' + (aksi || 'tab') + '" data-v="' + t[0] + '">' + (t[2] ? ikon(t[2]) : '') + esc(t[1]) + '</button>'; }).join('') + '</div>'; }
/**
 * Deretan tab yang tidak muat selebar layar: tombol panah kiri/kanan, roda mouse, dan seret dengan mouse. Di layar sentuh tetap digeser jari.
 * Dipasang otomatis ke setiap .tab yang muncul, jadi halaman tidak perlu mengurusnya.
 */
var Geser = {
  ukur: window.ResizeObserver ? new ResizeObserver(function (l) { l.forEach(function (x) { Geser.cek(x.target); }); }) : null,
  cek: function (t) { var w = t.parentNode, s = t.scrollWidth - t.clientWidth; if (!w || !w.classList.contains('tabw')) return; w.classList.toggle('kr', s > 2 && t.scrollLeft > 2); w.classList.toggle('kn', s > 2 && t.scrollLeft < s - 2); },
  tengah: function (t) { var a = $('.on', t); if (a && t.scrollWidth > t.clientWidth) t.scrollLeft = a.offsetLeft - (t.clientWidth - a.offsetWidth) / 2; Geser.cek(t); },
  pasang: function (t) {
    var w = document.createElement('div'), seret = null; w.className = 'tabw'; t.parentNode.insertBefore(w, t); w.appendChild(t); t.dataset.geser = '1';
    [['kr', 'chevron-left', 'Geser ke kiri', -1], ['kn', 'chevron-right', 'Geser ke kanan', 1]].forEach(function (a) { var b = document.createElement('button'); b.type = 'button'; b.className = 'gs ' + a[0]; b.setAttribute('aria-label', a[2]); b.title = a[2]; b.innerHTML = a[3] < 0 ? ikon('chevron-left') : ikon('chevron-right'); b.addEventListener('click', function (e) { e.stopPropagation(); t.scrollBy({ left: a[3] * Math.max(160, t.clientWidth * .6), behavior: 'smooth' }); }); w.appendChild(b); });
    t.addEventListener('scroll', function () { Geser.cek(t); }, { passive: true });
    w.addEventListener('wheel', function (e) { var s = t.scrollWidth - t.clientWidth, d = e.deltaY * (e.deltaMode ? 32 : 1); if (s < 3 || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || (d < 0 ? t.scrollLeft < 2 : t.scrollLeft > s - 2)) return; e.preventDefault(); t.scrollLeft += d; }, { passive: false });
    t.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && !e.button && t.scrollWidth - t.clientWidth > 2) seret = { x: e.clientX, l: t.scrollLeft, j: 0 }; });
    window.addEventListener('pointermove', function g(e) { if (!t.isConnected) { window.removeEventListener('pointermove', g); return; } if (!seret) return; if (!e.buttons) { seret = null; return; } var d = e.clientX - seret.x; if (Math.abs(d) > 5) seret.j = 1; if (seret.j) { t.scrollLeft = seret.l - d; t.classList.add('srt'); } });
    t.addEventListener('click', function (e) { if (seret && seret.j) { e.stopPropagation(); e.preventDefault(); } seret = null; t.classList.remove('srt'); }, true);
    if (Geser.ukur) Geser.ukur.observe(t); Geser.tengah(t);
  },
  cari: function () { $$('.tab:not([data-geser])').forEach(Geser.pasang); }
};
new MutationObserver(Geser.cari).observe(document.documentElement, { childList: true, subtree: true });
window.addEventListener('pointerup', function () { setTimeout(function () { $$('.tab.srt').forEach(function (t) { t.classList.remove('srt'); }); }, 0); });
/** Grafik batang berujung bulat: [{ n: label, v: nilai, t: teks }] */
function batang(d, tinggi) {
  var m = Math.max.apply(null, d.map(function (x) { return x.v; }).concat([1])), ada = d.some(function (x) { return x.v; }), urut = d.map(function (x, i) { return i; }).sort(function (a, b) { return d[b].v - d[a].v; }), warna = {}; urut.forEach(function (i, r) { warna[i] = r % 6; });
  if (!d.length || !ada) return '<div class="kosong" style="min-height:' + (tinggi || 150) + 'px;align-content:center">Belum ada data.</div>';
  return '<div class="btg"' + (tinggi ? ' style="height:' + tinggi + 'px"' : '') + '>' + d.map(function (x, i) { return '<div title="' + esc(x.n + ': ' + (x.t || x.v)) + '"><i class="' + (x.v ? 'w' + warna[i] : 'nol') + '" style="height:' + (x.v ? Math.max(18, x.v / m * 82) : 0) + '%">' + esc(x.t === undefined ? x.v : x.t) + '</i><span>' + esc(x.n) + '</span></div>'; }).join('') + '</div>';
}
var DEP_S = { 'Marketing': 'Marketing', 'Finance & Accounting': 'Finance', 'Aset & Gudang': 'Gudang', 'Pengiriman': 'Kirim', 'Event': 'Event', 'Satpam': 'Satpam' }, DEP_C = { 'Marketing': 'Mktg', 'Finance & Accounting': 'Finance', 'Aset & Gudang': 'Gudang', 'Pengiriman': 'Kirim', 'Event': 'Event', 'Satpam': 'Satpam' }, DEP_I = { 'Marketing': 'megaphone', 'Finance & Accounting': 'wallet', 'Aset & Gudang': 'warehouse', 'Pengiriman': 'truck', 'Event': 'party-popper', 'Satpam': 'shield' };

function roti(t, k) { var d = document.createElement('div'); d.className = k || ''; d.innerHTML = ikon(k === 'ok' ? 'circle-check' : k === 'er' ? 'circle-alert' : k === 'aw' ? 'triangle-alert' : 'info') + '<span>' + esc(t) + '</span>'; var r = $('#roti'); r.appendChild(d); while (r.children.length > 3) r.firstChild.remove(); setTimeout(function () { d.remove(); }, k === 'er' ? 6500 : 3800); }
function galat(e) { if (e && (e.code === 'SESI_HABIS' || e.code === 'GANTI_PASSWORD')) return; roti((e && e.message) || 'Terjadi kesalahan.', 'er'); }

/** Jendela. o: { judul, isi, kaki, kelas:'lebar-j|kecil-j', laci, aksi:{nama:fn}, kirim:fn(data, form), ubah:fn, tutup:fn } */
var Jendela = {
  tumpuk: [],
  buka: function (o) {
    var d = document.createElement('div'), sebelum = document.activeElement; d.className = 'tirai' + (o.laci ? ' laci' : '');
    d.innerHTML = '<form class="jendela ' + (o.kelas || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.judul) + '" novalidate><div class="jk"><h2>' + esc(o.judul) + '</h2><button type="button" class="bulat kc" data-tutup aria-label="Tutup">' + ikon('x') + '</button></div><div class="ji">' + o.isi + '</div>' + (o.kaki ? '<div class="jf">' + o.kaki + '</div>' : '') + '</form>';
    var j = { el: d, form: d.firstChild, isi: $('.ji', d), o: o, tutup: function () { if (!d.isConnected) return; d.remove(); Jendela.tumpuk = Jendela.tumpuk.filter(function (x) { return x !== j; }); if (o.tutup) o.tutup(); if (sebelum && sebelum.isConnected) sebelum.focus({ preventScroll: true }); if (!Jendela.tumpuk.length) App.susulan(); } };
    d.addEventListener('mousedown', function (e) { j.luar = e.target === d; }); d.addEventListener('click', function (e) { if ((e.target === d && j.luar && !o.kunci) || e.target.closest('[data-tutup]')) { j.tutup(); return; } var b = e.target.closest('[data-aksi]'); if (b && o.aksi && o.aksi[b.dataset.aksi]) { e.stopPropagation(); o.aksi[b.dataset.aksi](b, j, e); } });
    j.form.addEventListener('submit', function (e) { e.preventDefault(); if (o.kirim) o.kirim(isiForm(j.form), j); }); if (o.ubah) { j.form.addEventListener('change', function (e) { o.ubah(e.target, j); }); j.form.addEventListener('input', function (e) { if (e.target.matches('[data-ketik]')) o.ubah(e.target, j); }); }
    $('#lapis').appendChild(d); this.tumpuk.push(j); var f = $('[autofocus]', d); if (f && matchMedia('(min-width:901px)').matches) f.focus(); else $('.bulat', d).focus({ preventScroll: true }); return j;
  },
  tutupSemua: function () { this.tumpuk.slice().forEach(function (j) { j.tutup(); }); }
};
document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && Jendela.tumpuk.length) { var j = Jendela.tumpuk[Jendela.tumpuk.length - 1]; if (!j.o.kunci) j.tutup(); } });
function tanya(judul, teks, ya, o) { o = o || {}; return new Promise(function (ok) { var jawab = null, j = Jendela.buka({ judul: judul, kelas: 'kecil-j', isi: '<p>' + teks + '</p>' + (o.alasan ? isian(o.alasan, '<textarea class="in" name="alasan" autofocus maxlength="300"></textarea>', '', 'alasan') : ''), kaki: '<button type="button" class="tb h" data-tutup>Batal</button><button class="tb ' + (o.bahaya ? 'b' : 'u') + '">' + esc(ya || 'Ya') + '</button>', kirim: function (d) { if (o.alasan && String(d.alasan).trim().length < 3) { tandai(j.form, { alasan: 'Alasan wajib diisi.' }); return; } jawab = o.alasan ? d.alasan.trim() : true; j.tutup(); }, tutup: function () { ok(jawab); } }); }); }

function isiForm(f) { var o = {}; $$('[name]', f).forEach(function (e) { if (e.type === 'checkbox') { if (e.dataset.larik !== undefined) { o[e.name] = o[e.name] || []; if (e.checked) o[e.name].push(e.value); } else o[e.name] = e.checked; } else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else if (e.type !== 'file') o[e.name] = e.value; }); return o; }
/** Tampilkan pesan galat di bawah isian yang salah. */
function tandai(f, fields) { $$('.galat', f).forEach(function (e) { e.remove(); }); $$('.salah', f).forEach(function (e) { e.classList.remove('salah'); }); var pertama = null; Object.keys(fields || {}).forEach(function (n) { var w = $('[data-f="' + n + '"]', f), i = $('[name="' + n + '"]', f); if (i) { i.classList.add('salah'); pertama = pertama || i; } if (w) { var s = document.createElement('small'); s.className = 'galat'; s.textContent = fields[n]; w.appendChild(s); } }); if (pertama) { pertama.focus({ preventScroll: true }); pertama.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
/** Tombol sibuk selama janji berjalan; galat isian otomatis ditandai. */
function kerja(tombol, janji, form) { if (tombol) tombol.classList.add('sibuk'); return janji.then(function (r) { if (tombol) tombol.classList.remove('sibuk'); return r; }, function (e) { if (tombol) tombol.classList.remove('sibuk'); if (form && e.fields) tandai(form, e.fields); galat(e); throw e; }); }
function tbKirim(j) { return $('.jf .tb.u, .jf .tb.b', j.el); }
document.addEventListener('input', function (e) { var t = e.target; if (t.dataset && t.dataset.jam !== undefined) { var a = t.value.replace(/[^\d]/g, '').slice(0, 4); t.value = a.length > 2 ? a.slice(0, 2) + ':' + a.slice(2) : a; } if (t.classList && t.classList.contains('salah')) { t.classList.remove('salah'); var g = t.closest('[data-f]'); if (g) $$('.galat', g).forEach(function (x) { x.remove(); }); } });
document.addEventListener('focusout', function (e) { var t = e.target; if (t.dataset && t.dataset.jam !== undefined && t.value) { var a = t.value.replace(/[^\d]/g, ''); if (a.length <= 2) a = (a.length === 1 ? '0' + a : a) + '00'; if (a.length === 3) a = '0' + a; t.value = a.slice(0, 2) + ':' + a.slice(2, 4); } });

/** Buka foto/PDF dari Drive lewat server. */
var _berkas = {};
function ambilBerkas(p) { var k = JSON.stringify(p); return _berkas[k] = _berkas[k] || API.panggil('berkas.ambil', p, { diam: true }).catch(function (e) { delete _berkas[k]; throw e; }); }
function lihatBerkas(p, judul) {
  var j = Jendela.buka({ judul: judul || 'Berkas', kelas: '', isi: '<div class="sk" style="height:320px"></div>' });
  ambilBerkas(p).then(function (b) {
    if (/^image\//.test(b.mime)) j.isi.innerHTML = '<img src="data:' + esc(b.mime) + ';base64,' + b.data + '" alt="' + esc(judul) + '" style="width:100%;border-radius:12px">';
    else { var u = Uint8Array.from(atob(b.data), function (c) { return c.charCodeAt(0); }), bl = new Blob([u], { type: b.mime }); j.isi.innerHTML = kosong('file-text', b.nama, 'Dokumen PDF', '<button type="button" class="tb u" data-aksi="buka">' + ikon('download') + 'Unduh PDF</button>'); j.o.aksi = { buka: function () { unduh(bl, b.nama); } }; }
  }, function (e) { j.isi.innerHTML = kosong('image', 'Berkas tidak bisa dibuka', e.message); });
}
function petaUrl(lat, lng) { return 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng); }
