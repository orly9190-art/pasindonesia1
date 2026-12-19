# Panduan: menyambungkan website PAS ke Google

Sebelum disambungkan, website berjalan dalam **mode demo**. Di mode ini user, inbox, lamaran, dan log hanya tersimpan di browser yang dipakai, dan kata sandi contoh terlihat di kode.

Setelah disambungkan ke Google, website berubah seperti ini:

- Formulir kontak dan lamaran dari pengunjung mana pun masuk ke **Google Sheet**. Dokumen pelamar disimpan di **Google Drive** Anda.
- Login dicek di server Google. Kata sandi tidak ada di kode website.
- Tombol **Terbitkan sekarang** membuat perubahan isi website langsung tampil untuk semua pengunjung, tanpa mengunggah zip lagi.

Penyambungan cukup dilakukan sekali dan butuh sekitar 15 menit. Gunakan **akun Google kantor (Google Workspace)** karena dokumen pelamar adalah data pribadi.

---

## 1. Buat Google Sheet

1. Buka [drive.google.com](https://drive.google.com) dengan akun kantor.
2. Klik **Baru → Google Spreadsheet**, lalu beri nama `Website PAS - Data`.

## 2. Tempel skrip

1. Di Sheet itu klik **Ekstensi → Apps Script**.
2. Hapus semua isi `Code.gs`.
3. Buka berkas `google-apps-script/Code.gs` dari zip website, salin seluruh isinya, lalu tempel.
4. Klik ikon **Simpan** (disket).

## 3. Jalankan penyiapan

1. Di bilah atas, pilih fungsi **`siapkan`**, lalu klik **Jalankan**.
2. Google meminta izin. Klik **Tinjau izin**, pilih akun Anda, lalu klik **Lanjutan → Buka (tidak aman)**. Pesan ini wajar untuk skrip buatan sendiri. Setelah itu klik **Izinkan**.
3. Setelah selesai, buka **Log eksekusi** di bagian bawah. Catat kata sandi akun `superadmin` yang tertulis di sana.

Langkah ini otomatis membuat:

- Tab **Users**, **Peran**, **Pesan**, **Lamaran**, dan **Log** di Sheet,
- Folder Drive **PAS Lamaran (dokumen pelamar)** dan **PAS Website (isi & cadangan)**,
- Akun pertama, yaitu `superadmin`.

## 4. Terapkan sebagai aplikasi web

1. Klik **Terapkan → Penerapan baru**.
2. Klik ikon roda gigi, lalu pilih **Aplikasi web**.
3. Isi pengaturannya:
   - Deskripsi: `Website PAS`
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**. Ini perlu supaya pengunjung bisa mengirim formulir. Data tetap terlindungi oleh login.
4. Klik **Terapkan**, lalu salin **URL aplikasi web** yang berakhiran `/exec`.

## 5. Tempel URL ke website

1. Buka `assets/js/pas-config.js`.
2. Isi `apiUrl` dengan URL tadi:

   ```js
   if (c.apiUrl === undefined) c.apiUrl = 'https://script.google.com/macros/s/AKfy..../exec';
   ```

3. Unggah berkas itu ke GitHub, menggantikan yang lama.

## 6. Login pertama

1. Buka `…/admin/index.html` lalu login sebagai `superadmin` dengan kata sandi dari langkah 3.
2. Buka **Akun saya** dan ganti kata sandinya.
3. Buka **User & hak akses**, lalu buat akun untuk tiap orang, misalnya `marketing.nama` dengan peran Marketing atau `crewing.nama` dengan peran Crewing / HR.
4. Atur hak setiap peran dengan mencentang kolom di tabel **Peran & hak akses**.

## 7. Pindahkan isi website yang sudah diedit

Kalau Anda sudah mengedit website di mode demo, perubahan itu masih tersimpan di browser Anda. Untuk menerbitkannya:

1. Login di browser yang sama sebagai user yang punya hak **Terbitkan website**.
2. Buka **Dashboard**, lalu klik **Terbitkan sekarang**.

---

## Terjemahan otomatis ID / EN / 中文

Setelah tersambung, teks yang diubah di Mode Edit otomatis diterjemahkan ke dua bahasa lain memakai Google Translate bawaan Apps Script (LanguageApp).

- Terjemahan berjalan di latar belakang, beberapa detik setelah teks disimpan. Pengunjung tidak menunggu karena yang tampil adalah hasil yang sudah tersimpan.
- Terjemahan yang Anda ketik sendiri tidak pernah ditimpa.
- Hasil otomatis tampil seperti teks biasa, tanpa tanda. Daftarnya ada di Dashboard pada kartu **Hasil terjemahan otomatis**, lengkap dengan tombol *Sudah dicek*.
- **Daftar istilah tetap** ada di tab **Istilah** di Google Sheet:
  - Kolom `id`, `en`, `zh`. Kosongkan `en` dan `zh` untuk istilah yang tidak boleh diterjemahkan, misalnya nama kota, nama jalan, atau GT.
  - Isi ketiganya untuk istilah dengan terjemahan tetap, misalnya batubara / coal / 煤炭.
  - Perubahan di tab ini berlaku paling lama 10 menit kemudian.
- Kuota Google: 5.000 panggilan per hari untuk akun Gmail, 20.000 per hari untuk Google Workspace. Satu teks memakai 2 panggilan (ke dua bahasa lain), dan hasil yang sama disimpan sementara sehingga tidak dihitung ulang.
- Uji cepat: di Apps Script pilih fungsi `ujiTerjemahan`, lalu klik **Jalankan** dan lihat log eksekusi.

## Email notifikasi (opsional, sekarang dikosongkan)

1. Di Apps Script klik **Setelan project** (ikon roda gigi), lalu buka **Properti skrip**.
2. Isi `NOTIFY_EMAIL` dengan alamat penerima, misalnya `marketing@domain.co.id`. Untuk beberapa alamat, pisahkan dengan koma.
3. Kosongkan lagi kalau tidak ingin menerima email.

## Kalau skrip diubah

Setiap kali isi `Code.gs` diganti:

1. Klik **Terapkan → Kelola penerapan**, lalu ikon pensil.
2. Pada **Versi**, pilih **Versi baru**, lalu klik **Terapkan**.

URL `/exec` tidak berubah.

## Hal yang perlu dijaga

- **Pemilik data** adalah akun Google yang menjalankan langkah 3. Jangan pakai akun pribadi yang bisa hilang saat karyawan keluar.
- **Folder dokumen pelamar** jangan dibagikan ke publik. Panel admin membuka dokumen lewat skrip sesuai hak user.
- **Masa simpan**: hapus lamaran yang ditolak atau sudah lama, misalnya setelah 1 tahun, lewat tombol *Hapus data ini* di panel (khusus Super Admin). Ini sesuai prinsip UU Pelindungan Data Pribadi.
- **Cadangan isi website**: setiap kali Terbitkan, versi sebelumnya disimpan sebagai `PAS Konten cadangan <tanggal>.json` di folder *PAS Website*.
- Sesi login di server berlaku 6 jam. Setelah itu login lagi.
- Login yang 5 kali salah dikunci 10 menit.

## Peran bawaan

| Peran | Bisa melakukan |
|---|---|
| Super Admin | Semua, termasuk user & hak akses, hapus data |
| Admin Web | Edit isi website, terbitkan, berita, lowongan, lihat log |
| Marketing | Inbox customer (lihat + proses), kelola berita |
| Crewing / HR | Inbox pelamar (lihat + proses + buka dokumen), kelola lowongan |
| Manajemen | Lihat inbox customer & pelamar (tanpa memproses), lihat log |

Semua hak bisa diubah, dan peran baru bisa ditambah, dari menu **User & hak akses**.
