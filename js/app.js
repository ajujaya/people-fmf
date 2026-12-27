/* app.js — kerangka aplikasi, menu, router, dan aksi umum */
'use strict';
var MENU = [
  { id: 'beranda', n: 'Beranda', i: 'house' }, { id: 'absen', n: 'Absen', i: 'camera', a: 1 }, { id: 'pengajuan', n: 'Pengajuan', i: 'file-text', a: 1 }, { id: 'persetujuan', n: 'Persetujuan', i: 'square-check-big', a: 1 },
  { id: 'karyawan', n: 'Karyawan', i: 'users', a: 1 }, { id: 'kalender', n: 'Kalender', i: 'calendar-days', a: 1 }, { id: 'rekap', n: 'Rekap', i: 'chart-column' }, { id: 'pengaturan', n: 'Pengaturan', i: 'settings', a: 1 }, { id: 'akun', n: 'Akun & Akses', i: 'shield-check', a: 1 }
];
/** Halaman: { judul, muat(q) → [[aksi,payload]], gambar(ctx, data) → html, siap(ctx), lepas(), aksi:{}, ubah(el,ctx), kirim(form,ctx), segarkan(ctx,data) } */
var Hal = {}, HST = {};
function halaman(id, d) { Hal[id] = d; }

var App = {
  ctx: null, seq: 0, pasang: null, tertunda: false,
  menuBoleh: function () { var m = Sesi.boot.menu; return MENU.filter(function (x) { return !x.a || m[x.id]; }); },

  /* ------------------------------------------------ kerangka */
  gambarKerangka: function () {
    var me = Sesi.boot.me; if (me.foto) Mini[me.id] = me.foto;
    $('#app').innerHTML = '<div class="cangkang"><aside class="samping" aria-label="Menu utama"><div class="sosok"></div><nav class="menu"></nav><div class="keluar">' + Bahasa.tombol() + '<button data-aksi="_keluar">Keluar ' + ikon('log-out') + '</button></div></aside><div class="kabut" data-aksi="_tutupLaci"></div><div class="utama"><header class="atas"></header><div id="pita" class="pita" hidden></div><div id="gulir"><main id="isi"></main></div></div><nav class="bawah" aria-label="Navigasi bawah"></nav></div>';
    this.gambarMenu(); Status.gambar();
  },
  gambarMenu: function () {
    var b = Sesi.boot, me = b.me, kini = this.ctx ? this.ctx.id : '', len = b.lencana.persetujuan, L = function (id) { return id === 'persetujuan' && len ? '<span class="lencana">' + len + '</span>' : ''; };
    $('.sosok').innerHTML = '<a href="#/profil" aria-label="Profil saya">' + ava(me.id, me.nama) + '</a><div><b>' + esc(me.nama) + '</b><small>' + esc((me.posisi || me.peranLabel) + (me.posisi && me.peran !== 'KARYAWAN' ? ' · ' + me.peranLabel : '') + ' · PT FMF') + '</small></div>'; $('.sosok .ava').classList.add('l');
    $('.menu').innerHTML = this.menuBoleh().map(function (m) { return '<a href="#/' + m.id + '"' + (m.id === kini ? ' class="on" aria-current="page"' : '') + '>' + ikon(m.i) + '<span>' + m.n + '</span>' + L(m.id) + '</a>'; }).join('');
    var bw = [['beranda', 'Beranda', 'house'], b.menu.pengajuan && !(b.menu.persetujuan && !me.karyawan) ? ['pengajuan', 'Pengajuan', 'file-text'] : b.menu.persetujuan ? ['persetujuan', 'Persetujuan', 'square-check-big'] : ['beranda', '', ''], b.menu.absen ? ['absen', 'Absen', 'camera'] : b.menu.karyawan ? ['karyawan', 'Karyawan', 'users'] : ['beranda', 'Beranda', 'house'], ['rekap', 'Rekap', 'chart-column'], ['profil', 'Profil', 'user']];
    $('.bawah').innerHTML = bw.map(function (x, i) { if (!x[1]) return '<span></span>'; return '<a href="#/' + x[0] + '" class="' + (i === 2 ? 'tgh ' : '') + (x[0] === kini ? 'on' : '') + '">' + (i === 2 ? '<span>' + ikon(x[2], 'i24') + '</span>' : ikon(x[2], 'i20')) + x[1] + (x[0] === 'persetujuan' ? L('persetujuan') : '') + '</a>'; }).join('');
  },
  bootBerubah: function () { if (!$('.menu')) return; var me = Sesi.boot.me; if (me.wajib_ganti) { this.gantiPassword(true); return; } if (me.foto) Mini[me.id] = me.foto; this.gambarMenu(); var c = this.ctx; if (c && Sesi.boot && MENU.some(function (m) { return m.id === c.id && m.a && !Sesi.boot.menu[m.id]; })) { roti('Akses Anda ke menu ini baru saja diubah.', 'aw'); location.hash = '#/beranda'; } },

  /** Kepala halaman. o: { judul, sub, aksi (html), kembali (hash) } */
  kepala: function (o) {
    $('.atas').innerHTML = (o.kembali ? '<a class="bulat kembali" href="' + o.kembali + '" aria-label="Kembali">' + ikon('arrow-left', 'i20') + '</a>' : '<button class="bulat bg" data-aksi="_bukaLaci" aria-label="Buka menu">' + ikon('menu', 'i20') + '</button>') + '<div class="jdl"><h1>' + esc(o.judul) + '</h1>' + (o.sub ? '<p>' + esc(o.sub) + '</p>' : '') + '</div>' + (o.aksi ? '<div class="aksi">' + o.aksi + '</div>' : '') + '<button class="bulat lk" data-aksi="_menuCepat" aria-label="Menu cepat" aria-haspopup="true">' + ikon('menu', 'i20') + '</button>';
    document.title = L(o.judul) + ' · People FMF';
  },

  /* ------------------------------------------------ router: tampil dari cache seketika, kerangka muat hanya kalau data belum ada */
  urai: function () { var h = location.hash.replace(/^#\/?/, '').split('?'), q = {}; (h[1] || '').split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) q[x.slice(0, i)] = decodeURIComponent(x.slice(i + 1)); }); return { id: h[0] || 'beranda', q: q }; },
  buka: function () {
    if (!Sesi.boot) return; var u = this.urai(), h = Hal[u.id], m = MENU.filter(function (x) { return x.id === u.id; })[0];
    if (!h || (m && m.a && !Sesi.boot.menu[u.id])) { location.replace('#/beranda'); return; }
    if (!$('.menu')) this.gambarKerangka();
    var lama = this.ctx, seq = ++this.seq, self = this; if (lama && Hal[lama.id].lepas) Hal[lama.id].lepas(lama);
    Jendela.tutupSemua(); this.tutupLaci(); var pop = $('.pop'); if (pop) pop.remove();
    var ctx = this.ctx = { id: u.id, q: u.q, st: HST[u.id] = HST[u.id] || {}, basi: function () { return seq !== self.seq; }, el: null };
    $$('.menu a, .bawah a').forEach(function (a) { var on = a.getAttribute('href') === '#/' + u.id; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    var req = h.muat ? h.muat(u.q, ctx) : [], siap = req.every(function (x) { return Data.ada(x[0], x[1]); }), isi = $('#isi');
    ctx.req = req; if (h.judul) this.kepala(typeof h.judul === 'function' ? h.judul(ctx) : { judul: h.judul });
    if (siap) { this._pasang(ctx, req.map(function (x) { return Data.intip(x[0], x[1]); }), !lama || lama.id !== ctx.id); req.forEach(function (x) { Q(x[0], x[1]); }); return; }
    var t = setTimeout(function () { if (!ctx.basi()) { isi.className = ''; isi.innerHTML = h.kerangka ? h.kerangka(ctx) : kerangka(3); } }, 90);
    Promise.all(req.map(function (x) { return Q(x[0], x[1]); })).then(function (d) { clearTimeout(t); if (!ctx.basi()) self._pasang(ctx, d, true); }, function (e) { clearTimeout(t); if (ctx.basi() || !Sesi.boot) return; isi.innerHTML = '<div class="kartu">' + kosong(e.code === 'JARINGAN' ? 'wifi-off' : 'circle-alert', 'Belum bisa dimuat', e.message, '<button class="tb u" data-aksi="_ulang">' + ikon('refresh-cw') + 'Coba lagi</button>') + '</div>'; });
  },
  _pasang: function (ctx, d, baru) {
    var h = Hal[ctx.id], isi = $('#isi'), g = $('#gulir'), hp = matchMedia('(max-width:900px)').matches, y = hp ? window.scrollY : g.scrollTop; ctx.data = d; ctx.el = isi; this.tertunda = false;
    if (!baru && h.segarkan) { h.segarkan(ctx, d); return; }
    var fok = document.activeElement, nm = fok && isi.contains(fok) && fok.name, ps = nm && fok.selectionStart;
    isi.innerHTML = h.gambar(ctx, d) || ''; isi.className = baru ? 'masuk-hal' : ''; $$('.tab .on', isi).forEach(function (t) { var w = t.parentNode; if (w.scrollWidth > w.clientWidth) w.scrollLeft = Math.max(0, t.offsetLeft - w.offsetLeft - 40); }); if (h.siap) h.siap(ctx, d);
    if (baru) { g.scrollTop = 0; window.scrollTo(0, 0); } else { g.scrollTop = y; if (hp) window.scrollTo(0, y); if (nm) { var e = $('[name="' + nm + '"]', isi); if (e) { e.focus({ preventScroll: true }); try { e.setSelectionRange(ps, ps); } catch (x) { } } } }
  },
  /** Gambar ulang halaman aktif dari cache (ganti filter/tab, tanpa jaringan). */
  ulang: function () { var c = this.ctx; if (!c) return; if (!c.data) { this.buka(); return; } var h = Hal[c.id]; c.req = h.muat ? h.muat(c.q, c) : []; if (c.req.every(function (x) { return Data.ada(x[0], x[1]); })) this._pasang(c, c.req.map(function (x) { return Data.intip(x[0], x[1]); }), false); else this.buka(); },
  /** Data latar berubah → perbarui diam-diam, kecuali pengguna sedang mengetik atau membuka jendela. */
  dataBerubah: function (a, p) { if (a === 'auth.boot') { Sesi.terapkan(Data.intip(a, p)); this.bootBerubah(); return; } if (a === 'karyawan.mini') { Object.assign(Mini, Data.intip(a, p)); } var c = this.ctx; if (!c || !c.req) return; var k = Data.kunci(a, p); if (a === 'karyawan.mini' || c.req.some(function (x) { return Data.kunci(x[0], x[1]) === k; })) this._diam(); },
  _diam: debounce(function () { var c = App.ctx, f = document.activeElement; if (!c || !c.data) return; if (Jendela.tumpuk.length || (f && $('#isi') && $('#isi').contains(f) && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) && !f.dataset.aman) || document.hidden) { App.tertunda = true; return; } App.ulang(); }, 100),
  susulan: function () { if (this.tertunda) this._diam(); },

  tutupLaci: function () { document.body.classList.remove('laci-buka'); },
  /* ------------------------------------------------ masuk & ganti password */
  layarMasuk: function (pesan) {
    Jendela.tutupSemua(); this.seq++; if (this.ctx && Hal[this.ctx.id].lepas) Hal[this.ctx.id].lepas(this.ctx); this.ctx = null; document.title = 'Management People FMF'; this.tutupLaci();
    var ring = ''; [[560, 620], [770, 830], [1000, 1060]].forEach(function (r) { ring += '<i class="cincin" style="width:' + r[0] + 'px;height:' + r[1] + 'px"></i>'; });
    var belum = !/^https:\/\/script\.google\.com\/.+\/exec$/.test(CFG.GAS_URL || '') && !/^(http:\/\/(127|local)|demo:)/.test(CFG.GAS_URL || '');
    $('#app').innerHTML = '<div class="gerbang">' + ring + '<form class="kmasuk" id="fMasuk" novalidate><header><img src="./ikon/ikon-192.png" alt="Logo Halocoko" width="72" height="72"><h1>Management People FMF</h1><span class="kecil redup-t">PT Fulida Merry Food · Portal HR & Absensi</span></header>' + Bahasa.tombol('tr') +
      (belum ? catatan('Alamat server belum diisi. Buka <b>js/config.js</b> lalu tempel URL Apps Script yang berakhiran /exec.', 'er') : '') + '<div id="pesanMasuk">' + (pesan ? catatan(esc(pesan)) : '') + '</div>' +
      isian('ID Karyawan', inp('id', Simpan.baca('id') || '', 'autocomplete="username" autocapitalize="characters" spellcheck="false" placeholder="Contoh: E.00014"'), '', 'id') + '<label class="isian" data-f="password"><span>Password</span><div class="sandi"><input class="in" type="password" name="password" autocomplete="current-password" placeholder="Masukkan password Anda"><button type="button" data-aksi="_lihatSandi" aria-label="Tampilkan password">' + ikon('eye') + '</button></div></label>' +
      '<button class="tb u penuh" style="min-height:46px" data-asli>' + ({ en: 'Log in', zh: '登录' }[Bahasa.kode] || 'Masuk') + '</button><p class="kecil redup-t tengah">Lupa password? Hubungi HR atau Superadmin untuk reset akun.</p><button type="button" class="tb h penuh" data-aksi="_pasang" id="tbPasang"' + (this.bisaPasang() ? '' : ' hidden') + '>' + ikon('smartphone') + 'Pasang aplikasi di perangkat ini</button></form></div>';
    if (CFG.GAS_URL && !belum && CFG.GAS_URL.indexOf('demo:') !== 0) { try { fetch(CFG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }       // bangunkan server selagi pengguna mengetik
  },
  masuk: function (f) {
    var d = isiForm(f), tb = $('.tb.u', f), self = this, id = d.id.trim(); if (!id || !d.password) { tandai(f, !id ? { id: 'Isi ID Karyawan.' } : { password: 'Isi password.' }); return; }
    tb.classList.add('sibuk'); Data.kosongkan(); API.token = '';
    API.panggil('auth.masuk', { id: id, password: d.password }, { lengkap: true, idem: true, sesudah: [['auth.boot', {}], ['beranda.data', {}], ['absen.hariIni', {}]] }).then(function (r) {
      Sesi.uid = r.data.id; Sesi.token(r.data.token); Simpan.tulis('id', r.data.id); var b = r.sesudah && r.sesudah[0];
      if (!b || !b.ok) throw new ApiError('SERVER', (b && b.error && b.error.message) || 'Gagal memuat akun.'); Sesi.terapkan(b.data);
      if (r.data.wajib_ganti) { self.gantiPassword(true, d.password); return; }
      [['beranda.data', {}], ['absen.hariIni', {}]].forEach(function (x, i) { var h = r.sesudah[i + 1]; if (h && h.ok) Data.c[Data.kunci(x[0], x[1])] = { d: h.data, t: Date.now(), h: hashData(h.data) }; });
      self.lanjut();
    }).catch(function (e) { tb.classList.remove('sibuk'); $('#pesanMasuk').innerHTML = catatan(esc(e.message), 'er'); $('[name=password]', f).select(); });
  },
  lanjut: function () { this.gambarKerangka(); if (/^#?\/?$/.test(location.hash)) history.replaceState(null, '', '#/beranda'); this.buka(); this.siapkanSemua(); Kotak.muat().then(function () { Status.gambar(); Kotak.kirim(); }); },
  /** Ambil data semua menu lebih dulu (satu panggilan di latar), supaya klik pertama pun langsung tampil. */
  siapkanSemua: function () { var d = [['karyawan.mini', {}]]; this.menuBoleh().forEach(function (m) { var h = Hal[m.id]; if (h && h.muat) d = d.concat(h.muat({}, { id: m.id, q: {}, st: HST[m.id] = HST[m.id] || {} })); if (h && h.siapan) d = d.concat(h.siapan()); }); var ada = {}; d = d.filter(function (x) { var k = Data.kunci(x[0], x[1]); if (ada[k]) return false; ada[k] = 1; return true; }); Data.siapkan(d); if (Data.ada('karyawan.mini')) Object.assign(Mini, Data.intip('karyawan.mini')); else Q('karyawan.mini', {}, {}).then(function (m) { Object.assign(Mini, m); App._diam(); }, function () { }); },
  gantiPassword: function (wajib, lama) {
    if (this._gp) return; var self = this; this._gp = true;
    Jendela.buka({ judul: wajib ? 'Buat password baru' : 'Ganti password', kelas: 'kecil-j', kunci: wajib, isi: (wajib ? catatan('Password sementara harus diganti dulu sebelum memakai aplikasi.', 'in-f') : '') + (lama ? '' : isian('Password lama', '<input class="in" type="password" name="lama" autocomplete="current-password">', '', 'lama')) + isian('Password baru', '<input class="in" type="password" name="baru" autocomplete="new-password" autofocus>', 'Minimal 8 karakter, berisi huruf dan angka.', 'baru') + isian('Ulangi password baru', '<input class="in" type="password" name="ulangi" autocomplete="new-password">', '', 'ulangi'), kaki: '<button class="tb u penuh">Simpan password</button>',
      kirim: function (d, j) {
        if (d.baru.length < 8 || !/[A-Za-z]/.test(d.baru) || !/\d/.test(d.baru)) { tandai(j.form, { baru: 'Minimal 8 karakter, berisi huruf dan angka.' }); return; } if (d.baru !== d.ulangi) { tandai(j.form, { ulangi: 'Tidak sama dengan password baru.' }); return; }
        kerja(tbKirim(j), API.panggil('auth.ganti', { lama: lama || d.lama, baru: d.baru }, { lengkap: true, sesudah: [['auth.boot', {}], ['beranda.data', {}], ['absen.hariIni', {}]] }), j.form).then(function (r) { Sesi.token(r.data.token); roti('Password baru tersimpan.', 'ok'); j.selesai = true; j.tutup(); if (wajib) self.lanjut(); }, function () { });
      }, tutup: function () { self._gp = false; if (wajib && Sesi.boot && Sesi.boot.me.wajib_ganti) { Sesi.hapus(); self.layarMasuk(); } } });
  },

  /* ------------------------------------------------ pasang aplikasi (PWA) */
  terpasang: function () { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; },
  ios: function () { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); },
  bisaPasang: function () { return !this.terpasang() && (!!this.pasang || this.ios()); },
  pasangApp: function () {
    if (this.pasang) { var p = this.pasang; p.prompt(); p.userChoice.then(function (r) { if (r.outcome === 'accepted') App.pasang = null; }); return; }
    Jendela.buka({ judul: 'Pasang aplikasi', kelas: 'kecil-j', isi: this.terpasang() ? catatan('Aplikasi sudah terpasang di perangkat ini.', 'ok') : this.ios() ? '<p>Di iPhone, buka lewat <b>Safari</b>, lalu:</p><ol style="padding-left:20px;display:grid;gap:8px"><li>Ketuk tombol <b>Bagikan</b> (kotak dengan panah ke atas).</li><li>Pilih <b>Tambahkan ke Layar Utama</b>.</li><li>Ketuk <b>Tambah</b>.</li></ol>' : '<p><b>Laptop (Chrome/Edge):</b> klik ikon pasang di ujung kanan kolom alamat.</p><p><b>Android (Chrome):</b> menu titik tiga → <b>Instal aplikasi</b> atau <b>Tambahkan ke layar utama</b>.</p>' });
  }
};
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.pasang = e; var b = $('#tbPasang'); if (b) b.hidden = false; });
window.addEventListener('appinstalled', function () { App.pasang = null; roti('Aplikasi terpasang. Buka dari ikon di layar utama.', 'ok'); });

/* aksi yang tersedia di semua halaman (awalan _) */
var AKSI = {
  _bukaLaci: function () { document.body.classList.add('laci-buka'); }, _tutupLaci: function () { App.tutupLaci(); },
  _keluar: function () { tanya('Keluar dari aplikasi?', Kotak.punya() ? 'Ada absen yang belum terkirim. Sebaiknya tunggu sampai terkirim dulu.' : 'Anda perlu memasukkan password lagi untuk masuk.', 'Keluar').then(function (y) { if (y) { Sesi.hapus(); Object.keys(HST).forEach(function (k) { delete HST[k]; }); Object.keys(Mini).forEach(function (k) { delete Mini[k]; }); _berkas = {}; App.layarMasuk(); } }); },
  _menuCepat: function (b, e) { var p = $('.pop'); if (p) { p.remove(); return; } p = document.createElement('div'); p.className = 'pop'; p.innerHTML = '<a href="#/profil">' + ikon('user') + 'Profil saya</a><button data-aksi="_segarkan">' + ikon('refresh-cw') + 'Segarkan data</button><button data-aksi="_ganti">' + ikon('key-round') + 'Ganti password</button>' + (App.terpasang() ? '' : '<button data-aksi="_pasang">' + ikon('smartphone') + 'Pasang aplikasi</button>') + '<button data-aksi="_keluar">' + ikon('log-out') + 'Keluar</button>'; $('.utama').appendChild(p); e.stopPropagation(); setTimeout(function () { document.addEventListener('click', function t() { p.remove(); document.removeEventListener('click', t); }); }, 0); },
  _segarkan: function (b) { var c = App.ctx; if (!c) return; Sesi.segarkanBoot(); kerja(b, Data.segarkan(c.req || [])).then(function () { if (!c.basi()) App.ulang(); roti('Data terbaru sudah dimuat.', 'ok'); }, function () { }); },
  _bahasa: function (b) { b.classList.add('sibuk'); Bahasa.ganti(b.dataset.v); },
  _ulang: function () { App.buka(); }, _ganti: function () { App.gantiPassword(false); }, _pasang: function () { App.pasangApp(); },
  _lihatSandi: function (b) { var i = b.previousElementSibling, t = i.type === 'password'; i.type = t ? 'text' : 'password'; b.innerHTML = ikon(t ? 'eye-off' : 'eye'); },
  _peta: function (b) { window.open(petaUrl(b.dataset.lat, b.dataset.lng), '_blank', 'noopener'); }
};
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-aksi]'); if (!b || b.closest('.tirai')) return; var n = b.dataset.aksi, h = App.ctx && Hal[App.ctx.id];
  if (AKSI[n]) { AKSI[n](b, e); return; } if (h && h.aksi && h.aksi[n]) h.aksi[n](b, App.ctx, e);
});
document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-aksi]')) e.target.click(); });
document.addEventListener('change', function (e) { var h = App.ctx && Hal[App.ctx.id]; if (h && h.ubah && $('#app').contains(e.target) && !e.target.closest('.tirai')) h.ubah(e.target, App.ctx, e); });
document.addEventListener('input', function (e) { var h = App.ctx && Hal[App.ctx.id]; if (h && h.ketik && $('#app').contains(e.target) && !e.target.closest('.tirai')) h.ketik(e.target, App.ctx); });
document.addEventListener('submit', function (e) { if (e.target.closest('.tirai')) return; e.preventDefault(); if (e.target.getAttribute('id') === 'fMasuk') { App.masuk(e.target); return; } var h = App.ctx && Hal[App.ctx.id]; if (h && h.kirim) h.kirim(e.target, App.ctx); });
document.addEventListener('focusout', function () { setTimeout(function () { App.susulan(); }, 200); });
/* niat: kursor/jari menyentuh tautan → data diambil 100–300 ms sebelum klik selesai */
var _niat = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) { document.addEventListener(ev, function (e) {
  if (!Sesi.boot || !e.target.closest) return; var a = e.target.closest('a[href^="#/"]'), s = e.target.closest('[data-siap]'), d = null, k;
  if (s) { k = s.dataset.siap; try { d = JSON.parse(k); } catch (x) { return; } } else if (a) { k = a.getAttribute('href'); var h = k.slice(2).split('?')[0]; if (Hal[h] && Hal[h].muat && k.indexOf('?') < 0) d = Hal[h].muat({}, { id: h, q: {}, st: HST[h] || {} }); }
  if (!d || Date.now() - (_niat[k] || 0) < 20000) return; _niat[k] = Date.now(); Data.siapkan(d, true);
}, { passive: true }); });
