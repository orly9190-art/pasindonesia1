/**
 * PT Prima Armada Samudra - SERVER WEBSITE di Google Apps Script
 *
 * Menyimpan: user & hak akses, inbox customer, lamaran + dokumen pelamar, log aktivitas,
 * dan isi website yang diterbitkan. Semua di Google Sheet ini + Google Drive akun pemilik.
 *
 * CARA PASANG (ringkas, lengkapnya di PANDUAN-GOOGLE.md):
 *   1. Buat Google Sheet baru → Ekstensi → Apps Script → tempel seluruh berkas ini.
 *   2. Pilih fungsi "siapkan" → Jalankan → izinkan akses. Catat kata sandi superadmin di log eksekusi.
 *   3. Terapkan → Penerapan baru → Aplikasi web: jalankan sebagai "Saya", akses "Siapa saja".
 *   4. Salin URL /exec ke assets/js/pas-config.js (apiUrl), unggah ke GitHub.
 *
 * Email notifikasi: Setelan project → Properti skrip → NOTIFY_EMAIL (kosong = tidak kirim email).
 */

var IZIN_SEMUA = ['web.edit', 'web.terbit', 'konten.berita', 'konten.lowongan', 'inbox.customer', 'inbox.pelamar',
  'inbox.dokumen', 'inbox.proses', 'user.kelola', 'log.lihat'];
var PERAN_AWAL = [
  ['superadmin', 'Super Admin', IZIN_SEMUA],
  ['admin', 'Admin Web', ['web.edit', 'web.terbit', 'konten.berita', 'konten.lowongan', 'log.lihat']],
  ['marketing', 'Marketing', ['inbox.customer', 'inbox.proses', 'konten.berita']],
  ['crewing', 'Crewing / HR', ['inbox.pelamar', 'inbox.dokumen', 'inbox.proses', 'konten.lowongan']],
  ['manajemen', 'Manajemen (lihat saja)', ['inbox.customer', 'inbox.pelamar', 'log.lihat']]
];
var STATUS = {
  pesan: ['Baru', 'Diproses', 'Penawaran dikirim', 'Selesai', 'Batal'],
  lamaran: ['Baru', 'Disaring', 'Interview', 'Diterima', 'Ditolak']
};
var IZIN_INBOX = { pesan: 'inbox.customer', lamaran: 'inbox.pelamar' };
// Daftar istilah tetap untuk terjemahan otomatis (bisa ditambah langsung di tab "Istilah").
// Kolom en / zh kosong = istilah tidak diterjemahkan (ditulis sama persis di semua bahasa).
var ISTILAH_AWAL = [
  ['PT Prima Armada Samudra', '', '', 'nama perusahaan'],
  ['PAS', '', '', 'singkatan perusahaan'],
  ['kapal tunda', 'tugboat', '拖轮', ''],
  ['tongkang', 'barge', '驳船', ''],
  ['tug & barge', 'tug & barge', '拖轮与驳船', ''],
  ['batubara', 'coal', '煤炭', 'muatan'],
  ['bijih mineral', 'mineral ore', '矿石', 'muatan'],
  ['transhipment', 'transhipment', '过驳', ''],
  ['GT', '', '', 'gross tonnage'],
  ['RINA', '', '', 'badan klasifikasi'],
  ['COC', '', '', 'sertifikat'], ['COP', '', '', 'sertifikat'], ['BST', '', '', 'sertifikat'],
  ['ISM Code', '', '', ''],
  ['Kalimantan Timur', 'East Kalimantan', '东加里曼丹', ''],
  ['Kalimantan Selatan', 'South Kalimantan', '南加里曼丹', ''],
  ['Jl. Batubara', '', '', 'nama jalan kantor Samarinda'],
  ['Samarinda', '', '', 'kota'], ['Banjarmasin', '', '', 'kota'], ['Jakarta', '', '', 'kota'],
  ['Muara Berau', '', '', 'titik muat'], ['Muara Pantai', '', '', 'titik muat'], ['Taboneo', '', '', 'titik muat'],
  ['Mahakam', '', '', 'sungai'], ['Barito', '', '', 'sungai']
];
var KODE_BAHASA = { id: 'id', en: 'en', zh: 'zh-CN' };
var KOLOM = {
  Users: ['username', 'nama', 'peran', 'aktif', 'sidik', 'garam', 'dibuat'],
  Peran: ['kunci', 'nama', 'izin'],
  Pesan: ['id', 'dibuat', 'status', 'nama', 'perusahaan', 'email', 'hp', 'muat', 'bongkar', 'muatan', 'volume', 'tanggal', 'pesan', 'data_json'],
  Lamaran: ['id', 'dibuat', 'status', 'nama', 'posisi', 'email', 'hp', 'domisili', 'sertifikat', 'pengalaman', 'folder_dokumen', 'data_json'],
  Log: ['waktu', 'user', 'aksi', 'detail'],
  Istilah: ['id', 'en', 'zh', 'keterangan']
};
var SHEET_INBOX = { pesan: 'Pesan', lamaran: 'Lamaran' };
var MAKS_BERKAS = 5 * 1024 * 1024;
var LAMA_SESI = 6 * 3600; // detik (batas CacheService)

/* ============================================================ PENYIAPAN (jalankan sekali) */
function siapkan() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(KOLOM).forEach(function (nama) {
    var sh = ss.getSheetByName(nama) || ss.insertSheet(nama);
    if (sh.getLastRow() === 0) {
      sh.appendRow(KOLOM[nama]);
      sh.getRange(1, 1, 1, KOLOM[nama].length).setFontWeight('bold').setBackground('#0A2240').setFontColor('#FFFFFF');
      sh.setFrozenRows(1);
    }
  });
  var peran = ss.getSheetByName('Peran');
  if (peran.getLastRow() < 2) PERAN_AWAL.forEach(function (p) { peran.appendRow([p[0], p[1], p[2].join(',')]); });
  var ist = ss.getSheetByName('Istilah');
  if (ist.getLastRow() < 2) ISTILAH_AWAL.forEach(function (r) { ist.appendRow(r); });

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('FOLDER_LAMARAN')) props.setProperty('FOLDER_LAMARAN', DriveApp.createFolder('PAS Lamaran (dokumen pelamar)').getId());
  if (!props.getProperty('FOLDER_WEB')) props.setProperty('FOLDER_WEB', DriveApp.createFolder('PAS Website (isi & cadangan)').getId());
  if (props.getProperty('NOTIFY_EMAIL') === null) props.setProperty('NOTIFY_EMAIL', '');

  var users = ss.getSheetByName('Users');
  if (users.getLastRow() < 2) {
    var sandi = Utilities.getUuid().replace(/-/g, '').slice(0, 12);
    var garam = Utilities.getUuid();
    users.appendRow(['superadmin', 'Super Admin', 'superadmin', true, sidik_('superadmin', sandi, garam), garam, new Date()]);
    Logger.log('==============================================');
    Logger.log('Akun pertama  : superadmin');
    Logger.log('Kata sandi    : ' + sandi);
    Logger.log('Segera login dan ganti lewat "Akun saya".');
    Logger.log('==============================================');
  } else {
    Logger.log('Sheet sudah siap. Akun yang ada tidak diubah.');
  }
  ss.getSheets().forEach(function (s) { if (s.getName() === 'Sheet1' && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s); });
}

/* ============================================================ PINTU MASUK */
function doGet(e) {
  var aksi = (e && e.parameter && e.parameter.aksi) || '';
  if (aksi === 'konten') return json_({ ok: true, data: kontenTerbit_() });
  return json_({ ok: true, data: { layanan: 'Website PAS', waktu: new Date().toISOString() } });
}

function doPost(e) {
  var req;
  try { req = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, pesan: 'Permintaan tidak bisa dibaca.' }); }
  try {
    var hasil = jalankan_(req.aksi, req);
    return json_({ ok: true, data: hasil });
  } catch (err) {
    var kode = err && err.kode ? err.kode : 'gagal';
    return json_({ ok: false, kode: kode, pesan: String(err && err.message ? err.message : err) });
  }
}

function jalankan_(aksi, r) {
  switch (aksi) {
    case 'login': return login_(r.username, r.sandi);
    case 'kirim': return kirim_(r.jenis, r.data || {});
  }
  var u = sesi_(r.token);
  switch (aksi) {
    case 'logout': CacheService.getScriptCache().remove('sesi_' + r.token); return true;
    case 'saya': return publik_(u);
    case 'gantiSandi': return gantiSandi_(u, r.lama, r.baru);
    case 'inbox': wajib_(u, IZIN_INBOX[r.jenis]); return daftarInbox_(r.jenis);
    case 'ubahInbox': wajib_(u, IZIN_INBOX[r.jenis]); wajib_(u, 'inbox.proses'); return ubahInbox_(u, r.jenis, r.id, r.ubah || {});
    case 'hapusInbox': wajib_(u, 'user.kelola'); return hapusInbox_(u, r.jenis, r.id);
    case 'dokumen': wajib_(u, 'inbox.dokumen'); return dokumen_(u, r.id, r.i);
    case 'users': wajib_(u, 'user.kelola'); return { users: semuaUser_().map(function (x) { return { username: x.username, nama: x.nama, peran: x.peran, aktif: x.aktif }; }), peran: semuaPeran_() };
    case 'simpanUser': wajib_(u, 'user.kelola'); return simpanUser_(u, r.user || {}, r.sandi || '');
    case 'hapusUser': wajib_(u, 'user.kelola'); return hapusUser_(u, r.username);
    case 'simpanPeran': wajib_(u, 'user.kelola'); return simpanPeran_(u, r.kunci, r.nama, r.izin || []);
    case 'hapusPeran': wajib_(u, 'user.kelola'); return hapusPeran_(u, r.kunci);
    case 'log': wajib_(u, 'log.lihat'); return bacaLog_();
    case 'catat': catat_(u.username, teks_(r.aksiCatat || 'Aktivitas', 80), r.detail); return true;
    case 'terbitkan': wajib_(u, 'web.terbit'); return terbitkan_(u, r.isi);
    case 'terjemah': wajib_(u, 'web.edit'); return terjemah_(u, r.dari, r.ke || [], r.teks || []);
  }
  throw galat_('Aksi tidak dikenal: ' + aksi);
}

/* ============================================================ UTIL */
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function galat_(pesan, kode) { var e = new Error(pesan); e.kode = kode || 'gagal'; return e; }
function sheet_(nama) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nama);
  if (!sh) throw galat_('Sheet "' + nama + '" belum ada. Jalankan fungsi siapkan() sekali.');
  return sh;
}
function baris_(nama) {
  var sh = sheet_(nama), v = sh.getDataRange().getValues(), kepala = v.shift();
  return v.map(function (r, i) { var o = { _baris: i + 2 }; kepala.forEach(function (k, j) { o[k] = r[j]; }); return o; });
}
function sidik_(user, sandi, garam) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'pas:' + String(user).toLowerCase() + ':' + sandi + ':' + garam, Utilities.Charset.UTF_8);
  return b.map(function (x) { return ('0' + ((x + 256) % 256).toString(16)).slice(-2); }).join('');
}
function teks_(v, maks) { return String(v == null ? '' : v).slice(0, maks || 2000); }
function kunci_(fn) { var l = LockService.getScriptLock(); l.waitLock(20000); try { return fn(); } finally { l.releaseLock(); } }
function catat_(user, aksi, detail) {
  try { sheet_('Log').appendRow([new Date(), user || 'tamu', teks_(aksi, 80), teks_(detail, 500)]); } catch (e) { /* abaikan */ }
}

/* ============================================================ USER, PERAN, SESI */
function semuaPeran_() {
  var out = {};
  baris_('Peran').forEach(function (p) {
    out[p.kunci] = { nama: p.nama, izin: String(p.izin || '').split(',').map(function (s) { return s.trim(); }).filter(String) };
  });
  out.superadmin = { nama: 'Super Admin', kunci: true, izin: IZIN_SEMUA.slice() };
  return out;
}
function semuaUser_() {
  return baris_('Users').map(function (u) { u.aktif = u.aktif === true || String(u.aktif).toUpperCase() === 'TRUE'; u.username = String(u.username).toLowerCase(); return u; });
}
function publik_(u) {
  var p = semuaPeran_()[u.peran] || { nama: u.peran, izin: [] };
  return { username: u.username, nama: u.nama, peran: u.peran, namaPeran: p.nama, izin: p.izin };
}
function login_(username, sandi) {
  username = String(username || '').trim().toLowerCase();
  var cache = CacheService.getScriptCache(), kGagal = 'gagal_' + username, n = +(cache.get(kGagal) || 0);
  if (n >= 5) throw galat_('Terlalu banyak percobaan gagal. Coba lagi 10 menit lagi.');
  var u = semuaUser_().filter(function (x) { return x.username === username; })[0];
  if (!u || sidik_(username, sandi, u.garam) !== u.sidik) {
    cache.put(kGagal, String(n + 1), 600);
    catat_(username, 'Login gagal', '');
    throw galat_('Nama pengguna atau kata sandi salah.');
  }
  if (!u.aktif) throw galat_('User ini sedang dinonaktifkan. Hubungi Super Admin.');
  cache.remove(kGagal);
  var token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  cache.put('sesi_' + token, username, LAMA_SESI);
  var pub = publik_(u);
  catat_(username, 'Login', pub.namaPeran);
  return { token: token, user: pub };
}
function sesi_(token) {
  var username = token && CacheService.getScriptCache().get('sesi_' + token);
  if (!username) throw galat_('Sesi berakhir. Silakan login lagi.', 'sesi');
  var u = semuaUser_().filter(function (x) { return x.username === username; })[0];
  if (!u || !u.aktif) throw galat_('Akun tidak aktif.', 'sesi');
  u.izin = (semuaPeran_()[u.peran] || { izin: [] }).izin;
  return u;
}
function wajib_(u, izin) { if (!izin || u.izin.indexOf(izin) < 0) throw galat_('Anda tidak punya hak untuk tindakan ini.', 'izin'); }

function gantiSandi_(u, lama, baru) {
  if (sidik_(u.username, lama, u.garam) !== u.sidik) throw galat_('Kata sandi lama salah.');
  if (!baru || String(baru).length < 8) throw galat_('Kata sandi baru minimal 8 karakter.');
  var garam = Utilities.getUuid(), sh = sheet_('Users');
  sh.getRange(u._baris, 5, 1, 2).setValues([[sidik_(u.username, baru, garam), garam]]);
  catat_(u.username, 'Ganti kata sandi', '');
  return true;
}
function simpanUser_(saya, data, sandi) {
  return kunci_(function () {
    var username = String(data.username || '').trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) throw galat_('Nama pengguna 3–30 huruf kecil/angka.');
    var peran = semuaPeran_();
    if (!peran[data.peran]) throw galat_('Peran tidak dikenal.');
    if (sandi && sandi.length < 8) throw galat_('Kata sandi minimal 8 karakter.');
    var semua = semuaUser_(), ada = semua.filter(function (x) { return x.username === username; })[0];
    var aktif = data.aktif !== false;
    if (ada && ada.peran === 'superadmin' && (data.peran !== 'superadmin' || !aktif) &&
        semua.filter(function (x) { return x.peran === 'superadmin' && x.aktif; }).length <= 1) throw galat_('Harus ada minimal satu Super Admin yang aktif.');
    if (ada && ada.username === saya.username && !aktif) throw galat_('Anda tidak bisa menonaktifkan akun sendiri.');
    var sh = sheet_('Users');
    if (ada) {
      sh.getRange(ada._baris, 2, 1, 3).setValues([[teks_(data.nama, 80), data.peran, aktif]]);
      if (sandi) { var g = Utilities.getUuid(); sh.getRange(ada._baris, 5, 1, 2).setValues([[sidik_(username, sandi, g), g]]); }
      catat_(saya.username, 'Ubah user', username + ' (' + peran[data.peran].nama + ')' + (sandi ? ' · kata sandi direset' : ''));
    } else {
      if (!sandi) throw galat_('User baru wajib diberi kata sandi awal.');
      var g2 = Utilities.getUuid();
      sh.appendRow([username, teks_(data.nama, 80), data.peran, aktif, sidik_(username, sandi, g2), g2, new Date()]);
      catat_(saya.username, 'Tambah user', username + ' (' + peran[data.peran].nama + ')');
    }
    return true;
  });
}
function hapusUser_(saya, username) {
  return kunci_(function () {
    var semua = semuaUser_(), u = semua.filter(function (x) { return x.username === username; })[0];
    if (!u) throw galat_('User tidak ditemukan.');
    if (u.username === saya.username) throw galat_('Anda tidak bisa menghapus akun sendiri.');
    if (u.peran === 'superadmin' && semua.filter(function (x) { return x.peran === 'superadmin'; }).length <= 1) throw galat_('Super Admin terakhir tidak bisa dihapus.');
    sheet_('Users').deleteRow(u._baris);
    catat_(saya.username, 'Hapus user', username);
    return true;
  });
}
function simpanPeran_(saya, kunci, nama, izin) {
  kunci = String(kunci || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
  if (!kunci) throw galat_('Kode peran wajib diisi.');
  if (kunci === 'superadmin') throw galat_('Peran Super Admin tidak bisa diubah.');
  izin = izin.filter(function (x) { return IZIN_SEMUA.indexOf(x) >= 0; });
  return kunci_(function () {
    var ada = baris_('Peran').filter(function (p) { return p.kunci === kunci; })[0], sh = sheet_('Peran');
    if (ada) sh.getRange(ada._baris, 2, 1, 2).setValues([[teks_(nama || kunci, 60), izin.join(',')]]);
    else sh.appendRow([kunci, teks_(nama || kunci, 60), izin.join(',')]);
    catat_(saya.username, ada ? 'Ubah hak peran' : 'Tambah peran', (nama || kunci) + ': ' + (izin.join(', ') || 'tanpa hak'));
    return true;
  });
}
function hapusPeran_(saya, kunci) {
  if (kunci === 'superadmin') throw galat_('Peran Super Admin tidak bisa dihapus.');
  if (semuaUser_().some(function (u) { return u.peran === kunci; })) throw galat_('Masih ada user dengan peran ini. Pindahkan dulu user tersebut.');
  return kunci_(function () {
    var p = baris_('Peran').filter(function (x) { return x.kunci === kunci; })[0];
    if (p) sheet_('Peran').deleteRow(p._baris);
    catat_(saya.username, 'Hapus peran', kunci);
    return true;
  });
}

/* ============================================================ FORMULIR PUBLIK */
function kirim_(jenis, d) {
  if (!SHEET_INBOX[jenis]) throw galat_('Jenis formulir tidak dikenal.');
  if (!teks_(d.nama).trim() || !(teks_(d.email).trim() || teks_(d.hp).trim())) throw galat_('Nama dan email / nomor HP wajib diisi.');
  var id = Utilities.getUuid().slice(0, 13), kini = new Date(), it = {};
  Object.keys(d).forEach(function (k) { if (k !== 'dokumen') it[k] = typeof d[k] === 'boolean' ? d[k] : teks_(d[k], 3000); });
  it.id = id; it.dibuat = kini.toISOString(); it.status = 'Baru';
  it.riwayat = [{ waktu: it.dibuat, user: 'sistem', status: 'Baru' }]; it.catatan = [];
  var folderUrl = '';
  if (jenis === 'lamaran') {
    if (!d.setuju) throw galat_('Persetujuan data pribadi wajib dicentang.');
    var dok = Array.isArray(d.dokumen) ? d.dokumen.slice(0, 8) : [];
    var induk = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_LAMARAN'));
    var folder = induk.createFolder(Utilities.formatDate(kini, 'Asia/Jakarta', 'yyyy-MM-dd') + ' ' + teks_(it.nama, 60) + ' - ' + teks_(it.posisi, 60));
    folderUrl = folder.getUrl();
    it.dokumen = dok.map(function (f) {
      var m = /^data:([^;]+);base64,(.*)$/.exec(String(f.data || ''));
      if (!m) return { label: teks_(f.label, 80), nama: teks_(f.nama, 120), catatan: 'Berkas tidak terbaca' };
      var bytes = Utilities.base64Decode(m[2]);
      if (bytes.length > MAKS_BERKAS) return { label: teks_(f.label, 80), nama: teks_(f.nama, 120), catatan: 'Berkas lebih dari 5 MB, tidak disimpan' };
      if (!/^(application\/pdf|image\/(jpeg|png|webp))$/.test(m[1])) return { label: teks_(f.label, 80), nama: teks_(f.nama, 120), catatan: 'Jenis berkas tidak diizinkan' };
      var file = folder.createFile(Utilities.newBlob(bytes, m[1], teks_(f.label, 60) + ' - ' + teks_(f.nama, 120)));
      return { label: teks_(f.label, 80), nama: teks_(f.nama, 120), tipe: m[1], ukuran: bytes.length, fileId: file.getId() };
    });
  }
  kunci_(function () {
    var sh = sheet_(SHEET_INBOX[jenis]);
    if (jenis === 'pesan') sh.appendRow([id, kini, 'Baru', it.nama, it.perusahaan, it.email, it.hp, it.muat, it.bongkar, it.muatan, it.volume, it.tanggal, it.pesan, JSON.stringify(it)]);
    else sh.appendRow([id, kini, 'Baru', it.nama, it.posisi, it.email, it.hp, it.domisili, it.sertifikat, it.pengalaman, folderUrl, JSON.stringify(it)]);
  });
  catat_('tamu', jenis === 'lamaran' ? 'Lamaran masuk' : 'Permintaan penawaran masuk', it.nama + (it.posisi ? ' · ' + it.posisi : ''));
  kabari_(jenis, it);
  return { id: id };
}
function kabari_(jenis, it) {
  var ke = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  if (!ke) return; // sengaja dikosongkan
  try {
    var subjek = jenis === 'lamaran' ? '[Website PAS] Lamaran baru: ' + it.nama + ' - ' + it.posisi : '[Website PAS] Permintaan penawaran: ' + it.nama + ' (' + (it.perusahaan || '-') + ')';
    MailApp.sendEmail(ke, subjek, 'Ada data baru di inbox website. Buka panel admin untuk memprosesnya.\n\nNama: ' + it.nama + '\nEmail: ' + (it.email || '-') + '\nHP: ' + (it.hp || '-'));
  } catch (e) { /* abaikan */ }
}

/* ============================================================ INBOX */
function bacaInbox_(jenis) {
  return baris_(SHEET_INBOX[jenis]).map(function (r) {
    var it = {};
    try { it = JSON.parse(r.data_json || '{}'); } catch (e) { it = {}; }
    it.id = r.id; it.status = r.status || it.status; it._baris = r._baris;
    return it;
  });
}
function daftarInbox_(jenis) {
  return bacaInbox_(jenis).reverse().map(function (it) {
    delete it._baris;
    it.dokumen = (it.dokumen || []).map(function (f) { return { label: f.label, nama: f.nama, tipe: f.tipe, ukuran: f.ukuran, ada: !!f.fileId, catatan: f.catatan }; });
    return it;
  });
}
function ubahInbox_(u, jenis, id, ubah) {
  return kunci_(function () {
    var it = bacaInbox_(jenis).filter(function (x) { return x.id === id; })[0];
    if (!it) throw galat_('Data tidak ditemukan.');
    var sh = sheet_(SHEET_INBOX[jenis]), nm = (jenis === 'lamaran' ? 'Lamaran · ' : 'Penawaran · ') + it.nama;
    if (ubah.status && STATUS[jenis].indexOf(ubah.status) >= 0 && ubah.status !== it.status) {
      it.status = ubah.status;
      (it.riwayat = it.riwayat || []).push({ waktu: new Date().toISOString(), user: u.username, status: ubah.status });
      catat_(u.username, 'Ubah status', nm + ' → ' + ubah.status);
    }
    if (ubah.catatan) {
      (it.catatan = it.catatan || []).push({ waktu: new Date().toISOString(), user: u.username, teks: teks_(ubah.catatan, 2000) });
      catat_(u.username, 'Catatan inbox', nm);
    }
    var baris = it._baris; delete it._baris;
    sh.getRange(baris, 3).setValue(it.status);
    sh.getRange(baris, KOLOM[SHEET_INBOX[jenis]].length).setValue(JSON.stringify(it));
    return true;
  });
}
function hapusInbox_(u, jenis, id) {
  return kunci_(function () {
    var it = bacaInbox_(jenis).filter(function (x) { return x.id === id; })[0];
    if (!it) throw galat_('Data tidak ditemukan.');
    (it.dokumen || []).forEach(function (f) { if (f.fileId) try { DriveApp.getFileById(f.fileId).setTrashed(true); } catch (e) { /* abaikan */ } });
    sheet_(SHEET_INBOX[jenis]).deleteRow(it._baris);
    catat_(u.username, 'Hapus data inbox', it.nama);
    return true;
  });
}
function dokumen_(u, id, i) {
  var it = bacaInbox_('lamaran').filter(function (x) { return x.id === id; })[0];
  var f = it && it.dokumen && it.dokumen[+i];
  if (!f || !f.fileId) throw galat_((f && f.catatan) || 'Berkas tidak tersedia.');
  var blob = DriveApp.getFileById(f.fileId).getBlob();
  catat_(u.username, 'Buka dokumen', it.nama + ' · ' + f.label);
  return { nama: f.nama, tipe: blob.getContentType(), data: 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()) };
}

/* ============================================================ LOG */
function bacaLog_() {
  var v = baris_('Log');
  return v.slice(-800).reverse().map(function (r) {
    return { waktu: r.waktu instanceof Date ? r.waktu.toISOString() : String(r.waktu), user: r.user, aksi: r.aksi, detail: r.detail };
  });
}

/* ============================================================ ISI WEBSITE YANG DITERBITKAN */
function folderWeb_() { return DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('FOLDER_WEB')); }
function kontenTerbit_() {
  var it = folderWeb_().getFilesByName('PAS Konten.json');
  if (!it.hasNext()) return { ts: 0, isi: null };
  try { return JSON.parse(it.next().getBlob().getDataAsString('UTF-8')); } catch (e) { return { ts: 0, isi: null }; }
}
function terbitkan_(u, isi) {
  if (!isi || typeof isi !== 'object') throw galat_('Isi kosong.');
  return kunci_(function () {
    var folder = folderWeb_(), ts = Date.now();
    var lama = folder.getFilesByName('PAS Konten.json');
    while (lama.hasNext()) {
      var f = lama.next();
      f.setName('PAS Konten cadangan ' + Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd HHmmss') + '.json');
    }
    folder.createFile('PAS Konten.json', JSON.stringify({ ts: ts, oleh: u.username, isi: isi }), MimeType.PLAIN_TEXT);
    catat_(u.username, 'Terbitkan website', Math.round(JSON.stringify(isi).length / 1024) + ' KB');
    return { ts: ts };
  });
}

/* ============================================================ TERJEMAHAN OTOMATIS (LanguageApp) */
function istilah_() {
  var c = CacheService.getScriptCache(), simpan = c.get('istilah');
  if (simpan) return JSON.parse(simpan);
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Istilah');
  var rows = sh ? baris_('Istilah') : ISTILAH_AWAL.map(function (r) { return { id: r[0], en: r[1], zh: r[2] }; });
  var out = rows.filter(function (r) { return String(r.id || r.en || '').trim(); })
    .map(function (r) { return { id: String(r.id || '').trim(), en: String(r.en || '').trim(), zh: String(r.zh || '').trim() }; });
  // istilah terpanjang dicocokkan lebih dulu (mis. "Jl. Batubara" sebelum "batubara")
  out.sort(function (a, b) { return Math.max(b.id.length, b.en.length) - Math.max(a.id.length, a.en.length); });
  c.put('istilah', JSON.stringify(out), 600);
  return out;
}
function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function unesc_(s) {
  return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}
function reRx_(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
// Ganti istilah tetap dengan penanda yang tidak diterjemahkan, lalu kembalikan dalam bahasa tujuan.
function terjemahSatu_(teks, dari, ke, daftar) {
  if (!/[A-Za-z\u00C0-\u024F\u4e00-\u9fff]/.test(teks)) return teks; // angka / simbol saja
  var pakai = [], html = esc_(teks);
  daftar.forEach(function (t) {
    var bentuk = t[dari] || t.id;
    if (!bentuk) return;
    var tujuan = t[ke] || t.id || bentuk;
    var cjk = /[\u4e00-\u9fff]/.test(bentuk);
    var rx = new RegExp((cjk ? '' : '(^|[^A-Za-z0-9])') + '(' + reRx_(esc_(bentuk)) + ')' + (cjk ? '' : '(?=$|[^A-Za-z0-9])'), 'gi');
    html = html.replace(rx, function (m, a, b) {
      var asli = cjk ? a : b, depan = cjk ? '' : a;
      var hasil = tujuan;
      if (!cjk && asli.charAt(0) === asli.charAt(0).toUpperCase() && /[a-z]/.test(hasil.charAt(0))) hasil = hasil.charAt(0).toUpperCase() + hasil.slice(1);
      pakai.push(hasil);
      return depan + '<span class="notranslate" translate="no">PASX' + (pakai.length - 1) + 'X</span>';
    });
  });
  var keluar = LanguageApp.translate(html, KODE_BAHASA[dari] || dari, KODE_BAHASA[ke] || ke, { contentType: 'html' });
  // \u0001 ... \u0002 menandai istilah yang dikembalikan, supaya spasi di sekitarnya bisa dirapikan
  keluar = keluar.replace(/<span[^>]*>\s*PASX(\d+)X\s*<\/span>/gi, function (m, i) { return '\u0001' + esc_(pakai[+i] || '') + '\u0002'; })
    .replace(/PASX(\d+)X/g, function (m, i) { return '\u0001' + esc_(pakai[+i] || '') + '\u0002'; })
    .replace(/<[^>]+>/g, '');
  if (ke !== 'zh') keluar = keluar.replace(/([A-Za-z0-9\u00C0-\u024F])\u0001/g, '$1 \u0001').replace(/\u0002([A-Za-z0-9\u00C0-\u024F])/g, '\u0002 $1');
  keluar = keluar.replace(/[\u0001\u0002]/g, '');
  return unesc_(keluar).replace(/\s+/g, ' ').trim();
}
function terjemah_(u, dari, ke, teks) {
  if (!KODE_BAHASA[dari]) throw galat_('Bahasa sumber tidak dikenal.');
  ke = ke.filter(function (k) { return KODE_BAHASA[k] && k !== dari; });
  if (teks.length > 60) throw galat_('Maksimal 60 teks sekali kirim.');
  var daftar = istilah_(), cache = CacheService.getScriptCache(), hasil = {};
  ke.forEach(function (k) {
    hasil[k] = teks.map(function (t) {
      t = teks_(t, 4000);
      var kunci = 'tr_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, dari + '>' + k + ':' + t, Utilities.Charset.UTF_8));
      var ada = cache.get(kunci);
      if (ada !== null) return ada;
      var h;
      try { h = terjemahSatu_(t, dari, k, daftar); } catch (e) {
        if (/too many|limit|quota/i.test(String(e))) throw galat_('Kuota terjemahan Google hari ini habis. Coba lagi besok, atau terjemahkan manual.', 'kuota');
        throw e;
      }
      cache.put(kunci, h, 21600);
      return h;
    });
  });
  catat_(u.username, 'Terjemahan otomatis', teks.length + ' teks ' + dari + ' → ' + ke.join(', '));
  return { hasil: hasil };
}

// Uji cepat dari editor Apps Script: pilih fungsi ini lalu Jalankan, lihat Log eksekusi.
function ujiTerjemahan() {
  ['Kami mengangkut batubara dan bijih mineral dengan kapal tunda dan tongkang dari Samarinda ke Muara Berau.',
   'Pasir silika'].forEach(function (t) {
    Logger.log('EN: ' + terjemahSatu_(t, 'id', 'en', istilah_()));
    Logger.log('ZH: ' + terjemahSatu_(t, 'id', 'zh', istilah_()));
  });
}
