/**
 * PT Prima Armada Samudra - WEBSITE LEWAT GOOGLE APPS SCRIPT (dilihat semua yang punya link)
 *
 * Script ini cukup ditempel SEKALI. Isi website diambil dari folder Google Drive di bawah.
 * Website disimpan sebagai beberapa potongan file (batas unggah Drive), contoh:
 *   website-pas-2026-12-18-bagian-1-dari-3.html ... bagian-3-dari-3.html
 * Script menyambung potongan dari set LENGKAP yang paling baru. Satu file utuh
 * (mis. website-pas.html) juga tetap bisa dipakai.
 * Update website = taruh set file baru di folder. Script & link /exec tidak perlu diubah.
 *
 * Deploy > New deployment > Web app: Execute as "Me", Who has access "Anyone".
 */
var ID_FOLDER = '1khdb6O2kOL_n1UyspXRX6GI3sVmrPsqd';
var AWALAN_NAMA = 'website-pas';

function doGet() {
  var set = setTerbaru_();
  if (!set) {
    return HtmlService.createHtmlOutput('<p style="font-family:Arial,sans-serif;padding:24px">Website sedang disiapkan.</p>')
      .setTitle('PT Prima Armada Samudra');
  }
  var isi = set.files.map(function (f) { return f.getBlob().getDataAsString('UTF-8'); }).join('');
  return HtmlService.createHtmlOutput(isi)
    .setTitle('PT Prima Armada Samudra')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// kumpulkan file per set; pilih set lengkap yang paling baru diubah
function setTerbaru_() {
  var semua = DriveApp.getFolderById(ID_FOLDER).getFiles(), grup = {};
  while (semua.hasNext()) {
    var f = semua.next(), nama = f.getName();
    if (nama.indexOf(AWALAN_NAMA) !== 0 || !/\.html?$/i.test(nama)) continue;
    var m = nama.match(/^(.*)-bagian-(\d+)-dari-(\d+)\.html?$/i);
    var kunci = m ? m[1] : nama, ke = m ? +m[2] : 1, total = m ? +m[3] : 1;
    var g = grup[kunci] || (grup[kunci] = { nama: kunci, total: total, bagian: {}, waktu: 0 });
    g.bagian[ke] = f;
    g.waktu = Math.max(g.waktu, f.getLastUpdated().getTime());
  }
  var pilih = null;
  Object.keys(grup).forEach(function (k) {
    var g = grup[k], files = [];
    for (var i = 1; i <= g.total; i++) { if (!g.bagian[i]) return; files.push(g.bagian[i]); }
    g.files = files;
    if (!pilih || g.waktu > pilih.waktu) pilih = g;
  });
  return pilih;
}

// Jalankan sekali dari editor (Run > cekFile) untuk memberi izin Drive dan melihat file yang dipakai.
function cekFile() {
  var s = setTerbaru_();
  if (!s) { Logger.log('Tidak ada set website lengkap di folder ini.'); return; }
  var ukuran = s.files.reduce(function (a, f) { return a + f.getSize(); }, 0);
  Logger.log('Dipakai: ' + s.nama + ' (' + s.files.length + ' bagian, ' + (Math.round(ukuran / 1e5) / 10) + ' MB)');
}
