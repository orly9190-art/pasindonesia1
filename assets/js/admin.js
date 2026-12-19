/*
 * Panel admin PT Prima Armada Samudra.
 * Semua perubahan disimpan di localStorage browser ini (lihat site-edit.js).
 *
 * Login & hak akses lewat PASApi (pas-api.js):
 *   - mode demo  : user contoh di browser ini (kata sandi terlihat di kode, hanya untuk mencoba),
 *   - mode Google: dicek di server Google Apps Script (lihat PANDUAN-GOOGLE.md).
 */
(function () {
  'use strict';


  var SESSION = 'pas_admin_session';
  var QUOTA_CHARS = 5000000; // perkiraan batas localStorage (±5 MB)

  var PAGES = [
    { slug: 'index',         name: 'Tentang Kami',  file: 'index.html' },
    { slug: 'organisasi',    name: 'Organisasi',    file: 'organisasi.html' },
    { slug: 'layanan',       name: 'Layanan',       file: 'layanan.html' },
    { slug: 'keberlanjutan', name: 'Keberlanjutan', file: 'keberlanjutan.html' },
    { slug: 'media',         name: 'Media',         file: 'media.html' },
    { slug: 'karir',         name: 'Karir',         file: 'karir.html' },
    { slug: 'kontak',        name: 'Kontak',        file: 'kontak.html' },
    { slug: 'legal',         name: 'Legal',         file: 'legal.html' },
    { slug: 'tautan',        name: 'Tautan',        file: 'tautan.html' },
    { slug: 'harga',         name: 'Harga',         file: 'harga.html' }
  ];
  var LANGS = { en: 'Bahasa Inggris', id: 'Bahasa Indonesia' };
  var TAGS = {
    h1: 'Judul', h2: 'Judul', h3: 'Sub-judul', h4: 'Sub-judul', h5: 'Sub-judul', h6: 'Sub-judul',
    p: 'Paragraf', li: 'Daftar', a: 'Tautan / tombol', button: 'Tombol', td: 'Tabel', th: 'Tabel',
    label: 'Label', option: 'Pilihan', strong: 'Teks tebal', b: 'Teks tebal', em: 'Teks miring', small: 'Catatan kecil'
  };
  var KINDS = { header: 'Bagian atas', footer: 'Bagian bawah', other: 'Lainnya' };

  var M = window.PAS_MANIFEST || {};
  var app = document.getElementById('app');
  var lastLang = 'en';
  var activeEditor = null; // { isDirty, save } milik halaman editor yang sedang terbuka
  var statusTimer = null;

  /* ---------- util ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(typeof c === 'object' ? c : document.createTextNode(c));
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }
  function isEmpty(o) { return !(o.t && Object.keys(o.t).length) && !(o.im && Object.keys(o.im).length) && !o.title && !(o.pos && Object.keys(o.pos).length) && !(o.sec && Object.keys(o.sec).length) && !(o.fg && Object.keys(o.fg).length); }
  function countEdits(o) {
    if (!o) return 0;
    return (o.t ? Object.keys(o.t).length : 0) + (o.im ? Object.keys(o.im).length : 0) + (o.title ? 1 : 0) + (o.pos ? Object.keys(o.pos).length : 0) + (o.sec ? Object.keys(o.sec).length : 0) + (o.fg ? Object.keys(o.fg).length : 0);
  }
  function pageOf(slug) { return PAGES.filter(function (p) { return p.slug === slug; })[0]; }
  function toast(msg) {
    var t = h('div', { class: 'toast', role: 'status', text: msg });
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 3200);
  }
  // Dipanggil sebelum pindah halaman: tawarkan menyimpan perubahan yang belum disimpan.
  function leaveGuard() {
    if (activeEditor && activeEditor.isDirty()) {
      if (confirm('Ada perubahan yang belum disimpan di halaman ini.\n\nOK = Simpan dulu\nBatal = Buang perubahan')) activeEditor.save();
    }
    activeEditor = null;
  }

  /* ---------- login ---------- */
  // Login berlaku di semua tab browser ini selama 12 jam (bukan hanya tab tempat login).
  var API = window.PASApi;
  function loggedIn() { return !!API.sesi(); }
  function boleh(x) { return API.boleh(x); }
  function sayaSiapa() { var s = API.sesi(); return s ? s.user : null; }

  function renderLogin() {
    clear(app);
    var err = h('div', { class: 'err', role: 'alert', hidden: true });
    var user = h('input', { type: 'text', id: 'u', autocomplete: 'username', required: true });
    var pass = h('input', { type: 'password', id: 'p', autocomplete: 'current-password', required: true });
    var form = h('form', {
      onsubmit: function (ev) {
        ev.preventDefault();
        var tb = form.querySelector('button[type=submit]'); tb.disabled = true; tb.textContent = 'Memeriksa…';
        API.login(user.value, pass.value).then(function () {
          location.hash = '#dashboard'; route();
        }, function (e) {
          tb.disabled = false; tb.textContent = 'Masuk';
          err.textContent = e.message || 'Login gagal.';
          err.hidden = false;
          pass.value = '';
          pass.focus();
        });
      }
    },
      h('label', { for: 'u', text: 'Nama pengguna' }), user,
      h('label', { for: 'p', text: 'Kata sandi' }), pass,
      err,
      h('button', { type: 'submit', class: 'btn btn-gold full', text: 'Masuk' })
    );
    var demoBox = null;
    if (API.mode === 'demo') {
      demoBox = h('div', { class: 'demo-akun' },
        h('strong', { text: 'Mode demo · akun contoh' }),
        h('span', { text: 'Klik salah satu untuk mengisi otomatis. Data tersimpan di browser ini saja.' }),
        h('table', null, h('tbody', null, API.DEMO_SANDI.map(function (x) {
          return h('tr', { onclick: function () { user.value = x[0]; pass.value = x[1]; pass.focus(); }, title: 'Isi otomatis' },
            h('td', null, h('code', { text: x[0] })), h('td', null, h('code', { text: x[1] })));
        }))));
    }
    app.appendChild(h('div', { class: 'login-wrap' },
      h('div', { class: 'login-card' },
        h('img', { class: 'logo', 'data-situs-logo': '', src: '../assets/img/logo-pas.png', alt: 'PT Prima Armada Samudra' }),
        h('h1', { text: 'Login' }),
        h('p', { class: 'sub', text: 'Masuk sesuai peran Anda: admin web, marketing, crewing, manajemen, atau super admin.' }),
        form, demoBox,
        h('a', { class: 'back', href: '../index.html', text: '← Kembali ke website' })
      )
    ));
    user.focus();
  }

  function logout() {
    leaveGuard();
    API.logout();
    location.hash = '';
    route();
  }

  /* ---------- kerangka (sidebar) ---------- */
  function shell(activeKey, mobileTitle, content) {
    var all = PASSite.load();
    var side = h('aside', { class: 'side', id: 'side' });
    var scrim = h('div', { class: 'scrim', onclick: closeMenu });
    function closeMenu() { side.classList.remove('open'); scrim.classList.remove('open'); }

    function menu(kunci, judul, href, angka) {
      return h('a', { class: 'item' + (activeKey === kunci ? ' on' : ''), href: href }, h('span', { text: judul }),
        h('span', { class: 'badge', 'data-badge': kunci, text: String(angka || 0), hidden: !angka }));
    }
    var items = [h('div', { class: 'grp-title', text: 'Menu' }), menu('dashboard', 'Dashboard', '#dashboard')];
    if (boleh('inbox.customer') || boleh('inbox.pelamar')) {
      items.push(h('div', { class: 'grp-title', text: 'Kotak Masuk' }));
      if (boleh('inbox.customer')) items.push(menu('inbox/pesan', 'Customer (penawaran)', '#inbox/pesan'));
      if (boleh('inbox.pelamar')) items.push(menu('inbox/lamaran', 'Pelamar (karir)', '#inbox/lamaran'));
      if (window.PASAdminInbox) PASAdminInbox.hitungBaru(function (j, n) { var b = side.querySelector('[data-badge="inbox/' + j + '"]'); if (b) { b.textContent = String(n); b.hidden = !n; } });
    }
    if (boleh('web.edit')) items.push(h('div', { class: 'grp-title', text: 'Edit halaman (' + lastLang.toUpperCase() + ')' }));
    if (boleh('web.edit')) PAGES.forEach(function (p) {
      var n = countEdits(all[lastLang + '/' + p.slug]);
      var sembunyi = PASSite.statusMenu && PASSite.statusMenu(all)[p.slug] === false;
      items.push(h('a', { class: 'item' + (activeKey === p.slug ? ' on' : ''), href: '#' + lastLang + '/' + p.slug, title: sembunyi ? 'Tidak tampil di menu website' : '' },
        h('span', null, h('span', { text: p.name }), sembunyi ? h('span', { style: 'margin-left:7px;font-size:10.5px;font-weight:600;letter-spacing:.4px;padding:1px 6px;border-radius:8px;background:rgba(255,255,255,.12);color:#B9D3E9', text: 'tersembunyi' }) : null),
        h('span', { class: 'badge', id: 'bd-' + p.slug, text: String(n), hidden: n === 0 })));
    });

    if (window.PASAdminCrud) {
      var C = PASAdminCrud.cfg, grp = '';
      Object.keys(C).forEach(function (k) {
        if (!boleh(C[k].izin)) return;
        if (C[k].group !== grp) { grp = C[k].group; items.push(h('div', { class: 'grp-title', text: grp })); }
        items.push(menu('k/' + k, C[k].title, '#k/' + k));
      });
    }
    if (boleh('user.kelola') || boleh('log.lihat')) {
      items.push(h('div', { class: 'grp-title', text: 'Pengaturan' }));
      if (boleh('user.kelola')) items.push(menu('menu', 'Menu website', '#menu'));
      if (boleh('user.kelola')) items.push(menu('users', 'User & hak akses', '#users'));
      if (boleh('log.lihat')) items.push(menu('log', 'Log aktivitas', '#log'));
      if (boleh('user.kelola')) items.push(menu('koneksi', 'Koneksi Google', '#koneksi'));
    }
    side.appendChild(h('div', { class: 'brand' },
      h('span', { class: 'pill' }, h('img', { 'data-situs-logo': '', src: '../assets/img/logo-pas.png', alt: 'PT Prima Armada Samudra' })),
      h('small', { text: 'Panel Admin' })));
    side.appendChild(h('nav', { 'aria-label': 'Menu admin' }, items));
    var u = sayaSiapa() || {};
    side.appendChild(h('div', { class: 'foot' },
      h('div', { class: 'siapa' }, h('b', { text: u.nama || u.username }), h('span', { text: (u.namaPeran || u.peran) + ' · ' + (API.mode === 'google' ? 'Google' : 'mode demo') })),
      h('a', { href: '../' + (lastLang === 'id' ? 'id/' : '') + 'index.html', target: '_blank', rel: 'noopener', text: 'Lihat website ↗' }),
      h('a', { href: '#akun', text: 'Akun saya (ganti sandi)' }),
      boleh('web.edit') ? h('button', { type: 'button', onclick: exportBackup, text: 'Ekspor JSON' }) : null,
      boleh('web.edit') ? h('button', { type: 'button', onclick: pickImport, text: 'Impor JSON' }) : null,
      h('button', { type: 'button', onclick: logout, text: 'Keluar' })));
    side.addEventListener('click', function (ev) { if (ev.target.closest('a.item')) closeMenu(); });

    var mbar = h('div', { class: 'mbar' },
      h('button', { type: 'button', 'aria-label': 'Buka menu', onclick: function () { side.classList.add('open'); scrim.classList.add('open'); }, text: '☰' }),
      h('strong', { text: mobileTitle }));

    clear(app);
    app.appendChild(side);
    app.appendChild(scrim);
    app.appendChild(h('div', { class: 'main' }, mbar, h('div', { class: 'wrap' }, content)));
  }

  /* ---------- dashboard ---------- */
  var sudahSinkron = false;
  function renderDashboard() {
    if (!sudahSinkron && window.PASTerjemah && boleh('web.edit')) {
      sudahSinkron = true;
      PASTerjemah.sinkron().then(function (r) { if (r.jumlah) { toast(r.jumlah + ' teks di bahasa lain disamakan.'); if (/^#?(dashboard)?$/.test(location.hash)) renderDashboard(); } });
    }
    var all = PASSite.load();
    var total = 0;
    var rows = PAGES.map(function (p) {
      var ne = countEdits(all['en/' + p.slug]), ni = countEdits(all['id/' + p.slug]), nv = countEdits(all['v/' + p.slug]);
      total += ne + ni + nv;
      function cnt(n) { return h('td', { class: 'n' + (n ? '' : ' zero'), text: n ? n + ' perubahan' : '—' }); }
      return h('tr', null,
        h('td', null, h('strong', { text: p.name }), h('div', { style: 'font-size:13px;color:#56697E', text: p.file })),
        cnt(ne), cnt(ni), cnt(nv),
        h('td', null, h('div', { class: 'actions' },
          h('a', { class: 'btn btn-line btn-sm', href: '#en/' + p.slug, text: 'Edit EN' }),
          h('a', { class: 'btn btn-line btn-sm', href: '#id/' + p.slug, text: 'Edit ID' }))));
    });
    var used = (localStorage.getItem(PASSite.KEY) || '').length;
    var pct = Math.min(100, Math.round(used / QUOTA_CHARS * 100));

    var u = sayaSiapa() || {};
    var atas = [
      h('p', { class: 'eyebrow', text: 'Panel Admin · ' + (u.namaPeran || u.peran) }),
      h('h1', { class: 'pt', text: 'Halo, ' + (u.nama || u.username) }),
      API.mode === 'demo' ? h('div', { class: 'note' }, h('strong', { text: 'Mode demo: ' }),
        'data user, inbox, dan dokumen hanya tersimpan di browser ini dan kata sandi contoh terlihat di kode. Untuk dipakai sungguhan, sambungkan ke Google (menu Koneksi Google, khusus Super Admin).') : null,
      window.PASAdminInbox ? PASAdminInbox.ringkasan() : null,
      kartuTerbit()
    ];
    if (!boleh('web.edit')) {
      shell('dashboard', 'Dashboard', atas.concat([boleh('web.terbit') ? kartuUnduhWebsite() : null]));
      return;
    }
    shell('dashboard', 'Dashboard', atas.concat([
      h('h2', { class: 'subjudul', text: 'Isi website' }),
      h('p', { class: 'lead', text: 'Cara termudah: buka halaman website, klik "Edit halaman" di kiri bawah, lalu klik teks, foto, atau kotak yang ingin diubah, ditambah, atau dihapus. Menu kiri di sini untuk mengubah teks per daftar.' }),
      h('div', { class: 'note' },
        h('strong', { text: 'Penting: ' }),
        'klik Simpan perubahan di setiap halaman untuk menyimpan. Perubahan hanya tersimpan di browser ini (localStorage), jadi pengunjung lain tidak melihatnya. Klik Ekspor JSON secara berkala; jika data browser terhapus, cukup Impor JSON untuk memulihkan semuanya.'),
      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('b', { text: String(total) }), h('span', { text: 'Total perubahan tersimpan' })),
        h('div', { class: 'stat' }, h('b', { text: String(PAGES.length * 2) }), h('span', { text: 'Halaman bisa diedit (' + PAGES.length + ' × EN/ID)' })),
        h('div', { class: 'stat' }, h('b', { text: Math.round(used / 1024) + ' KB' }), h('span', { text: 'Penyimpanan terpakai (±5 MB)' }),
          h('div', { class: 'meter' }, h('i', { style: 'width:' + pct + '%' })))),
      h('div', { class: 'card' }, h('h2', { text: 'Halaman' }),
        h('div', { style: 'overflow-x:auto' }, h('table', { class: 'tb' },
          h('thead', null, h('tr', null, h('th', { text: 'Halaman' }), h('th', { text: 'Teks EN' }), h('th', { text: 'Teks ID' }), h('th', { text: 'Foto & warna (EN + ID)' }), h('th', { text: '' }))),
          h('tbody', null, rows)))),
      boleh('web.terbit') ? kartuUnduhWebsite() : null,
      kartuTerjemah(all),
      h('div', { class: 'card' }, h('h2', { text: 'Cadangan JSON & reset' }),
        h('div', { class: 'pad' },
          h('p', { style: 'margin:0 0 14px;color:#56697E', text: 'Ekspor JSON menyimpan semua perubahan (semua halaman, EN dan ID) ke satu file. Impor JSON memulihkannya dan menggantikan perubahan yang ada sekarang. Tombol yang sama ada di menu kiri bawah pada setiap halaman.' }),
          h('div', { class: 'actions' },
            h('button', { type: 'button', class: 'btn btn-gold', onclick: exportBackup, text: 'Ekspor JSON' }),
            h('button', { type: 'button', class: 'btn btn-line', onclick: pickImport, text: 'Impor JSON' }),
            h('button', { type: 'button', class: 'btn btn-danger', onclick: resetAll, text: 'Hapus semua perubahan' }))))
    ]));
  }

  /* ---------- terbitkan langsung (mode Google) ---------- */
  function kartuTerbit() {
    if (!boleh('web.terbit')) return null;
    if (API.mode !== 'google') return null;
    var st = h('p', { style: 'margin:10px 0 0;color:#56697E;font-size:14px' });
    var b = h('button', { type: 'button', class: 'btn btn-gold', text: 'Terbitkan sekarang' });
    b.addEventListener('click', function () {
      b.disabled = true; st.textContent = 'Menerjemahkan teks yang belum punya pasangan…';
      var T = window.PASTerjemah;
      (T && T.aktif() ? T.terjemahkanSemua().catch(function (e) { toast('Terjemahan dilewati: ' + e.message); }) : Promise.resolve())
        .then(function () { st.textContent = 'Mengirim ke Google…'; return API.terbitkan(PASSite.load()); }).then(function () { st.style.color = '#1E7A4C'; st.textContent = 'Terbit. Pengunjung melihat perubahan saat membuka halaman berikutnya.'; b.disabled = false; },
        function (e) { st.style.color = '#B3261E'; st.textContent = e.message; b.disabled = false; });
    });
    return h('div', { class: 'card' }, h('h2', { text: 'Terbitkan perubahan' }), h('div', { class: 'pad' },
      h('p', { style: 'margin:0 0 12px;color:#56697E', text: 'Perubahan di Mode Edit adalah draf di browser Anda. Klik Terbitkan agar semua pengunjung melihatnya. Versi sebelumnya otomatis dicadangkan di Google Drive.' }),
      b, st));
  }

  /* ---------- teks yang diubah di satu bahasa, belum di bahasa pasangannya ---------- */
  function daftarTerjemah(all) {
    var out = [], L = ['id', 'en', 'zh'], NM = { id: 'ID', en: 'EN', zh: '中文' };
    PAGES.forEach(function (p) {
      L.forEach(function (lg) {
        var e = all[lg + '/' + p.slug];
        if (!e || !e.t) return;
        Object.keys(e.t).forEach(function (i) {
          var r = e.t[i];
          if (!r || r.auto) return;
          L.forEach(function (lain) {
            if (lain === lg) return;
            var ep = all[lain + '/' + p.slug] || {};
            if (ep.t && ep.t[i]) return;
            var mp = (M[lain + '/' + p.slug] || {}).texts || [];
            out.push({ page: p.name, slug: p.slug, dari: NM[lg], ke: NM[lain], kunci: lain, idx: +i, lama: r.o, baru: r.v, pasangan: mp[+i] ? mp[+i][3] : '' });
          });
        });
      });
    });
    return out;
  }
  function unduhTerjemah(list) {
    var baris = list.map(function (x) {
      return '[' + x.page + ' #' + x.idx + '] diubah di ' + x.dari + ', perlu diterjemahkan ke ' + x.ke +
        '\n  ' + x.dari + ' lama : ' + x.lama + '\n  ' + x.dari + ' baru : ' + x.baru + '\n  ' + x.ke + ' sekarang: ' + x.pasangan + '\n';
    }).join('\n');
    var isi = 'Daftar teks yang perlu diterjemahkan - website PAS\n' + new Date().toISOString().slice(0, 10) + '\n\n' + baris;
    var nama = 'perlu-diterjemahkan-' + new Date().toISOString().slice(0, 10) + '.txt';
    if (window.parent && window.parent.__PASBUNDLE && window.parent !== window) { window.parent.__PASBUNDLE.save(nama, isi); return; }
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([isi], { type: 'text/plain;charset=utf-8' }));
    a.download = nama; document.body.appendChild(a); a.click(); a.remove();
  }
  function kartuTerjemah(all) {
    var T = window.PASTerjemah, google = T && T.aktif();
    var list = daftarTerjemah(all);
    var isi = list.length ? h('div', { style: 'overflow-x:auto' }, h('table', { class: 'tb' },
      h('thead', null, h('tr', null, h('th', { text: 'Halaman' }), h('th', { text: 'Diubah di' }), h('th', { text: 'Teks baru' }), h('th', { text: 'Bahasa tujuan (masih lama)' }), h('th', { text: '' }))),
      h('tbody', null, list.map(function (x) {
        return h('tr', null, h('td', { text: x.page }), h('td', { text: x.dari + ' → ' + x.ke }), h('td', { text: x.baru }), h('td', { style: 'color:#56697E', text: x.pasangan }),
          h('td', null, h('a', { class: 'btn btn-line btn-sm', href: '../' + (x.kunci === 'en' ? '' : x.kunci + '/') + x.slug + '.html', target: '_blank', rel: 'noopener', text: 'Buka ' + x.ke + ' ↗' })));
      }))))
      : h('p', { style: 'margin:0;color:#56697E', text: 'Semua teks yang diubah sudah punya pasangan di bahasa lain.' });
    var status = h('p', { style: 'margin:10px 0 0;font-weight:600' });
    var tombol = [];
    if (google && list.length) {
      var bt = h('button', { type: 'button', class: 'btn btn-gold', text: 'Terjemahkan semua otomatis' });
      bt.addEventListener('click', function () {
        bt.disabled = true; status.style.color = '#56697E'; status.textContent = 'Menerjemahkan… (beberapa detik)';
        T.terjemahkanSemua().then(function (n) { toast(n + ' teks diterjemahkan.'); renderDashboard(); },
          function (e) { bt.disabled = false; status.style.color = '#B3261E'; status.textContent = e.message; });
      });
      tombol.push(bt);
    }
    if (T && list.length) {
      // tempel perubahan kecil (nama, angka, kata yang sama) ke bahasa lain, tanpa internet
      var bs = h('button', { type: 'button', class: google ? 'btn btn-line' : 'btn btn-gold', text: 'Samakan perubahan kecil ke bahasa lain' });
      bs.addEventListener('click', function () {
        bs.disabled = true;
        var NMK = { ID: 'id', EN: 'en', '中文': 'zh' }, sudah = {}, kerja = [];
        list.forEach(function (x) { var k = NMK[x.dari] + '/' + x.slug + '#' + x.idx; if (!sudah[k]) { sudah[k] = 1; kerja.push(x); } });
        var ikut = 0, sisa = 0;
        kerja.reduce(function (pr, x) {
          return pr.then(function () {
            return T.sebarkan(NMK[x.dari] + '/' + x.slug, x.idx, x.lama, x.baru).then(function (r) { ikut += r.ikut.length; sisa += r.gagal.length + r.terjemah.length; });
          });
        }, Promise.resolve()).then(function () {
          toast(ikut + ' teks bahasa lain disamakan' + (sisa ? ', ' + sisa + ' perlu diterjemahkan (kalimat baru).' : '.'));
          renderDashboard();
        }, function (e) { bs.disabled = false; status.style.color = '#B3261E'; status.textContent = e.message; });
      });
      tombol.unshift(bs);
    }
    if (list.length) tombol.push(h('button', { type: 'button', class: 'btn btn-line', onclick: function () { unduhTerjemah(list); }, text: 'Unduh daftar (.txt)' }));
    var kartu = [h('div', { class: 'card' }, h('h2', { text: 'Teks yang belum diterjemahkan (' + list.length + ')' }),
      h('div', { class: 'pad' },
        h('p', { style: 'margin:0 0 14px;color:#56697E', text: google
          ? 'Teks yang Anda ubah di Mode Edit otomatis diterjemahkan ke dua bahasa lain di latar belakang. Yang tersisa di sini (mis. diubah sebelum tersambung ke Google, atau saat koneksi putus) bisa diterjemahkan sekaligus.'
          : 'Terjemahan otomatis aktif setelah website tersambung ke Google (menu Koneksi Google). Sampai saat itu, teks yang diubah di satu bahasa muncul di sini sampai pasangannya diubah juga.' }),
        isi, tombol.length ? h('div', { class: 'actions', style: 'margin-top:14px' }, tombol) : null, status))];
    if (T) {
      var oto = T.daftarOtomatis(all);
      if (oto.length) {
        var NM = { id: 'ID', en: 'EN', zh: '中文' };
        kartu.push(h('div', { class: 'card' }, h('h2', { text: 'Hasil terjemahan otomatis (' + oto.length + ')' }), h('div', { class: 'pad' },
          h('p', { style: 'margin:0 0 14px;color:#56697E', text: 'Sudah tampil di website seperti teks biasa (tanpa tanda). Baca sekilas, terutama istilah pelayaran. Untuk memperbaiki, buka halamannya di Mode Edit lalu ketik ulang: hasil ketikan Anda tidak akan ditimpa lagi.' }),
          h('div', { style: 'overflow-x:auto' }, h('table', { class: 'tb' },
            h('thead', null, h('tr', null, h('th', { text: 'Halaman' }), h('th', { text: 'Sumber' }), h('th', { text: 'Hasil' }), h('th', { text: '' }))),
            h('tbody', null, oto.map(function (x) {
              var pg = pageOf(x.slug);
              return h('tr', null, h('td', { text: (pg ? pg.name : x.slug) + ' · ' + NM[x.ke] }),
                h('td', { style: 'color:#56697E', text: (NM[x.dari] || '') + ': ' + x.sumber }), h('td', { text: x.v }),
                h('td', { style: 'white-space:nowrap' },
                  h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Sudah dicek', onclick: function () { T.tandaiDicek(x.page, x.idx); renderDashboard(); } }), ' ',
                  h('a', { class: 'btn btn-line btn-sm', href: '../' + (x.ke === 'en' ? '' : x.ke + '/') + x.slug + '.html', target: '_blank', rel: 'noopener', text: 'Buka ↗' })));
            })))))));
      }
    }
    return h('div', null, kartu);
  }

  /* ---------- unduh semua halaman beserta perubahan (zip) ---------- */
  function muatHalaman(key) {
    return new Promise(function (ok, gagal) {
      var B = window.parent !== window && window.parent.__PASBUNDLE;
      var f = document.createElement('iframe');
      f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      f.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;height:900px;border:0;visibility:hidden';
      var selesai = false;
      var batas = setTimeout(function () { if (!selesai) { selesai = true; f.remove(); gagal(new Error('waktu habis: ' + key)); } }, 20000);
      f.onload = function () {
        setTimeout(function () {
          if (selesai) return;
          selesai = true; clearTimeout(batas);
          var doc;
          try { doc = f.contentDocument; if (!doc || !doc.body) throw new Error('kosong'); } catch (e) { f.remove(); gagal(new Error('akses')); return; }
          ok({ doc: doc, frame: f });
        }, 700);
      };
      document.body.appendChild(f);
      var lang = key.split('/')[0], slug = key.split('/')[1];
      if (B) f.srcdoc = B.page(key);
      else f.src = '../' + (lang === 'en' ? '' : lang + '/') + slug + '.html';
    });
  }

  function bersihkanSalinan(doc) {
    var salin = doc.documentElement.cloneNode(true);
    Array.prototype.forEach.call(salin.querySelectorAll('[data-pas-editor],[data-runtime]'), function (x) { x.remove(); });
    Array.prototype.forEach.call(salin.querySelectorAll('span.pas-ed-t'), function (sp) { sp.parentNode.replaceChild(doc.createTextNode(sp.textContent), sp); });
    ['data-orig-pos', 'data-orig-bg', 'data-orig-fg', 'data-orig-src', 'data-orig-zoom', 'data-list-new', 'data-list-tl', 'data-ed-item', 'data-logo-asli', 'data-ed-panel', 'data-orig-bgimg', 'data-orig-disp', 'data-ed-mediasrc'].forEach(function (a) {
      Array.prototype.forEach.call(salin.querySelectorAll('[' + a + ']'), function (x) { x.removeAttribute(a); });
    });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-ed-top]'), function (x) { x.style.top = x.getAttribute('data-ed-top') || ''; x.removeAttribute('data-ed-top'); });
    salin.classList.remove('tl-js'); if (!salin.getAttribute('class')) salin.removeAttribute('class');
    Array.prototype.forEach.call(salin.querySelectorAll('.tl-item'), function (x) { x.classList.remove('in'); x.hidden = false; });
    return salin;
  }

  function ekstensiData(uri) {
    var m = /^data:image\/(png|jpe?g|webp|gif)/i.exec(uri);
    return m ? (m[1].toLowerCase() === 'jpeg' ? 'jpg' : m[1].toLowerCase()) : 'jpg';
  }
  function dataKeBiner(uri) {
    var b64 = uri.split(',')[1] || '', bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }
  function sidik(teks) { var h = 5381; for (var i = 0; i < teks.length; i += 7) h = ((h << 5) + h + teks.charCodeAt(i)) >>> 0; return h.toString(36) + teks.length.toString(36); }

  function unduhWebsite(tombol, info) {
    if (typeof JSZip === 'undefined') { info.textContent = 'Pustaka zip tidak termuat.'; return; }
    var B = window.parent !== window && window.parent.__PASBUNDLE;
    var zip = new JSZip(), stamp = String(Date.now()), fotoDipakai = {}, jumlahFoto = 0;
    var kunci = [];
    PAGES.forEach(function (p) { kunci.push('en/' + p.slug, 'id/' + p.slug, 'zh/' + p.slug); });
    tombol.disabled = true;
    var i = 0;
    function berikut() {
      if (i >= kunci.length) return selesai();
      var key = kunci[i++];
      info.textContent = 'Menyiapkan halaman ' + i + ' dari ' + kunci.length + ' (' + key + ') ...';
      muatHalaman(key).then(function (r) {
        var salin = bersihkanSalinan(r.doc);
        if (B) B.restore(salin, key);
        var awalan = key.indexOf('en/') === 0 ? '' : '../';
        Array.prototype.forEach.call(salin.querySelectorAll('img[src^="data:"]'), function (im) {
          var uri = im.getAttribute('src'), id = sidik(uri), nama = 'edit-' + id + '.' + ekstensiData(uri);
          if (!fotoDipakai[nama]) { zip.file('assets/img/' + nama, dataKeBiner(uri)); fotoDipakai[nama] = 1; jumlahFoto++; }
          im.setAttribute('src', awalan + 'assets/img/' + nama);
          im.removeAttribute('data-bundle-img');
        });
        // pengaturan pop-up peringatan ikut ditanam agar berlaku setelah diunggah
        var lamaPop = salin.querySelector('#pas-popup-atur'); if (lamaPop) lamaPop.parentNode.removeChild(lamaPop);
        var stPop = (PASSite.load()[PASSite.KUNCI_SITUS] || {}).popup;
        if (stPop && salin.querySelector('head')) {
          var sp = salin.ownerDocument.createElement('script'); sp.type = 'application/json'; sp.id = 'pas-popup-atur';
          sp.textContent = JSON.stringify(stPop).replace(/</g, '\\u003c'); salin.querySelector('head').appendChild(sp);
        }
        salin.removeAttribute('data-pas-edit');
        salin.setAttribute('data-pas-export', stamp);
        var path = (key.indexOf('en/') === 0 ? '' : key.split('/')[0] + '/') + key.split('/')[1] + '.html';
        zip.file(path, '<!doctype html>\n' + salin.outerHTML);
        r.frame.remove();
        berikut();
      }, function (err) {
        tombol.disabled = false;
        info.textContent = err && err.message === 'akses'
          ? 'Halaman tidak bisa dibaca dari sini. Buka panel admin dari website yang sudah dihosting (GitHub Pages) atau dari web Claude, bukan dari berkas di komputer.'
          : 'Gagal menyiapkan ' + key + '. Coba lagi.';
      });
    }
    function selesai() {
      // sitemap.xml & robots.txt mengikuti Menu website: hanya halaman yang tampil yang didaftarkan ke Google
      var dom = String((window.PAS_CONFIG || {}).alamatWeb || '').replace(/\/?$/, '/');
      if (/^https?:\/\//.test(dom) && PASSite.statusMenu) {
        var st = PASSite.statusMenu(), baris = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'];
        PAGES.forEach(function (pg) {
          if (st[pg.slug] === false) return;
          ['en', 'id', 'zh'].forEach(function (l) {
            baris.push('  <url><loc>' + dom + (l === 'en' ? '' : l + '/') + (pg.slug === 'index' ? '' : pg.slug + '.html') + '</loc></url>');
          });
        });
        baris.push('</urlset>');
        zip.file('sitemap.xml', baris.join('\n') + '\n');
        zip.file('robots.txt', '# PT Prima Armada Samudra\nUser-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ' + dom + 'sitemap.xml\n');
      }
      zip.file('BACA-DULU.txt', [
        'Website PT Prima Armada Samudra - halaman beserta perubahan',
        'Dibuat: ' + new Date().toLocaleString('id-ID'),
        '',
        'Isi: ' + kunci.length + ' halaman (EN + ID + 中文) dan ' + jumlahFoto + ' foto yang Anda ganti (assets/img/edit-*).',
        '',
        'Cara memakai:',
        '1. Ekstrak zip ini.',
        '2. Salin seluruh isinya ke folder website (situs-pas), timpa berkas yang lama.',
        '3. Unggah ke GitHub seperti biasa.',
        '4. Setelah diunggah, perubahan sudah tertanam di berkas, jadi terlihat oleh semua pengunjung.',
        '',
        'Catatan: berita, lowongan, dan isi panel admin lainnya disimpan terpisah; pakai Ekspor cadangan untuk menyimpannya.'
      ].join('\r\n'));
      info.textContent = 'Membuat zip ...';
      zip.generateAsync({ type: 'blob', compression: 'DEFLATE' }).then(function (blob) {
        var nama = 'website-pas-dengan-perubahan-' + new Date().toISOString().slice(0, 10) + '.zip';
        var akhir = function (pesanOk) { tombol.disabled = false; info.textContent = pesanOk; };
        if (B) {
          B.save(nama, blob).then(function () { akhir('Zip tersimpan: ' + kunci.length + ' halaman, ' + jumlahFoto + ' foto pengganti.'); },
            function (e) { akhir(e && e.code === 'declined' ? 'Penyimpanan dibatalkan.' : 'Unduhan tidak tersedia di tampilan ini.'); });
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
          akhir('Zip diunduh: ' + kunci.length + ' halaman, ' + jumlahFoto + ' foto pengganti.');
        }
      });
    }
    berikut();
  }

  function kartuUnduhWebsite() {
    var info = h('p', { style: 'margin:12px 0 0;color:#56697E', 'aria-live': 'polite' });
    var tombol = h('button', { type: 'button', class: 'btn btn-gold', text: 'Unduh website + semua perubahan (.zip)' });
    tombol.addEventListener('click', function () { unduhWebsite(tombol, info); });
    return h('div', { class: 'card' }, h('h2', { text: 'Simpan perubahan ke berkas website' }),
      h('div', { class: 'pad' },
        h('p', { style: 'margin:0 0 14px;color:#56697E', text: 'Perubahan dari Mode Edit (teks, foto, posisi, warna, urutan bagian) tersimpan di browser ini saja. Tombol ini membuat zip berisi semua halaman EN dan ID dengan perubahan sudah tertanam, termasuk foto yang Anda ganti, untuk diunggah ke GitHub.' }),
        tombol, info));
  }

  function exportBackup() {
    if (activeEditor && activeEditor.isDirty()) {
      if (!activeEditor.save()) return; // gagal menyimpan: batalkan ekspor
    }
    var data = { app: 'pas-site-edits', version: 1, exported: new Date().toISOString(), data: PASSite.load() };
    var namaFile = 'cadangan-website-pas-' + new Date().toISOString().slice(0, 10) + '.json';
    var B = window.parent !== window && window.parent.__PASBUNDLE;
    if (B) {
      B.save(namaFile, JSON.stringify(data, null, 2)).then(function (ok) {
        if (ok) toast('File JSON disimpan. Simpan di tempat aman.');
      }, function () { toast('Penyimpanan dibatalkan atau tidak tersedia.'); });
      return;
    }
    var url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    var a = h('a', { href: url, download: namaFile });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    toast('File JSON diunduh. Simpan di tempat aman.');
  }

  function pickImport() {
    var inp = h('input', { type: 'file', accept: 'application/json,.json', onchange: importBackup });
    inp.click();
  }

  function importBackup(ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        var j = JSON.parse(r.result);
        var data = j && j.app === 'pas-site-edits' ? j.data : j;
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('format');
        // kunci sah: halaman per bahasa (en/id/zh), visual bersama (v/...), seluruh situs (v/_situs), dan __ts
        Object.keys(data).forEach(function (k) { if (k !== '__ts' && !/^(en|id|zh|v)\/[a-z_]+$/.test(k)) throw new Error('format'); });
        PASSite.save(data);
        activeEditor = null;
        toast('JSON berhasil diimpor. Semua perubahan dipulihkan.');
        route();
      } catch (e) {
        toast(e.name === 'QuotaExceededError' ? 'Gagal: file cadangan terlalu besar untuk penyimpanan browser.' : 'File cadangan tidak valid.');
      }
    };
    r.readAsText(f);
    ev.target.value = '';
  }

  function resetAll() {
    if (!confirm('Hapus SEMUA perubahan di semua halaman? Tindakan ini tidak bisa dibatalkan kecuali Anda sudah Ekspor JSON.')) return;
    activeEditor = null;
    try { localStorage.removeItem(PASSite.KEY); } catch (e) { /* abaikan */ }
    toast('Semua perubahan dihapus.');
    route();
  }

  /* ---------- editor halaman ---------- */
  function previewSrc(lang, src) {
    if (/^(data:|https?:|\/\/)/.test(src)) return src;
    return lang === 'en' ? '../' + src : src;
  }
  function baseName(s) { return s.split('/').pop(); }

  // Perkecil gambar sebelum disimpan agar muat di localStorage.
  function fileToDataURL(file) {
    return new Promise(function (resolve, reject) {
      var rd = new FileReader();
      rd.onerror = function () { reject(new Error('Gagal membaca file.')); };
      rd.onload = function () {
        if (file.type === 'image/svg+xml') {
          if (file.size > 300 * 1024) return reject(new Error('File SVG terlalu besar (maks. 300 KB).'));
          return resolve(rd.result);
        }
        var img = new Image();
        img.onerror = function () { reject(new Error('File bukan gambar yang valid.')); };
        img.onload = function () {
          var png = file.type === 'image/png';
          var max = png ? 800 : 1400;
          var sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * sc));
          c.height = Math.max(1, Math.round(img.naturalHeight * sc));
          var ctx = c.getContext('2d');
          if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve(png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82));
        };
        img.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  }

  function renderEditor(lang, slug) {
    var page = pageOf(slug), key = lang + '/' + slug, m = M[key];
    if (!page || !m) { location.hash = '#dashboard'; return; }
    lastLang = lang;

    var stored = PASSite.load()[key];
    var cur = stored ? JSON.parse(JSON.stringify(stored)) : {};
    var timer = null;
    var rows = [];          // { el, s, group }
    var groups = [];        // { el, rows[], chip, total }

    /* penyimpanan: perubahan ditampung dulu, disimpan saat tombol Simpan ditekan */
    var dirty = false;
    var statusEl = h('span', { class: 'status idle', 'aria-live': 'polite' });
    var saveBtn = h('button', { type: 'button', class: 'btn btn-gold', disabled: true, text: 'Simpan perubahan', onclick: function () { save(); } });
    function idleText() {
      var n = countEdits(cur);
      return n ? n + ' perubahan tersimpan di browser ini' : 'Belum ada perubahan';
    }
    function setStatus(msg, kind) {
      statusEl.textContent = msg;
      statusEl.className = 'status' + (kind ? ' ' + kind : '');
      clearTimeout(statusTimer);
      if (kind === 'ok') statusTimer = setTimeout(function () {
        if (!dirty) { statusEl.className = 'status idle'; statusEl.textContent = idleText(); }
      }, 2500);
    }
    function refreshCounts() {
      var n = countEdits(cur);
      var b = document.getElementById('bd-' + slug);
      if (b) { b.textContent = String(n); b.hidden = n === 0; }
      groups.forEach(function (g) {
        var c = g.rows.filter(function (r) { return r.el.classList.contains('changed'); }).length;
        g.chip.textContent = c ? c + ' diubah' : '';
        g.chip.hidden = !c;
      });
    }
    function save() {
      var all = PASSite.load();
      if (isEmpty(cur)) delete all[key]; else all[key] = cur;
      try { PASSite.save(all); }
      catch (e) {
        setStatus('Gagal menyimpan: penyimpanan browser penuh. Ganti gambar dengan ukuran lebih kecil atau hapus perubahan lain.', 'err');
        return false;
      }
      dirty = false; saveBtn.disabled = true;
      setStatus('Perubahan tersimpan ✓', 'ok');
      refreshCounts();
      return true;
    }
    function persist() {
      dirty = true; saveBtn.disabled = false;
      setStatus('Ada perubahan yang belum disimpan', 'warn');
    }
    activeEditor = { isDirty: function () { return dirty; }, save: save };
    function setT(i, orig, v) {
      v = v.replace(/\s*\n\s*/g, ' ').trim();
      if (v === orig) { if (cur.t) { delete cur.t[i]; if (!Object.keys(cur.t).length) delete cur.t; } }
      else (cur.t = cur.t || {})[i] = { o: orig, v: v };
      persist();
      return v !== orig;
    }

    /* baris: teks */
    function textRow(entry, g) {
      var i = entry[0], tag = entry[2], orig = entry[3];
      var sv = cur.t && cur.t[i];
      var val = sv ? sv.v : orig;
      var long = orig.length > 70 || val.length > 70;
      var inp = long
        ? h('textarea', { rows: Math.min(9, Math.ceil(Math.max(orig.length, val.length) / 85)), 'aria-label': TAGS[tag] || 'Teks' })
        : h('input', { type: 'text', 'aria-label': TAGS[tag] || 'Teks' });
      inp.value = val;
      var rv = h('button', { type: 'button', class: 'rv', text: 'Kembalikan', hidden: !sv });
      var el = h('div', { class: 'row' + (sv ? ' changed' : '') },
        h('div', { class: 'rl' }, h('span', { class: 'tag', text: TAGS[tag] || 'Teks' }), rv), inp);
      function sync(changed) { el.classList.toggle('changed', changed); rv.hidden = !changed; refreshCounts(); }
      inp.addEventListener('input', function () { sync(setT(i, orig, inp.value)); });
      if (long) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') e.preventDefault(); });
      rv.addEventListener('click', function () { inp.value = orig; sync(setT(i, orig, orig)); inp.focus(); });
      rows.push({ el: el, s: (orig + ' ' + val).toLowerCase(), group: g });
      return el;
    }

    /* baris: gambar */
    function imageRow(entry, g) {
      var i = entry[0], orig = entry[2], alt = entry[3];
      var sv = cur.im && cur.im[i];
      var thumb = h('img', { alt: '', src: previewSrc(lang, sv ? sv.v : orig) });
      var fn = h('p', { class: 'fn' });
      var rv = h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Kembalikan', hidden: !sv });
      var el = h('div', { class: 'row img' + (sv ? ' changed' : '') });
      var fileIn = h('input', { type: 'file', accept: 'image/*', hidden: true });
      function label() {
        var s = cur.im && cur.im[i];
        fn.textContent = s ? 'Gambar baru diunggah (±' + Math.round(s.v.length * 0.75 / 1024) + ' KB). Asli: ' + baseName(orig)
                           : baseName(orig) + (alt ? ' — ' + alt : '');
      }
      label();
      function sync() {
        var s = cur.im && cur.im[i];
        el.classList.toggle('changed', !!s);
        rv.hidden = !s;
        thumb.src = previewSrc(lang, s ? s.v : orig);
        label(); refreshCounts();
      }
      fileIn.addEventListener('change', function () {
        var f = fileIn.files[0]; fileIn.value = '';
        if (!f) return;
        setStatus('Memproses gambar…');
        fileToDataURL(f).then(function (url) {
          (cur.im = cur.im || {})[i] = { o: orig, v: url };
          sync(); persist();
        }).catch(function (e) { setStatus(e.message, 'err'); });
      });
      rv.addEventListener('click', function () {
        if (cur.im) { delete cur.im[i]; if (!Object.keys(cur.im).length) delete cur.im; }
        sync(); persist();
      });
      el.appendChild(h('div', { class: 'thumb' }, thumb));
      el.appendChild(h('div', { class: 'ii' },
        h('div', { class: 'rl' }, h('span', { class: 'tag', text: 'Gambar' })), fn,
        h('div', { class: 'btns' },
          h('button', { type: 'button', class: 'btn btn-line btn-sm', onclick: function () { fileIn.click(); }, text: 'Ganti gambar…' }),
          rv, fileIn)));
      rows.push({ el: el, s: (orig + ' ' + alt + ' gambar').toLowerCase(), group: g });
      return el;
    }

    /* baris: judul tab browser */
    function titleRow(g) {
      var orig = m.title, sv = cur.title, val = sv ? sv.v : orig;
      var inp = h('input', { type: 'text', 'aria-label': 'Judul tab browser' });
      inp.value = val;
      var rv = h('button', { type: 'button', class: 'rv', text: 'Kembalikan', hidden: !sv });
      var el = h('div', { class: 'row' + (sv ? ' changed' : '') },
        h('div', { class: 'rl' }, h('span', { class: 'tag', text: 'Judul tab browser' }), rv), inp);
      function set(v) {
        v = v.trim();
        if (v === orig) delete cur.title; else cur.title = { o: orig, v: v };
        el.classList.toggle('changed', v !== orig); rv.hidden = v === orig;
        persist(); refreshCounts();
      }
      inp.addEventListener('input', function () { set(inp.value); });
      rv.addEventListener('click', function () { inp.value = orig; set(orig); });
      rows.push({ el: el, s: (orig + ' judul tab browser title').toLowerCase(), group: g });
      return el;
    }

    /* grup */
    function groupEl(label, kind, openDefault, nodes) {
      var chip = h('span', { class: 'chip ch', hidden: true });
      var body = h('div', { class: 'gbody' }, nodes);
      var total = nodes.length;
      var det = h('details', { class: 'grp', open: openDefault },
        h('summary', null,
          h('span', { class: 't' }, label, kind && KINDS[kind] ? h('span', { class: 'kind', text: '  ·  ' + KINDS[kind] }) : null),
          chip, h('span', { class: 'chip', text: total + ' bidang' })),
        body);
      var g = { el: det, rows: [], chip: chip, defaultOpen: openDefault };
      nodes.forEach(function (n) { rows.forEach(function (r) { if (r.el === n) { r.group = g; g.rows.push(r); } }); });
      groups.push(g);
      return det;
    }

    var groupNodes = [];
    var pg = [titleRow(null)];
    groupNodes.push(groupEl('Pengaturan halaman', null, true, pg));
    m.groups.forEach(function (gr, gi) {
      var nodes = [];
      m.images.forEach(function (im) { if (im[1] === gi) nodes.push(imageRow(im, null)); });
      m.texts.forEach(function (t) { if (t[1] === gi) nodes.push(textRow(t, null)); });
      if (!nodes.length) return;
      var open = gr.kind === 'section' || gr.kind === 'other';
      groupNodes.push(groupEl(gr.label, open ? null : gr.kind, open, nodes));
    });

    var empty = h('div', { class: 'empty card', hidden: true, text: 'Tidak ada bidang yang cocok dengan pencarian.' });
    var search = h('input', { type: 'search', class: 'search', placeholder: 'Cari teks atau gambar di halaman ini…', 'aria-label': 'Cari' });
    search.addEventListener('input', function () {
      var q = search.value.trim().toLowerCase(), any = false;
      rows.forEach(function (r) { r.el.hidden = !!q && r.s.indexOf(q) === -1; });
      groups.forEach(function (g) {
        var vis = g.rows.some(function (r) { return !r.el.hidden; });
        g.el.hidden = !vis;
        if (vis) any = true;
        if (q) g.el.open = vis; else g.el.open = g.defaultOpen;
      });
      empty.hidden = any || !q;
    });

    var viewHref = '../' + (lang === 'id' ? 'id/' : '') + page.file;
    var head = h('div', { class: 'ehead' },
      h('div', { class: 'row1' },
        h('div', null,
          h('p', { class: 'eyebrow', style: 'margin-bottom:4px', text: 'Edit halaman' }),
          h('h1', { text: page.name }),
          h('p', { class: 'meta', text: LANGS[lang] + ' · ' + (lang === 'id' ? 'id/' : '') + page.file })),
        h('div', { class: 'tools' },
          h('span', { class: 'seg', role: 'group', 'aria-label': 'Bahasa' },
            h('a', { href: '#en/' + slug, class: lang === 'en' ? 'on' : '', text: 'EN' }),
            h('a', { href: '#id/' + slug, class: lang === 'id' ? 'on' : '', text: 'ID' })),
          tombolMenuHalaman(slug),
          h('a', { class: 'btn btn-line', href: viewHref, target: '_blank', rel: 'noopener', text: 'Lihat halaman ↗' }),
          h('button', {
            type: 'button', class: 'btn btn-danger', text: 'Reset halaman',
            onclick: function () {
              if (!countEdits(cur)) return toast('Halaman ini belum punya perubahan.');
              if (!confirm('Kembalikan halaman "' + page.name + '" (' + lang.toUpperCase() + ') ke isi aslinya?')) return;
              cur = {}; save(); dirty = false; route();
            }
          }),
          saveBtn)),
      h('div', { class: 'row2' }, search, statusEl));

    shell(slug, page.name, [head, empty, groupNodes]);
    refreshCounts();
    statusEl.textContent = idleText();
  }

  /* ---------- Menu website: halaman mana yang tampil di menu atas & bawah (Super Admin) ---------- */
  function simpanMenu(slug, tampil) {
    var all = PASSite.load();
    all[PASSite.KUNCI_SITUS] = all[PASSite.KUNCI_SITUS] || {};
    var m = all[PASSite.KUNCI_SITUS].menu = all[PASSite.KUNCI_SITUS].menu || {};
    m[slug] = !!tampil;
    PASSite.save(all);
    var info = (PASSite.MENU.filter(function (x) { return x.slug === slug; })[0] || {});
    if (API.catat) API.catat('Menu website', (info.id || slug) + ': ' + (tampil ? 'ditampilkan' : 'disembunyikan'));
  }
  function kembalikanMenu() {
    var all = PASSite.load(), st = all[PASSite.KUNCI_SITUS];
    if (st && (st.menu || 'login' in st || st.opsi)) { delete st.menu; delete st.login; delete st.opsi; if (!Object.keys(st).length) delete all[PASSite.KUNCI_SITUS]; PASSite.save(all); }
    if (API.catat) API.catat('Menu website', 'kembali ke bawaan');
  }
  function simpanOpsi(kunci, tampil, label) {
    var all = PASSite.load();
    all[PASSite.KUNCI_SITUS] = all[PASSite.KUNCI_SITUS] || {};
    var o = all[PASSite.KUNCI_SITUS].opsi = all[PASSite.KUNCI_SITUS].opsi || {};
    o[kunci] = !!tampil;
    PASSite.save(all);
    if (API.catat) API.catat('Menu website', label + ': ' + (tampil ? 'ditampilkan' : 'disembunyikan'));
  }
  function simpanLogin(tampil) {
    var all = PASSite.load();
    all[PASSite.KUNCI_SITUS] = all[PASSite.KUNCI_SITUS] || {};
    all[PASSite.KUNCI_SITUS].login = !!tampil;
    PASSite.save(all);
    if (API.catat) API.catat('Menu website', 'Tombol Login: ' + (tampil ? 'ditampilkan' : 'disembunyikan'));
  }
  function catatanTerbit() {
    return API.mode === 'google'
      ? 'Agar berlaku untuk semua pengunjung: Dashboard → Terbitkan.'
      : 'Agar berlaku di website GitHub: Dashboard → Unduh website + semua perubahan, lalu unggah isinya.';
  }
  // tombol kecil di kepala editor halaman
  function tombolMenuHalaman(slug) {
    if (!boleh('user.kelola') || !PASSite.statusMenu) return null;
    var info = PASSite.MENU.filter(function (x) { return x.slug === slug; })[0];
    if (!info || info.kunci) return null;
    var on = PASSite.statusMenu()[slug];
    return h('button', {
      type: 'button', class: 'btn ' + (on ? 'btn-line' : 'btn-gold'),
      title: on ? 'Halaman ini tampil di menu website. Klik untuk menyembunyikan.' : 'Halaman ini tidak tampil di menu website. Klik untuk menampilkan.',
      text: on ? 'Di menu: tampil' : 'Di menu: tersembunyi',
      onclick: function () {
        simpanMenu(slug, !on);
        toast((on ? 'Disembunyikan dari menu website. ' : 'Ditampilkan di menu website. ') + catatanTerbit());
        route();
      }
    });
  }
  function renderMenuWeb() {
    var status = PASSite.statusMenu(), st = (PASSite.load()[PASSite.KUNCI_SITUS] || {}).menu || {};
    var akar = '../';
    var baris = PASSite.MENU.map(function (m) {
      var on = status[m.slug], ubah = typeof st[m.slug] === 'boolean' && st[m.slug] !== PASSite.MENU_BAWAAN[m.slug];
      var aksi;
      if (m.kunci) aksi = h('span', { style: 'color:#56697E;font-size:13px', text: 'Selalu tampil (halaman utama)' });
      else aksi = h('span', { class: 'seg', role: 'group', 'aria-label': 'Tampil di menu ' + m.id },
        h('a', { href: '#menu', class: on ? 'on' : '', text: 'Tampil', onclick: function (e) { e.preventDefault(); if (!on) { simpanMenu(m.slug, true); renderMenuWeb(); toast(m.id + ' ditampilkan. ' + catatanTerbit()); } } }),
        h('a', { href: '#menu', class: on ? '' : 'on', text: 'Sembunyi', onclick: function (e) { e.preventDefault(); if (on) { simpanMenu(m.slug, false); renderMenuWeb(); toast(m.id + ' disembunyikan. ' + catatanTerbit()); } } }));
      return h('tr', null,
        h('td', null, h('b', { style: 'color:#0A2240', text: m.id }), h('div', { style: 'color:#56697E;font-size:12.5px', text: (m.slug === 'index' ? 'index' : m.slug) + '.html' + (m.bawahSaja ? ' · hanya di menu bawah' : '') })),
        h('td', { style: 'font-size:13.5px;color:#3b4b5c' }, h('div', { text: 'EN: ' + m.en }), h('div', { text: '中文: ' + m.zh })),
        h('td', null, h('span', { style: 'display:inline-block;padding:3px 10px;border-radius:12px;font-size:12.5px;font-weight:700;' + (on ? 'background:#E5F3EC;color:#1E7A4C' : 'background:#F1F4F7;color:#56697E'), text: on ? 'Tampil' : 'Tersembunyi' }),
          ubah ? h('div', { style: 'font-size:11.5px;color:#C9872F;margin-top:3px', text: 'diubah dari bawaan' }) : null),
        h('td', null, aksi),
        h('td', { style: 'text-align:right;white-space:nowrap' },
          h('a', { class: 'btn btn-line btn-sm', href: akar + (m.slug === 'index' ? 'index' : m.slug) + '.html', target: '_blank', rel: 'noopener', text: 'Lihat ↗' }), ' ',
          m.bawahSaja ? null : h('a', { class: 'btn btn-line btn-sm', href: '#en/' + m.slug, text: 'Edit isi' })));
    });
    var reset = h('button', { type: 'button', class: 'btn btn-line', text: 'Kembalikan ke bawaan' });
    reset.addEventListener('click', function () {
      if (reset.getAttribute('data-yakin') !== '1') { reset.setAttribute('data-yakin', '1'); reset.textContent = 'Yakin? Klik lagi'; setTimeout(function () { reset.removeAttribute('data-yakin'); reset.textContent = 'Kembalikan ke bawaan'; }, 3500); return; }
      kembalikanMenu(); renderMenuWeb(); toast('Menu kembali ke bawaan.');
    });
    var isi = h('div', { class: 'card' },
      h('div', { class: 'pad' },
        h('p', { style: 'margin:0 0 6px;color:#3b4b5c', text: 'Pilih halaman mana yang muncul di menu atas dan menu bawah website. Berlaku sekaligus untuk ID, EN, dan 中文.' }),
        h('p', { style: 'margin:0 0 14px;color:#56697E;font-size:13.5px', text: 'Halaman yang disembunyikan tidak dihapus: isinya tetap bisa diedit dan tetap bisa dibuka lewat alamatnya, hanya tautannya yang tidak tampil dan tidak muncul di pencarian. ' + catatanTerbit() }),
        h('div', { style: 'overflow:auto' }, h('table', { class: 'tbl', style: 'width:100%;border-collapse:collapse' },
          h('thead', null, h('tr', null, h('th', { text: 'Halaman' }), h('th', { text: 'Nama di menu' }), h('th', { text: 'Status' }), h('th', { text: 'Tampil di menu?' }), h('th', { text: '' }))),
          h('tbody', null, baris))),
        h('div', { style: 'margin-top:14px' }, reset)));
    var lOn = PASSite.statusLogin ? PASSite.statusLogin() : false;
    var kartuLogin = h('div', { class: 'card', style: 'margin-top:18px' },
      h('div', { class: 'pad' },
        h('h2', { style: 'margin:0 0 6px;font-size:18px;color:#0A2240', text: 'Tombol Login di website' }),
        h('p', { style: 'margin:0 0 14px;color:#56697E;font-size:13.5px', text: 'Tombol kecil "Login" di bilah atas website (sebelah pilihan bahasa). Bila disembunyikan, admin tetap bisa masuk dengan menekan Alt + Shift + L di halaman mana saja. ' + catatanTerbit() }),
        h('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:14px' },
          h('span', { style: 'display:inline-block;padding:3px 10px;border-radius:12px;font-size:12.5px;font-weight:700;' + (lOn ? 'background:#E5F3EC;color:#1E7A4C' : 'background:#F1F4F7;color:#56697E'), text: lOn ? 'Tampil' : 'Tersembunyi' }),
          h('span', { class: 'seg', role: 'group', 'aria-label': 'Tombol Login' },
            h('a', { href: '#menu', class: lOn ? 'on' : '', text: 'Tampil', onclick: function (e) { e.preventDefault(); if (!lOn) { simpanLogin(true); renderMenuWeb(); toast('Tombol Login ditampilkan. ' + catatanTerbit()); } } }),
            h('a', { href: '#menu', class: lOn ? '' : 'on', text: 'Sembunyi', onclick: function (e) { e.preventDefault(); if (lOn) { simpanLogin(false); renderMenuWeb(); toast('Tombol Login disembunyikan. ' + catatanTerbit()); } } })))));
    var kepala = h('div', { class: 'ehead' }, h('div', { class: 'row1' }, h('div', null,
      h('p', { class: 'eyebrow', style: 'margin-bottom:4px', text: 'Pengaturan' }),
      h('h1', { text: 'Menu website' }),
      h('p', { class: 'meta', text: 'Atur tab, tombol Login, dan bagian opsional yang tampil di website' }))));
    var stO = PASSite.statusOpsi ? PASSite.statusOpsi() : {};
    var kartuOpsi = h('div', { class: 'card', style: 'margin-top:18px' },
      h('div', { class: 'pad' },
        h('h2', { style: 'margin:0 0 6px;font-size:18px;color:#0A2240', text: 'Bagian opsional' }),
        h('p', { style: 'margin:0 0 14px;color:#56697E;font-size:13.5px', text: 'Isi yang disiapkan tetapi belum dipakai. Tersimpan di website dalam keadaan tersembunyi; tampilkan bila sudah diperlukan (berlaku untuk ID, EN, dan 中文). ' + catatanTerbit() }),
        h('table', { class: 'tbl' },
          h('thead', null, h('tr', null, h('th', { text: 'Bagian' }), h('th', { text: 'Letak' }), h('th', { text: 'Status' }), h('th', { text: '' }))),
          h('tbody', null, (PASSite.OPSI || []).map(function (o) {
            var on = stO[o.kunci] === true;
            return h('tr', null,
              h('td', null, h('strong', { text: o.label })),
              h('td', { style: 'color:#56697E;font-size:13px', text: o.ket }),
              h('td', null, h('span', { style: 'display:inline-block;padding:3px 10px;border-radius:12px;font-size:12.5px;font-weight:700;' + (on ? 'background:#E5F3EC;color:#1E7A4C' : 'background:#F1F4F7;color:#56697E'), text: on ? 'Tampil' : 'Tersembunyi' })),
              h('td', null, h('span', { class: 'seg', role: 'group', 'aria-label': o.label },
                h('a', { href: '#menu', class: on ? 'on' : '', text: 'Tampil', onclick: function (e) { e.preventDefault(); if (!on) { simpanOpsi(o.kunci, true, o.label); renderMenuWeb(); toast(o.label + ' ditampilkan. ' + catatanTerbit()); } } }),
                h('a', { href: '#menu', class: on ? '' : 'on', text: 'Sembunyi', onclick: function (e) { e.preventDefault(); if (on) { simpanOpsi(o.kunci, false, o.label); renderMenuWeb(); toast(o.label + ' disembunyikan. ' + catatanTerbit()); } } }))));
          })))));
    shell('menu', 'Menu website', [kepala, isi, kartuLogin, kartuOpsi]);
  }

  /* ---------- routing ---------- */
  function route() {
    leaveGuard();
    if (!loggedIn()) return renderLogin();
    var hash = location.hash.replace(/^#/, '');
    var mt = hash.match(/^(en|id)\/([a-z]+)$/), mk = hash.match(/^k\/([a-z]+)$/);
    window.scrollTo(0, 0);
    var mi = hash.match(/^inbox\/(pesan|lamaran)$/);
    if (mi && window.PASAdminInbox && boleh(API.IZIN_INBOX[mi[1]])) { activeEditor = null; return PASAdminInbox.view(mi[1]); }
    if (hash === 'menu' && boleh('user.kelola')) { activeEditor = null; return renderMenuWeb(); }
    if (/^(users|log|koneksi|akun)$/.test(hash) && window.PASAdminUser) { activeEditor = null; return PASAdminUser.view(hash); }
    if (mk && window.PASAdminCrud && PASAdminCrud.cfg[mk[1]] && boleh(PASAdminCrud.cfg[mk[1]].izin)) { activeEditor = null; return PASAdminCrud.view(mk[1]); }
    if (mt && pageOf(mt[2]) && boleh('web.edit')) renderEditor(mt[1], mt[2]);
    else renderDashboard();
  }

  window.PASAdmin = { h: h, shell: shell, toast: toast, fileToDataURL: fileToDataURL, route: route, boleh: boleh };
  window.addEventListener('hashchange', route);
  window.addEventListener('beforeunload', function (e) {
    if (activeEditor && activeEditor.isDirty()) { e.preventDefault(); e.returnValue = ''; }
  });
  window.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && activeEditor) {
      e.preventDefault();
      if (activeEditor.isDirty()) activeEditor.save();
    }
  });
  if (API.mode === 'demo') API.siapkanDemo();
  function mulai() {
    if (loggedIn()) API.segarkan().then(function (u) { if (!u) route(); }, function () {});
    route();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mulai); else setTimeout(mulai, 0);
})();

/* logo pengganti (Mode Edit → Ganti logo) juga dipakai di panel admin */
(function () {
  if (!window.PASSite || !PASSite.terapkanLogo) return;
  var akar = document.getElementById('app') || document.body;
  PASSite.terapkanLogo();
  new MutationObserver(function () { PASSite.terapkanLogo(); }).observe(akar, { childList: true, subtree: true });
})();
