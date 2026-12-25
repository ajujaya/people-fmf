/* hal-absen.js — absen masuk/pulang: kamera depan langsung, GPS, jam server */
'use strict';
var Kamera = {
  aliran: null, mulai: function (v) { var s = this; this.minta = true; if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject({ name: 'TidakAda' }); return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 960 }, height: { ideal: 1280 } } }).then(function (a) { if (!s.minta) { a.getTracks().forEach(function (t) { t.stop(); }); return; } s.aliran = a; v.srcObject = a; return v.play().catch(function () { }); }); },
  mati: function () { this.minta = false; if (this.aliran) this.aliran.getTracks().forEach(function (t) { t.stop(); }); this.aliran = null; }
};
var Gps = {
  pos: null, galat: '', id: null, mulai: function (cb) { var s = this; this.galat = ''; if (!navigator.geolocation) { this.galat = 'Perangkat ini tidak punya GPS.'; cb(); return; } this.stop(); this.id = navigator.geolocation.watchPosition(function (p) { s.pos = { lat: p.coords.latitude, lng: p.coords.longitude, ak: p.coords.accuracy, t: Date.now() }; s.galat = ''; cb(); }, function (e) { s.galat = e.code === 1 ? 'Izin lokasi ditolak.' : 'Lokasi belum ditemukan. Pastikan GPS menyala.'; cb(); }, { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 }); },
  stop: function () { if (this.id !== null) navigator.geolocation.clearWatch(this.id); this.id = null; }, segar: function () { return this.pos && Date.now() - this.pos.t < 120000 ? this.pos : null; }
};
var _detak = null;
halaman('absen', {
  judul: function (ctx) { var d = Data.intip('absen.hariIni', {}); return { judul: 'Absen Harian', sub: d && d.jam_masuk ? 'Jadwal ' + d.jam_masuk + '–' + d.jam_pulang + ' WIB' : 'Foto dan lokasi dicatat', kembali: matchMedia('(max-width:900px)').matches ? '#/beranda' : '' }; },
  muat: function () { return [['absen.hariIni', {}]]; },
  gambar: function (ctx, r) {
    var d = r[0]; if (d.sistem) return '<section class="kartu">' + kosong('camera', 'Akun sistem tidak perlu absen', 'Menu ini dipakai karyawan.') + '</section>';
    return '<div class="abs"><section class="kam" id="kam"><video playsinline muted autoplay></video><div class="ka"><div><p class="jam angka" id="jamS">--:--:--</p><p class="kecil">' + F.tglH(Jam.hariIni()) + ' · Jam server</p></div><span class="pil mr" id="stKam">' + ikon('camera') + 'Menyalakan…</span></div><div class="oval"></div><div class="kb" id="stGps">' + ikon('map-pin') + '<div><b>Mencari lokasi…</b>Aktifkan GPS di perangkat Anda</div></div></section><div class="tumpuk" id="absKanan" style="gap:16px"></div></div>';
  },
  siap: function (ctx) {
    this.kanan(ctx); clearInterval(_detak); var tik = function () { var j = $('#jamS'); if (j) j.textContent = Jam.teks().slice(11); }; tik(); _detak = setInterval(tik, 1000);
    this.nyala(ctx);
  },
  segarkan: function (ctx) { this.kanan(ctx); },
  lepas: function () { Kamera.mati(); Gps.stop(); clearInterval(_detak); },
  nyala: function (ctx) {
    var d = ctx.data[0], self = this, k = $('#kam'); if (!k || d.sistem) return; if ((d.sisi === 'selesai' || Kotak.punya()) && !ctx.st.paksa) { this.lepasKamera(d); return; }
    var ps = $('.pesan', k); if (ps) ps.remove();
    Kamera.mulai($('video', k)).then(function () { if (ctx.basi()) return; ctx.kamera = true; $('#stKam').innerHTML = ikon('camera') + 'Kamera aktif'; self.tombol(ctx); }, function (e) {
      if (ctx.basi()) return; ctx.kamera = false; $('#stKam').innerHTML = ikon('ban') + 'Kamera mati'; var t = e.name === 'NotAllowedError' ? ['Izin kamera ditolak', 'Ketuk ikon gembok/setelan di kolom alamat, izinkan <b>Kamera</b> dan <b>Lokasi</b>, lalu coba lagi.'] : e.name === 'NotFoundError' || e.name === 'TidakAda' ? ['Kamera tidak ditemukan', 'Buka aplikasi ini dari HP yang punya kamera depan.'] : ['Kamera tidak bisa dibuka', 'Tutup aplikasi lain yang memakai kamera, lalu coba lagi.'];
      k.insertAdjacentHTML('beforeend', '<div class="pesan">' + ikon('camera', 'i28') + '<b class="h2">' + t[0] + '</b><p>' + t[1] + '</p><button class="tb k" data-aksi="ulangKamera">' + ikon('refresh-cw') + 'Coba lagi</button></div>'); self.tombol(ctx);
    });
    Gps.mulai(function () { if (!ctx.basi()) self.gps(ctx); }); this.gps(ctx);
  },
  lepasKamera: function (d) { Kamera.mati(); var k = $('#kam'), p = Kotak.punya(), v = p && p.foto; if (!k) return; $('#stKam').innerHTML = ikon('circle-check') + (p ? 'Mengirim' : 'Selesai'); if ($('.pesan', k)) $('.pesan', k).remove(); if (v) k.insertAdjacentHTML('beforeend', '<img src="' + v + '" alt="Foto absen">'); else k.insertAdjacentHTML('beforeend', '<div class="pesan">' + ikon('circle-check', 'i28') + '<b class="h2">Absen hari ini lengkap</b><p>Sampai ketemu di hari kerja berikutnya.</p></div>'); },
  gps: function (ctx) { var g = $('#stGps'), p = Gps.segar(); if (!g) return; g.innerHTML = ikon('map-pin') + (p ? '<div><b>GPS terkunci · Akurasi ±' + Math.round(p.ak) + ' m</b>' + p.lat.toFixed(5) + ', ' + p.lng.toFixed(5) + '</div>' : '<div><b>' + (Gps.galat || 'Mencari lokasi…') + '</b>' + (Gps.galat ? 'Nyalakan GPS dan izinkan lokasi untuk aplikasi ini.' : 'Tunggu sebentar, biasanya beberapa detik') + '</div>'); this.tombol(ctx); },
  tombol: function (ctx) { var b = $('#tbAbsen'); if (!b) return; var siap = ctx.kamera && Gps.segar(); b.disabled = !siap; $('#ketAbsen').textContent = siap ? '' : !ctx.kamera ? 'Menunggu kamera…' : 'Menunggu lokasi GPS…'; },
  kanan: function (ctx) {
    var d = ctx.data[0], el = $('#absKanan'); if (!el || d.sistem) return; var b = d.baris, p = Kotak.punya(), o = '', fokus = document.activeElement && el.contains(document.activeElement);
    if (fokus && !p) return;
    if (p) o += '<section class="kartu" style="display:grid;gap:10px;justify-items:center;text-align:center"><span class="pi" style="width:56px;height:56px;border-radius:50%">' + ikon('cloud-upload', 'i24') + '</span><b class="h2">' + (Kotak.sibuk ? 'Mengirim absen ' + p.sisi + '…' : 'Menunggu sinyal') + '</b><p class="redup-t">Foto diambil ' + p.jam_teks + '. Tersimpan di HP dan dikirim otomatis. Anda boleh pindah menu.</p></section>';
    else if (d.sisi !== 'selesai') {
      if (d.sisi === 'pulang' && d.ikut_driver) o += '<section class="kartu rapat">' + isian('Ikut driver hari ini? (opsional)', '<select class="in" name="ikut" data-aman>' + opsi(d.driver, ctx.st.ikut, 'Tidak ikut driver') + '</select>', 'Kalau ikut, uang makan mengikuti jam pulang driver dan lembur hari itu tidak dihitung.') + '</section>';
      if (d.tanggal !== Jam.hariIni()) o += catatan('Ini untuk shift tanggal <b>' + F.tgl(d.tanggal) + '</b>.', 'in-f');
      o += '<button class="tb u xl penuh" id="tbAbsen" data-aksi="kirim" disabled>' + ikon('camera', 'i20') + (d.sisi === 'masuk' ? 'Absen Masuk Sekarang' : 'Absen Pulang Sekarang') + '</button><p class="kecil redup-t tengah" id="ketAbsen" style="min-height:16px"></p>';
    }
    var baris = function (n, w, al, lt, lg, f) { return '<div class="sel"><div class="baris"><span class="kecil redup-t">' + n + '</span><b class="ujung h2 angka">' + F.jam(w) + '</b></div>' + (w ? '<p class="kecil redup-t">' + esc(al || 'Lokasi tercatat') + '</p>' + (lt ? '<a class="peta" href="' + petaUrl(lt, lg) + '" target="_blank" rel="noopener">' + ikon('map-pin') + 'Buka peta</a>' : '') : '') + '</div>'; };
    o += '<section class="kartu rapat"><div class="krow"><h2 class="kj">' + (d.tanggal === Jam.hariIni() ? 'Hari ini' : F.tgl(d.tanggal)) + '</h2>' + (d.kerja ? pil(d.jam_masuk + '–' + d.jam_pulang, 'pk') : pil(d.libur || 'Bukan hari kerja')) + '</div><div class="tumpuk8">' + baris('Masuk', b && b.masuk, b && b.alamat_masuk, b && b.lat_masuk, b && b.lng_masuk) + baris('Pulang', b && b.pulang, b && b.alamat_pulang, b && b.lat_pulang, b && b.lng_pulang) + (b && b.telat ? catatan('Telat ' + F.menit(b.telat) + ', potongan ' + F.rp(b.potongan) + '.') : '') + (b && b.makan_ket ? catatan('Uang makan ' + F.rp(b.makan) + ' · ' + esc(b.makan_ket), b.makan ? 'ok' : 'in-f') : '') + '</div><p class="kecil redup-t" style="margin-top:10px">' + (d.toleransi ? 'Toleransi telat ' + d.toleransi + ' menit. ' : '') + 'Lupa absen? Hubungi HR untuk koreksi.</p></section>';
    el.innerHTML = o; this.tombol(ctx);
  },
  ubah: function (el, ctx) { if (el.name === 'ikut') ctx.st.ikut = el.value; },
  aksi: {
    ulangKamera: function (b, ctx) { Hal.absen.nyala(ctx); },
    kirim: function (b, ctx) {
      var d = ctx.data[0], v = $('#kam video'), g = Gps.segar(); if (!g || !ctx.kamera || !v.videoWidth) return;
      var lanjut = function () {
        if (!v.videoWidth) return; var c = document.createElement('canvas'), w = v.videoWidth, h = v.videoHeight, k = Math.min(1, 640 / Math.max(w, h)); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
        var foto = c.toDataURL('image/jpeg', .72), ikut = d.sisi === 'pulang' && d.ikut_driver ? ctx.st.ikut || '' : ''; if (foto.length < 2000) { roti('Foto gagal diambil. Coba lagi.', 'er'); return; }
        Kotak.tambah({ kiriman: acakId(), foto: foto, lat: g.lat, lng: g.lng, akurasi: g.ak, jam_ambil: Math.round(Jam.ms()), jam_teks: Jam.teks().slice(11, 16), sisi: d.sisi, tanggal: d.tanggal, ikut_driver_id: ikut }); ctx.st.ikut = ''; Hal.absen.lepasKamera(d); Hal.absen.kanan(ctx);
      };
      if (d.sisi === 'pulang' && d.kerja && Jam.teks().slice(0, 16) < d.pulang_pada) tanya('Belum jam pulang', 'Jadwal pulang Anda pukul <b>' + d.jam_pulang + '</b>. Absen pulang hanya bisa sekali dan hanya HR yang bisa mengoreksi.', 'Tetap absen pulang').then(function (y) { if (y) lanjut(); }); else lanjut();
    }
  }
});
/* hasil kiriman absen diberitahukan di halaman mana pun pengguna berada */
Kotak.pendengar = function (jenis, p, x) { if (jenis === 'ok') { if (navigator.vibrate) navigator.vibrate(80); var b = x.baris, m = p.sisi === 'masuk' ? 'Absen masuk ' + F.jam(b.masuk) + (b.telat ? '. Telat ' + F.menit(b.telat) + ', potongan ' + F.rp(b.potongan) + '.' : b.lewat ? '. Telat ' + b.lewat + ' menit, masih dalam toleransi.' : '. Tepat waktu.') : 'Absen pulang ' + F.jam(b.pulang) + (b.makan ? '. Uang makan ' + F.rp(b.makan) + '.' : '.'); roti(m, b.telat && p.sisi === 'masuk' ? 'aw' : 'ok'); } if (jenis === 'gagal') roti('Absen ' + p.sisi + ' ditolak: ' + x.message, 'er'); if (App.ctx && App.ctx.id === 'absen') { var d = Data.intip('absen.hariIni', {}); if (d) App.ctx.data = [d]; Hal.absen.kanan(App.ctx); if (jenis === 'gagal') Hal.absen.nyala(App.ctx); } else if (jenis === 'ok') App.ulang(); };
