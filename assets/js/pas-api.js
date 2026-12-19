/*
 * PT Prima Armada Samudra - LAPISAN DATA (user, hak akses, inbox, dokumen, log, terbit)
 *
 * Satu pintu untuk semua data yang bukan isi halaman:
 *   - MODE DEMO   (PAS_CONFIG.apiUrl kosong): disimpan di localStorage browser ini.
 *                 User & kata sandi contoh terlihat di kode ini, jadi JANGAN dipakai
 *                 untuk data asli pelamar/customer.
 *   - MODE GOOGLE (PAS_CONFIG.apiUrl diisi): semua permintaan dikirim ke Google Apps Script
 *                 (google-apps-script/Code.gs). Login, hak akses, dan dokumen dicek di server.
 *
 * Semua fungsi mengembalikan Promise, sehingga panel admin tidak perlu tahu mode mana yang aktif.
 */
(function (g) {
  'use strict';
  var CFG = g.PAS_CONFIG = g.PAS_CONFIG || {};
  var API = String(CFG.apiUrl || '').trim();
  var MODE = API ? 'google' : 'demo';
  var K_SESI = 'pas_sesi_v2', K_DEMO = 'pas_demo_v2', K_DATA = 'pas_data_v1', K_PUB = 'pas_pub_cache';
  var LAMA_SESI = 12 * 3600 * 1000;

  /* ------------------------------------------------------------ daftar hak akses */
  var IZIN = [
    ['web.edit', 'Edit isi website', 'Teks, foto, warna, urutan bagian, tambah/hapus kotak'],
    ['web.terbit', 'Terbitkan website', 'Tombol Terbitkan / unduh website + perubahan'],
    ['konten.berita', 'Kelola berita', 'Tambah, ubah, hapus berita di halaman Media'],
    ['konten.lowongan', 'Kelola lowongan', 'Tambah, ubah, tutup lowongan di halaman Karir'],
    ['inbox.customer', 'Inbox customer', 'Melihat permintaan penawaran dari halaman Kontak'],
    ['inbox.pelamar', 'Inbox pelamar', 'Melihat lamaran kerja dari halaman Karir'],
    ['inbox.dokumen', 'Buka dokumen pelamar', 'Membuka / mengunduh CV, KTP, buku pelaut, sertifikat'],
    ['inbox.proses', 'Proses inbox', 'Mengubah status dan menulis catatan pada inbox yang bisa dilihat'],
    ['user.kelola', 'Kelola user & hak akses', 'Membuat user, mengatur peran dan hak, menonaktifkan user'],
    ['log.lihat', 'Lihat log aktivitas', 'Riwayat siapa mengubah apa dan kapan']
  ];
  var SEMUA = IZIN.map(function (x) { return x[0]; });
  var PERAN_AWAL = {
    superadmin: { nama: 'Super Admin', kunci: true, izin: SEMUA.slice() },
    admin: { nama: 'Admin Web', izin: ['web.edit', 'web.terbit', 'konten.berita', 'konten.lowongan', 'log.lihat'] },
    marketing: { nama: 'Marketing', izin: ['inbox.customer', 'inbox.proses', 'konten.berita'] },
    crewing: { nama: 'Crewing / HR', izin: ['inbox.pelamar', 'inbox.dokumen', 'inbox.proses', 'konten.lowongan'] },
    manajemen: { nama: 'Manajemen (lihat saja)', izin: ['inbox.customer', 'inbox.pelamar', 'log.lihat'] }
  };
  // sidik = sha256('pas:' + user + ':' + sandi)
  var USER_AWAL = [
    { username: 'superadmin', nama: 'Super Admin', peran: 'superadmin', aktif: true, sidik: '7db5c7726de87b62fe4357cf59d396fc7950256e65eb17f437ea6b478f37fefe' },
    { username: 'admin', nama: 'Admin Web', peran: 'admin', aktif: true, sidik: 'f33f5e538e673e2305f88b951d9648985e3270c4ab7cdd342a09f6a6b0bc3ffb' },
    { username: 'marketing', nama: 'Tim Marketing', peran: 'marketing', aktif: true, sidik: 'fa718d2c4028164c73b4ee8523668f9da3f91f1fd522df884c50fa12a6f8f49d' },
    { username: 'crewing', nama: 'Tim Crewing', peran: 'crewing', aktif: true, sidik: '3a85e8276479c8b0a0c17b8efc583d3e7fb31c913b53b1c354ac1eac58776820' },
    { username: 'manajemen', nama: 'Manajemen', peran: 'manajemen', aktif: true, sidik: '633578a0c33700dfe3821ce577ca182c3d74663e07169c1d9cbcb3e7cc85786a' }
  ];
  var DEMO_SANDI = [['superadmin', 'super123'], ['admin', 'admin123'], ['marketing', 'marketing123'], ['crewing', 'crewing123'], ['manajemen', 'manajemen123']];

  var STATUS = {
    pesan: ['Baru', 'Diproses', 'Penawaran dikirim', 'Selesai', 'Batal'],
    lamaran: ['Baru', 'Disaring', 'Interview', 'Diterima', 'Ditolak']
  };
  var IZIN_INBOX = { pesan: 'inbox.customer', lamaran: 'inbox.pelamar' };

  /* ------------------------------------------------------------ util */
  function baca(k, awal) { try { var v = JSON.parse(g.localStorage.getItem(k)); return v == null ? awal : v; } catch (e) { return awal; } }
  function tulis(k, v) { g.localStorage.setItem(k, JSON.stringify(v)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function kini() { return new Date().toISOString(); }
  function gagal(pesan, kode) { var e = new Error(pesan); e.kode = kode || 'gagal'; return Promise.reject(e); }

  // SHA-256 (cadangan bila crypto.subtle tidak tersedia, mis. dibuka dari file lokal tertentu)
  function sha256Murni(ascii) {
    function r(v, n) { return (v >>> n) | (v << (32 - n)); }
    var H = [], k = [], hasil = '', words = [], bitLen = ascii.length * 8, i, j;
    var hash = H.slice(0), isP = {};
    for (var c = 2, n = 0; n < 64; c++) {
      if (!isP[c]) { for (i = 0; i < 313; i += c) isP[i] = c; hash[n] = (Math.pow(c, .5) * 4294967296) | 0; k[n++] = (Math.pow(c, 1 / 3) * 4294967296) | 0; }
    }
    hash = hash.slice(0, 8);
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((bitLen / 4294967296) | 0); words[words.length] = bitLen;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), old = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i] +
          (w[i] = (i < 16) ? w[i] : (w[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; hasil += (b < 16 ? 0 : '') + b.toString(16); }
    return hasil;
  }
  function sha256(teks) {
    var utf8 = unescape(encodeURIComponent(teks));
    try {
      if (g.crypto && g.crypto.subtle && g.TextEncoder) {
        return g.crypto.subtle.digest('SHA-256', new TextEncoder().encode(teks)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        }, function () { return sha256Murni(utf8); });
      }
    } catch (e) { /* jatuh ke cadangan */ }
    return Promise.resolve(sha256Murni(utf8));
  }
  function sidikSandi(user, sandi) { return sha256('pas:' + String(user).toLowerCase() + ':' + sandi); }

  /* ------------------------------------------------------------ sesi */
  function sesi() {
    var s = baca(K_SESI, null);
    if (!s || !s.user || (s.exp || 0) < Date.now()) return null;
    // login berlaku per tab: tab baru (atau browser dibuka lagi) wajib login ulang lewat Alt + Shift + L
    try { if (g.sessionStorage.getItem('pas_tab_login') !== '1') return null; } catch (e) { return null; }
    return s;
  }
  function simpanSesi(token, user) {
    var s = { token: token, user: user, exp: Date.now() + LAMA_SESI };
    tulis(K_SESI, s);
    try { g.sessionStorage.setItem('pas_tab_login', '1'); } catch (e) { /* abaikan */ }
    // kompatibel dengan skrip lama (tombol Edit halaman, tabel domain)
    try {
      if (user.izin.indexOf('web.edit') >= 0) { g.localStorage.setItem('pas_admin_login', String(s.exp)); g.sessionStorage.setItem('pas_admin_session', '1'); }
      else { g.localStorage.removeItem('pas_admin_login'); g.sessionStorage.removeItem('pas_admin_session'); }
    } catch (e) { /* abaikan */ }
    return s;
  }
  function hapusSesi() {
    try { g.localStorage.removeItem(K_SESI); g.localStorage.removeItem('pas_admin_login'); g.sessionStorage.removeItem('pas_admin_session'); g.sessionStorage.removeItem('pas_tab_login'); } catch (e) { /* abaikan */ }
  }
  function boleh(izin) {
    var s = sesi();
    return !!(s && s.user && s.user.izin && s.user.izin.indexOf(izin) >= 0);
  }

  /* ------------------------------------------------------------ MODE GOOGLE */
  function panggil(aksi, isi) {
    var s = sesi();
    var badan = { aksi: aksi, token: s ? s.token : '' };
    Object.keys(isi || {}).forEach(function (k) { badan[k] = isi[k]; });
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(badan), redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('Server Google menjawab ' + r.status); return r.json(); })
      .then(function (j) {
        if (j && j.ok) return j.data;
        if (j && j.kode === 'sesi') hapusSesi();
        var e = new Error((j && j.pesan) || 'Permintaan ditolak server.'); e.kode = (j && j.kode) || 'gagal'; throw e;
      });
  }

  /* ------------------------------------------------------------ MODE DEMO: penyimpanan */
  function demo() {
    var d = baca(K_DEMO, null);
    if (!d || !d.users) {
      d = { users: JSON.parse(JSON.stringify(USER_AWAL)), peran: JSON.parse(JSON.stringify(PERAN_AWAL)), log: [] };
      tulis(K_DEMO, d);
    }
    // pastikan peran Super Admin selalu punya semua hak (termasuk hak baru)
    d.peran.superadmin = { nama: 'Super Admin', kunci: true, izin: SEMUA.slice() };
    return d;
  }
  function simpanDemo(d) { tulis(K_DEMO, d); }
  function dataSitus() { return baca(K_DATA, {}); }
  function koleksi(jenis) { var d = dataSitus(); return Array.isArray(d[jenis]) ? d[jenis] : []; }
  function simpanKoleksi(jenis, list) { var d = dataSitus(); d[jenis] = list; tulis(K_DATA, d); }
  function userPublik(u, d) {
    var p = d.peran[u.peran] || { nama: u.peran, izin: [] };
    return { username: u.username, nama: u.nama, peran: u.peran, namaPeran: p.nama, izin: p.izin.slice() };
  }
  function catatDemo(aksi, detail, siapa) {
    var d = demo(), s = sesi();
    d.log.unshift({ waktu: kini(), user: siapa || (s ? s.user.username : 'tamu'), aksi: aksi, detail: detail || '' });
    if (d.log.length > 600) d.log.length = 600;
    try { simpanDemo(d); } catch (e) { /* penyimpanan penuh */ }
  }
  function wajib(izin) { if (!boleh(izin)) return gagal('Anda tidak punya hak untuk tindakan ini.', 'izin'); return null; }

  /* ------------------------------------------------------------ PDF contoh (untuk data dummy) */
  function pdfContoh(judul, nama) {
    var t = (judul + ' - ' + nama).replace(/[()\\]/g, ' ');
    var isi = 'BT /F1 22 Tf 60 760 Td (' + t + ') Tj 0 -34 Td /F1 13 Tf (DOKUMEN CONTOH - data dummy untuk mencoba fitur inbox.) Tj ' +
      '0 -20 Td (Bukan dokumen asli.) Tj ET';
    var obj = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
      '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
      '<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
    ];
    var out = '%PDF-1.4\n', pos = [];
    obj.forEach(function (o, i) { pos.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xref = out.length;
    out += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n';
    pos.forEach(function (p) { out += ('0000000000' + p).slice(-10) + ' 00000 n \n'; });
    out += 'trailer\n<< /Size ' + (obj.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return 'data:application/pdf;base64,' + btoa(out);
  }
  function dok(label, nama) {
    var data = pdfContoh(label, nama);
    var file = label.replace(/[^A-Za-z0-9]+/g, '_') + '_' + nama.split(' ')[0] + '.pdf';
    return { label: label, nama: file, tipe: 'application/pdf', ukuran: Math.round(data.length * 0.75), data: data };
  }
  function hariLalu(n, jam) { var d = new Date(); d.setDate(d.getDate() - n); d.setHours(jam || 9, (n * 17) % 60, 0, 0); return d.toISOString(); }

  function isiContoh() {
    var pesan = [
      { nama: 'Bambang Wicaksono', perusahaan: 'PT Contoh Energi Borneo (contoh)', email: 'bambang@contoh-energi.example', hp: '0812-0000-1101',
        muat: 'Jetty Samarinda', bongkar: 'Muara Berau (transhipment)', muatan: 'Batubara', volume: '7.500', tanggal: 'Minggu ke-2 bulan depan',
        pesan: 'Mohon penawaran 1 set tug & barge 300 ft untuk 3 trip per bulan, kontrak 6 bulan.', status: 'Baru', dibuat: hariLalu(0, 8) },
      { nama: 'Lestari Ayuningtyas', perusahaan: 'CV Contoh Mineral Lestari (contoh)', email: 'lestari@contoh-mineral.example', hp: '0813-0000-2202',
        muat: 'Pelabuhan Banjarmasin', bongkar: 'Taboneo Anchorage', muatan: 'Bijih mineral (ore)', volume: '5.000', tanggal: 'Akhir bulan ini',
        pesan: 'Kargo bijih mineral curah, butuh barge 270 ft. Apakah tersedia jadwal akhir bulan?', status: 'Diproses', dibuat: hariLalu(2, 10),
        catatan: [{ waktu: hariLalu(1, 14), user: 'marketing', teks: 'Sudah telepon, minta data draft sungai & jadwal muat.' }] },
      { nama: 'Hendra Saputra', perusahaan: 'PT Contoh Agro Kalimantan (contoh)', email: 'hendra@contoh-agro.example', hp: '0811-0000-3303',
        muat: 'Sungai Barito (jetty mitra)', bongkar: 'Pelabuhan Banjarmasin', muatan: 'Pasir silika', volume: '6.000', tanggal: 'Fleksibel',
        pesan: 'Permintaan harga per MT untuk pasir silika, rutin 2 kali per bulan.', status: 'Penawaran dikirim', dibuat: hariLalu(5, 9),
        catatan: [{ waktu: hariLalu(3, 11), user: 'marketing', teks: 'Penawaran No. CONTOH/PNW/001 dikirim lewat email.' }] },
      { nama: 'Yohanes Siregar', perusahaan: 'PT Contoh Logistik Nusantara (contoh)', email: 'yohanes@contoh-logistik.example', hp: '0815-0000-4404',
        muat: 'Jetty Samarinda', bongkar: 'Muara Pantai (transhipment)', muatan: 'Batubara', volume: '8.000', tanggal: 'Sudah berjalan',
        pesan: 'Perpanjangan charter bulan depan dengan armada yang sama.', status: 'Selesai', dibuat: hariLalu(12, 13) }
    ];
    var lamaran = [
      { nama: 'Andi Pratama', posisi: 'Nakhoda (Master) Tug', email: 'andi.pratama@contoh.example', hp: '0812-1111-0001', lahir: '1984-03-12', domisili: 'Samarinda',
        sertifikat: 'ANT-III', pengalaman: '9', kapal_terakhir: 'Tug 28 m, 2x1.200 HP', pesan: 'Pengalaman 9 tahun di tug & barge batubara rute Mahakam.',
        status: 'Baru', dibuat: hariLalu(0, 7), dokumen: ['CV', 'KTP', 'Buku Pelaut', 'Sertifikat COC ANT-III', 'Medical Check Up'] },
      { nama: 'Rudi Hartono', posisi: 'Kepala Kamar Mesin (KKM)', email: 'rudi.h@contoh.example', hp: '0813-1111-0002', lahir: '1981-08-30', domisili: 'Banjarmasin',
        sertifikat: 'ATT-III', pengalaman: '12', kapal_terakhir: 'Tug 26 m', pesan: 'Siap ditempatkan di Banjarmasin.',
        status: 'Disaring', dibuat: hariLalu(3, 9), dokumen: ['CV', 'KTP', 'Buku Pelaut', 'Sertifikat COC ATT-III', 'Sertifikat BST'],
        catatan: [{ waktu: hariLalu(2, 10), user: 'crewing', teks: 'Dokumen lengkap. Cek referensi ke perusahaan sebelumnya.' }] },
      { nama: 'Dedi Kurniawan', posisi: 'Juru Mudi (Helmsman)', email: 'dedi.k@contoh.example', hp: '0852-1111-0003', lahir: '1993-01-05', domisili: 'Samarinda',
        sertifikat: 'Rating (ANT-D)', pengalaman: '5', kapal_terakhir: 'Tug 24 m', pesan: '',
        status: 'Interview', dibuat: hariLalu(6, 11), dokumen: ['CV', 'KTP', 'Buku Pelaut', 'Sertifikat BST'],
        catatan: [{ waktu: hariLalu(4, 9), user: 'crewing', teks: 'Jadwal interview Senin pukul 10.00 di kantor Samarinda.' }] },
      { nama: 'Slamet Riyadi', posisi: 'Oiler', email: 'slamet.r@contoh.example', hp: '0821-1111-0004', lahir: '1990-11-21', domisili: 'Balikpapan',
        sertifikat: 'Rating (ATT-D)', pengalaman: '3', kapal_terakhir: 'Tug 22 m', pesan: '',
        status: 'Ditolak', dibuat: hariLalu(9, 15), dokumen: ['CV', 'KTP', 'Buku Pelaut'],
        catatan: [{ waktu: hariLalu(8, 9), user: 'crewing', teks: 'Sertifikat BST sudah kedaluwarsa. Disarankan melamar lagi setelah diperbarui.' }] },
      { nama: 'Siti Rahmawati', posisi: 'Staf Operasional (darat)', email: 'siti.r@contoh.example', hp: '0857-1111-0005', lahir: '1996-06-17', domisili: 'Jakarta',
        sertifikat: '-', pengalaman: '4', kapal_terakhir: '-', pesan: 'Lulusan S1 Transportasi Laut, pengalaman di freight forwarder.',
        status: 'Diterima', dibuat: hariLalu(15, 10), dokumen: ['CV', 'KTP', 'Ijazah & Transkrip'],
        catatan: [{ waktu: hariLalu(10, 16), user: 'crewing', teks: 'Lolos interview user. Mulai bekerja awal bulan depan.' }] }
    ];
    var P = koleksi('pesan').filter(function (x) { return !x.contoh; });
    var L = koleksi('lamaran').filter(function (x) { return !x.contoh; });
    pesan.forEach(function (x) { x.id = 'c' + uid(); x.contoh = true; x.riwayat = [{ waktu: x.dibuat, user: 'sistem', status: 'Baru' }]; if (x.status !== 'Baru') x.riwayat.push({ waktu: (x.catatan && x.catatan[0].waktu) || x.dibuat, user: 'marketing', status: x.status }); P.push(x); });
    lamaran.forEach(function (x) {
      x.id = 'c' + uid(); x.contoh = true; x.setuju = true;
      x.dokumen = x.dokumen.map(function (lb) { return dok(lb, x.nama); });
      x.riwayat = [{ waktu: x.dibuat, user: 'sistem', status: 'Baru' }];
      if (x.status !== 'Baru') x.riwayat.push({ waktu: (x.catatan && x.catatan[0].waktu) || x.dibuat, user: 'crewing', status: x.status });
      L.push(x);
    });
    P.sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
    L.sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; });
    simpanKoleksi('pesan', P); simpanKoleksi('lamaran', L);
    var d = demo();
    if (!d.log.length) {
      d.log = [
        { waktu: hariLalu(1, 14), user: 'marketing', aksi: 'Catatan inbox', detail: 'Permintaan penawaran · Lestari Ayuningtyas' },
        { waktu: hariLalu(2, 10), user: 'crewing', aksi: 'Ubah status', detail: 'Lamaran · Rudi Hartono → Disaring' },
        { waktu: hariLalu(4, 9), user: 'crewing', aksi: 'Ubah status', detail: 'Lamaran · Dedi Kurniawan → Interview' },
        { waktu: hariLalu(6, 8), user: 'admin', aksi: 'Edit halaman', detail: 'en/layanan · 3 perubahan' },
        { waktu: hariLalu(7, 16), user: 'superadmin', aksi: 'Tambah user', detail: 'crewing (Crewing / HR)' }
      ];
    }
    d.contoh = true; simpanDemo(d);
  }
  function hapusContoh() {
    simpanKoleksi('pesan', koleksi('pesan').filter(function (x) { return !x.contoh; }));
    simpanKoleksi('lamaran', koleksi('lamaran').filter(function (x) { return !x.contoh; }));
    var d = demo(); d.contoh = 'dihapus'; simpanDemo(d);
  }

  /* ------------------------------------------------------------ fungsi umum */
  var A = {
    mode: MODE,
    IZIN: IZIN,
    STATUS: STATUS,
    IZIN_INBOX: IZIN_INBOX,
    DEMO_SANDI: MODE === 'demo' ? DEMO_SANDI : [],
    sesi: sesi,
    boleh: boleh,

    login: function (username, sandi) {
      username = String(username || '').trim().toLowerCase();
      if (!username || !sandi) return gagal('Isi nama pengguna dan kata sandi.');
      if (MODE === 'google') {
        return panggil('login', { username: username, sandi: sandi }).then(function (r) { return simpanSesi(r.token, r.user).user; });
      }
      var d = demo();
      var u = d.users.filter(function (x) { return x.username === username; })[0];
      return sidikSandi(username, sandi).then(function (h) {
        if (!u || u.sidik !== h) return gagal('Nama pengguna atau kata sandi salah.');
        if (u.aktif === false) return gagal('User ini sedang dinonaktifkan. Hubungi Super Admin.');
        var pub = userPublik(u, d);
        simpanSesi('demo-' + uid(), pub);
        catatDemo('Login', pub.namaPeran, u.username);
        return pub;
      });
    },
    logout: function () {
      var s = sesi();
      if (s) { if (MODE === 'google') panggil('logout', {}).catch(function () {}); else catatDemo('Logout', '', s.user.username); }
      hapusSesi();
    },
    // segarkan hak dari server/penyimpanan (mis. setelah Super Admin mengubah peran)
    segarkan: function () {
      var s = sesi(); if (!s) return Promise.resolve(null);
      if (MODE === 'google') return panggil('saya', {}).then(function (u) { simpanSesi(s.token, u); return u; });
      var d = demo(), u = d.users.filter(function (x) { return x.username === s.user.username; })[0];
      if (!u || u.aktif === false) { hapusSesi(); return Promise.resolve(null); }
      var pub = userPublik(u, d); simpanSesi(s.token, pub); return Promise.resolve(pub);
    },
    gantiSandi: function (lama, baru) {
      var s = sesi(); if (!s) return gagal('Silakan login lagi.', 'sesi');
      if (!baru || baru.length < 8) return gagal('Kata sandi baru minimal 8 karakter.');
      if (MODE === 'google') return panggil('gantiSandi', { lama: lama, baru: baru });
      var d = demo(), u = d.users.filter(function (x) { return x.username === s.user.username; })[0];
      return sidikSandi(u.username, lama).then(function (h) {
        if (h !== u.sidik) return gagal('Kata sandi lama salah.');
        return sidikSandi(u.username, baru).then(function (h2) { u.sidik = h2; simpanDemo(d); catatDemo('Ganti kata sandi', u.username); return true; });
      });
    },

    /* ---- formulir publik: jenis 'pesan' (kontak) atau 'lamaran' (karir) ---- */
    kirim: function (jenis, data) {
      if (STATUS[jenis] == null) return gagal('Jenis formulir tidak dikenal.');
      data = data || {};
      if (MODE === 'google') return panggil('kirim', { jenis: jenis, data: data });
      var it = {};
      Object.keys(data).forEach(function (k) { it[k] = data[k]; });
      it.id = uid(); it.dibuat = kini(); it.status = 'Baru';
      it.riwayat = [{ waktu: it.dibuat, user: 'sistem', status: 'Baru' }];
      // mode demo: browser hanya muat ±5 MB, jadi berkas besar dicatat namanya saja
      (it.dokumen || []).forEach(function (f) { if (f.data && f.data.length > 900000) { f.data = null; f.catatan = 'Mode demo: isi berkas tidak disimpan karena lebih dari 650 KB.'; } });
      var list = koleksi(jenis); list.unshift(it);
      try { simpanKoleksi(jenis, list); }
      catch (e) {
        (it.dokumen || []).forEach(function (f) { f.data = null; f.catatan = 'Mode demo: ruang browser penuh, isi berkas tidak disimpan.'; });
        try { simpanKoleksi(jenis, list); } catch (e2) { return gagal('Ruang penyimpanan browser penuh.'); }
      }
      catatDemo(jenis === 'lamaran' ? 'Lamaran masuk' : 'Permintaan penawaran masuk', (it.nama || '') + (it.posisi ? ' · ' + it.posisi : ''), 'tamu');
      return Promise.resolve({ id: it.id });
    },

    /* ---- inbox (admin) ---- */
    inbox: function (jenis) {
      var t = wajib(IZIN_INBOX[jenis]); if (t) return t;
      if (MODE === 'google') return panggil('inbox', { jenis: jenis });
      // daftar tanpa isi berkas (lebih ringan); isi berkas diambil lewat dokumen()
      return Promise.resolve(koleksi(jenis).map(function (x) {
        var y = {}; Object.keys(x).forEach(function (k) { y[k] = x[k]; });
        y.dokumen = (x.dokumen || []).map(function (f) { return { label: f.label, nama: f.nama, tipe: f.tipe, ukuran: f.ukuran, ada: !!f.data, catatan: f.catatan }; });
        return y;
      }));
    },
    ubahInbox: function (jenis, id, ubah) {
      var t = wajib(IZIN_INBOX[jenis]) || wajib('inbox.proses'); if (t) return t;
      if (MODE === 'google') return panggil('ubahInbox', { jenis: jenis, id: id, ubah: ubah });
      var s = sesi(), list = koleksi(jenis), it = list.filter(function (x) { return x.id === id; })[0];
      if (!it) return gagal('Data tidak ditemukan.');
      var nm = (jenis === 'lamaran' ? 'Lamaran · ' : 'Penawaran · ') + (it.nama || '');
      if (ubah.status && ubah.status !== it.status) {
        it.status = ubah.status;
        it.riwayat = it.riwayat || []; it.riwayat.push({ waktu: kini(), user: s.user.username, status: ubah.status });
        catatDemo('Ubah status', nm + ' → ' + ubah.status);
      }
      if (ubah.catatan) {
        it.catatan = it.catatan || []; it.catatan.push({ waktu: kini(), user: s.user.username, teks: String(ubah.catatan).slice(0, 2000) });
        catatDemo('Catatan inbox', nm);
      }
      simpanKoleksi(jenis, list);
      return Promise.resolve(true);
    },
    hapusInbox: function (jenis, id) {
      var t = wajib('user.kelola'); if (t) return t;
      if (MODE === 'google') return panggil('hapusInbox', { jenis: jenis, id: id });
      var list = koleksi(jenis), it = list.filter(function (x) { return x.id === id; })[0];
      simpanKoleksi(jenis, list.filter(function (x) { return x.id !== id; }));
      catatDemo('Hapus data inbox', (it && it.nama) || id);
      return Promise.resolve(true);
    },
    dokumen: function (id, i) {
      var t = wajib('inbox.dokumen'); if (t) return t;
      if (MODE === 'google') return panggil('dokumen', { id: id, i: i });
      var it = koleksi('lamaran').filter(function (x) { return x.id === id; })[0];
      var f = it && it.dokumen && it.dokumen[i];
      if (!f || !f.data) return gagal((f && f.catatan) || 'Isi berkas tidak tersedia.');
      catatDemo('Buka dokumen', (it.nama || '') + ' · ' + (f.label || f.nama));
      return Promise.resolve({ nama: f.nama, tipe: f.tipe, data: f.data });
    },

    /* ---- user & peran ---- */
    users: function () {
      var t = wajib('user.kelola'); if (t) return t;
      if (MODE === 'google') return panggil('users', {});
      var d = demo();
      return Promise.resolve({ users: d.users.map(function (u) { return { username: u.username, nama: u.nama, peran: u.peran, aktif: u.aktif !== false }; }), peran: d.peran });
    },
    simpanUser: function (u, sandiBaru) {
      var t = wajib('user.kelola'); if (t) return t;
      u.username = String(u.username || '').trim().toLowerCase();
      if (!/^[a-z0-9._-]{3,30}$/.test(u.username)) return gagal('Nama pengguna 3–30 huruf kecil/angka (boleh titik, minus, garis bawah).');
      if (sandiBaru && sandiBaru.length < 8) return gagal('Kata sandi minimal 8 karakter.');
      if (MODE === 'google') return panggil('simpanUser', { user: u, sandi: sandiBaru || '' });
      var d = demo(), ada = d.users.filter(function (x) { return x.username === u.username; })[0], s = sesi();
      if (!d.peran[u.peran]) return gagal('Peran tidak dikenal.');
      if (!ada && !sandiBaru) return gagal('User baru wajib diberi kata sandi awal.');
      if (ada && ada.peran === 'superadmin' && (u.peran !== 'superadmin' || u.aktif === false) &&
          d.users.filter(function (x) { return x.peran === 'superadmin' && x.aktif !== false; }).length <= 1) {
        return gagal('Harus ada minimal satu Super Admin yang aktif.');
      }
      if (ada && s && ada.username === s.user.username && u.aktif === false) return gagal('Anda tidak bisa menonaktifkan akun sendiri.');
      var lanjut = sandiBaru ? sidikSandi(u.username, sandiBaru) : Promise.resolve(null);
      return lanjut.then(function (h) {
        if (ada) { ada.nama = u.nama; ada.peran = u.peran; ada.aktif = u.aktif !== false; if (h) ada.sidik = h; }
        else d.users.push({ username: u.username, nama: u.nama, peran: u.peran, aktif: u.aktif !== false, sidik: h });
        simpanDemo(d);
        catatDemo(ada ? 'Ubah user' : 'Tambah user', u.username + ' (' + d.peran[u.peran].nama + ')' + (h && ada ? ' · kata sandi direset' : ''));
        return true;
      });
    },
    hapusUser: function (username) {
      var t = wajib('user.kelola'); if (t) return t;
      if (MODE === 'google') return panggil('hapusUser', { username: username });
      var d = demo(), s = sesi(), u = d.users.filter(function (x) { return x.username === username; })[0];
      if (!u) return gagal('User tidak ditemukan.');
      if (s && s.user.username === username) return gagal('Anda tidak bisa menghapus akun sendiri.');
      if (u.peran === 'superadmin' && d.users.filter(function (x) { return x.peran === 'superadmin'; }).length <= 1) return gagal('Super Admin terakhir tidak bisa dihapus.');
      d.users = d.users.filter(function (x) { return x.username !== username; });
      simpanDemo(d); catatDemo('Hapus user', username);
      return Promise.resolve(true);
    },
    simpanPeran: function (kunci, nama, izin) {
      var t = wajib('user.kelola'); if (t) return t;
      kunci = String(kunci || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
      if (!kunci) return gagal('Kode peran wajib diisi.');
      if (kunci === 'superadmin') return gagal('Peran Super Admin tidak bisa diubah.');
      izin = (izin || []).filter(function (x) { return SEMUA.indexOf(x) >= 0; });
      if (MODE === 'google') return panggil('simpanPeran', { kunci: kunci, nama: nama, izin: izin });
      var d = demo(), baru = !d.peran[kunci];
      d.peran[kunci] = { nama: nama || kunci, izin: izin };
      simpanDemo(d); catatDemo(baru ? 'Tambah peran' : 'Ubah hak peran', (nama || kunci) + ': ' + (izin.length ? izin.join(', ') : 'tanpa hak'));
      return Promise.resolve(true);
    },
    hapusPeran: function (kunci) {
      var t = wajib('user.kelola'); if (t) return t;
      if (kunci === 'superadmin') return gagal('Peran Super Admin tidak bisa dihapus.');
      if (MODE === 'google') return panggil('hapusPeran', { kunci: kunci });
      var d = demo();
      if (d.users.some(function (u) { return u.peran === kunci; })) return gagal('Masih ada user dengan peran ini. Pindahkan dulu user tersebut.');
      delete d.peran[kunci]; simpanDemo(d); catatDemo('Hapus peran', kunci);
      return Promise.resolve(true);
    },

    /* ---- log ---- */
    log: function () {
      var t = wajib('log.lihat'); if (t) return t;
      if (MODE === 'google') return panggil('log', {});
      return Promise.resolve(demo().log.slice());
    },
    catat: function (aksi, detail) {
      if (MODE === 'google') { if (sesi()) panggil('catat', { aksiCatat: aksi, detail: detail }).catch(function () {}); return; }
      catatDemo(aksi, detail);
    },

    /* ---- isi halaman yang diterbitkan (mode Google) ---- */
    terbitkan: function (isi) {
      var t = wajib('web.terbit'); if (t) return t;
      if (MODE !== 'google') return gagal('Terbit langsung butuh mode Google. Di mode demo pakai "Unduh website + semua perubahan".', 'demo');
      return panggil('terbitkan', { isi: isi }).then(function (r) {
        try { tulis(K_PUB, { ts: r.ts, data: isi }); } catch (e) { /* abaikan */ }
        return r;
      });
    },

    /* ---- terjemahan otomatis (mode Google, LanguageApp) ---- */
    terjemah: function (dari, ke, teks) {
      var t = wajib('web.edit'); if (t) return t;
      if (MODE !== 'google') return gagal('Terjemahan otomatis aktif setelah website tersambung ke Google.', 'demo');
      return panggil('terjemah', { dari: dari, ke: ke, teks: teks }).then(function (r) { return r.hasil; });
    },

    /* ---- data contoh (mode demo) ---- */
    adaContoh: function () { return koleksi('pesan').concat(koleksi('lamaran')).some(function (x) { return x.contoh; }); },
    isiContoh: function () { if (MODE !== 'demo') return; isiContoh(); },
    hapusContoh: function () { if (MODE !== 'demo') return; hapusContoh(); },
    siapkanDemo: function () {
      if (MODE !== 'demo') return;
      var d = demo();
      if (!d.contoh) isiContoh();
    }
  };
  g.PASApi = A;

  /* ------------------------------------------------------------ pengunjung: ambil isi terbitan terbaru (mode Google) */
  if (MODE === 'google') {
    var tag = document.querySelector('script[data-page]');
    if (tag && tag.getAttribute('data-page')) {
      var lokal = null; try { lokal = JSON.parse(g.localStorage.getItem('pas_site_edits_v1')); } catch (e) { /* abaikan */ }
      var draf = lokal && lokal.__ts && boleh('web.edit');
      if (!draf) {
        fetch(API + (API.indexOf('?') < 0 ? '?' : '&') + 'aksi=konten', { redirect: 'follow' })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            if (!j || !j.ok || !j.data || !j.data.ts) return;
            var c = baca(K_PUB, null);
            if (c && c.ts >= j.data.ts) return;
            tulis(K_PUB, { ts: j.data.ts, data: j.data.isi });
            if (!g.sessionStorage.getItem('pas_pub_muat')) { g.sessionStorage.setItem('pas_pub_muat', '1'); location.reload(); }
          })
          .catch(function () { /* tanpa koneksi: tetap tampilkan versi tersimpan */ });
      }
    }
  }
})(window);
