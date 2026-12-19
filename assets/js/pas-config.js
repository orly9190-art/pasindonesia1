/*
 * PT Prima Armada Samudra - PENGATURAN WEBSITE
 *
 * apiUrl
 *   Kosong ('')  = MODE DEMO. Semua data (user, inbox, lamaran, log) hanya tersimpan
 *                  di browser yang dipakai. Cocok untuk mencoba fitur.
 *   Diisi        = MODE GOOGLE. Tempel alamat Web App Google Apps Script
 *                  (diakhiri /exec), lihat PANDUAN-GOOGLE.md. Setelah itu:
 *                  - formulir kontak & lamaran tersimpan di Google Sheet + Google Drive,
 *                  - login dicek di server Google (kata sandi tidak terlihat di website),
 *                  - tombol "Terbitkan" membuat perubahan langsung tampil untuk semua pengunjung.
 *
 * Email notifikasi diatur di Google Apps Script (Script Properties: NOTIFY_EMAIL),
 * sengaja dikosongkan dulu.
 */
window.PAS_CONFIG = window.PAS_CONFIG || {};
(function (c) {
  if (c.apiUrl === undefined) c.apiUrl = '';      // contoh: 'https://script.google.com/macros/s/AKfy.../exec'
  if (c.waNumber === undefined) c.waNumber = '';  // nomor WhatsApp, mis. '628123456789'. Kosong = tombol tidak muncul.
  if (c.popupPeringatan === undefined) c.popupPeringatan = true; // popup peringatan penipuan; false = dimatikan
  if (c.alamatWeb === undefined) c.alamatWeb = 'https://pasindonesia.com/'; // alamat website resmi: dipakai untuk sitemap.xml & robots.txt saat Unduh website
  if (c.submitUrl === undefined) c.submitUrl = ''; // (lama) layanan formulir lain; tidak dipakai bila apiUrl diisi
})(window.PAS_CONFIG);
