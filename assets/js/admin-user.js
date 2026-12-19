/*
 * Panel admin: USER & HAK AKSES, LOG AKTIVITAS, KONEKSI GOOGLE, AKUN SAYA.
 * Data lewat PASApi (mode demo atau mode Google).
 */
(function () {
  'use strict';
  var A = window.PASAdmin, h = A.h, API = window.PASApi;

  var css = document.createElement('style');
  css.textContent =
    '.us-tab{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line)}' +
    '.us-tab th,.us-tab td{padding:10px 12px;border-bottom:1px solid var(--line);text-align:left;font-size:14.5px;vertical-align:middle}' +
    '.us-tab th{background:var(--bg);color:var(--navy);font-size:12px;letter-spacing:1px;text-transform:uppercase}' +
    '.us-tab td.c,.us-tab th.c{text-align:center}.us-tab input[type=checkbox]{width:18px;height:18px;accent-color:#C9872F}' +
    '.us-mat th.c{font-size:11px;letter-spacing:.3px;text-transform:none;line-height:1.25;min-width:84px}' +
    '.us-off{color:#B3261E;font-weight:700;font-size:13px}.us-on{color:#1E7A4C;font-weight:700;font-size:13px}' +
    '.us-mov{position:fixed;inset:0;background:rgba(10,34,64,.55);z-index:90;display:flex;align-items:center;justify-content:center;padding:16px}' +
    '.us-box{background:#fff;border-radius:4px;max-width:520px;width:100%;max-height:92vh;overflow:auto;padding:24px}' +
    '.us-box h2{margin:0 0 12px;color:var(--navy)}.us-box label{display:block;font-weight:600;font-size:14px;margin:12px 0 4px;color:var(--navy)}' +
    '.us-box input,.us-box select{width:100%;min-height:42px;padding:0 12px;border:1px solid #BCCBDA;border-radius:2px;background:#fff;font:inherit}' +
    '.us-box .err{color:#B3261E;font-weight:600;margin:10px 0 0}.us-box .bar{display:flex;gap:8px;justify-content:flex-end;margin-top:18px}' +
    '.us-izin{display:grid;gap:6px;margin-top:8px}.us-izin label{display:flex;gap:10px;align-items:flex-start;font-weight:500;margin:0;cursor:pointer}' +
    '.us-izin small{display:block;color:var(--mut);font-weight:400}' +
    '.lg-saring{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px}.lg-saring input,.lg-saring select{min-height:38px;border:1px solid #BCCBDA;border-radius:2px;padding:0 10px;font:inherit}' +
    '.lg-saring input{flex:1 1 240px}' +
    '.kn-langkah{counter-reset:l;margin:0;padding:0;list-style:none}.kn-langkah li{counter-increment:l;position:relative;padding:0 0 14px 40px;font-size:15px}' +
    '.kn-langkah li::before{content:counter(l);position:absolute;left:0;top:-2px;width:28px;height:28px;border-radius:50%;background:var(--navy);color:#fff;font-weight:700;display:flex;align-items:center;justify-content:center;font-size:14px}' +
    '.kn-kode{background:#0A2240;color:#E6EEF6;border-radius:3px;padding:10px 12px;font:13px/1.5 Consolas,monospace;overflow-x:auto;white-space:pre}';
  document.head.appendChild(css);

  function tgl(v) { return v ? new Date(v).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'; }
  function judul(eyebrow, teks, lead) {
    return [h('p', { class: 'eyebrow', text: eyebrow }), h('h1', { class: 'pt', text: teks }), lead ? h('p', { class: 'lead', text: lead }) : null];
  }
  function modal(isiFn) {
    var ov = h('div', { class: 'us-mov' }), box = h('div', { class: 'us-box', role: 'dialog', 'aria-modal': 'true' });
    function tutup() { ov.remove(); }
    ov.addEventListener('click', function (e) { if (e.target === ov) tutup(); });
    isiFn(box, tutup);
    ov.appendChild(box); (document.getElementById('app') || document.body).appendChild(ov);
    var f = box.querySelector('input,select'); if (f) f.focus();
  }

  /* ------------------------------------------------------------ USER & PERAN */
  function viewUsers() {
    var isi = h('div', null, h('p', { text: 'Memuat…' }));
    A.shell('users', 'User & hak akses', judul('Pengaturan', 'User & hak akses',
      'Setiap orang login dengan akunnya sendiri. Apa yang bisa dilakukan ditentukan oleh peran, dan hak tiap peran bisa dicentang di tabel bawah.').concat([isi]));
    API.users().then(function (r) { gambar(r, isi); }, function (e) { isi.innerHTML = ''; isi.appendChild(h('div', { class: 'note', text: e.message })); });
  }

  function gambar(r, isi) {
    isi.innerHTML = '';
    var saya = API.sesi().user.username;
    var tb = h('tbody', null, r.users.map(function (u) {
      var p = r.peran[u.peran] || { nama: u.peran };
      return h('tr', null,
        h('td', null, h('b', { text: u.username }), u.username === saya ? h('span', { style: 'color:#56697E;font-size:13px', text: ' (Anda)' }) : null),
        h('td', { text: u.nama || '—' }),
        h('td', { text: p.nama }),
        h('td', null, h('span', { class: u.aktif ? 'us-on' : 'us-off', text: u.aktif ? 'Aktif' : 'Nonaktif' })),
        h('td', { style: 'white-space:nowrap;text-align:right' },
          h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Ubah', onclick: function () { formUser(u, r); } }), ' ',
          u.username === saya ? null : tombolHapus(u)));
    }));
    isi.appendChild(h('div', { class: 'card' },
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--line)' },
        h('h2', { style: 'margin:0;padding:0;border:0', text: 'User (' + r.users.length + ')' }),
        h('button', { type: 'button', class: 'btn btn-gold', text: '+ Tambah user', onclick: function () { formUser(null, r); } })),
      h('div', { class: 'pad' }, h('div', { style: 'overflow-x:auto' }, h('table', { class: 'us-tab' },
        h('thead', null, h('tr', null, h('th', { text: 'Nama pengguna' }), h('th', { text: 'Nama' }), h('th', { text: 'Peran' }), h('th', { text: 'Status' }), h('th', { text: '' }))), tb)))));

    // matriks hak
    var kunci = Object.keys(r.peran);
    var head = h('tr', null, h('th', { text: 'Peran' }), API.IZIN.map(function (z) { return h('th', { class: 'c', title: z[2], text: z[1] }); }), h('th', { text: '' }));
    var baris = kunci.map(function (k) {
      var p = r.peran[k], cek = {};
      var tr = h('tr', null, h('td', null, h('b', { text: p.nama }), h('span', { style: 'display:block;color:#56697E;font-size:12.5px', text: k + ' · ' + r.users.filter(function (u) { return u.peran === k; }).length + ' user' })));
      API.IZIN.forEach(function (z) {
        var c = h('input', { type: 'checkbox', 'aria-label': p.nama + ': ' + z[1] });
        c.checked = (p.izin || []).indexOf(z[0]) >= 0; c.disabled = !!p.kunci || k === 'superadmin';
        cek[z[0]] = c;
        c.addEventListener('change', function () { simpan.disabled = false; simpan.classList.add('btn-gold'); simpan.classList.remove('btn-line'); });
        tr.appendChild(h('td', { class: 'c' }, c));
      });
      var simpan = h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Simpan', disabled: true });
      simpan.addEventListener('click', function () {
        var izin = Object.keys(cek).filter(function (z) { return cek[z].checked; });
        API.simpanPeran(k, p.nama, izin).then(function () { A.toast('Hak peran ' + p.nama + ' disimpan. Berlaku saat user tersebut membuka panel lagi.'); viewUsers(); }, function (e) { A.toast(e.message); });
      });
      var aksi = h('td', { style: 'white-space:nowrap' });
      if (k === 'superadmin') aksi.appendChild(h('span', { style: 'color:#56697E;font-size:12.5px', text: 'Selalu semua hak' }));
      else {
        aksi.appendChild(simpan);
        var hp = h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: 'Hapus', style: 'margin-left:6px' });
        hp.addEventListener('click', function () {
          if (hp.getAttribute('data-yakin') !== '1') { hp.setAttribute('data-yakin', '1'); hp.textContent = 'Yakin?'; return; }
          API.hapusPeran(k).then(function () { A.toast('Peran dihapus.'); viewUsers(); }, function (e) { A.toast(e.message); hp.removeAttribute('data-yakin'); hp.textContent = 'Hapus'; });
        });
        aksi.appendChild(hp);
      }
      tr.appendChild(aksi);
      return tr;
    });
    isi.appendChild(h('div', { class: 'card' },
      h('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:14px 18px;border-bottom:1px solid var(--line)' },
        h('h2', { style: 'margin:0;padding:0;border:0', text: 'Peran & hak akses' }),
        h('button', { type: 'button', class: 'btn btn-line', text: '+ Tambah peran', onclick: formPeran })),
      h('div', { class: 'pad' },
        h('p', { style: 'margin:0 0 12px;color:#56697E;font-size:14px', text: 'Centang hak untuk tiap peran lalu klik Simpan di baris itu. Arahkan kursor ke judul kolom untuk penjelasan hak.' }),
        h('div', { style: 'overflow-x:auto' }, h('table', { class: 'us-tab us-mat' }, h('thead', null, head), h('tbody', null, baris))))));

    isi.appendChild(h('div', { class: 'card' }, h('h2', { text: 'Arti setiap hak' }), h('div', { class: 'pad' },
      h('table', { class: 'us-tab' }, h('tbody', null, API.IZIN.map(function (z) {
        return h('tr', null, h('td', { style: 'width:220px' }, h('b', { text: z[1] })), h('td', { text: z[2] }));
      }))))));
  }

  function tombolHapus(u) {
    var b = h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: 'Hapus' });
    b.addEventListener('click', function () {
      if (b.getAttribute('data-yakin') !== '1') { b.setAttribute('data-yakin', '1'); b.textContent = 'Yakin hapus?'; setTimeout(function () { b.removeAttribute('data-yakin'); b.textContent = 'Hapus'; }, 4000); return; }
      API.hapusUser(u.username).then(function () { A.toast('User ' + u.username + ' dihapus.'); viewUsers(); }, function (e) { A.toast(e.message); });
    });
    return b;
  }

  function formUser(u, r) {
    var baru = !u;
    modal(function (box, tutup) {
      box.appendChild(h('h2', { text: baru ? 'Tambah user' : 'Ubah user ' + u.username }));
      var un = h('input', { type: 'text', autocomplete: 'off', value: baru ? '' : u.username }); if (!baru) un.disabled = true;
      var nm = h('input', { type: 'text', value: baru ? '' : (u.nama || '') });
      var pr = h('select', null, Object.keys(r.peran).map(function (k) { return h('option', { value: k, text: r.peran[k].nama }); }));
      pr.value = baru ? 'marketing' : u.peran;
      var ak = h('select', null, h('option', { value: '1', text: 'Aktif (bisa login)' }), h('option', { value: '0', text: 'Nonaktif (tidak bisa login)' }));
      ak.value = baru || u.aktif ? '1' : '0';
      var sd = h('input', { type: 'text', autocomplete: 'new-password', placeholder: baru ? 'minimal 8 karakter' : 'kosongkan bila tidak diubah' });
      var ringkas = h('div', { class: 'us-izin' });
      function tampilHak() {
        ringkas.innerHTML = '';
        var iz = (r.peran[pr.value] || {}).izin || [];
        API.IZIN.forEach(function (z) {
          if (iz.indexOf(z[0]) >= 0) ringkas.appendChild(h('div', { style: 'font-size:13.5px' }, '✓ ', h('b', { text: z[1] }), h('span', { style: 'color:#56697E', text: ' — ' + z[2] })));
        });
        if (!iz.length) ringkas.appendChild(h('div', { style: 'color:#56697E;font-size:13.5px', text: 'Peran ini belum punya hak apa pun.' }));
      }
      pr.addEventListener('change', tampilHak); tampilHak();
      var err = h('p', { class: 'err' });
      box.appendChild(h('label', { text: 'Nama pengguna (untuk login)' })); box.appendChild(un);
      box.appendChild(h('label', { text: 'Nama tampilan' })); box.appendChild(nm);
      box.appendChild(h('label', { text: 'Peran' })); box.appendChild(pr);
      box.appendChild(h('div', { style: 'margin-top:8px;padding:10px 12px;background:#F3F7FA;border-radius:3px' }, h('div', { style: 'font-weight:700;font-size:13px;color:#0A2240;margin-bottom:4px', text: 'Yang bisa dilakukan peran ini:' }), ringkas));
      box.appendChild(h('label', { text: 'Status' })); box.appendChild(ak);
      box.appendChild(h('label', { text: baru ? 'Kata sandi awal' : 'Reset kata sandi' })); box.appendChild(sd);
      box.appendChild(h('p', { style: 'color:#56697E;font-size:13px;margin:6px 0 0', text: 'Berikan kata sandi awal ke user secara langsung, lalu minta dia menggantinya lewat "Akun saya".' }));
      box.appendChild(err);
      var ok = h('button', { type: 'button', class: 'btn btn-gold', text: 'Simpan' });
      ok.addEventListener('click', function () {
        err.textContent = ''; ok.disabled = true;
        API.simpanUser({ username: baru ? un.value : u.username, nama: nm.value.trim(), peran: pr.value, aktif: ak.value === '1' }, sd.value)
          .then(function () { tutup(); A.toast('User disimpan.'); viewUsers(); }, function (e) { err.textContent = e.message; ok.disabled = false; });
      });
      box.appendChild(h('div', { class: 'bar' }, h('button', { type: 'button', class: 'btn btn-line', text: 'Batal', onclick: tutup }), ok));
    });
  }

  function formPeran() {
    modal(function (box, tutup) {
      box.appendChild(h('h2', { text: 'Tambah peran' }));
      var nm = h('input', { type: 'text', placeholder: 'mis. Operasional, Finance, Teknik' });
      var kd = h('input', { type: 'text', placeholder: 'mis. operasional' });
      nm.addEventListener('input', function () { if (!kd._ubah) kd.value = nm.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); });
      kd.addEventListener('input', function () { kd._ubah = true; });
      var cek = {}, daftar = h('div', { class: 'us-izin' });
      API.IZIN.forEach(function (z) {
        var c = h('input', { type: 'checkbox' }); cek[z[0]] = c;
        daftar.appendChild(h('label', null, c, h('span', null, z[1], h('small', { text: z[2] }))));
      });
      var err = h('p', { class: 'err' });
      box.appendChild(h('label', { text: 'Nama peran' })); box.appendChild(nm);
      box.appendChild(h('label', { text: 'Kode peran' })); box.appendChild(kd);
      box.appendChild(h('label', { text: 'Hak akses' })); box.appendChild(daftar); box.appendChild(err);
      var ok = h('button', { type: 'button', class: 'btn btn-gold', text: 'Simpan peran' });
      ok.addEventListener('click', function () {
        if (!nm.value.trim()) { err.textContent = 'Nama peran wajib diisi.'; return; }
        API.simpanPeran(kd.value || nm.value, nm.value.trim(), Object.keys(cek).filter(function (z) { return cek[z].checked; }))
          .then(function () { tutup(); A.toast('Peran ditambahkan.'); viewUsers(); }, function (e) { err.textContent = e.message; });
      });
      box.appendChild(h('div', { class: 'bar' }, h('button', { type: 'button', class: 'btn btn-line', text: 'Batal', onclick: tutup }), ok));
    });
  }

  /* ------------------------------------------------------------ LOG */
  function viewLog() {
    var isi = h('div', null, h('p', { text: 'Memuat…' }));
    A.shell('log', 'Log aktivitas', judul('Pengaturan', 'Log aktivitas',
      'Catatan siapa melakukan apa dan kapan: login, ubah status inbox, buka dokumen pelamar, edit halaman, ubah user dan hak.').concat([isi]));
    API.log().then(function (list) {
      isi.innerHTML = '';
      var users = {}; list.forEach(function (x) { users[x.user] = 1; });
      var cari = h('input', { type: 'search', placeholder: 'Cari aksi atau detail…', 'aria-label': 'Cari log' });
      var pilih = h('select', { 'aria-label': 'Saring user' }, h('option', { value: '', text: 'Semua user' }), Object.keys(users).sort().map(function (u) { return h('option', { value: u, text: u }); }));
      var tb = h('tbody');
      var unduh = h('button', { type: 'button', class: 'btn btn-line', text: 'Unduh Excel (.csv)' });
      isi.appendChild(h('div', { class: 'lg-saring' }, cari, pilih, unduh));
      isi.appendChild(h('div', { style: 'overflow-x:auto' }, h('table', { class: 'us-tab' },
        h('thead', null, h('tr', null, h('th', { text: 'Waktu' }), h('th', { text: 'User' }), h('th', { text: 'Aksi' }), h('th', { text: 'Detail' }))), tb)));
      function saring() {
        var q = cari.value.toLowerCase(), u = pilih.value;
        return list.filter(function (x) { return (!u || x.user === u) && (!q || (x.aksi + ' ' + x.detail).toLowerCase().indexOf(q) >= 0); });
      }
      function isiTabel() {
        tb.innerHTML = '';
        var l = saring();
        l.slice(0, 400).forEach(function (x) {
          tb.appendChild(h('tr', null, h('td', { style: 'white-space:nowrap', text: tgl(x.waktu) }), h('td', null, h('b', { text: x.user })), h('td', { text: x.aksi }), h('td', { style: 'color:#56697E', text: x.detail || '' })));
        });
        if (!l.length) tb.appendChild(h('tr', null, h('td', { colspan: '4', style: 'color:#56697E', text: 'Belum ada catatan.' })));
      }
      cari.addEventListener('input', isiTabel); pilih.addEventListener('change', isiTabel);
      unduh.addEventListener('click', function () {
        function sel(v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
        var isiCsv = '﻿sep=;\r\nWaktu;User;Aksi;Detail\r\n' + saring().map(function (x) { return [tgl(x.waktu), x.user, x.aksi, x.detail].map(sel).join(';'); }).join('\r\n');
        var nama = 'log-aktivitas-' + new Date().toISOString().slice(0, 10) + '.csv';
        var B = window.parent !== window && window.parent.__PASBUNDLE;
        if (B) { B.save(nama, isiCsv); return; }
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([isiCsv], { type: 'text/csv;charset=utf-8' })); a.download = nama;
        document.body.appendChild(a); a.click(); a.remove();
      });
      isiTabel();
    }, function (e) { isi.innerHTML = ''; isi.appendChild(h('div', { class: 'note', text: e.message })); });
  }

  /* ------------------------------------------------------------ KONEKSI GOOGLE */
  function viewKoneksi() {
    var google = API.mode === 'google';
    var status = h('div', { class: 'card' }, h('h2', { text: 'Status sekarang' }), h('div', { class: 'pad' },
      h('p', { style: 'margin:0 0 6px;font-size:17px' }, h('b', { text: google ? 'Mode Google (tersambung ke Apps Script)' : 'Mode demo (belum tersambung ke Google)' })),
      h('p', { style: 'margin:0;color:#56697E', text: google
        ? 'Alamat: ' + window.PAS_CONFIG.apiUrl
        : 'Semua data hanya tersimpan di browser ini. Pelamar dan customer yang mengisi formulir dari komputer lain TIDAK masuk ke sini sampai disambungkan ke Google.' })));
    var tes = null;
    if (google) {
      var hasil = h('span', { style: 'margin-left:10px;color:#56697E' });
      tes = h('div', { style: 'margin-top:12px' }, h('button', { type: 'button', class: 'btn btn-line', text: 'Tes koneksi', onclick: function () {
        hasil.textContent = 'Menghubungi…';
        API.segarkan().then(function (u) { hasil.style.color = '#1E7A4C'; hasil.textContent = 'Tersambung. Login sebagai ' + (u && u.username) + '.'; }, function (e) { hasil.style.color = '#B3261E'; hasil.textContent = e.message; });
      } }), hasil);
      status.querySelector('.pad').appendChild(tes);
    }
    var langkah = h('ol', { class: 'kn-langkah' },
      h('li', null, 'Buka ', h('b', { text: 'Google Drive' }), ' dengan akun kantor, buat ', h('b', { text: 'Google Sheet' }), ' baru bernama "Website PAS - Data".'),
      h('li', null, 'Di Sheet itu klik ', h('b', { text: 'Ekstensi → Apps Script' }), '. Hapus isi Code.gs, lalu tempel seluruh isi berkas ', h('code', { text: 'google-apps-script/Code.gs' }), ' dari zip website.'),
      h('li', null, 'Pilih fungsi ', h('code', { text: 'siapkan' }), ' lalu klik ', h('b', { text: 'Jalankan' }), '. Izinkan akses yang diminta. Ini membuat tab Users, Peran, Pesan, Lamaran, Log, folder Drive untuk dokumen pelamar, dan akun superadmin.'),
      h('li', null, 'Klik ', h('b', { text: 'Terapkan → Penerapan baru → Aplikasi web' }), '. Jalankan sebagai: ', h('b', { text: 'Saya' }), '. Yang memiliki akses: ', h('b', { text: 'Siapa saja' }), '. Salin URL yang diakhiri ', h('code', { text: '/exec' }), '.'),
      h('li', null, 'Buka berkas ', h('code', { text: 'assets/js/pas-config.js' }), ', tempel URL itu ke ', h('code', { text: "apiUrl: ''" }), ', lalu unggah ke GitHub.'),
      h('li', null, 'Login dengan ', h('b', { text: 'superadmin' }), ' dan kata sandi yang muncul di log Apps Script saat langkah 3, lalu segera ganti lewat "Akun saya". Buat user untuk marketing, crewing, dan lainnya di menu User & hak akses.'));
    A.shell('koneksi', 'Koneksi Google', judul('Pengaturan', 'Koneksi Google',
      'Supaya formulir dari pengunjung mana pun masuk ke inbox, login aman di server, dan perubahan website langsung tampil tanpa unggah zip.').concat([
      status,
      h('div', { class: 'card' }, h('h2', { text: 'Cara menyambungkan (sekali saja, ±15 menit)' }), h('div', { class: 'pad' }, langkah,
        h('p', { style: 'margin:6px 0 0;color:#56697E;font-size:14px', text: 'Panduan lengkap dengan gambar ada di berkas PANDUAN-GOOGLE.md di dalam zip website.' }))),
      h('div', { class: 'card' }, h('h2', { text: 'Yang disimpan di Google' }), h('div', { class: 'pad' },
        h('table', { class: 'us-tab' }, h('tbody', null, [
          ['Sheet "Pesan"', 'Permintaan penawaran dari customer (inbox Marketing)'],
          ['Sheet "Lamaran"', 'Data pelamar, status, catatan (inbox Crewing)'],
          ['Folder Drive "PAS Lamaran"', 'Dokumen pelamar per orang: CV, KTP, buku pelaut, sertifikat. Tidak dibagikan publik; dibuka lewat panel sesuai hak.'],
          ['Sheet "Users" & "Peran"', 'Akun dan hak akses. Kata sandi disimpan sebagai sidik (hash), bukan teks asli.'],
          ['Sheet "Log"', 'Log aktivitas semua user'],
          ['Berkas "PAS Konten.json"', 'Isi website yang diterbitkan, plus cadangan versi sebelumnya'],
          ['Email notifikasi', 'Dikosongkan dulu. Bisa diisi nanti di Apps Script → Setelan project → Properti skrip: NOTIFY_EMAIL']
        ].map(function (r) { return h('tr', null, h('td', { style: 'width:220px' }, h('b', { text: r[0] })), h('td', { text: r[1] })); })))))
    ]));
  }

  /* ------------------------------------------------------------ AKUN SAYA */
  function viewAkun() {
    var u = API.sesi().user;
    var lama = h('input', { type: 'password', autocomplete: 'current-password' });
    var baru = h('input', { type: 'password', autocomplete: 'new-password', placeholder: 'minimal 8 karakter' });
    var ulang = h('input', { type: 'password', autocomplete: 'new-password' });
    var msg = h('p', { style: 'font-weight:600;margin:10px 0 0' });
    var ok = h('button', { type: 'button', class: 'btn btn-gold', text: 'Ganti kata sandi' });
    ok.addEventListener('click', function () {
      msg.style.color = '#B3261E';
      if (baru.value !== ulang.value) { msg.textContent = 'Ulangi kata sandi baru tidak sama.'; return; }
      API.gantiSandi(lama.value, baru.value).then(function () { msg.style.color = '#1E7A4C'; msg.textContent = 'Kata sandi diganti.'; lama.value = baru.value = ulang.value = ''; }, function (e) { msg.textContent = e.message; });
    });
    var L = 'display:block;font-weight:600;font-size:14px;margin:12px 0 4px;color:#0A2240', I = 'width:100%;max-width:360px;min-height:42px;padding:0 12px;border:1px solid #BCCBDA;border-radius:2px';
    [lama, baru, ulang].forEach(function (x) { x.style.cssText = I; });
    A.shell('akun', 'Akun saya', judul('Akun', 'Akun saya').concat([
      h('div', { class: 'card' }, h('h2', { text: 'Profil' }), h('div', { class: 'pad' },
        h('table', { class: 'us-tab' }, h('tbody', null,
          h('tr', null, h('td', { style: 'width:200px', text: 'Nama pengguna' }), h('td', null, h('b', { text: u.username }))),
          h('tr', null, h('td', { text: 'Nama' }), h('td', { text: u.nama || '—' })),
          h('tr', null, h('td', { text: 'Peran' }), h('td', { text: u.namaPeran || u.peran })),
          h('tr', null, h('td', { text: 'Hak' }), h('td', { text: API.IZIN.filter(function (z) { return u.izin.indexOf(z[0]) >= 0; }).map(function (z) { return z[1]; }).join(', ') || '—' })))))),
      h('div', { class: 'card' }, h('h2', { text: 'Ganti kata sandi' }), h('div', { class: 'pad' },
        h('label', { style: L, text: 'Kata sandi lama' }), lama,
        h('label', { style: L, text: 'Kata sandi baru' }), baru,
        h('label', { style: L, text: 'Ulangi kata sandi baru' }), ulang,
        h('div', { style: 'margin-top:14px' }, ok), msg,
        API.mode === 'demo' ? h('p', { style: 'color:#56697E;font-size:13.5px;margin:12px 0 0', text: 'Mode demo: kata sandi baru hanya berlaku di browser ini.' }) : null))
    ]));
  }

  function view(k) {
    if (k === 'users' && API.boleh('user.kelola')) return viewUsers();
    if (k === 'log' && API.boleh('log.lihat')) return viewLog();
    if (k === 'koneksi' && API.boleh('user.kelola')) return viewKoneksi();
    if (k === 'akun') return viewAkun();
    location.hash = '#dashboard';
  }
  window.PASAdminUser = { view: view };
})();
