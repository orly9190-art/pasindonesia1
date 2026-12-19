/*
 * PT Prima Armada Samudra - EDITOR LANGSUNG DI HALAMAN
 *
 * Tombol "Edit" hanya muncul setelah login di admin/index.html (sesi tab yang sama).
 * Saat mode edit aktif:
 *   - teks         : klik lalu ketik langsung, Enter untuk selesai
 *   - foto         : "Ganti foto" mengambil berkas dari laptop
 *   - posisi foto  : "Posisi" untuk menggeser foto naik/turun/kiri/kanan
 *   - warna latar  : ikon palet di pojok tiap bagian, 32 warna dasar
 *
 * Semua perubahan memakai penyimpanan yang sama dengan panel admin
 * (localStorage, kunci PASSite.KEY) dan nomor urut yang sama dengan site-edit.js,
 * jadi keduanya saling melihat perubahan masing-masing.
 *
 * PENTING: perubahan hanya tersimpan di browser ini. Agar pengunjung ikut melihat,
 * klik "Unduh halaman", lalu unggah berkas itu ke GitHub menggantikan yang lama.
 */
(function (g, d) {
  'use strict';

  var S = g.PASSite;
  if (!S || !S.idx) return;

  var tag = d.querySelector('script[data-page]');
  var PAGE = tag && tag.getAttribute('data-page');
  if (!PAGE) return;
  var LANG = PAGE.split('/')[0];

  function loggedIn() {
    try {
      // hanya bila sudah masuk mode admin di tab ini (login / buka panel admin); sesi lama di browser tidak cukup
      if (g.sessionStorage.getItem('pas_admin_session') !== '1') return false;
      if (g.PASApi) return g.PASApi.boleh('web.edit');
      return (+g.localStorage.getItem('pas_admin_login') || 0) > Date.now();
    } catch (e) { return false; }
  }
  if (g.PASTerjemah) g.PASTerjemah.pantau(function (st, info) {
    if (!aktif) return;
    if (st === 'selesai') pesan('Terjemahan otomatis ke bahasa lain tersimpan.');
    if (st === 'gagal') pesan('Terjemahan otomatis gagal: ' + info.pesan + ' Teks tetap tersimpan; coba lagi dari Dashboard.', true);
  });
  function catat(aksi, detail) { try { if (g.PASApi) g.PASApi.catat(aksi, detail); } catch (e) { /* abaikan */ } }
  var jumlahUbah = 0;

  var SAND = '#C9872F', DEEP = '#0A2240';

  var PALET = [
    ['#FFFFFF', 'Putih'], ['#F8FAFC', 'Putih salju'], ['#F3F7FA', 'Abu sangat muda'], ['#EEF2F6', 'Abu muda'],
    ['#E2E8F0', 'Abu'], ['#CBD5E1', 'Abu sedang'], ['#64748B', 'Abu tua'], ['#334155', 'Arang'],
    ['#EFF6FF', 'Biru es'], ['#DBEAFE', 'Biru muda'], ['#93C5FD', 'Biru langit'], ['#2E9BD6', 'Biru laut'],
    ['#13508C', 'Biru samudra'], ['#0A2240', 'Navy'], ['#1E3A8A', 'Biru tua'], ['#0F172A', 'Hitam biru'],
    ['#ECFDF5', 'Hijau es'], ['#CCFBF1', 'Tosca muda'], ['#5EEAD4', 'Tosca'], ['#0F766E', 'Tosca tua'],
    ['#DCFCE7', 'Hijau muda'], ['#86EFAC', 'Hijau daun'], ['#15803D', 'Hijau'], ['#14532D', 'Hijau hutan'],
    ['#FFFBEB', 'Krem'], ['#FEF3C7', 'Kuning muda'], ['#FCD34D', 'Kuning'], ['#C9872F', 'Pasir'],
    ['#FFF1F2', 'Merah muda'], ['#FECACA', 'Salem'], ['#DC2626', 'Merah'], ['#7F1D1D', 'Marun']
  ];

  /* ---------------------------------------------------------------- utilitas */
  function el(tagName, css, text) {
    var x = d.createElement(tagName);
    if (css) x.style.cssText = css;
    if (text != null) x.textContent = text;
    x.setAttribute('data-pas-editor', '');
    x.setAttribute('data-noedit', '');
    return x;
  }

  function entry(all) { return all[PAGE] || (all[PAGE] = {}); }
  // foto, posisi, dan warna: dipakai bersama halaman EN dan ID
  function entryV(all) { var k = S.vkey(PAGE); return all[k] || (all[k] = {}); }
  // foto bertanda data-ed-lang (mis. peta bergambar tulisan) disimpan per bahasa
  function entryFoto(all, img) { return img && img.hasAttribute('data-ed-lang') ? entry(all) : entryV(all); }

  function bersihkan(all) {
    [PAGE, S.vkey(PAGE)].forEach(function (k) {
      var e = all[k];
      if (!e) return;
      ['t', 'im', 'pos', 'sec', 'fg', 'L'].forEach(function (f) {
        if (e[f] && !Object.keys(e[f]).length) delete e[f];
      });
      if (!Object.keys(e).length) delete all[k];
    });
  }

  function simpan(all) {
    bersihkan(all);
    jumlahUbah++;
    try { S.save(all); return true; }
    catch (err) {
      pesan('Ruang penyimpanan browser penuh (sekitar 5 MB). Unduh halaman ini, unggah ke GitHub, ' +
            'lalu klik "Kembalikan ke asli" untuk mengosongkan ruang.', true);
      return false;
    }
  }

  function luminans(warna) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(warna);
    var r, gg, b;
    if (m) { r = +m[1]; gg = +m[2]; b = +m[3]; }
    else {
      var h = (warna || '').replace('#', '');
      if (h.length !== 6) return 1;
      r = parseInt(h.substr(0, 2), 16); gg = parseInt(h.substr(2, 2), 16); b = parseInt(h.substr(4, 2), 16);
    }
    return (0.299 * r + 0.587 * gg + 0.114 * b) / 255;
  }

  function persen(str, sumbu) {
    var kata = { left: 0, top: 0, center: 50, right: 100, bottom: 100 };
    var bag = (str || '50% 50%').trim().split(/\s+/);
    var v = bag[sumbu] != null ? bag[sumbu] : '50%';
    if (kata[v] != null) return kata[v];
    var n = parseFloat(v);
    return isNaN(n) ? 50 : n;
  }

  /* ---------------------------------------------------------------- pesan singkat */
  var toast;
  function pesan(teks, penting) {
    if (!toast) {
      toast = el('div', 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483000;' +
        'max-width:min(560px,92vw);padding:13px 18px;border-radius:4px;font:600 14.5px/1.5 Barlow,Arial,sans-serif;' +
        'box-shadow:0 8px 28px rgba(10,34,64,.35);transition:opacity .25s');
      d.body.appendChild(toast);
    }
    toast.textContent = teks;
    toast.style.background = penting ? '#7F1D1D' : DEEP;
    toast.style.color = '#fff';
    toast.style.opacity = '1';
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.style.opacity = '0'; }, penting ? 7000 : 2600);
  }

  /* ---------------------------------------------------------------- gaya mode edit */
  var gaya = el('style');
  gaya.textContent =
    '.pas-ed-t{outline:1px dashed rgba(201,135,47,.6);outline-offset:2px;border-radius:2px;cursor:text;transition:outline-color .15s}' +
    '.pas-ed-t:hover{outline:1px solid ' + SAND + '}' +
    '.pas-ed-t:focus{outline:2px solid ' + SAND + ';outline-offset:3px}' +
    '[data-pas-editor] button{font:600 13px/1 Barlow,Arial,sans-serif;cursor:pointer}' +
    '.pas-chip{display:inline-flex;gap:6px;align-items:center}' +
    '.pas-chip button{background:#fff;color:' + DEEP + ';border:0;border-radius:3px;padding:8px 11px;min-height:34px;' +
    'box-shadow:0 2px 10px rgba(10,34,64,.3)}' +
    '.pas-chip button:hover{background:' + SAND + ';color:#fff}' +
    '.pas-sw{width:30px;height:30px;border-radius:4px;border:1px solid rgba(10,34,64,.2);padding:0}' +
    '.pas-sw:hover,.pas-sw:focus-visible{outline:2px solid ' + SAND + ';outline-offset:2px}' +
    '[data-ed-item]{outline:1px dashed rgba(19,80,140,.35);outline-offset:3px}' +
    'img[data-situs-logo]{outline:2px dashed ' + SAND + ';outline-offset:3px;cursor:pointer}' +
    '[data-ed-item].pas-ed-on{outline:2px solid #2E9BD6}' +
    '[data-list-tl]{outline:2px dashed ' + SAND + ' !important}' +
    '.pas-li{position:absolute;display:none;gap:3px;padding:3px;background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(10,34,64,.32);pointer-events:auto}' +
    '.pas-li button{white-space:nowrap;min-width:28px;height:26px;border:0;border-radius:13px;background:' + DEEP + ';color:#fff;font:700 13px/1 Arial,sans-serif;padding:0 8px}' +
    '.pas-li button.del{background:#B3261E}.pas-li button.tambah{background:#1B7A43}.pas-li button.media{background:#fff;color:' + DEEP + ';box-shadow:inset 0 0 0 1px #CBD5E1}' +
    '.pas-li .tl{font:700 11px/1 Barlow,Arial,sans-serif;color:#7A4A06;background:#FFF1D6;border-radius:10px;padding:6px 8px;align-self:center}';

  /* ---------------------------------------------------------------- tombol Edit utama */
  var aktif = false;
  var fab = el('button',
    'position:fixed;left:22px;bottom:22px;z-index:2147482000;min-height:50px;padding:0 20px;border:0;border-radius:25px;' +
    'background:' + DEEP + ';color:#fff;display:inline-flex;align-items:center;gap:9px;' +
    'font:700 15px Barlow,Arial,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(10,34,64,.35)');
  fab.type = 'button';

  function labelFab() {
    fab.innerHTML = '';
    var ikon = d.createElementNS('http://www.w3.org/2000/svg', 'svg');
    ikon.setAttribute('width', '18'); ikon.setAttribute('height', '18'); ikon.setAttribute('viewBox', '0 0 24 24');
    ikon.setAttribute('fill', 'none'); ikon.setAttribute('stroke', 'currentColor'); ikon.setAttribute('stroke-width', '2.2');
    ikon.setAttribute('stroke-linecap', 'round'); ikon.setAttribute('stroke-linejoin', 'round'); ikon.setAttribute('aria-hidden', 'true');
    ikon.innerHTML = aktif ? '<path d="M5 12l5 5L20 7"/>' : '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>';
    fab.appendChild(ikon);
    fab.appendChild(d.createTextNode(aktif ? 'Selesai edit' : 'Edit halaman'));
    fab.style.background = aktif ? SAND : DEEP;
  }

  /* ---------------------------------------------------------------- bilah atas */
  var bilah = el('div',
    'position:fixed;top:0;left:0;right:0;z-index:2147481000;background:' + DEEP + ';color:#fff;' +
    'display:none;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:10px 18px;' +
    'font:500 13.5px/1.45 Barlow,Arial,sans-serif;box-shadow:0 3px 14px rgba(0,0,0,.3)');
  var judul = el('strong', 'letter-spacing:1.5px;color:' + SAND + ';font-size:12.5px', 'MODE EDIT');
  var petunjuk = el('span', 'flex:1 1 360px;color:#C9D8E6',
    'Klik teks untuk mengubah. Arahkan ke foto untuk ganti atau atur posisi. ' +
    'Ikon palet di pojok bagian untuk warna latar dan tulisan, tombol ↑ ↓ untuk memindah bagian, tombol Sembunyikan / Hapus untuk menghilangkan bagian dari website. ' +
    'Arahkan ke kotak bergaris biru (kartu, milestone, baris tabel) untuk + Tambah, Hapus, atau geser. Foto, warna, dan susunan selalu berlaku untuk semua bahasa. Klik logo (atau "Ganti logo") untuk mengganti logo di seluruh situs. Tersimpan otomatis.');
  var tUnduh = el('button', 'background:' + SAND + ';color:#fff;border:0;border-radius:3px;padding:9px 14px;min-height:36px', 'Unduh halaman');
  var tAsli = el('button', 'background:transparent;color:#fff;border:1px solid rgba(255,255,255,.45);border-radius:3px;padding:8px 13px;min-height:36px', 'Kembalikan ke asli');
  var tLogo = el('button', 'background:#fff;color:' + DEEP + ';border:0;border-radius:3px;padding:9px 14px;min-height:36px', 'Ganti logo');
  var tLogoAsli = el('button', 'background:transparent;color:#fff;border:1px solid rgba(255,255,255,.45);border-radius:3px;padding:8px 11px;min-height:36px', 'Logo asli');
  tLogo.title = 'Ganti logo di semua halaman dan semua bahasa (atas dan bawah)';
  var tPopup = el('button', 'background:#fff;color:' + DEEP + ';border:0;border-radius:3px;padding:9px 14px;min-height:36px', 'Pop-up peringatan');
  tPopup.title = 'Atur pop-up peringatan (mis. waspada penipuan): tampil atau tidak, kapan, di halaman mana, warna, dan isi tulisannya';
  [tUnduh, tAsli, tLogo, tLogoAsli, tPopup].forEach(function (b) { b.type = 'button'; });
  // Cakupan perubahan teks: semua bahasa (bawaan) atau bahasa ini saja
  var NAMA_BHS = { id: 'ID', en: 'EN', zh: '中文' };
  var cakupan = 'semua';
  try { cakupan = g.localStorage.getItem('pas_ed_cakupan') === 'ini' ? 'ini' : 'semua'; } catch (e) { /* abaikan */ }
  var kotakCakupan = el('div', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap');
  kotakCakupan.appendChild(el('span', 'color:#C9D8E6;font-weight:600', 'Perubahan teks berlaku untuk:'));
  var grupC = el('div', 'display:inline-flex;border:1px solid rgba(255,255,255,.5);border-radius:18px;overflow:hidden');
  grupC.setAttribute('role', 'radiogroup'); grupC.setAttribute('aria-label', 'Cakupan perubahan teks');
  var tSemua = el('button', '', 'Semua bahasa'), tIni = el('button', '', 'Bahasa ini saja (' + NAMA_BHS[LANG] + ')');
  function gambarCakupan() {
    [[tSemua, 'semua'], [tIni, 'ini']].forEach(function (x) {
      var on = cakupan === x[1];
      x[0].style.cssText = 'border:0;padding:7px 13px;min-height:34px;font:700 13px/1 Barlow,Arial,sans-serif;cursor:pointer;' +
        (on ? 'background:' + SAND + ';color:#fff' : 'background:transparent;color:#fff');
      x[0].setAttribute('role', 'radio'); x[0].setAttribute('aria-checked', on ? 'true' : 'false');
    });
  }
  [[tSemua, 'semua'], [tIni, 'ini']].forEach(function (x) {
    x[0].type = 'button';
    x[0].addEventListener('click', function () {
      cakupan = x[1]; gambarCakupan();
      try { g.localStorage.setItem('pas_ed_cakupan', cakupan); } catch (e) { /* abaikan */ }
      pesan(cakupan === 'semua'
        ? 'Teks yang Anda ubah ikut berubah di ID, EN, dan 中文.'
        : 'Teks yang Anda ubah hanya berubah di halaman ' + NAMA_BHS[LANG] + ' ini. Bahasa lain tidak terpengaruh.');
    });
    grupC.appendChild(x[0]);
  });
  gambarCakupan();
  kotakCakupan.appendChild(grupC);
  bilah.appendChild(judul); bilah.appendChild(petunjuk); bilah.appendChild(kotakCakupan); bilah.appendChild(tLogo); bilah.appendChild(tLogoAsli); bilah.appendChild(tPopup); bilah.appendChild(tUnduh); bilah.appendChild(tAsli);

  /* ---------------------------------------------------------------- lapisan tombol foto & palet */
  var lapisan = el('div', 'position:absolute;left:0;top:0;width:0;height:0;z-index:2147480000');
  var chipFoto = [], chipSek = [], chipGeser = [];

  /* ================================================================ TEKS */
  var bentang = [];

  function bungkusTeks() {
    S.idx.t.forEach(function (idx, node) {
      var p = node.parentNode;
      if (!p || !d.body.contains(node)) return;
      if (p.closest('svg,[data-noedit],textarea,select,option,script,style')) return;
      if (!node.nodeValue.trim()) return;
      var sp = d.createElement('span');
      sp.className = 'pas-ed-t';
      sp.contentEditable = 'true';
      sp.spellcheck = false;
      sp.setAttribute('data-ed-idx', idx);
      sp.setAttribute('data-ed-o', node.nodeValue.trim());
      p.insertBefore(sp, node);
      sp.appendChild(node);
      sp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') { ev.preventDefault(); sp.blur(); }
        if (ev.key === 'Escape') { ev.preventDefault(); sp.textContent = sp.getAttribute('data-ed-o'); sp.blur(); }
      });
      sp.addEventListener('paste', function (ev) {
        ev.preventDefault();
        var teks = (ev.clipboardData || g.clipboardData).getData('text/plain').replace(/\s+/g, ' ');
        d.execCommand('insertText', false, teks);
      });
      sp.addEventListener('focus', function () { sp.setAttribute('data-ed-before', sp.textContent); });
      sp.addEventListener('blur', function () { simpanTeks(sp); });
      bentang.push(sp);
    });
    // teks di kotak baru (tidak punya nomor urut): disimpan sebagai isi kotak
    Array.prototype.forEach.call(d.querySelectorAll('[data-list-new]'), function (kotak) {
      var w = d.createTreeWalker(kotak, 4, null), n, kumpul = [];
      while ((n = w.nextNode())) {
        if (!n.nodeValue.trim()) continue;
        if (n.parentNode.closest('svg,[data-noedit],[data-pas-editor],script,style')) continue;
        kumpul.push(n);
      }
      kumpul.forEach(function (node) {
        var sp = d.createElement('span');
        sp.className = 'pas-ed-t'; sp.contentEditable = 'true'; sp.spellcheck = false;
        sp.setAttribute('data-ed-baru', '');
        node.parentNode.insertBefore(sp, node); sp.appendChild(node);
        sp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); sp.blur(); } });
        sp.addEventListener('paste', function (ev) {
          ev.preventDefault();
          d.execCommand('insertText', false, (ev.clipboardData || g.clipboardData).getData('text/plain').replace(/\s+/g, ' '));
        });
        sp.addEventListener('focus', function () { sp.setAttribute('data-ed-before', sp.textContent); });
        sp.addEventListener('blur', function () {
          if (!sp.textContent.trim()) { sp.textContent = sp.getAttribute('data-ed-before') || '-'; }
          if (sp.textContent === sp.getAttribute('data-ed-before')) return;
          simpanKotakBaru(sp.closest('[data-list-new]'));
          pesan('Teks tersimpan.');
        });
        bentang.push(sp);
      });
    });
  }

  function simpanTeks(sp) {
    var idx = sp.getAttribute('data-ed-idx');
    var v = sp.textContent.replace(/\s+/g, ' ').trim();
    if (!v) {
      sp.textContent = sp.getAttribute('data-ed-before') || sp.getAttribute('data-ed-o');
      pesan('Teks tidak boleh dikosongkan. Kalau ingin menghapus bagian ini, beri tahu pengembang.', true);
      return;
    }
    if (v === (sp.getAttribute('data-ed-before') || '').replace(/\s+/g, ' ').trim()) return;
    var all = S.load(), e = entry(all);
    var kotakTl = sp.closest('.tl-item');
    if (kotakTl && sp.closest('.tl-year')) { kotakTl.setAttribute('data-year', v.replace(/[^0-9]/g, '') || v); kabarDaftar(); }
    e.t = e.t || {};
    var lama = e.t[idx];
    var o = lama ? lama.o : sp.getAttribute('data-ed-o');
    if (v === o) delete e.t[idx];
    else { e.t[idx] = { o: o, v: v }; if (cakupan === 'ini') e.t[idx].c = 'ini'; }
    if (simpan(all)) {
      var T = g.PASTerjemah, sebelum = (sp.getAttribute('data-ed-before') || '').replace(/\s+/g, ' ').trim();
      if (cakupan !== 'semua' || !T) { pesan('Teks tersimpan, hanya di halaman ' + NAMA_BHS[LANG] + ' ini.'); return; }
      var m = T.mesin();
      pesan(m ? 'Teks tersimpan. Menerjemahkan ke bahasa lain…' : 'Teks tersimpan. Menyamakan bahasa lain…');
      T.sebarkan(PAGE, idx, sebelum, v).then(function (h) {
        var nm = function (l) { return l.map(function (x) { return NAMA_BHS[x]; }).join(' & '); };
        var cara = h.mesin === 'google' ? ' (diterjemahkan Google)' : '';
        if (!h.gagal.length) { pesan('Tersimpan di semua bahasa: ' + NAMA_BHS[LANG] + ', ' + nm(h.ikut) + cara + '.'); return; }
        var t = 'Tersimpan di ' + NAMA_BHS[LANG] + (h.ikut.length ? ' dan ' + nm(h.ikut) : '') + '. ' + nm(h.gagal) +
          ' belum ikut: kalimat ini perlu diterjemahkan, dan terjemahan Google baru aktif setelah website tersambung ke Google' + (h.pesan ? ' (' + h.pesan + ')' : '') +
          '. Sementara itu ubah manual di halaman ' + nm(h.gagal) + ' dengan pilihan "Bahasa ini saja".';
        pesan(t, true);
      }, function (e) { pesan('Tersimpan di bahasa ini. Bahasa lain gagal disamakan: ' + e.message, true); });
    }
    aturLetak();
  }

  function lepasTeks() {
    if (d.activeElement && d.activeElement.classList && d.activeElement.classList.contains('pas-ed-t')) d.activeElement.blur();
    bentang.forEach(function (sp) {
      if (!sp.parentNode) return;
      if (sp.hasAttribute('data-ed-baru')) { sp.parentNode.replaceChild(d.createTextNode(sp.textContent), sp); return; }
      var idx = +sp.getAttribute('data-ed-idx');
      var lamaNode = sp.firstChild;
      var baru = d.createTextNode(sp.textContent);
      sp.parentNode.replaceChild(baru, sp);
      S.idx.t.forEach(function (i, n) { if (i === idx) S.idx.t.delete(n); });
      S.idx.t.set(baru, idx);
      if (lamaNode) S.idx.t.delete(lamaNode);
    });
    bentang = [];
  }

  /* ================================================================ FOTO */
  var pilihBerkas = el('input');
  pilihBerkas.type = 'file';
  pilihBerkas.accept = 'image/*';
  pilihBerkas.style.display = 'none';
  var fotoTarget = null;

  function berkasKeData(file, cb, maksSisi) {
    var url = URL.createObjectURL(file);
    var im = new Image();
    im.onload = function () {
      var maks = maksSisi || 1800, w = im.naturalWidth || 1600, h = im.naturalHeight || 1000;
      var r = Math.min(1, maks / Math.max(w, h));
      var c = d.createElement('canvas');
      c.width = Math.round(w * r); c.height = Math.round(h * r);
      var ctx = c.getContext('2d');
      var transparan = /png|svg|webp|gif/.test(file.type);
      if (!transparan) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(im, 0, 0, c.width, c.height);
      var hasil = transparan ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
      if (transparan && hasil.length > 900000) hasil = c.toDataURL('image/jpeg', 0.85);
      URL.revokeObjectURL(url);
      cb(null, hasil);
    };
    im.onerror = function () { URL.revokeObjectURL(url); cb(new Error('gagal')); };
    im.src = url;
  }

  pilihBerkas.addEventListener('change', function () {
    var f = pilihBerkas.files && pilihBerkas.files[0];
    var target = fotoTarget;
    pilihBerkas.value = '';
    if (!f || !target) return;
    pesan('Memproses foto…');
    berkasKeData(f, function (err, data) {
      if (err) { pesan('Berkas itu tidak bisa dibaca sebagai gambar.', true); return; }
      var kotakBaru = target.closest('[data-list-new]');
      if (kotakBaru) {
        target.removeAttribute('srcset'); target.removeAttribute('data-bundle-img'); target.setAttribute('src', data);
        if (simpanKotakBaru(kotakBaru)) pesan('Foto diganti dan tersimpan.');
        setTimeout(aturLetak, 120);
        return;
      }
      var idx = S.idx.im.get(target);
      var all = S.load(), e = entryFoto(all, target);
      e.im = e.im || {};
      var lama = e.im[idx];
      var o = lama ? lama.o : S.norm(S.origSrc(target));
      if (!target.hasAttribute('data-orig-src')) target.setAttribute('data-orig-src', target.getAttribute('src') || '');
      var srcSebelum = target.getAttribute('src');
      e.im[idx] = { o: o, v: data };
      target.removeAttribute('srcset');
      target.setAttribute('src', data);
      if (simpan(all)) pesan('Foto diganti dan tersimpan.');
      else target.setAttribute('src', srcSebelum);
      setTimeout(aturLetak, 120);
    });
  });

  function fotoAsli(img) {
    var idx = S.idx.im.get(img);
    var all = S.load(), e = entryFoto(all, img);
    if (!(e.im && e.im[idx])) e = entryV(all);
    if (e.im && e.im[idx]) {
      img.setAttribute('src', img.getAttribute('data-orig-src') || ((PAGE.indexOf('en/') === 0 ? '' : '../') + e.im[idx].o));
      delete e.im[idx];
      if (simpan(all)) pesan('Foto dikembalikan ke aslinya.');
    }
  }

  function buatChipFoto() {
    S.idx.im.forEach(function (idx, img) {
      if (!d.body.contains(img) || img.closest('header,[data-noedit]') || img.hasAttribute('data-situs-logo')) return;
      if (menempel.some(function (m) { return m.contains(img); })) return;
      var chip = el('div', 'position:absolute;display:flex;gap:6px;flex-wrap:wrap;pointer-events:auto');
      chip.className = 'pas-chip';
      var bGanti = el('button', '', 'Ganti foto');
      var bPos = el('button', '', 'Posisi');
      var bAsli = el('button', '', 'Asli');
      [bGanti, bPos, bAsli].forEach(function (b) { b.type = 'button'; chip.appendChild(b); });
      bGanti.addEventListener('click', function () { fotoTarget = img; pilihBerkas.click(); });
      bPos.addEventListener('click', function () { bukaPosisi(img); });
      bAsli.addEventListener('click', function () { fotoAsli(img); });
      bAsli.title = 'Kembalikan foto asli';
      lapisan.appendChild(chip);
      chipFoto.push({ chip: chip, img: img, asli: bAsli, idx: idx });
    });
    Array.prototype.forEach.call(d.querySelectorAll('[data-list-new] img'), function (img) {
      var chip = el('div', 'position:absolute;display:flex;gap:6px;pointer-events:auto');
      chip.className = 'pas-chip';
      var b = el('button', '', 'Ganti foto'); b.type = 'button';
      b.addEventListener('click', function () { fotoTarget = img; pilihBerkas.click(); });
      chip.appendChild(b); lapisan.appendChild(chip);
      chipFoto.push({ chip: chip, img: img, asli: el('span'), idx: -1 });
    });
  }

  /* ================================================================ KUMPULAN KOTAK (tambah / hapus / geser) */
  var chipDaftar = [];
  function infoDari(kotak) {
    var L = S.idx.L || [];
    for (var i = 0; i < L.length; i++) if (L[i].el === kotak.parentNode) return L[i];
    return null;
  }
  function idKotak(info, kotak) { return kotak.getAttribute('data-list-new') || ('o' + info.items.indexOf(kotak)); }
  function catatanDaftar(all, info) {
    var v = entryV(all); v.L = v.L || {};
    if (!v.L[info.id]) v.L[info.id] = { seq: info.items.map(function (x, i) { return 'o' + i; }), add: {} };
    var st = v.L[info.id]; st.add = st.add || {};
    return st;
  }
  function kabarDaftar() { try { d.dispatchEvent(new CustomEvent('pas-daftar')); } catch (e) { /* abaikan */ } }
  function simpanKotakBaru(kotak) {
    if (!kotak) return false;
    var info = infoDari(kotak); if (!info) return false;
    var id = kotak.getAttribute('data-list-new');
    var all = S.load(), st = catatanDaftar(all, info);
    st.add[id] = st.add[id] || {};
    st.add[id][LANG] = S.rekamKotak(kotak);
    if (st.add[id].auto) delete st.add[id].auto[LANG];   // diketik manusia: bukan hasil otomatis lagi
    kotak.removeAttribute('data-list-tl');
    var ok = simpan(all);
    if (ok && g.PASTerjemah && cakupan === 'semua') g.PASTerjemah.antrekanKotak(PAGE, info.id, id, st.add[id][LANG]);
    kabarDaftar();
    return ok;
  }
  function susunUlang(info, st, fokusId) {
    lepasTeks();
    S.susunDaftar(info, st, LANG, S.akarAset(PAGE));
    kabarDaftar();
    segarkanLapisan();
    if (fokusId) {
      var k = Array.prototype.filter.call(info.el.children, function (x) {
        return x.getAttribute('data-list-new') === fokusId || ('o' + info.items.indexOf(x)) === fokusId;
      })[0];
      if (k) {
        k.classList.add('pas-ed-on');
        setTimeout(function () { k.classList.remove('pas-ed-on'); }, 1600);
        var r = k.getBoundingClientRect();
        if (r.top < 90 || r.bottom > g.innerHeight) g.scrollTo({ top: r.top + g.scrollY - 160, behavior: 'smooth' });
      }
    }
  }
  function tambahKotak(info, kotak) {
    var all = S.load(), st = catatanDaftar(all, info);
    var asal = kotak ? idKotak(info, kotak) : null;
    var id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    var rec = {};
    if (kotak && kotak.hasAttribute('data-list-new') && st.add[asal]) Object.keys(st.add[asal]).forEach(function (k) { rec[k] = st.add[asal][k]; });
    var sumber = kotak || info.items[0];
    if (!sumber) { pesan('Tidak ada kotak contoh untuk disalin.', true); return; }
    rec[LANG] = S.rekamKotak(sumber);
    st.add[id] = rec;
    var p = asal ? st.seq.indexOf(asal) : st.seq.length - 1;
    st.seq.splice(p + 1, 0, id);
    if (!simpan(all)) { st.seq.splice(p + 1, 1); delete st.add[id]; return; }
    catat('Tambah kotak', PAGE + ' · daftar ' + info.id);
    if (g.PASTerjemah && cakupan === 'semua') g.PASTerjemah.antrekanKotak(PAGE, info.id, id, rec[LANG]);
    susunUlang(info, st, id);
    pesan('Kotak baru ditambahkan (salinan). Klik teksnya untuk mengubah. Di bahasa lain kotak ini ikut muncul dan ditandai garis oranye sampai diterjemahkan.');
  }
  function hapusKotak(info, kotak) {
    var all = S.load(), st = catatanDaftar(all, info), id = idKotak(info, kotak);
    st.seq = st.seq.filter(function (x) { return x !== id; });
    if (id.charAt(0) === 'n') delete st.add[id];
    if (!simpan(all)) return;
    catat('Hapus kotak', PAGE + ' · daftar ' + info.id);
    susunUlang(info, st);
    pesan('Kotak dihapus dari semua bahasa. Bisa dikembalikan dengan "Kembalikan ke asli".');
  }
  function geserKotak(info, kotak, arah) {
    var all = S.load(), st = catatanDaftar(all, info), id = idKotak(info, kotak);
    var p = st.seq.indexOf(id), q = p + arah;
    if (p < 0 || q < 0 || q >= st.seq.length) { pesan(arah < 0 ? 'Sudah paling awal.' : 'Sudah paling akhir.'); return; }
    st.seq[p] = st.seq[q]; st.seq[q] = id;
    if (!simpan(all)) return;
    susunUlang(info, st, id);
  }
  function buatChipDaftar() {
    (S.idx.L || []).forEach(function (info) {
      if (!d.body.contains(info.el)) return;
      var kotak = Array.prototype.filter.call(info.el.children, function (x) {
        return x.hasAttribute('data-list-new') || info.items.indexOf(x) >= 0;
      });
      kotak.forEach(function (k) {
        k.setAttribute('data-ed-item', '');
        var c = el('div'); c.className = 'pas-li';
        var tl = k.hasAttribute('data-list-tl');
        if (tl) c.appendChild(el('span', '', 'Belum diterjemahkan'));
        if (tl) c.lastChild.className = 'tl';
        var adaMedia = (function () { var v = S.load()[S.vkey(PAGE)], st = v && v.L && v.L[info.id]; return !!(st && st.media && st.media[idKotak(info, k)]); })();
        var punyaFoto = !!k.querySelector('img');
        [['Foto…', 'media', punyaFoto ? 'Ganti foto di kotak ini (semua bahasa)' : 'Tambah foto ke kotak ini (semua bahasa)', function () { fotoKotakTarget = { info: info, k: k }; pilihFotoKotak.click(); }],
         [punyaFoto && !k.querySelector('[data-ed-sembunyi]') ? 'Teks saja' : null, 'media', 'Sembunyikan foto, kotak hanya berisi teks', function () { mediaKotak(info, k, { mode: 'teks' }); }],
         [adaMedia ? 'Asli' : null, 'media', 'Kembalikan foto kotak ini seperti asli', function () { mediaKotak(info, k, null); }],
         ['+ Tambah', 'tambah', 'Tambah kotak baru (salinan kotak ini) sesudahnya', function () { tambahKotak(info, k); }],
         ['\u2191', '', 'Geser ke depan / atas', function () { geserKotak(info, k, -1); }],
         ['\u2193', '', 'Geser ke belakang / bawah', function () { geserKotak(info, k, 1); }],
         ['Hapus', 'del', 'Hapus kotak ini (klik dua kali)', null]].forEach(function (x) {
          if (!x[0]) return;
          var b = el('button', '', x[0]); b.type = 'button'; b.title = x[2]; b.setAttribute('aria-label', x[2]);
          if (x[1]) b.className = x[1];
          if (x[3]) b.addEventListener('click', x[3]);
          else b.addEventListener('click', function () {
            if (b.getAttribute('data-yakin') === '1') { hapusKotak(info, k); return; }
            b.setAttribute('data-yakin', '1'); b.textContent = 'Yakin hapus?';
            setTimeout(function () { if (b.isConnected) { b.removeAttribute('data-yakin'); b.textContent = 'Hapus'; } }, 3500);
          });
          c.appendChild(b);
        });
        lapisan.appendChild(c);
        chipDaftar.push({ chip: c, kotak: k });
      });
      if (!kotak.length) {
        var c0 = el('div'); c0.className = 'pas-li';
        var b0 = el('button', '', '+ Tambah kotak'); b0.type = 'button'; b0.className = 'tambah';
        b0.addEventListener('click', function () { tambahKotak(info, null); });
        c0.appendChild(b0); lapisan.appendChild(c0);
        chipDaftar.push({ chip: c0, wadah: info.el });
      }
    });
  }
  /* ---------------------------------------------------------------- kotak berlatar: warna & foto latar */
  var chipPanel = [], panelAktif = null;
  var IKON_PALET = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="' + SAND + '" stroke-width="2.2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.7 ' +
    '0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/>' +
    '<circle cx="7.5" cy="10.5" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16.5" cy="10.5" r="1.3"/></svg>';
  function buatChipPanel() {
    (S.idx.pn || new Map()).forEach(function (idx, pnl) {
      if (!d.body.contains(pnl)) return;
      pnl.setAttribute('data-ed-panel', '');
      var b = el('button', 'position:absolute;display:none;align-items:center;gap:5px;height:28px;padding:0 10px 0 8px;border:0;border-radius:14px;background:#fff;color:' + DEEP +
        ';font:700 12px/1 Arial,sans-serif;box-shadow:0 2px 10px rgba(10,34,64,.32);pointer-events:auto;white-space:nowrap');
      b.type = 'button';
      b.innerHTML = IKON_PALET + '<span>Warna / foto latar</span>';
      b.title = 'Warna latar, warna tulisan, atau foto latar kotak ini (berlaku untuk semua bahasa)';
      b.addEventListener('click', function () {
        var r = b.getBoundingClientRect();
        bukaPalet(pnl, r.left + g.scrollX, r.bottom + g.scrollY + 6, 'pn');
      });
      lapisan.appendChild(b);
      chipPanel.push({ chip: b, el: pnl });
    });
  }
  function aturLetakPanel() {
    chipPanel.forEach(function (c) {
      var r = c.el.getBoundingClientRect();
      var tampil = c.el === panelAktif && r.width > 0;
      c.chip.style.display = tampil ? 'flex' : 'none';
      if (!tampil) return;
      c.chip.style.left = Math.max(4, r.left + g.scrollX + 6) + 'px';
      c.chip.style.top = Math.max(0, r.top + g.scrollY + 6) + 'px';
    });
  }
  function hapusChipPanel() {
    chipPanel.forEach(function (c) { c.chip.remove(); c.el.removeAttribute('data-ed-panel'); }); chipPanel = []; panelAktif = null;
  }

  var kotakAktif = null;
  function sorot(ev) {
    if (ev.target.closest && ev.target.closest('.pas-li,[data-pas-editor]')) return;
    var k = ev.target.closest && ev.target.closest('[data-ed-item]');
    var pnl = ev.target.closest && ev.target.closest('[data-ed-panel]');
    if (k === kotakAktif && pnl === panelAktif) return;
    kotakAktif = k; panelAktif = pnl;
    aturLetakDaftar(); aturLetakPanel(); aturLetakFoto();
  }
  function aturLetakDaftar() {
    chipDaftar.forEach(function (c) {
      var target = c.kotak || c.wadah;
      var r = target.getBoundingClientRect();
      var tampil = c.wadah ? r.width > 0 : (c.kotak === kotakAktif && r.width > 0);
      c.chip.style.display = tampil ? 'flex' : 'none';
      if (!tampil) return;
      var w = c.chip.offsetWidth || 200;
      c.chip.style.left = Math.max(4, r.right + g.scrollX - w - 4) + 'px';
      c.chip.style.top = Math.max(0, r.top + g.scrollY - 30) + 'px';
    });
  }
  /* foto di dalam kotak: pasang / ganti / teks saja / asli (disimpan bersama untuk semua bahasa) */
  var fotoKotakTarget = null;
  var pilihFotoKotak = el('input'); pilihFotoKotak.type = 'file'; pilihFotoKotak.accept = 'image/*'; pilihFotoKotak.style.display = 'none';
  pilihFotoKotak.setAttribute('data-pas-editor', '');
  pilihFotoKotak.addEventListener('change', function () {
    var f = pilihFotoKotak.files && pilihFotoKotak.files[0], t = fotoKotakTarget;
    pilihFotoKotak.value = '';
    if (!f || !t) return;
    berkasKeData(f, function (err, data) {
      if (err) { pesan('Berkas itu tidak bisa dibaca sebagai gambar.', true); return; }
      mediaKotak(t.info, t.k, { mode: 'foto', img: data });
    }, 1200);
  });
  function mediaKotak(info, k, m) {
    var all = S.load(), st = catatanDaftar(all, info), id = idKotak(info, k);
    st.media = st.media || {};
    if (m) st.media[id] = m; else delete st.media[id];
    if (!simpan(all)) return;
    S.terapkanMedia(k, m, info.el);
    catat('Foto kotak', PAGE + ' · ' + (m ? m.mode : 'asli'));
    pesan(!m ? 'Foto kotak dikembalikan seperti asli.' : m.mode === 'teks' ? 'Foto disembunyikan; kotak hanya berisi teks (semua bahasa).' : 'Foto kotak dipasang (semua bahasa).');
    segarkanLapisan();
  }

  function hapusChipDaftar() {
    chipDaftar.forEach(function (c) { c.chip.remove(); }); chipDaftar = [];
    Array.prototype.forEach.call(d.querySelectorAll('[data-ed-item]'), function (x) { x.removeAttribute('data-ed-item'); x.classList.remove('pas-ed-on'); });
  }
  function segarkanLapisan() {
    chipFoto.forEach(function (c) { c.chip.remove(); }); chipFoto = [];
    hapusChipDaftar(); hapusChipPanel();
    bungkusTeks();
    buatChipFoto();
    buatChipDaftar();
    buatChipPanel();
    aturLetak();
  }

  /* ---------------------------------------------------------------- panel posisi */
  var panelPos = el('div',
    'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483100;width:min(440px,94vw);' +
    'background:#fff;color:' + DEEP + ';border-radius:6px;padding:18px 20px;display:none;' +
    'box-shadow:0 12px 40px rgba(10,34,64,.38);font:500 14px/1.5 Barlow,Arial,sans-serif');
  var seret = el('div', 'position:absolute;cursor:grab;background:rgba(201,135,47,.12);outline:2px dashed ' + SAND +
    ';display:none;touch-action:none');
  var posImg = null, posAwal = '', posAwalZoom = 1, posX = 50, posY = 50, posZ = 1;

  function slider(label) {
    var w = el('label', 'display:block;margin:10px 0 2px;font-weight:600;font-size:13.5px', label);
    var r = el('input', 'width:100%;accent-color:' + SAND);
    r.type = 'range'; r.min = '0'; r.max = '100'; r.step = '1';
    w.appendChild(r);
    return { wrap: w, input: r };
  }
  var sZ = slider('Perbesar foto (100% = utuh)');
  sZ.input.min = '100'; sZ.input.max = '300'; sZ.input.step = '5';
  var zLabel = el('span', 'float:right;font-weight:700;color:' + SAND, '100%');
  sZ.wrap.insertBefore(zLabel, sZ.wrap.firstChild);
  var sY = slider('Atas \u2194 Bawah');
  var sX = slider('Kiri \u2194 Kanan');
  var preset = el('div', 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap');
  var tombolPanel = el('div', 'display:flex;gap:8px;margin-top:16px;justify-content:flex-end');
  var pSimpan = el('button', 'background:' + SAND + ';color:#fff;border:0;border-radius:3px;padding:10px 16px;min-height:40px', 'Simpan posisi');
  var pBatal = el('button', 'background:#fff;color:' + DEEP + ';border:1px solid #CBD5E1;border-radius:3px;padding:9px 14px;min-height:40px', 'Batal');
  var pReset = el('button', 'background:#fff;color:' + DEEP + ';border:1px solid #CBD5E1;border-radius:3px;padding:9px 14px;min-height:40px;margin-right:auto', 'Posisi & ukuran asli');

  panelPos.appendChild(el('strong', 'display:block;font-size:16px', 'Atur posisi foto'));
  panelPos.appendChild(el('span', 'display:block;color:#56697E;font-size:13px;margin-top:2px',
    'Perbesar untuk menampilkan sebagian foto saja, lalu geser posisinya. Bisa juga seret foto langsung.'));
  panelPos.appendChild(sZ.wrap); panelPos.appendChild(sY.wrap); panelPos.appendChild(sX.wrap);
  [['Atas', 15], ['Tengah', 50], ['Bawah', 85]].forEach(function (p) {
    var b = el('button', 'background:#F3F7FA;color:' + DEEP + ';border:1px solid #DEE6EE;border-radius:3px;padding:8px 14px;min-height:36px', p[0]);
    b.type = 'button';
    b.addEventListener('click', function () { setPos(posX, p[1]); });
    preset.appendChild(b);
  });
  panelPos.appendChild(preset);
  [pReset, pBatal, pSimpan].forEach(function (b) { b.type = 'button'; tombolPanel.appendChild(b); });
  panelPos.appendChild(tombolPanel);

  function setPos(x, y, z) {
    posX = Math.max(0, Math.min(100, Math.round(x)));
    posY = Math.max(0, Math.min(100, Math.round(y)));
    if (z != null) posZ = Math.max(1, Math.min(3, Math.round(z * 20) / 20));
    sX.input.value = posX; sY.input.value = posY; sZ.input.value = Math.round(posZ * 100);
    zLabel.textContent = Math.round(posZ * 100) + '%';
    if (posImg) {
      posImg.style.objectPosition = posX + '% ' + posY + '%';
      S.aturZoom(posImg, posX, posY, posZ);
    }
  }
  sX.input.addEventListener('input', function () { setPos(+sX.input.value, posY); });
  sY.input.addEventListener('input', function () { setPos(posX, +sY.input.value); });
  sZ.input.addEventListener('input', function () { setPos(posX, posY, +sZ.input.value / 100); });

  function bukaPosisi(img) {
    tutupPalet();
    posImg = img;
    if (!img.hasAttribute('data-orig-pos')) img.setAttribute('data-orig-pos', img.style.objectPosition || '');
    posAwal = img.style.objectPosition || '';
    var mz = /scale\(([\d.]+)\)/.exec(img.style.transform || '');
    posAwalZoom = mz ? parseFloat(mz[1]) : 1;
    var cs = g.getComputedStyle(img).objectPosition;
    setPos(persen(cs, 0), persen(cs, 1), posAwalZoom);
    panelPos.style.display = 'block';
    var r = S.kotakFoto(img);
    seret.style.left = (r.left + g.scrollX) + 'px';
    seret.style.top = (r.top + g.scrollY) + 'px';
    seret.style.width = r.width + 'px';
    seret.style.height = r.height + 'px';
    seret.style.display = 'block';
    if (g.getComputedStyle(img).objectFit !== 'cover') {
      pesan('Foto ini tampil utuh, jadi posisinya mungkin tidak berubah terlihat.');
    }
  }

  function tutupPosisi() {
    panelPos.style.display = 'none';
    seret.style.display = 'none';
    posImg = null;
  }

  pBatal.addEventListener('click', function () {
    if (posImg) { posImg.style.objectPosition = posAwal; S.aturZoom(posImg, persen(posAwal, 0), persen(posAwal, 1), posAwalZoom); }
    tutupPosisi();
  });
  pReset.addEventListener('click', function () {
    if (!posImg) return;
    var idx = S.idx.im.get(posImg);
    var all = S.load(), e = entryFoto(all, posImg);
    if (e.pos) delete e.pos[idx];
    posImg.style.objectPosition = posImg.getAttribute('data-orig-pos') || '';
    S.aturZoom(posImg, 50, 50, 1);
    if (simpan(all)) pesan('Posisi dan ukuran foto dikembalikan.');
    tutupPosisi();
  });
  pSimpan.addEventListener('click', function () {
    if (!posImg) return;
    var idx = S.idx.im.get(posImg);
    var all = S.load(), e = entryFoto(all, posImg);
    e.pos = e.pos || {};
    e.pos[idx] = posX + '% ' + posY + '%' + (posZ > 1.001 ? ' / ' + posZ : '');
    if (simpan(all)) pesan('Posisi foto tersimpan.');
    tutupPosisi();
  });

  (function () {
    var tarik = false, sx = 0, sy = 0, ax = 50, ay = 50;
    seret.addEventListener('pointerdown', function (ev) {
      if (!posImg) return;
      tarik = true; sx = ev.clientX; sy = ev.clientY; ax = posX; ay = posY;
      seret.setPointerCapture(ev.pointerId);
      seret.style.cursor = 'grabbing';
    });
    seret.addEventListener('pointermove', function (ev) {
      if (!tarik || !posImg) return;
      var r = S.kotakFoto(posImg);
      setPos(ax - (ev.clientX - sx) / r.width * 100, ay - (ev.clientY - sy) / r.height * 100);
    });
    function lepas() { tarik = false; seret.style.cursor = 'grab'; }
    seret.addEventListener('pointerup', lepas);
    seret.addEventListener('pointercancel', lepas);
  })();

  /* ================================================================ WARNA LATAR & TULISAN */
  var palet = el('div',
    'position:absolute;z-index:2147483050;background:#fff;border-radius:6px;padding:14px;display:none;width:300px;' +
    'box-shadow:0 12px 40px rgba(10,34,64,.38);font:500 13.5px/1.45 Barlow,Arial,sans-serif;color:' + DEEP);
  var paletJudul = el('strong', 'display:block;font-size:15px;margin-bottom:10px', 'Warna bagian ini');

  var tabWrap = el('div', 'display:flex;margin-bottom:12px;border:1px solid #CBD5E1;border-radius:4px;overflow:hidden');
  var tabLatar = el('button', 'flex:1;border:0;padding:9px 0;min-height:36px', 'Latar');
  var tabTulis = el('button', 'flex:1;border:0;border-left:1px solid #CBD5E1;padding:9px 0;min-height:36px', 'Tulisan');
  var tabFoto = el('button', 'flex:1;border:0;border-left:1px solid #CBD5E1;padding:9px 0;min-height:36px', 'Foto latar');
  [tabLatar, tabTulis, tabFoto].forEach(function (b) { b.type = 'button'; tabWrap.appendChild(b); });

  // isi tab "Foto latar"
  var panelFoto = el('div', 'display:none');
  panelFoto.appendChild(el('p', 'margin:0 0 10px;color:#56697E;font-size:12.5px',
    'Pakai foto sebagai latar (diberi lapisan gelap agar tulisan tetap terbaca), atau tanpa foto supaya latarnya warna saja.'));
  var bFotoPilih = el('button', 'display:block;width:100%;background:' + SAND + ';color:#fff;border:0;border-radius:3px;padding:9px 12px;min-height:38px;margin-bottom:8px', 'Pilih foto latar…');
  var bFotoTanpa = el('button', 'display:block;width:100%;background:#F3F7FA;color:' + DEEP + ';border:1px solid #DEE6EE;border-radius:3px;padding:9px 12px;min-height:38px;margin-bottom:8px', 'Tanpa foto (warna saja)');
  var bFotoAsli = el('button', 'display:block;width:100%;background:#fff;color:' + DEEP + ';border:1px solid #CBD5E1;border-radius:3px;padding:9px 12px;min-height:38px', 'Seperti asli');
  [bFotoPilih, bFotoTanpa, bFotoAsli].forEach(function (b) { b.type = 'button'; panelFoto.appendChild(b); });
  var pilihLatar = el('input'); pilihLatar.type = 'file'; pilihLatar.accept = 'image/*'; pilihLatar.style.display = 'none';
  pilihLatar.setAttribute('data-pas-editor', '');

  var paletKisi = el('div', 'display:grid;grid-template-columns:repeat(8,30px);gap:6px');
  var paletPeringatan = el('div', 'margin:12px 0 0;padding:10px 12px;background:#FFF8EE;border-left:3px solid ' + SAND +
    ';color:#7A4A06;font-size:12.5px;display:none');
  var tPeringatan = el('span', 'display:block;margin-bottom:8px', 'Tulisan di bagian ini sulit dibaca di atas warna latar ini.');
  var bSesuaikan = el('button', 'background:' + SAND + ';color:#fff;border:0;border-radius:3px;padding:7px 11px;min-height:32px', 'Sesuaikan tulisan otomatis');
  bSesuaikan.type = 'button';
  paletPeringatan.appendChild(tPeringatan); paletPeringatan.appendChild(bSesuaikan);

  var paletBawah = el('div', 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap');
  var bOtomatis = el('button', 'background:#F3F7FA;color:' + DEEP + ';border:1px solid #DEE6EE;border-radius:3px;padding:8px 12px;min-height:36px', 'Otomatis');
  var bAsli = el('button', 'background:#fff;color:' + DEEP + ';border:1px solid #CBD5E1;border-radius:3px;padding:8px 12px;min-height:36px', 'Warna asli');
  var bTutup = el('button', 'background:' + DEEP + ';color:#fff;border:0;border-radius:3px;padding:9px 14px;min-height:36px;margin-left:auto', 'Tutup');
  bOtomatis.title = 'Pilih putih atau navy, mana yang paling terbaca di atas latar bagian ini';
  [bOtomatis, bAsli, bTutup].forEach(function (b) { b.type = 'button'; paletBawah.appendChild(b); });

  palet.appendChild(paletJudul); palet.appendChild(tabWrap); palet.appendChild(paletKisi); palet.appendChild(panelFoto);
  palet.appendChild(paletPeringatan); palet.appendChild(paletBawah);

  var sekTarget = null, jenisTarget = 'sec';
  var mode = 'latar';

  function setMode(m) {
    mode = m;
    var on = 'background:' + DEEP + ';color:#fff', off = 'background:#fff;color:' + DEEP;
    tabLatar.style.cssText += ';' + (m === 'latar' ? on : off);
    tabTulis.style.cssText += ';' + (m === 'tulisan' ? on : off);
    tabFoto.style.cssText += ';' + (m === 'foto' ? on : off);
    bOtomatis.style.display = m === 'tulisan' ? '' : 'none';
    var apa = jenisTarget === 'pn' ? 'kotak' : 'bagian';
    paletJudul.textContent = m === 'latar' ? 'Warna latar ' + apa + ' ini' : m === 'tulisan' ? 'Warna tulisan ' + apa + ' ini' : 'Foto latar ' + apa + ' ini';
    paletKisi.style.display = m === 'foto' ? 'none' : 'grid';
    panelFoto.style.display = m === 'foto' ? 'block' : 'none';
    bAsli.style.display = m === 'foto' ? 'none' : '';
    cekKontras();
  }
  tabLatar.addEventListener('click', function () { setMode('latar'); });
  tabTulis.addEventListener('click', function () { setMode('tulisan'); });
  tabFoto.addEventListener('click', function () { setMode('foto'); });

  PALET.forEach(function (w) {
    var sw = el('button', 'background:' + w[0]);
    sw.type = 'button';
    sw.className = 'pas-sw';
    sw.title = w[1] + ' ' + w[0];
    sw.setAttribute('aria-label', w[1]);
    sw.addEventListener('click', function () {
      if (mode === 'latar') pasangLatar(w[0]); else pasangTulisan(w[0]);
    });
    paletKisi.appendChild(sw);
  });

  function warnaLatar(sek) {
    var bg = g.getComputedStyle(sek).backgroundColor;
    if (!bg || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(bg) || bg === 'transparent') return '#FFFFFF';
    return bg;
  }

  function warnaTulisanUtama(sek) {
    var h = sek.querySelector('h1,h2,h3,p');
    return h ? g.getComputedStyle(h).color : DEEP;
  }

  function cekKontras() {
    if (!sekTarget) { paletPeringatan.style.display = 'none'; return; }
    var beda = Math.abs(luminans(warnaLatar(sekTarget)) - luminans(warnaTulisanUtama(sekTarget)));
    paletPeringatan.style.display = beda < 0.38 ? 'block' : 'none';
  }

  function simpanSek(kunci, nilai) {
    var pn = jenisTarget === 'pn';
    var idx = pn ? S.idx.pn.get(sekTarget) : S.idx.sec.get(sekTarget);
    if (idx == null) { pesan('Bagian ini tidak bisa disimpan.', true); return false; }
    if (pn) kunci = { sec: 'pn', fg: 'pnf', sbg: 'pnbg' }[kunci] || kunci;
    var all = S.load(), e = entryV(all);
    e[kunci] = e[kunci] || {};
    if (nilai == null) delete e[kunci][idx]; else e[kunci][idx] = nilai;
    return simpan(all);
  }

  function pasangLatar(warna) {
    if (!sekTarget) return;
    if (!sekTarget.hasAttribute('data-orig-bg')) sekTarget.setAttribute('data-orig-bg', sekTarget.style.background || '');
    sekTarget.style.background = warna;
    if (simpanSek('sec', warna)) pesan('Warna latar tersimpan.');
    cekKontras();
  }

  function pasangTulisan(warna) {
    if (!sekTarget) return;
    S.applyFg(sekTarget, warna);
    if (simpanSek('fg', warna)) pesan('Warna tulisan tersimpan.');
    cekKontras();
  }

  function tulisanOtomatis() {
    if (!sekTarget) return;
    pasangTulisan(luminans(warnaLatar(sekTarget)) < 0.55 ? '#FFFFFF' : DEEP);
  }
  bOtomatis.addEventListener('click', tulisanOtomatis);
  bSesuaikan.addEventListener('click', function () { setMode('tulisan'); tulisanOtomatis(); });

  bAsli.addEventListener('click', function () {
    if (!sekTarget) return;
    if (mode === 'latar') {
      sekTarget.style.background = sekTarget.getAttribute('data-orig-bg') || '';
      if (simpanSek('sec', null)) pesan('Warna latar dikembalikan.');
    } else {
      S.clearFg(sekTarget);
      if (simpanSek('fg', null)) pesan('Warna tulisan dikembalikan.');
    }
    cekKontras();
  });
  bTutup.addEventListener('click', tutupPalet);

  // foto latar
  bFotoPilih.addEventListener('click', function () { pilihLatar.click(); });
  pilihLatar.addEventListener('change', function () {
    var f = pilihLatar.files && pilihLatar.files[0], t = sekTarget, j = jenisTarget;
    pilihLatar.value = '';
    if (!f || !t) return;
    berkasKeData(f, function (err, data) {
      if (err) { pesan('Berkas itu tidak bisa dibaca sebagai gambar.', true); return; }
      sekTarget = t; jenisTarget = j;
      S.pasangFotoLatar(t, data);
      if (simpanSek('sbg', data)) {
        // tulisan dibuat putih supaya terbaca di atas foto
        S.applyFg(t, '#FFFFFF'); simpanSek('fg', '#FFFFFF');
        pesan('Foto latar dipasang (berlaku untuk semua bahasa). Tulisan dibuat putih; ubah di tab Tulisan bila perlu.');
      }
      setTimeout(aturLetak, 120);
    }, 1600);
  });
  bFotoTanpa.addEventListener('click', function () {
    if (!sekTarget) return;
    S.pasangFotoLatar(sekTarget, 'none');
    if (simpanSek('sbg', 'none')) pesan('Foto latar dihapus; latar memakai warna. Atur warnanya di tab Latar.');
    setTimeout(aturLetak, 120);
  });
  bFotoAsli.addEventListener('click', function () {
    if (!sekTarget) return;
    S.pasangFotoLatar(sekTarget, null);
    if (simpanSek('sbg', null)) pesan('Latar dikembalikan seperti asli.');
    setTimeout(aturLetak, 120);
  });

  function bukaPalet(sek, x, y, jenis) {
    tutupPosisi();
    sekTarget = sek; jenisTarget = jenis || 'sec';
    palet.style.left = Math.max(8, Math.min(x, g.scrollX + d.documentElement.clientWidth - 316)) + 'px';
    palet.style.top = y + 'px';
    palet.style.display = 'block';
    setMode('latar');
  }
  function tutupPalet() { palet.style.display = 'none'; sekTarget = null; }

  function punyaFotoLatar(sek) {
    var im = sek.querySelector(':scope > img');
    return im && g.getComputedStyle(im).position === 'absolute';
  }

  function buatChipSek() {
    S.idx.sec.forEach(function (idx, sek) {
      if (!d.body.contains(sek)) return;
      var b = el('button',
        'position:absolute;width:34px;height:34px;border:0;border-radius:50%;background:#fff;' +
        'box-shadow:0 2px 10px rgba(10,34,64,.32);display:flex;align-items:center;justify-content:center;pointer-events:auto');
      b.type = 'button';
      b.title = 'Warna latar, warna tulisan, atau foto latar bagian ini';
      b.setAttribute('aria-label', 'Warna latar, warna tulisan, atau foto latar bagian ini');
      b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="' + SAND + '" stroke-width="2" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.7 ' +
        '0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H16a5 5 0 0 0 5-5c0-4-4-7.2-9-7.2z"/>' +
        '<circle cx="7.5" cy="10.5" r="1.3"/><circle cx="12" cy="7.5" r="1.3"/><circle cx="16.5" cy="10.5" r="1.3"/></svg>';
      b.addEventListener('click', function () {
        var r = b.getBoundingClientRect();
        bukaPalet(sek, r.left + g.scrollX, r.bottom + g.scrollY + 8);
      });
      lapisan.appendChild(b);
      chipSek.push({ chip: b, sek: sek });
    });
  }

  /* ---------------------------------------------------------------- pindah bagian naik/turun */
  function urutanKini() {
    var L = S.idx.geser || [], v = S.load()[S.vkey(PAGE)] || {};
    var o = v.ord;
    if (!Array.isArray(o) || o.length !== L.length) o = L.map(function (x, i) { return i; });
    return o.slice();
  }
  function geser(asal, arah) {
    var o = urutanKini(), p = o.indexOf(asal), q = p + arah;
    if (p < 0 || q < 0 || q >= o.length) { pesan(arah < 0 ? 'Bagian ini sudah paling atas.' : 'Bagian ini sudah paling bawah.'); return; }
    var tmp = o[p]; o[p] = o[q]; o[q] = tmp;
    var all = S.load(), e = entryV(all);
    var identitas = o.every(function (x, i) { return x === i; });
    if (identitas) delete e.ord; else e.ord = o;
    S.reorder(o);
    if (simpan(all)) pesan(arah < 0 ? 'Bagian dipindah ke atas.' : 'Bagian dipindah ke bawah.');
    var sek = (S.idx.geser || [])[asal];
    setTimeout(function () {
      aturLetak();
      if (sek) g.scrollTo({ top: sek.getBoundingClientRect().top + g.scrollY - 120, behavior: 'smooth' });
    }, 30);
  }
  /* ---------------------------------------------------------------- sembunyikan / hapus bagian */
  function statusSek(asal) { var v = S.load()[S.vkey(PAGE)] || {}; return (v.hid || {})[asal] || ''; }
  function aturSek(asal, mode) {
    var all = S.load(), e = entryV(all);
    e.hid = e.hid || {};
    if (!mode && e.hid[asal] === 'pindah') {
      // bagian kembali ke halaman ini: salinannya di halaman tujuan dihapus
      var si = all[S.KUNCI_SITUS] || {}, slug = PAGE.split('/')[1];
      if (si.blok) si.blok = si.blok.filter(function (b) { return !(b.asal && b.asal.hal === slug && b.asal.i === asal); });
    }
    if (mode) e.hid[asal] = mode; else delete e.hid[asal];
    if (!Object.keys(e.hid).length) delete e.hid;
    if (S.terapkanSembunyi) S.terapkanSembunyi(e);
    if (simpan(all)) pesan(mode === 'sembunyi' ? 'Bagian disembunyikan dari pengunjung (semua bahasa). Klik "Tampilkan lagi" untuk mengembalikan.'
      : mode === 'hapus' ? 'Bagian dihapus dari tampilan pengunjung (semua bahasa). Klik "Kembalikan" untuk memunculkan lagi.'
      : 'Bagian tampil lagi untuk pengunjung.');
    chipGeser.forEach(function (c) { c.chip.remove(); }); chipGeser = [];
    buatChipGeser();
    setTimeout(aturLetak, 30);
  }
  function buatChipGeser() {
    (S.idx.geser || []).forEach(function (sek, asal) {
      var w = el('div', 'position:absolute;display:flex;gap:4px;align-items:center;pointer-events:auto;background:#fff;border-radius:18px;padding:3px;box-shadow:0 2px 10px rgba(10,34,64,.32)');
      var st = statusSek(asal);
      if (st) {
        w.appendChild(el('span', 'padding:0 8px 0 10px;font:700 12.5px/1 Barlow,Arial,sans-serif;color:' + (st === 'hapus' ? '#7F1D1D' : '#8a5a14'),
          st === 'hapus' ? 'Dihapus dari website' : st === 'pindah' ? 'Dipindah ke halaman lain' : 'Disembunyikan'));
        var kb = el('button', 'height:28px;padding:0 12px;white-space:nowrap;border:0;border-radius:14px;background:' + DEEP + ';color:#fff;font:700 12.5px/1 Barlow,Arial,sans-serif;cursor:pointer',
          st === 'hapus' ? 'Kembalikan' : st === 'pindah' ? 'Kembalikan ke sini' : 'Tampilkan lagi');
        kb.type = 'button'; kb.title = 'Munculkan bagian ini lagi untuk pengunjung';
        kb.addEventListener('click', function () { aturSek(asal, ''); });
        w.appendChild(kb);
      } else {
        [['\u2191', -1, 'Pindahkan bagian ini ke atas'], ['\u2193', 1, 'Pindahkan bagian ini ke bawah']].forEach(function (x) {
          var b = el('button', 'width:30px;height:28px;border:0;border-radius:14px;background:' + DEEP + ';color:#fff;font:700 15px/1 Arial,sans-serif;cursor:pointer', x[0]);
          b.type = 'button'; b.title = x[2]; b.setAttribute('aria-label', x[2]);
          b.addEventListener('click', function () { geser(asal, x[1]); });
          w.appendChild(b);
        });
        var bs = el('button', 'height:28px;padding:0 10px;border:1px solid #CBD5E1;border-radius:14px;background:#fff;color:' + DEEP + ';font:700 12.5px/1 Barlow,Arial,sans-serif;cursor:pointer', 'Sembunyikan');
        bs.type = 'button'; bs.title = 'Sembunyikan bagian ini dari pengunjung (semua bahasa). Bisa ditampilkan lagi.';
        bs.addEventListener('click', function () { aturSek(asal, 'sembunyi'); });
        var bh = el('button', 'height:28px;padding:0 10px;border:1px solid #F1C4C4;border-radius:14px;background:#fff;color:#7F1D1D;font:700 12.5px/1 Barlow,Arial,sans-serif;cursor:pointer', 'Hapus');
        bh.type = 'button'; bh.title = 'Hapus bagian ini dari website (semua bahasa). Klik dua kali untuk memastikan.';
        bh.addEventListener('click', function () {
          if (bh.getAttribute('data-yakin') !== '1') {
            bh.setAttribute('data-yakin', '1'); bh.textContent = 'Yakin hapus?'; bh.style.background = '#7F1D1D'; bh.style.color = '#fff';
            setTimeout(function () { if (bh.isConnected) { bh.removeAttribute('data-yakin'); bh.textContent = 'Hapus'; bh.style.background = '#fff'; bh.style.color = '#7F1D1D'; } }, 3500);
            return;
          }
          aturSek(asal, 'hapus');
        });
        w.appendChild(bs); w.appendChild(bh);
      }
      lapisan.appendChild(w);
      chipGeser.push({ chip: w, sek: sek });
    });
  }

  /* ================================================================ TATA LETAK LAPISAN */
  // Tombol foto: foto besar selalu tampil; foto kecil (logo, ikon) hanya saat kotaknya disorot, supaya tidak menutupi
  function aturLetakFoto() {
    var all = S.load(), e = all[S.vkey(PAGE)] || {}, eo = all[PAGE] || {};
    chipFoto.forEach(function (c) {
      var r = S.kotakFoto(c.img);
      var tampak = r.width > 40 && r.height > 30;
      var kecil = r.width < 200 || r.height < 160;
      if (tampak && kecil) {
        var wadah = c.img.closest('[data-ed-item],[data-ed-panel]') || c.img.parentNode;
        tampak = (kotakAktif && kotakAktif.contains(c.img)) || (panelAktif && panelAktif.contains(c.img)) ||
          (wadah && (wadah === kotakAktif || wadah === panelAktif)) || c.chip.matches(':hover');
      }
      c.chip.style.display = tampak ? 'flex' : 'none';
      c.chip.style.left = (r.left + g.scrollX + (kecil ? 4 : 10)) + 'px';
      c.chip.style.top = (r.top + g.scrollY + (kecil ? 4 : 10)) + 'px';
      c.asli.style.display = ((e.im && e.im[c.idx]) || (eo.im && eo.im[c.idx])) ? '' : 'none';
    });
  }
  function aturLetak() {
    if (!aktif) return;
    aturLetakFoto();
    chipSek.forEach(function (c) {
      var r = c.sek.getBoundingClientRect();
      c.chip.style.display = r.height > 30 ? 'flex' : 'none';
      c.chip.style.left = (r.right + g.scrollX - 46) + 'px';
      c.chip.style.top = (r.top + g.scrollY + 10) + 'px';
    });
    chipGeser.forEach(function (c) {
      var r = c.sek.getBoundingClientRect();
      c.chip.style.display = r.height > 30 ? 'flex' : 'none';
      c.chip.style.left = Math.max(8, r.right + g.scrollX - 60 - (c.chip.offsetWidth || 70)) + 'px';
      c.chip.style.top = (r.top + g.scrollY + 12) + 'px';
    });
    aturLetakDaftar();
    aturLetakPanel();
  }

  /* ================================================================ CEGAH TAUTAN SAAT EDIT */
  function tahanKlik(ev) {
    if (!aktif) return;
    if (ev.target.closest('[data-pas-editor]')) return;
    if (ev.target.closest('a,button,input[type=submit]')) {
      ev.preventDefault();
      ev.stopPropagation();
    }
  }

  /* ================================================================ UNDUH HALAMAN */
  function unduh() {
    if (d.activeElement && d.activeElement.classList && d.activeElement.classList.contains('pas-ed-t')) d.activeElement.blur();
    var salin = d.documentElement.cloneNode(true);
    Array.prototype.forEach.call(salin.querySelectorAll('[data-pas-editor],[data-runtime]'), function (x) { x.remove(); });
    Array.prototype.forEach.call(salin.querySelectorAll('span.pas-ed-t'), function (sp) {
      sp.parentNode.replaceChild(d.createTextNode(sp.textContent), sp);
    });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-orig-pos]'), function (x) { x.removeAttribute('data-orig-pos'); });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-orig-bg]'), function (x) { x.removeAttribute('data-orig-bg'); });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-orig-fg]'), function (x) { x.removeAttribute('data-orig-fg'); });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-orig-zoom]'), function (x) { x.removeAttribute('data-orig-zoom'); });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-logo-asli],[data-ed-panel],[data-orig-bgimg],[data-orig-disp],[data-ed-mediasrc]'), function (x) {
      ['data-logo-asli', 'data-ed-panel', 'data-orig-bgimg', 'data-orig-disp', 'data-ed-mediasrc'].forEach(function (a) { x.removeAttribute(a); });
    });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-ed-item],[data-list-new],[data-list-tl]'), function (x) { x.removeAttribute('data-ed-item'); x.removeAttribute('data-list-new'); x.removeAttribute('data-list-tl'); x.classList.remove('pas-ed-on'); });
    Array.prototype.forEach.call(salin.querySelectorAll('[data-ed-top]'), function (x) {
      x.style.top = x.getAttribute('data-ed-top') || ''; x.removeAttribute('data-ed-top');
    });
    var bd = salin.querySelector('body');
    if (bd) { bd.style.paddingTop = ''; if (!bd.getAttribute('style')) bd.removeAttribute('style'); }
    salin.setAttribute('data-pas-export', String(Date.now()));
    salin.classList.remove('tl-js'); if (!salin.getAttribute('class')) salin.removeAttribute('class');
    Array.prototype.forEach.call(salin.querySelectorAll('.tl-item'), function (x) { x.classList.remove('in'); x.hidden = false; });
    salin.removeAttribute('data-pas-edit');
    if (g.PASPopup && g.PASPopup.tanam) g.PASPopup.tanam(salin);
    var B = g.parent !== g && g.parent.__PASBUNDLE;
    if (B) B.restore(salin, PAGE);
    var html = '<!doctype html>\n' + salin.outerHTML;

    var nama = PAGE.split('/').pop() + '.html';
    var folder = PAGE.indexOf('en/') === 0 ? '' : PAGE.split('/')[0] + '/';
    var lanjut = 'Unggah ke GitHub di folder ' + (folder || 'utama (root)') +
                 ', menggantikan berkas lama. Setelah itu pengunjung ikut melihat perubahannya.';
    if (B) {
      B.save(nama, html).then(function (ok) {
        if (ok) pesan('Berkas ' + nama + ' disimpan. ' + lanjut);
      }, function (err) {
        pesan(err && err.code === 'declined' ? 'Penyimpanan dibatalkan.' : 'Unduhan tidak tersedia di tampilan ini.', true);
      });
      return;
    }
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    var a = d.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nama;
    d.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    pesan('Berkas ' + nama + ' diunduh. ' + lanjut);
  }

  function kembalikanAsli() {
    var slug = PAGE.split('/')[1], semua = cakupan === 'semua';
    if (tAsli.getAttribute('data-yakin') !== '1') {
      tAsli.setAttribute('data-yakin', '1'); tAsli.textContent = 'Klik lagi untuk yakin';
      pesan(semua
        ? 'Halaman ini akan dikembalikan ke asli di SEMUA bahasa (ID, EN, 中文): teks, foto, warna, urutan, dan kotak tambahan. Klik sekali lagi untuk melanjutkan.'
        : 'Teks halaman ' + NAMA_BHS[LANG] + ' ini saja yang dikembalikan ke asli. Bahasa lain, foto, dan susunan tidak berubah. Klik sekali lagi untuk melanjutkan.', true);
      setTimeout(function () { tAsli.removeAttribute('data-yakin'); tAsli.textContent = 'Kembalikan ke asli'; }, 5000);
      return;
    }
    var all = S.load();
    if (semua) {
      catat('Kembalikan halaman ke asli', slug + ' (semua bahasa)');
      ['id', 'en', 'zh'].forEach(function (l) { delete all[l + '/' + slug]; });
      delete all[S.vkey(PAGE)];
    } else {
      catat('Kembalikan halaman ke asli', PAGE + ' (bahasa ini saja)');
      var lamaTeks = (all[PAGE] && all[PAGE].t) || {};
      delete all[PAGE];
      // kunci teks asli bahasa ini supaya penyelarasan dari bahasa lain tidak mengisinya lagi
      var kunci = {};
      ['id', 'en', 'zh'].forEach(function (l) {
        var e = l !== LANG && all[l + '/' + slug];
        if (!e || !e.t) return;
        Object.keys(e.t).forEach(function (idx) {
          var r = e.t[idx];
          if (r && !r.src && r.c !== 'ini' && !r.auto) kunci[idx] = true;
        });
      });
      var n = 0;
      Object.keys(kunci).forEach(function (idx) {
        var node = null;
        S.idx.t.forEach(function (i, nd) { if (String(i) === String(idx)) node = nd; });
        var asli = lamaTeks[idx] ? lamaTeks[idx].o : (node ? node.nodeValue.replace(/\s+/g, ' ').trim() : null);
        if (asli == null) return;
        all[PAGE] = all[PAGE] || {}; all[PAGE].t = all[PAGE].t || {};
        all[PAGE].t[idx] = { o: asli, v: asli, c: 'ini' };
        n++;
      });
    }
    try { S.save(all); } catch (err) { /* abaikan */ }
    location.reload();
  }

  /* ================================================================ LOGO (satu untuk seluruh situs) */
  var pilihLogo = el('input');
  pilihLogo.type = 'file'; pilihLogo.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'; pilihLogo.style.display = 'none';
  pilihLogo.setAttribute('data-pas-editor', '');
  function adaLogoBaru() { var st = S.load()[S.KUNCI_SITUS]; return !!(st && st.logo); }
  function gambarTombolLogo() { tLogoAsli.style.display = adaLogoBaru() ? '' : 'none'; }
  tLogo.addEventListener('click', function () { pilihLogo.click(); });
  pilihLogo.addEventListener('change', function () {
    var f = pilihLogo.files && pilihLogo.files[0];
    pilihLogo.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) { pesan('Pilih berkas gambar (PNG, JPG, WEBP, atau SVG).', true); return; }
    berkasKeData(f, function (err, data) {
      if (err) { pesan('Berkas itu tidak bisa dibaca sebagai gambar.', true); return; }
      var all = S.load();
      all[S.KUNCI_SITUS] = all[S.KUNCI_SITUS] || {};
      all[S.KUNCI_SITUS].logo = data;
      if (!simpan(all)) return;
      S.terapkanLogo(all);
      catat('Ganti logo', 'semua halaman');
      gambarTombolLogo();
      pesan('Logo diganti di semua halaman dan semua bahasa (atas dan bawah). Klik "Logo asli" untuk membatalkan.');
      setTimeout(aturLetak, 150);
    }, 600);
  });
  tLogoAsli.addEventListener('click', function () {
    if (tLogoAsli.getAttribute('data-yakin') !== '1') {
      tLogoAsli.setAttribute('data-yakin', '1'); tLogoAsli.textContent = 'Yakin?';
      setTimeout(function () { tLogoAsli.removeAttribute('data-yakin'); tLogoAsli.textContent = 'Logo asli'; }, 3500);
      return;
    }
    tLogoAsli.removeAttribute('data-yakin'); tLogoAsli.textContent = 'Logo asli';
    var all = S.load();
    if (all[S.KUNCI_SITUS]) delete all[S.KUNCI_SITUS].logo;
    if (all[S.KUNCI_SITUS] && !Object.keys(all[S.KUNCI_SITUS]).length) delete all[S.KUNCI_SITUS];
    simpan(all); S.terapkanLogo(all); gambarTombolLogo();
    catat('Logo dikembalikan ke asli', 'semua halaman');
    pesan('Logo dikembalikan ke logo asli di semua halaman.');
  });
  // Mode Edit: klik logo di mana pun untuk menggantinya
  d.addEventListener('click', function (ev) {
    if (!aktif) return;
    var lg = ev.target.closest && ev.target.closest('img[data-situs-logo]');
    if (!lg || lg.closest('[data-pas-editor]')) return;
    ev.preventDefault(); ev.stopPropagation();
    pilihLogo.click();
  }, true);

  tPopup.addEventListener('click', function () {
    if (!g.PASPopup || !g.PASPopup.bukaPengaturan) { pesan('Berkas site-popup.js belum terpasang di halaman ini.', true); return; }
    g.PASPopup.bukaPengaturan({ setelahSimpan: function (a) {
      catat('Atur pop-up peringatan', a ? (a.aktif ? 'tampil' : 'disembunyikan') : 'kembali ke bawaan');
      pesan(!a ? 'Pop-up dikembalikan ke pengaturan bawaan.'
        : (a.aktif ? 'Pop-up disimpan dan berlaku di semua bahasa. Tidak muncul selama Mode Edit; tutup Mode Edit untuk melihatnya.'
                   : 'Pop-up disembunyikan dari pengunjung.'));
    } });
  });
  tUnduh.addEventListener('click', unduh);
  tAsli.addEventListener('click', kembalikanAsli);

  /* ================================================================ HIDUP / MATI */
  var jam = null;

  function elemenMenempel() {
    return Array.prototype.filter.call(d.body.children, function (x) {
      return !x.hasAttribute('data-pas-editor') && g.getComputedStyle(x).position === 'sticky';
    });
  }
  var menempel = [];

  function selaraskan(saat) {
    var T = g.PASTerjemah;
    if (!T || !T.sinkron) return;
    var n = T.perluSinkron(S.load()).length;
    if (!n) return;
    if (saat === 'buka') pesan('Menyamakan ' + n + ' teks lama ke bahasa lain…');
    T.sinkron().then(function (r) { if (r.jumlah && aktif) pesan(r.jumlah + ' teks di bahasa lain disamakan.'); });
  }
  function nyalakan() {
    aktif = true;
    d.documentElement.setAttribute('data-pas-edit', '1');
    setTimeout(function () { selaraskan('buka'); }, 300);
    // Mode Google & browser ini belum punya draf: mulai dari versi yang sudah diterbitkan
    try {
      if (!S.load().__ts) { var pub = JSON.parse(g.localStorage.getItem('pas_pub_cache')); if (pub && pub.data) S.save(pub.data); }
    } catch (e) { /* abaikan */ }
    d.head.appendChild(gaya);
    d.body.appendChild(lapisan);
    d.body.appendChild(bilah);
    d.body.appendChild(palet);
    d.body.appendChild(panelPos);
    d.body.appendChild(seret);
    d.body.appendChild(pilihBerkas);
    d.body.appendChild(pilihLogo);
    d.body.appendChild(pilihLatar);
    d.body.appendChild(pilihFotoKotak);
    gambarTombolLogo();
    bilah.style.display = 'flex';
    d.body.style.paddingTop = bilah.offsetHeight + 'px';
    menempel = elemenMenempel();
    menempel.forEach(function (m) {
      m.setAttribute('data-ed-top', m.style.top || '');
      m.style.top = bilah.offsetHeight + 'px';
    });
    bungkusTeks();
    buatChipFoto();
    buatChipSek();
    buatChipGeser();
    buatChipDaftar();
    buatChipPanel();
    d.addEventListener('pointerover', sorot);
    aturLetak();
    jam = setInterval(aturLetak, 900);
    g.addEventListener('resize', aturLetak);
    d.addEventListener('click', tahanKlik, true);
    labelFab();
    pesan('Mode edit aktif.');
  }

  function matikan() {
    setTimeout(function () { selaraskan('tutup'); }, 50);
    aktif = false;
    d.documentElement.removeAttribute('data-pas-edit');
    lepasTeks();
    tutupPalet(); tutupPosisi();
    clearInterval(jam);
    g.removeEventListener('resize', aturLetak);
    d.removeEventListener('click', tahanKlik, true);
    chipFoto.forEach(function (c) { c.chip.remove(); }); chipFoto = [];
    chipSek.forEach(function (c) { c.chip.remove(); }); chipSek = [];
    chipGeser.forEach(function (c) { c.chip.remove(); }); chipGeser = [];
    hapusChipDaftar(); hapusChipPanel(); d.removeEventListener('pointerover', sorot);
    if (jumlahUbah) { catat('Edit halaman', PAGE + ' · ' + jumlahUbah + ' perubahan'); jumlahUbah = 0; }
    [lapisan, bilah, palet, panelPos, seret, gaya].forEach(function (x) { if (x.parentNode) x.parentNode.removeChild(x); });
    d.body.style.paddingTop = '';
    menempel.forEach(function (m) { m.style.top = m.getAttribute('data-ed-top') || ''; m.removeAttribute('data-ed-top'); });
    menempel = [];
    labelFab();
    pesan('Mode edit ditutup. Perubahan tetap tersimpan di browser ini.');
  }

  fab.addEventListener('click', function () { if (aktif) matikan(); else nyalakan(); });

  function mulai() {
    if (!loggedIn()) return;
    labelFab();
    d.body.appendChild(fab);
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', mulai); else mulai();
})(window, document);
