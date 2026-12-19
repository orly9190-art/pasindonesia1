/*
 * PT Prima Armada Samudra - POPUP PERINGATAN (mis. waspada penipuan)
 *
 * Diatur dari Mode Edit: tombol "Pop-up peringatan" di bilah atas.
 *   - tampil atau tidak
 *   - kapan muncul: sekali per kunjungan, setiap halaman dibuka, sekali sehari,
 *     sekali seminggu, atau sampai pengunjung menekan tombol "Saya Mengerti"
 *   - di halaman mana, periode tanggal, jeda sebelum muncul
 *   - warna (pilihan yang serasi dengan warna website)
 *   - semua kata di dalamnya, untuk ID, EN, dan 中文
 *
 * Pengaturan disimpan bersama perubahan Mode Edit lain (all['v/_situs'].popup).
 * Saat website diunduh dari Mode Edit / panel admin, pengaturan ikut ditanam di
 * halaman (<script id="pas-popup-atur" type="application/json">), jadi tetap
 * berlaku setelah diunggah ke GitHub. Tanpa pengaturan apa pun, popup bawaan
 * tampil sekali per kunjungan (matikan dengan PAS_CONFIG.popupPeringatan = false).
 */
(function (g, d) {
  'use strict';

  var CFG = g.PAS_CONFIG = g.PAS_CONFIG || {};
  var LG = (d.documentElement.getAttribute('lang') || 'en').slice(0, 2);
  var BHS = (LG === 'id' || LG === 'zh') ? LG : 'en';
  var KUNCI_SITUS = 'v/_situs';

  var HALAMAN = [
    ['index', 'Beranda / Tentang Kami'], ['organisasi', 'Organisasi'], ['layanan', 'Layanan'],
    ['keberlanjutan', 'Keberlanjutan'], ['media', 'Media'], ['karir', 'Karir'],
    ['kontak', 'Kontak'], ['tautan', 'Tautan'], ['harga', 'Harga'], ['legal', 'Legal']
  ];
  var KAPAN = [
    ['kunjungan', 'Sekali setiap kunjungan (muncul lagi saat website dibuka di tab baru)'],
    ['setiap', 'Setiap kali halaman dibuka'],
    ['harian', 'Sekali sehari per pengunjung'],
    ['mingguan', 'Sekali seminggu per pengunjung'],
    ['mengerti', 'Sampai pengunjung menekan tombol "Saya Mengerti"']
  ];
  // Pilihan warna, semuanya memakai warna website (navy, pasir, biru samudra)
  var TEMA = {
    web:   { nama: 'Navy & pasir (warna utama website)', kepala: '#0A2240', aksen: '#C9872F', aksenGelap: '#b3771f', label: '#E8B46A', tautan: '#13508C' },
    biru:  { nama: 'Biru samudra & pasir', kepala: '#13508C', aksen: '#C9872F', aksenGelap: '#b3771f', label: '#F3D19B', tautan: '#13508C' },
    merah: { nama: 'Merah peringatan & navy', kepala: '#7F1D1D', aksen: '#0A2240', aksenGelap: '#13508C', label: '#FECACA', tautan: '#7F1D1D' }
  };

  var BAWAAN_TEKS = {
    id: {
      label: 'Peringatan Penting',
      judul: 'Waspada Penipuan yang Mengatasnamakan Kami',
      pembuka: 'Website ini adalah website resmi PT Prima Armada Samudra. Belakangan marak pihak tidak bertanggung jawab yang memakai nama, logo, atau tampilan perusahaan kami, termasuk lewat website, akun media sosial, WhatsApp, atau email palsu.',
      daftar: [
        'Website lain yang mengaku sebagai PT Prima Armada Samudra bukan bagian dari perusahaan kami.',
        'Lakukan pembayaran hanya ke rekening atas nama PT Prima Armada Samudra, dan pastikan nomor rekening kepada kami lewat kontak resmi di halaman Kontak sebelum mentransfer.',
        'Waspadai pihak yang meminta transfer ke rekening pribadi, mendesak pembayaran segera, atau mengubah rekening secara mendadak.',
        'Jangan memberikan kode OTP, kata sandi, atau data pribadi kepada siapa pun yang mengaku dari kami.'
      ],
      penutup: 'Jika Anda menemukan hal mencurigakan atau ragu, hubungi kami melalui halaman Kontak sebelum melanjutkan transaksi.',
      tombol: 'Saya Mengerti',
      kontak: 'Buka halaman Kontak'
    },
    en: {
      label: 'Important Notice',
      judul: 'Beware of Scams Using Our Name',
      pembuka: 'This is the official website of PT Prima Armada Samudra. Unscrupulous parties may use our company name, logo, or look, including through fake websites, social media accounts, WhatsApp, or emails.',
      daftar: [
        'Any other website claiming to be PT Prima Armada Samudra is not part of our company.',
        'Only make payments to an account in the name of PT Prima Armada Samudra, and confirm the account number with us through the official contacts on the Contact page before transferring.',
        'Be careful of anyone who asks for a transfer to a personal account, pressures you to pay immediately, or suddenly changes the account.',
        'Never share OTP codes, passwords, or personal data with anyone claiming to be from us.'
      ],
      penutup: 'If you notice anything suspicious or are unsure, contact us through the Contact page before going ahead with any transaction.',
      tombol: 'I Understand',
      kontak: 'Go to Contact page'
    },
    zh: {
      label: '重要提示',
      judul: '谨防冒用本公司名义的诈骗',
      pembuka: '本网站为 PT Prima Armada Samudra 的官方网站。不法分子可能通过虚假网站、社交媒体账号、WhatsApp 或电子邮件，冒用本公司的名称、标识或页面样式。',
      daftar: [
        '其他自称 PT Prima Armada Samudra 的网站与本公司无关。',
        '请仅向户名为 PT Prima Armada Samudra 的账户付款，转账前请通过“联系我们”页面的官方联系方式向我们核实账号。',
        '如对方要求转入个人账户、催促立即付款或临时更换收款账户，请提高警惕。',
        '切勿向自称来自本公司的任何人透露验证码（OTP）、密码或个人信息。'
      ],
      penutup: '如发现可疑情况或有任何疑问，请在交易前通过“联系我们”页面与我们确认。',
      tombol: '我已了解',
      kontak: '前往联系我们页面'
    }
  };
  var TUTUP = { id: 'Tutup peringatan', en: 'Close notice', zh: '关闭提示' };

  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function bawaan() {
    return {
      aktif: CFG.popupPeringatan !== false, kapan: 'kunjungan', halaman: 'semua',
      mulai: '', sampai: '', jeda: 1, tema: 'web', tautanKontak: true,
      teks: salin(BAWAAN_TEKS), ubah: 0
    };
  }
  function lengkapi(a) {
    var b = bawaan();
    if (!a || typeof a !== 'object') return b;
    Object.keys(b).forEach(function (k) { if (a[k] === undefined) a[k] = b[k]; });
    a.teks = a.teks || {};
    ['id', 'en', 'zh'].forEach(function (l) {
      a.teks[l] = a.teks[l] || {};
      Object.keys(BAWAAN_TEKS[l]).forEach(function (k) { if (a.teks[l][k] == null) a.teks[l][k] = salin(BAWAAN_TEKS[l][k]); });
    });
    if (!TEMA[a.tema]) a.tema = 'web';
    return a;
  }

  /* -------------------------------------------------- baca pengaturan */
  function semuaEdit() {
    var lokal = {};
    try { lokal = JSON.parse(g.localStorage.getItem('pas_site_edits_v1')) || {}; } catch (e) { /* abaikan */ }
    // mode Google: pengunjung tanpa draf memakai isi terbitan
    if (CFG.apiUrl && !lokal.__ts) {
      try { var c = JSON.parse(g.localStorage.getItem('pas_pub_cache')); if (c && c.data) return c.data; } catch (e) { /* abaikan */ }
    }
    return lokal;
  }
  function tertanam() {
    var s = d.getElementById('pas-popup-atur');
    if (!s) return null;
    try { return JSON.parse(s.textContent); } catch (e) { return null; }
  }
  function baca() {
    var st = semuaEdit()[KUNCI_SITUS];
    if (st && st.popup) return lengkapi(salin(st.popup));
    var t = tertanam();
    if (t) return lengkapi(t);
    return bawaan();
  }

  /* -------------------------------------------------- kapan boleh tampil */
  function halamanIni() {
    var s = d.querySelector('script[data-page]');
    var k = s ? s.getAttribute('data-page') : '';
    return k ? k.split('/')[1] : ((g.location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index');
  }
  function hariIni() { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); }
  var KUNCI_LIHAT = 'pas_popup_dilihat';
  var simpanSesi = {};
  function sesiAmbil(k) { try { return g.sessionStorage.getItem(k); } catch (e) { return simpanSesi[k] || null; } }
  function sesiTaruh(k, v) { try { g.sessionStorage.setItem(k, v); } catch (e) { simpanSesi[k] = v; } }
  function lokalAmbil(k) { try { return g.localStorage.getItem(k); } catch (e) { return null; } }
  function lokalTaruh(k, v) { try { g.localStorage.setItem(k, v); } catch (e) { /* abaikan */ } }

  function bolehTampil(a) {
    if (!a.aktif) return false;
    if (a.halaman !== 'semua' && (a.halaman || []).indexOf(halamanIni()) < 0) return false;
    var hr = hariIni();
    if (a.mulai && hr < a.mulai) return false;
    if (a.sampai && hr > a.sampai) return false;
    var v = String(a.ubah || 0);
    if (a.kapan === 'setiap') return true;
    if (a.kapan === 'kunjungan') return sesiAmbil(KUNCI_LIHAT) !== v;
    var catat = {};
    try { catat = JSON.parse(lokalAmbil(KUNCI_LIHAT)) || {}; } catch (e) { /* abaikan */ }
    if (catat.v !== v) return true; // isi diganti: tampilkan lagi
    if (a.kapan === 'mengerti') return !catat.ok;
    if (!catat.t) return true;
    var batas = a.kapan === 'mingguan' ? 7 : 1;
    return (Date.now() - catat.t) >= batas * 864e5 || (batas === 1 && catat.hr !== hr);
  }
  function tandaiTampil(a) {
    var v = String(a.ubah || 0);
    sesiTaruh(KUNCI_LIHAT, v);
    if (a.kapan === 'harian' || a.kapan === 'mingguan' || a.kapan === 'mengerti') {
      var lama = {};
      try { lama = JSON.parse(lokalAmbil(KUNCI_LIHAT)) || {}; } catch (e) { /* abaikan */ }
      var ok = lama.v === v ? lama.ok : false;
      lokalTaruh(KUNCI_LIHAT, JSON.stringify({ v: v, t: Date.now(), hr: hariIni(), ok: ok }));
    }
  }
  function tandaiMengerti(a) {
    var c = {};
    try { c = JSON.parse(lokalAmbil(KUNCI_LIHAT)) || {}; } catch (e) { /* abaikan */ }
    c.v = String(a.ubah || 0); c.ok = true; c.t = c.t || Date.now();
    lokalTaruh(KUNCI_LIHAT, JSON.stringify(c));
  }

  /* -------------------------------------------------- tampilan popup */
  var lapisAktif = null;
  function sedangEdit() { return d.documentElement.hasAttribute('data-pas-edit'); }

  function gayaPopup(tm) {
    return '@keyframes pasPopIn{from{opacity:0;transform:translateY(14px) scale(.98)}to{opacity:1;transform:none}}' +
      '@keyframes pasPopFade{from{opacity:0}to{opacity:1}}' +
      '.pas-pop-lapis{position:fixed;inset:0;z-index:2147482000;background:rgba(10,34,64,.78);' +
        'display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;' +
        'animation:pasPopFade .25s ease-out;font-family:Barlow,Arial,sans-serif}' +
      '.pas-pop-kotak{position:relative;background:#fff;color:#1C2733;width:100%;max-width:580px;max-height:100%;' +
        'overflow:auto;border-radius:4px;border-top:5px solid ' + tm.aksen + ';box-shadow:0 24px 70px rgba(0,0,0,.45);' +
        'animation:pasPopIn .3s ease-out;box-sizing:border-box;text-align:left}' +
      '.pas-pop-kepala{background:' + tm.kepala + ';color:#fff;padding:22px 56px 20px 26px}' +
      '.pas-pop-label{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-weight:700;font-size:12px;' +
        'letter-spacing:2.4px;text-transform:uppercase;color:' + tm.label + '}' +
      '.pas-pop-judul{margin:0;font-weight:700;font-size:23px;line-height:1.25;color:#fff}' +
      '.pas-pop-isi{padding:22px 26px 8px}' +
      '.pas-pop-isi p{margin:0 0 14px;font-size:15.5px;line-height:1.7;color:#3b4b5c;white-space:pre-line}' +
      '.pas-pop-isi ul{list-style:none;margin:0 0 16px;padding:0;display:grid;gap:11px}' +
      '.pas-pop-isi li{display:flex;gap:11px;align-items:flex-start;font-size:15px;line-height:1.6;color:#1C2733}' +
      '.pas-pop-isi li svg{flex:none;margin-top:3px}' +
      '.pas-pop-aksi{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:12px 26px 24px}' +
      '.pas-pop-ok{min-height:48px;padding:0 30px;border:0;border-radius:2px;background:' + tm.aksen + ';color:#fff;' +
        'font:inherit;font-weight:700;font-size:16px;cursor:pointer}' +
      '.pas-pop-ok:hover{background:' + tm.aksenGelap + '}' +
      '.pas-pop-kontak{min-height:48px;display:inline-flex;align-items:center;font-weight:600;font-size:15px;' +
        'color:' + tm.tautan + ';text-decoration:underline;text-underline-offset:3px}' +
      '.pas-pop-x{position:absolute;top:12px;right:12px;width:40px;height:40px;border:0;border-radius:50%;' +
        'background:rgba(255,255,255,.14);color:#fff;font:700 24px/1 Arial,sans-serif;cursor:pointer}' +
      '.pas-pop-x:hover{background:rgba(255,255,255,.28)}' +
      '.pas-pop-ok:focus-visible,.pas-pop-x:focus-visible,.pas-pop-kontak:focus-visible{outline:3px solid #8FC6EA;outline-offset:2px}' +
      '@media (max-width:520px){.pas-pop-judul{font-size:20px}.pas-pop-kepala{padding:20px 52px 18px 20px}' +
        '.pas-pop-isi{padding:18px 20px 6px}.pas-pop-aksi{padding:10px 20px 20px}.pas-pop-ok{width:100%}}' +
      '@media (prefers-reduced-motion:reduce){.pas-pop-lapis,.pas-pop-kotak{animation:none}}' +
      '@media print{.pas-pop-lapis{display:none}}';
  }

  function tautanKontak() {
    var a = d.querySelector('header a[href*="kontak.html"], nav a[href*="kontak.html"], a[href*="kontak.html"]');
    return a ? a.getAttribute('href') : 'kontak.html';
  }

  // opsi.pratinjau: tampil di atas Mode Edit, tidak dicatat sebagai "sudah dilihat"
  function tampilkan(a, opsi) {
    opsi = opsi || {};
    a = lengkapi(a);
    if (lapisAktif) tutupSekarang();
    var bhs = opsi.bahasa || BHS;
    var T = a.teks[bhs] || a.teks.en;
    var tm = TEMA[a.tema] || TEMA.web;
    var lamaGulir = d.body.style.overflow;
    var fokusSebelum = d.activeElement;

    var gaya = d.createElement('style');
    gaya.setAttribute('data-runtime', ''); gaya.setAttribute('data-noedit', '');
    gaya.textContent = gayaPopup(tm);

    var tanda = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + tm.aksen +
      '" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M5 12l4.5 4.5L19 7"/></svg>';
    var perisai = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
      'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M12 8v5"/><path d="M12 16.5h.01"/></svg>';

    var lapis = d.createElement('div');
    lapis.className = 'pas-pop-lapis';
    lapis.setAttribute('data-runtime', ''); lapis.setAttribute('data-noedit', '');
    lapis.setAttribute('role', 'dialog');
    lapis.setAttribute('aria-modal', 'true');
    lapis.setAttribute('aria-labelledby', 'pas-pop-judul');
    lapis.setAttribute('aria-describedby', 'pas-pop-isi');
    if (opsi.pratinjau) { lapis.style.zIndex = '2147483100'; lapis.setAttribute('data-pas-editor', ''); } // Mode Edit menahan klik di luar alat edit

    var daftar = (T.daftar || []).filter(function (x) { return x && String(x).trim(); });
    var butir = '';
    for (var i = 0; i < daftar.length; i++) butir += '<li>' + tanda + '<span></span></li>';
    lapis.innerHTML =
      '<div class="pas-pop-kotak">' +
        '<div class="pas-pop-kepala">' +
          '<p class="pas-pop-label">' + perisai + '<span class="pas-pop-lbl"></span></p>' +
          '<h2 class="pas-pop-judul" id="pas-pop-judul"></h2>' +
          '<button type="button" class="pas-pop-x" aria-label="">&times;</button>' +
        '</div>' +
        '<div class="pas-pop-isi" id="pas-pop-isi">' +
          '<p class="pas-pop-buka"></p>' + (butir ? '<ul>' + butir + '</ul>' : '') + '<p class="pas-pop-tutup"></p>' +
        '</div>' +
        '<div class="pas-pop-aksi">' +
          '<button type="button" class="pas-pop-ok"></button>' +
          '<a class="pas-pop-kontak" href=""></a>' +
        '</div>' +
      '</div>';

    function isi(sel, teks) {
      var x = lapis.querySelector(sel);
      x.textContent = teks || '';
      if (!teks) x.style.display = 'none';
    }
    isi('.pas-pop-lbl', T.label);
    if (!T.label) lapis.querySelector('.pas-pop-label').style.display = 'none';
    isi('.pas-pop-judul', T.judul);
    isi('.pas-pop-buka', T.pembuka);
    isi('.pas-pop-tutup', T.penutup);
    isi('.pas-pop-ok', T.tombol || 'OK');
    var tautan = lapis.querySelector('.pas-pop-kontak');
    if (a.tautanKontak && T.kontak) { tautan.textContent = T.kontak; tautan.href = tautanKontak(); }
    else tautan.style.display = 'none';
    lapis.querySelector('.pas-pop-x').setAttribute('aria-label', TUTUP[bhs] || TUTUP.en);
    var spans = lapis.querySelectorAll('li span');
    for (var j = 0; j < spans.length; j++) spans[j].textContent = daftar[j];

    function tutup() {
      d.removeEventListener('keydown', tombol, true);
      d.body.style.overflow = lamaGulir;
      if (lapis.parentNode) lapis.parentNode.removeChild(lapis);
      if (gaya.parentNode) gaya.parentNode.removeChild(gaya);
      lapisAktif = null; tutupSekarang = function () {};
      if (fokusSebelum && fokusSebelum.focus) { try { fokusSebelum.focus(); } catch (e) { /* abaikan */ } }
    }
    tutupSekarang = tutup;
    function tombol(e) {
      if (e.key === 'Escape') { e.preventDefault(); tutup(); return; }
      if (e.key !== 'Tab') return;
      var dapat = Array.prototype.filter.call(lapis.querySelectorAll('button, a[href]'), function (x) { return x.style.display !== 'none'; });
      if (!dapat.length) return;
      var awal = dapat[0], akhir = dapat[dapat.length - 1];
      if (e.shiftKey && d.activeElement === awal) { e.preventDefault(); akhir.focus(); }
      else if (!e.shiftKey && d.activeElement === akhir) { e.preventDefault(); awal.focus(); }
    }
    lapis.querySelector('.pas-pop-ok').addEventListener('click', function () {
      if (!opsi.pratinjau) tandaiMengerti(a);
      tutup();
    });
    lapis.querySelector('.pas-pop-x').addEventListener('click', tutup);
    tautan.addEventListener('click', function (e) { if (opsi.pratinjau) { e.preventDefault(); tutup(); } });
    lapis.addEventListener('mousedown', function (e) { if (e.target === lapis) tutup(); });
    d.addEventListener('keydown', tombol, true);

    d.head.appendChild(gaya);
    d.body.style.overflow = 'hidden';
    d.body.appendChild(lapis);
    lapisAktif = lapis;
    if (!opsi.pratinjau) tandaiTampil(a);
    lapis.querySelector('.pas-pop-ok').focus();
  }
  var tutupSekarang = function () {};

  function mulaiOtomatis() {
    if (/\/admin\//.test(g.location.pathname || '') || d.querySelector('[data-admin-root],#admin-root')) return;
    var a = baca();
    if (!bolehTampil(a)) return;
    setTimeout(function () {
      if (sedangEdit() || lapisAktif) return;
      if (!bolehTampil(a)) return;
      tampilkan(a);
    }, Math.max(0, +a.jeda || 0) * 1000);
  }

  /* -------------------------------------------------- panel pengaturan (Mode Edit) */
  var SAND = '#C9872F', DEEP = '#0A2240';
  function el(tag, css, teks) {
    var x = d.createElement(tag);
    if (css) x.style.cssText = css;
    if (teks != null) x.textContent = teks;
    x.setAttribute('data-pas-editor', ''); x.setAttribute('data-noedit', '');
    return x;
  }
  var panel = null;

  function bukaPengaturan(opsi) {
    opsi = opsi || {};
    if (panel) { panel.remove(); panel = null; }
    var S = g.PASSite;
    var a = lengkapi(salin(baca()));
    var bhsAktif = BHS;

    var latar = el('div', 'position:fixed;inset:0;z-index:2147482500;background:rgba(10,34,64,.6);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto;font:500 14.5px/1.5 Barlow,Arial,sans-serif;color:#1C2733');
    var kotak = el('div', 'background:#fff;width:100%;max-width:720px;border-radius:6px;box-shadow:0 24px 70px rgba(0,0,0,.45);border-top:5px solid ' + SAND + ';overflow:hidden');
    latar.appendChild(kotak);
    var kepala = el('div', 'background:' + DEEP + ';color:#fff;padding:16px 20px;display:flex;align-items:center;gap:12px');
    kepala.appendChild(el('strong', 'font-size:18px;flex:1', 'Pop-up peringatan di depan website'));
    var x = el('button', 'border:0;background:rgba(255,255,255,.15);color:#fff;width:36px;height:36px;border-radius:50%;font:700 20px/1 Arial;cursor:pointer', '×');
    x.type = 'button'; x.setAttribute('aria-label', 'Tutup pengaturan');
    kepala.appendChild(x);
    kotak.appendChild(kepala);
    var isiP = el('div', 'padding:18px 20px 8px;display:grid;gap:16px');
    kotak.appendChild(isiP);

    function baris(judul, ket) {
      var b = el('div', 'display:grid;gap:6px');
      b.appendChild(el('div', 'font-weight:700;color:' + DEEP, judul));
      if (ket) b.appendChild(el('div', 'color:#56697E;font-size:13px', ket));
      isiP.appendChild(b); return b;
    }
    var gayaInput = 'font:500 14.5px/1.45 Barlow,Arial,sans-serif;padding:8px 10px;border:1px solid #CBD5E1;border-radius:4px;width:100%;box-sizing:border-box;color:#1C2733;background:#fff';

    // 1. tampil?
    var b1 = baris('Tampilkan pop-up?');
    var g1 = el('div', 'display:flex;gap:8px;flex-wrap:wrap');
    var tYa = el('button', '', 'Ya, tampilkan'), tTidak = el('button', '', 'Tidak (sembunyikan)');
    function gambarAktif() {
      [[tYa, true], [tTidak, false]].forEach(function (p) {
        var on = !!a.aktif === p[1];
        p[0].type = 'button';
        p[0].style.cssText = 'padding:8px 16px;min-height:38px;border-radius:20px;cursor:pointer;font:700 14px Barlow,Arial,sans-serif;' +
          (on ? 'background:' + (p[1] ? SAND : '#7F1D1D') + ';color:#fff;border:1px solid transparent' : 'background:#fff;color:' + DEEP + ';border:1px solid #CBD5E1');
      });
      bagianAtur.style.opacity = a.aktif ? '1' : '.45';
    }
    tYa.addEventListener('click', function () { a.aktif = true; gambarAktif(); });
    tTidak.addEventListener('click', function () { a.aktif = false; gambarAktif(); });
    g1.appendChild(tYa); g1.appendChild(tTidak); b1.appendChild(g1);

    var bagianAtur = el('div', 'display:grid;gap:16px');
    isiP.appendChild(bagianAtur);
    function barisA(judul, ket) { var b = baris(judul, ket); bagianAtur.appendChild(b); return b; }

    // 2. kapan
    var b2 = barisA('Kapan muncul?');
    var sKapan = el('select', gayaInput);
    KAPAN.forEach(function (k) { var o = d.createElement('option'); o.value = k[0]; o.textContent = k[1]; sKapan.appendChild(o); });
    sKapan.value = a.kapan;
    sKapan.addEventListener('change', function () { a.kapan = sKapan.value; });
    b2.appendChild(sKapan);
    var gJ = el('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap');
    gJ.appendChild(el('span', 'color:#56697E', 'Muncul setelah'));
    var sJeda = el('select', gayaInput + ';width:auto');
    [[0, 'langsung'], [1, '1 detik'], [3, '3 detik'], [5, '5 detik'], [10, '10 detik']].forEach(function (k) {
      var o = d.createElement('option'); o.value = k[0]; o.textContent = k[1]; sJeda.appendChild(o);
    });
    sJeda.value = String(a.jeda);
    sJeda.addEventListener('change', function () { a.jeda = +sJeda.value; });
    gJ.appendChild(sJeda); gJ.appendChild(el('span', 'color:#56697E', 'halaman terbuka'));
    b2.appendChild(gJ);

    // 3. halaman
    var b3 = barisA('Di halaman mana?', 'Berlaku untuk ketiga bahasa (ID, EN, 中文).');
    var gH = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px 14px');
    function cek(label, nilai, aktifkan, ubah) {
      var l = el('label', 'display:flex;gap:8px;align-items:center;cursor:pointer');
      var c = el('input'); c.type = 'checkbox'; c.checked = aktifkan; c.value = nilai;
      c.addEventListener('change', function () { ubah(c); });
      l.appendChild(c); l.appendChild(el('span', '', label)); return { l: l, c: c };
    }
    var cekHal = [];
    var cSemua = cek('Semua halaman', 'semua', a.halaman === 'semua', function (c) {
      a.halaman = c.checked ? 'semua' : HALAMAN.map(function (h) { return h[0]; });
      cekHal.forEach(function (x) { x.c.checked = c.checked || a.halaman.indexOf(x.c.value) >= 0; x.c.disabled = c.checked; });
    });
    cSemua.l.style.fontWeight = '700';
    gH.appendChild(cSemua.l);
    HALAMAN.forEach(function (h) {
      var on = a.halaman === 'semua' || (a.halaman || []).indexOf(h[0]) >= 0;
      var x = cek(h[1], h[0], on, function () {
        a.halaman = cekHal.filter(function (y) { return y.c.checked; }).map(function (y) { return y.c.value; });
      });
      x.c.disabled = a.halaman === 'semua';
      cekHal.push(x); gH.appendChild(x.l);
    });
    b3.appendChild(gH);

    // 4. periode
    var b4 = barisA('Periode tampil (boleh dikosongkan)', 'Kosong = tampil terus. Isi tanggal bila peringatan hanya untuk masa tertentu, mis. selama rekrutmen dibuka.');
    var gP = el('div', 'display:flex;gap:10px;align-items:center;flex-wrap:wrap');
    var iMulai = el('input', gayaInput + ';width:auto'); iMulai.type = 'date'; iMulai.value = a.mulai || '';
    var iSampai = el('input', gayaInput + ';width:auto'); iSampai.type = 'date'; iSampai.value = a.sampai || '';
    iMulai.addEventListener('change', function () { a.mulai = iMulai.value; });
    iSampai.addEventListener('change', function () { a.sampai = iSampai.value; });
    gP.appendChild(el('span', '', 'Dari')); gP.appendChild(iMulai); gP.appendChild(el('span', '', 'sampai')); gP.appendChild(iSampai);
    b4.appendChild(gP);

    // 5. warna
    var b5 = barisA('Warna', 'Semua pilihan memakai warna website.');
    var gW = el('div', 'display:flex;gap:10px;flex-wrap:wrap');
    var tombolTema = [];
    Object.keys(TEMA).forEach(function (k) {
      var tm = TEMA[k];
      var t = el('button', '');
      t.type = 'button';
      var cth = el('span', 'display:inline-flex;width:44px;height:26px;border-radius:3px;overflow:hidden;flex:none;border:1px solid #CBD5E1');
      cth.appendChild(el('span', 'flex:2;background:' + tm.kepala));
      cth.appendChild(el('span', 'flex:1;background:' + tm.aksen));
      t.appendChild(cth); t.appendChild(el('span', '', tm.nama));
      t.addEventListener('click', function () { a.tema = k; gambarTema(); });
      tombolTema.push([t, k]); gW.appendChild(t);
    });
    function gambarTema() {
      tombolTema.forEach(function (p) {
        var on = a.tema === p[1];
        p[0].style.cssText = 'display:inline-flex;gap:9px;align-items:center;padding:7px 12px;min-height:40px;border-radius:4px;cursor:pointer;background:#fff;font:600 13.5px Barlow,Arial,sans-serif;color:' + DEEP + ';' +
          'border:2px solid ' + (on ? SAND : '#E2E8F0');
      });
    }
    b5.appendChild(gW);

    // 6. teks per bahasa
    var b6 = barisA('Isi tulisan', 'Pilih bahasa, lalu ubah kata-katanya. Kotak "Poin-poin": satu baris = satu poin (kosongkan bila tidak perlu).');
    var gT = el('div', 'display:flex;gap:0;border:1px solid #CBD5E1;border-radius:20px;overflow:hidden;width:max-content');
    var tabBhs = {};
    [['id', 'ID'], ['en', 'EN'], ['zh', '中文']].forEach(function (p) {
      var t = el('button', '', p[1]); t.type = 'button';
      t.addEventListener('click', function () { ambilForm(); bhsAktif = p[0]; isiForm(); });
      tabBhs[p[0]] = t; gT.appendChild(t);
    });
    b6.appendChild(gT);
    var form = el('div', 'display:grid;gap:9px');
    function kolom(label, jenis, tinggi) {
      var w = el('label', 'display:grid;gap:3px');
      w.appendChild(el('span', 'font-size:13px;color:#56697E;font-weight:600', label));
      var i = el(jenis === 'area' ? 'textarea' : 'input', gayaInput + (jenis === 'area' ? ';resize:vertical;min-height:' + (tinggi || 70) + 'px' : ''));
      if (jenis !== 'area') i.type = 'text';
      w.appendChild(i); form.appendChild(w); return i;
    }
    var fLabel = kolom('Label kecil di atas judul'), fJudul = kolom('Judul'), fBuka = kolom('Paragraf pembuka', 'area', 80),
      fDaftar = kolom('Poin-poin (satu baris = satu poin)', 'area', 150), fTutupT = kolom('Paragraf penutup', 'area', 60),
      fTombol = kolom('Tulisan tombol'), fKontak = kolom('Tulisan tautan ke halaman Kontak');
    var lKontak = el('label', 'display:flex;gap:8px;align-items:center;cursor:pointer');
    var cKontak = el('input'); cKontak.type = 'checkbox'; cKontak.checked = !!a.tautanKontak;
    cKontak.addEventListener('change', function () { a.tautanKontak = cKontak.checked; });
    lKontak.appendChild(cKontak); lKontak.appendChild(el('span', '', 'Tampilkan tautan ke halaman Kontak'));
    form.appendChild(lKontak);
    b6.appendChild(form);
    var gAlat = el('div', 'display:flex;gap:8px;flex-wrap:wrap');
    var tTerj = el('button', 'padding:7px 12px;border:1px solid #CBD5E1;background:#fff;border-radius:4px;cursor:pointer;font:600 13.5px Barlow,Arial,sans-serif;color:' + DEEP, '');
    tTerj.type = 'button';
    var tBawaanT = el('button', 'padding:7px 12px;border:1px solid #CBD5E1;background:#fff;border-radius:4px;cursor:pointer;font:600 13.5px Barlow,Arial,sans-serif;color:' + DEEP, '');
    tBawaanT.type = 'button';
    gAlat.appendChild(tTerj); gAlat.appendChild(tBawaanT);
    b6.appendChild(gAlat);
    var infoT = el('div', 'font-size:13px;color:#56697E;min-height:18px');
    infoT.setAttribute('aria-live', 'polite');
    b6.appendChild(infoT);

    var NAMA = { id: 'ID', en: 'EN', zh: '中文' };
    function isiForm() {
      Object.keys(tabBhs).forEach(function (k) {
        var on = k === bhsAktif;
        tabBhs[k].style.cssText = 'border:0;padding:7px 16px;min-height:34px;cursor:pointer;font:700 13.5px Barlow,Arial,sans-serif;' +
          (on ? 'background:' + SAND + ';color:#fff' : 'background:#fff;color:' + DEEP);
      });
      var T = a.teks[bhsAktif];
      fLabel.value = T.label || ''; fJudul.value = T.judul || ''; fBuka.value = T.pembuka || '';
      fDaftar.value = (T.daftar || []).join('\n'); fTutupT.value = T.penutup || '';
      fTombol.value = T.tombol || ''; fKontak.value = T.kontak || '';
      tTerj.textContent = 'Terjemahkan isi ' + NAMA[bhsAktif] + ' ke 2 bahasa lain';
      tBawaanT.textContent = 'Pakai teks bawaan (' + NAMA[bhsAktif] + ')';
    }
    function ambilForm() {
      var T = a.teks[bhsAktif];
      T.label = fLabel.value.trim(); T.judul = fJudul.value.trim(); T.pembuka = fBuka.value.trim();
      T.daftar = fDaftar.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
      T.penutup = fTutupT.value.trim(); T.tombol = fTombol.value.trim(); T.kontak = fKontak.value.trim();
    }
    tBawaanT.addEventListener('click', function () {
      a.teks[bhsAktif] = salin(BAWAAN_TEKS[bhsAktif]); isiForm();
      infoT.textContent = 'Teks ' + NAMA[bhsAktif] + ' dikembalikan ke bawaan. Klik Simpan untuk menerapkan.';
    });
    tTerj.addEventListener('click', function () {
      ambilForm();
      var api = g.PASApi;
      if (!api || !api.terjemah || !CFG.apiUrl) {
        infoT.textContent = 'Terjemahan otomatis Google aktif setelah website tersambung ke Google (lihat PANDUAN-GOOGLE). Untuk sekarang, ketik isi tiap bahasa lewat tombol ID / EN / 中文 di atas.';
        return;
      }
      var dari = bhsAktif, sumber = a.teks[dari];
      var tujuan = ['id', 'en', 'zh'].filter(function (l) { return l !== dari; });
      var kunci = ['label', 'judul', 'pembuka', 'penutup', 'tombol', 'kontak'];
      var potong = kunci.map(function (k) { return sumber[k] || ''; }).concat(sumber.daftar || []);
      infoT.textContent = 'Menerjemahkan…';
      tTerj.disabled = true;
      // pas-api: terjemah(dari, [bahasa tujuan], [teks]) -> { en: [...], zh: [...] }
      api.terjemah(dari, tujuan, potong).then(function (hasil) {
        tujuan.forEach(function (ke) {
          var bag = (hasil && hasil[ke]) || [];
          var T = a.teks[ke];
          kunci.forEach(function (k, i) { if (bag[i] != null && potong[i]) T[k] = String(bag[i]).trim(); });
          T.daftar = bag.slice(kunci.length).map(function (x) { return String(x).trim(); }).filter(Boolean);
        });
      }).then(function () {
        infoT.textContent = 'Selesai. Periksa hasilnya di tab bahasa lain, lalu klik Simpan.';
      }, function (e) {
        infoT.textContent = 'Terjemahan gagal: ' + ((e && e.message) || 'coba lagi') + '. Isi tetap bisa diketik manual.';
      }).then(function () { tTerj.disabled = false; });
    });

    // tombol bawah
    var kaki = el('div', 'display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:14px 20px 18px;border-top:1px solid #E2E8F0;background:#F8FAFC');
    var tSimpan = el('button', 'padding:10px 22px;min-height:42px;border:0;border-radius:3px;background:' + SAND + ';color:#fff;font:700 15px Barlow,Arial,sans-serif;cursor:pointer', 'Simpan');
    var tPrat = el('button', 'padding:9px 16px;min-height:42px;border:1px solid ' + DEEP + ';border-radius:3px;background:#fff;color:' + DEEP + ';font:700 14.5px Barlow,Arial,sans-serif;cursor:pointer', 'Lihat pratinjau');
    var tReset = el('button', 'padding:9px 14px;min-height:42px;border:1px solid #CBD5E1;border-radius:3px;background:#fff;color:#7F1D1D;font:600 14px Barlow,Arial,sans-serif;cursor:pointer', 'Kembalikan semua ke bawaan');
    var tBatal = el('button', 'padding:9px 14px;min-height:42px;border:0;background:transparent;color:#56697E;font:600 14px Barlow,Arial,sans-serif;cursor:pointer;margin-left:auto', 'Tutup tanpa simpan');
    [tSimpan, tPrat, tReset, tBatal].forEach(function (t) { t.type = 'button'; kaki.appendChild(t); });
    var infoK = el('div', 'flex-basis:100%;font-size:13px;color:#56697E;min-height:18px');
    infoK.setAttribute('aria-live', 'polite');
    kaki.appendChild(infoK);
    kotak.appendChild(kaki);

    function tutupPanel() { if (panel) { panel.remove(); panel = null; } d.removeEventListener('keydown', esc, true); }
    function esc(e) { if (e.key === 'Escape' && !lapisAktif) { e.preventDefault(); tutupPanel(); } }
    x.addEventListener('click', tutupPanel);
    tBatal.addEventListener('click', tutupPanel);
    d.addEventListener('keydown', esc, true);

    tPrat.addEventListener('click', function () {
      ambilForm();
      tampilkan(salin(a), { pratinjau: true, bahasa: bhsAktif });
    });
    tSimpan.addEventListener('click', function () {
      ambilForm();
      if (a.halaman !== 'semua' && !a.halaman.length) { infoK.textContent = 'Pilih minimal satu halaman, atau matikan pop-up.'; return; }
      if (a.mulai && a.sampai && a.sampai < a.mulai) { infoK.textContent = 'Tanggal "sampai" lebih awal dari tanggal "dari".'; return; }
      a.ubah = Date.now(); // pengunjung yang sudah melihat versi lama akan melihat versi baru
      if (!S) { infoK.textContent = 'Penyimpanan tidak tersedia.'; return; }
      var all = S.load();
      all[KUNCI_SITUS] = all[KUNCI_SITUS] || {};
      all[KUNCI_SITUS].popup = a;
      try { S.save(all); } catch (e) { infoK.textContent = 'Ruang penyimpanan browser penuh.'; return; }
      if (opsi.setelahSimpan) opsi.setelahSimpan(a);
      tutupPanel();
    });
    tReset.addEventListener('click', function () {
      if (tReset.getAttribute('data-yakin') !== '1') {
        tReset.setAttribute('data-yakin', '1'); tReset.textContent = 'Yakin? Klik lagi';
        setTimeout(function () { tReset.removeAttribute('data-yakin'); tReset.textContent = 'Kembalikan semua ke bawaan'; }, 3500);
        return;
      }
      if (S) {
        var all = S.load();
        if (all[KUNCI_SITUS]) { delete all[KUNCI_SITUS].popup; if (!Object.keys(all[KUNCI_SITUS]).length) delete all[KUNCI_SITUS]; }
        try { S.save(all); } catch (e) { /* abaikan */ }
      }
      if (opsi.setelahSimpan) opsi.setelahSimpan(null);
      tutupPanel();
    });

    gambarAktif(); gambarTema(); isiForm();
    panel = latar;
    d.body.appendChild(latar);
    sKapan.focus();
  }

  /* -------------------------------------------------- tanam pengaturan saat unduh website */
  function tanam(docEl, all) {
    if (!docEl) return;
    var lama = docEl.querySelector('#pas-popup-atur');
    if (lama) lama.parentNode.removeChild(lama);
    var st = (all || semuaEdit())[KUNCI_SITUS];
    if (!st || !st.popup) return;
    var tempat = docEl.querySelector('head') || docEl;
    var s = (docEl.ownerDocument || d).createElement('script');
    s.type = 'application/json'; s.id = 'pas-popup-atur';
    s.textContent = JSON.stringify(st.popup).replace(/</g, '\\u003c');
    tempat.appendChild(s);
  }

  g.PASPopup = { baca: baca, tampilkan: tampilkan, bukaPengaturan: bukaPengaturan, tanam: tanam, BAWAAN: BAWAAN_TEKS, bolehTampil: bolehTampil };

  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mulaiOtomatis);
  else mulaiOtomatis();
})(window, document);
