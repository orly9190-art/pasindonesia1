/*
 * PT Prima Armada Samudra - PINDAH BAGIAN & BAGIAN BARU (khusus Super Admin, di Mode Edit)
 *
 * Saat Mode Edit menyala (html[data-pas-edit]) dan yang login Super Admin:
 *   - setiap bagian mendapat tombol "Pindah ke…" (ke halaman/tab lain, di posisi mana pun)
 *     dan "+ Bagian baru" (sisipkan bagian buatan sendiri di bawahnya);
 *   - bagian tambahan (hasil pindah atau buatan sendiri) bisa diedit tulisannya langsung,
 *     ganti foto (klik foto), geser ↑ ↓, ganti latar, tambah/kurangi baris tabel atau kotak,
 *     dipindah lagi, atau dihapus / dikembalikan ke tempat asal.
 * Data disimpan di PASSite (kunci 'v/_situs' → blok) dan ditampilkan oleh site-edit.js (terapkanBlok),
 * jadi pengunjung melihatnya di semua bahasa, dan ikut tertanam saat "Unduh website".
 */
(function (g, d) {
  'use strict';
  var S = g.PASSite;
  if (!S || !S.terapkanBlok) return;
  var tag = d.querySelector('script[data-page]');
  var PAGE = tag && tag.getAttribute('data-page');
  if (!PAGE) return;
  var LANG = PAGE.split('/')[0], SLUG = PAGE.split('/')[1];
  var BHS = ['en', 'id', 'zh'], NAMA_BHS = { en: 'EN', id: 'ID', zh: '中文' };
  var SAND = '#C9872F', DEEP = '#0A2240';

  function boleh() {
    try { return !!(g.PASApi && g.PASApi.boleh('user.kelola')); } catch (e) { return false; }
  }
  function el(t, css, teks) {
    var x = d.createElement(t);
    if (css) x.style.cssText = css;
    if (teks != null) x.textContent = teks;
    x.setAttribute('data-pas-editor', ''); x.setAttribute('data-noedit', '');
    return x;
  }
  function tombol(teks, css, fn, judul) {
    var b = el('button', 'border:0;border-radius:14px;height:28px;padding:0 11px;white-space:nowrap;cursor:pointer;font:700 12.5px/1 Barlow,Arial,sans-serif;' + (css || ''), teks);
    b.type = 'button'; if (judul) b.title = judul;
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); fn(b); });
    return b;
  }
  var toastEl;
  function pesan(t, penting) {
    if (!toastEl) {
      toastEl = el('div', 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);z-index:2147483001;max-width:min(560px,92vw);' +
        'padding:12px 16px;border-radius:4px;font:600 14px/1.5 Barlow,Arial,sans-serif;color:#fff;box-shadow:0 8px 28px rgba(10,34,64,.35);transition:opacity .25s');
      d.body.appendChild(toastEl);
    }
    toastEl.textContent = t; toastEl.style.background = penting ? '#7F1D1D' : '#13508C'; toastEl.style.opacity = '1';
    clearTimeout(toastEl._t); toastEl._t = setTimeout(function () { toastEl.style.opacity = '0'; }, penting ? 7000 : 3200);
  }

  /* ------------------------------------------------------------ data */
  function situs(all) { return all[S.KUNCI_SITUS] || (all[S.KUNCI_SITUS] = {}); }
  function blokSemua(all) { var s = situs(all); return s.blok || (s.blok = []); }
  function cariBlok(all, id) { return blokSemua(all).filter(function (b) { return b.id === id; })[0]; }
  function simpan(all) {
    try { S.save(all); return true; }
    catch (e) { pesan('Ruang penyimpanan browser penuh. Kurangi foto besar di bagian tambahan, atau unduh website lalu kosongkan perubahan.', true); return false; }
  }
  function terapkan() {
    var all = S.load();
    S.terapkanBlok(all, PAGE);
    if (S.terapkanSembunyi) S.terapkanSembunyi(all[S.vkey(PAGE)] || {});
    if (aktif) pasangEdit();
  }
  function namaHal(slug) {
    var m = (S.MENU || []).filter(function (x) { return x.slug === slug; })[0];
    return m ? (m[LANG] || m.id) : slug;
  }
  function judulBagianHal(slug) {
    var M = g.PAS_MANIFEST || {}, p = M[LANG + '/' + slug] || M['en/' + slug];
    if (!p) return [];
    return p.groups.filter(function (x) { return x.kind === 'section'; }).map(function (x) { return x.label; });
  }

  /* ------------------------------------------------------------ bersihkan HTML bagian */
  function rapikanGambar(root) {
    Array.prototype.forEach.call(root.querySelectorAll('img'), function (im) {
      var b = im.getAttribute('data-bundle-img');
      if (b) { im.setAttribute('src', b); im.removeAttribute('data-bundle-img'); }
      var s = im.getAttribute('src') || '';
      if (!/^data:/.test(s)) im.setAttribute('src', s.replace(/^(\.\.\/)+/, ''));
      im.removeAttribute('data-orig-src');
    });
  }
  function bersih(sec) {
    var c = sec.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('[data-pas-editor],script'), function (x) { x.parentNode.removeChild(x); });
    Array.prototype.forEach.call(c.querySelectorAll('span.pas-ed-t'), function (sp) {
      while (sp.firstChild) sp.parentNode.insertBefore(sp.firstChild, sp);
      sp.parentNode.removeChild(sp);
    });
    [c].concat(Array.prototype.slice.call(c.querySelectorAll('*'))).forEach(function (x) {
      Array.prototype.slice.call(x.attributes).forEach(function (a) {
        if (/^(contenteditable|spellcheck|data-ed-|data-orig-|data-pas-|data-noedit|data-list-tl|data-year-ed)/.test(a.name)) x.removeAttribute(a.name);
      });
      if (x.classList) { x.classList.remove('pas-ed-on'); x.classList.remove('pas-blok-ed'); if (!x.className) x.removeAttribute('class'); }
    });
    c.removeAttribute('data-opsi'); c.removeAttribute('data-opsi-disp');
    c.style.removeProperty('display');
    c.style.removeProperty('--pas-disp');
    if (!c.getAttribute('style')) c.removeAttribute('style');
    rapikanGambar(c);
    return c.outerHTML;
  }
  function ambilHalaman(lang) {
    return function (slug) {
      try { var P = g.parent; if (P && P !== g && P.__PASBUNDLE) return Promise.resolve(P.__PASBUNDLE.page(lang + '/' + slug)); } catch (e) { /* lanjut */ }
      var url = (LANG === 'en' ? '' : '../') + (lang === 'en' ? '' : lang + '/') + slug + '.html';
      if (!g.fetch) return Promise.resolve(null);
      return g.fetch(url).then(function (r) { return r.ok ? r.text() : null; }).catch(function () { return null; });
    };
  }
  function bagianDariHTML(html, asal) {
    if (!html) return null;
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var L = S.movable(doc), sec = L[asal];
    if (!sec) return null;
    Array.prototype.forEach.call(sec.querySelectorAll('script'), function (x) { x.parentNode.removeChild(x); });
    return bersih(sec);
  }

  /* ------------------------------------------------------------ cetakan bagian baru */
  var T = {
    kicker: { en: 'New section', id: 'Bagian baru', zh: '新栏目' },
    judul: { en: 'Section title', id: 'Judul bagian', zh: '栏目标题' },
    teks: { en: 'Write the text for this section here. Click any text in Edit Mode to change it.', id: 'Tulis isi bagian ini di sini. Klik tulisan mana pun di Mode Edit untuk mengubahnya.', zh: '在此填写本栏目的内容。在编辑模式中点击任意文字即可修改。' },
    kartu: { en: 'Card title', id: 'Judul kotak', zh: '卡片标题' },
    kartuIsi: { en: 'Short description for this card.', id: 'Keterangan singkat untuk kotak ini.', zh: '此卡片的简短说明。' },
    kol: { en: ['Item', 'Detail', 'Note'], id: ['Item', 'Keterangan', 'Catatan'], zh: ['项目', '详情', '备注'] },
    isi: { en: 'Text', id: 'Isi', zh: '内容' }
  };
  var ST = {
    wrap: 'max-width: 1200px; margin: 0 auto; padding: 76px 24px',
    kicker: 'margin: 0 0 12px; font-weight: 600; letter-spacing: 3px; text-transform: uppercase; font-size: 12.5px; color: #C9872F',
    h2: 'margin: 0 0 20px; font-weight: 700; font-size: 34px; line-height: 1.22; color: #0A2240',
    p: 'margin: 0 0 16px; color: #56697E; font-size: 16.5px; line-height: 1.8; max-width: 940px',
    kartu: 'background: #FFFFFF; border: 1px solid #DEE6EE; border-top: 3px solid #C9872F; border-radius: 3px; padding: 28px; box-sizing: border-box',
    th: 'text-align: left; padding: 13px 16px; background: #0A2240; color: #FFFFFF; font-size: 14px; font-weight: 700',
    td: 'padding: 13px 16px; border-bottom: 1px solid #DEE6EE; color: #33475B; font-size: 15px'
  };
  function cetak(jenis, L) {
    var kepala = '<p style="' + ST.kicker + '">' + T.kicker[L] + '</p><h2 style="' + ST.h2 + '">' + T.judul[L] + '</h2>';
    var isi;
    if (jenis === 'teks') isi = kepala + '<p style="' + ST.p + '">' + T.teks[L] + '</p>';
    else if (jenis === 'gambar') isi = '<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr)); gap: 44px; align-items: center"><div>' + kepala +
      '<p style="' + ST.p + '">' + T.teks[L] + '</p></div><img src="assets/img/armada-dermaga.jpg" alt="" style="width: 100%; height: auto; display: block; border-radius: 4px; box-shadow: 0 8px 26px rgba(10,34,64,0.12)"></div>';
    else if (jenis === 'kartu') {
      var k = '';
      for (var i = 0; i < 3; i++) k += '<div style="' + ST.kartu + '"><h3 style="margin: 0 0 10px; font-weight: 700; font-size: 19px; color: #0A2240">' + T.kartu[L] + '</h3><p style="margin: 0; color: #56697E; font-size: 15.5px; line-height: 1.7">' + T.kartuIsi[L] + '</p></div>';
      isi = kepala + '<p style="' + ST.p + '; margin-bottom: 30px">' + T.teks[L] + '</p><div data-list="" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px">' + k + '</div>';
    } else {
      var kol = T.kol[L], th = kol.map(function (x) { return '<th style="' + ST.th + '">' + x + '</th>'; }).join('');
      var tr = ''; for (var r = 0; r < 3; r++) tr += '<tr>' + kol.map(function () { return '<td style="' + ST.td + '">' + T.isi[L] + '</td>'; }).join('') + '</tr>';
      isi = kepala + '<div style="overflow-x: auto"><table style="width: 100%; border-collapse: collapse; background: #FFFFFF"><thead><tr>' + th + '</tr></thead><tbody>' + tr + '</tbody></table></div>';
    }
    return '<section style="padding: 0; background: #FFFFFF"><div style="' + ST.wrap + '">' + isi + '</div></section>';
  }

  /* ------------------------------------------------------------ jendela pilihan */
  function jendela(judul, isiFn) {
    var latar = el('div', 'position:fixed;inset:0;z-index:2147483002;background:rgba(10,34,64,.55);display:flex;align-items:center;justify-content:center;padding:16px');
    var kotak = el('div', 'background:#fff;border-radius:6px;max-width:560px;width:100%;max-height:88vh;overflow:auto;padding:24px;box-shadow:0 18px 50px rgba(0,0,0,.35);font:500 14.5px/1.5 Barlow,Arial,sans-serif;color:' + DEEP);
    kotak.appendChild(el('div', 'font-weight:700;font-size:19px;margin:0 0 14px', judul));
    function tutup() { latar.parentNode && latar.parentNode.removeChild(latar); }
    latar.addEventListener('click', function (e) { if (e.target === latar) tutup(); });
    isiFn(kotak, tutup);
    latar.appendChild(kotak); d.body.appendChild(latar);
    return tutup;
  }
  function pilihan(label, opsi, nilai) {
    var w = el('label', 'display:block;margin:0 0 14px;font-weight:700;font-size:13.5px', label);
    var s = el('select', 'display:block;width:100%;margin-top:6px;padding:9px 10px;border:1px solid #CBD5E1;border-radius:4px;font:500 14.5px Barlow,Arial,sans-serif;color:' + DEEP);
    opsi.forEach(function (o) { var x = d.createElement('option'); x.value = o[0]; x.textContent = o[1]; if (String(o[0]) === String(nilai)) x.selected = true; s.appendChild(x); });
    w.appendChild(s); return { wadah: w, sel: s };
  }
  function opsiPosisi(slug) {
    return [[-1, 'Paling atas halaman']].concat(judulBagianHal(slug).map(function (t, i) { return [i, 'Di bawah: ' + (i + 1) + '. ' + t]; }));
  }
  function bukaTujuan(slug) {
    try { var P = g.parent; if (P && P !== g && P.__PASBUNDLE) { P.postMessage({ pasBuka: LANG + '/' + slug }, '*'); return; } } catch (e) { /* lanjut */ }
    g.location.href = slug + '.html';
  }

  function dialogPindah(info) {
    // info: { jenis:'bawaan', asal } atau { jenis:'blok', id }
    jendela('Pindahkan bagian ke halaman lain', function (k, tutup) {
      k.appendChild(el('p', 'margin:0 0 16px;color:#56697E;font-size:13.5px', 'Bagian ini akan tampil di halaman tujuan untuk ID, EN, dan 中文. ' +
        (info.jenis === 'bawaan' ? 'Di halaman ini bagian disembunyikan (bisa dikembalikan dengan "Kembalikan ke sini").' : '')));
      var hal = pilihan('Halaman tujuan', (S.MENU || []).map(function (m) { return [m.slug, m[LANG] || m.id]; }), SLUG);
      var pos = pilihan('Posisi di halaman tujuan', opsiPosisi(SLUG), -1);
      hal.sel.addEventListener('change', function () {
        pos.sel.innerHTML = '';
        opsiPosisi(hal.sel.value).forEach(function (o) { var x = d.createElement('option'); x.value = o[0]; x.textContent = o[1]; pos.sel.appendChild(x); });
      });
      k.appendChild(hal.wadah); k.appendChild(pos.wadah);
      var baris = el('div', 'display:flex;gap:10px;justify-content:flex-end;margin-top:8px');
      baris.appendChild(tombol('Batal', 'background:#fff;color:' + DEEP + ';box-shadow:inset 0 0 0 1px #CBD5E1;height:38px;padding:0 16px', tutup));
      baris.appendChild(tombol('Pindahkan', 'background:' + SAND + ';color:#fff;height:38px;padding:0 18px', function (b) {
        var tujuan = hal.sel.value, setelah = +pos.sel.value;
        b.disabled = true; b.textContent = 'Memindahkan…';
        jalankanPindah(info, tujuan, setelah).then(function (ok) {
          tutup();
          if (!ok) return;
          if (tujuan !== SLUG) {
            pesan('Bagian dipindah ke halaman ' + namaHal(tujuan) + '. Membuka halaman tujuan…');
            setTimeout(function () { bukaTujuan(tujuan); }, 900);
          } else pesan('Posisi bagian diubah.');
        });
      }));
      k.appendChild(baris);
    });
  }
  function jalankanPindah(info, tujuan, setelah) {
    var all = S.load();
    if (info.jenis === 'blok') {
      var list = blokSemua(all), b = cariBlok(all, info.id);
      if (!b) return Promise.resolve(false);
      list.splice(list.indexOf(b), 1);
      b.hal = tujuan; b.setelah = setelah; list.push(b);
      if (!simpan(all)) return Promise.resolve(false);
      terapkan(); return Promise.resolve(true);
    }
    var asal = info.asal, sec = S.idx.geser[asal];
    var html = {}, gagal = [];
    html[LANG] = bersih(sec);
    var lain = BHS.filter(function (x) { return x !== LANG; });
    return Promise.all(lain.map(function (l) {
      return ambilHalaman(l)(SLUG).then(function (h) { var x = bagianDariHTML(h, asal); if (x) html[l] = x; else gagal.push(l); });
    })).then(function () {
      gagal.forEach(function (l) { html[l] = html[LANG]; });
      var all2 = S.load();
      blokSemua(all2).push({ id: 'b' + Date.now().toString(36), hal: tujuan, setelah: setelah, html: html, asal: { hal: SLUG, i: asal }, dibuat: Date.now() });
      var v = all2[S.vkey(PAGE)] || (all2[S.vkey(PAGE)] = {});
      v.hid = v.hid || {}; v.hid[asal] = 'pindah';
      if (!simpan(all2)) return false;
      terapkan();
      if (gagal.length) pesan('Catatan: isi ' + gagal.map(function (l) { return NAMA_BHS[l]; }).join(' & ') + ' memakai tulisan ' + NAMA_BHS[LANG] +
        ' karena halaman bahasa itu tidak bisa dibaca dari sini. Ubah manual di halaman bahasa tersebut.', true);
      return true;
    });
  }

  function dialogBaru(info) {
    // info: { setelah } untuk bagian bawaan, atau { blokId } untuk di bawah bagian tambahan
    jendela('Tambah bagian baru', function (k, tutup) {
      k.appendChild(el('p', 'margin:0 0 14px;color:#56697E;font-size:13.5px', 'Pilih bentuk bagian. Bagian baru muncul tepat di bawah bagian ini (ID, EN, dan 中文), lalu tulisannya bisa langsung diklik dan diubah.'));
      [['teks', 'Judul + paragraf', 'Untuk penjelasan singkat.'],
       ['gambar', 'Judul + paragraf + foto', 'Teks di kiri, foto di kanan. Klik foto untuk menggantinya.'],
       ['kartu', 'Judul + 3 kotak', 'Mis. keunggulan atau poin layanan. Jumlah kotak bisa ditambah/dikurangi.'],
       ['tabel', 'Judul + tabel', 'Mis. data tonase/ukuran. Jumlah baris bisa ditambah/dikurangi.']].forEach(function (o) {
        var b = el('button', 'display:block;width:100%;text-align:left;margin:0 0 10px;padding:13px 15px;border:1px solid #DEE6EE;border-left:4px solid ' + SAND + ';border-radius:4px;background:#fff;cursor:pointer;color:' + DEEP);
        b.type = 'button';
        b.appendChild(el('div', 'font:700 15px Barlow,Arial,sans-serif', o[1]));
        b.appendChild(el('div', 'font:500 13px Barlow,Arial,sans-serif;color:#56697E;margin-top:3px', o[2]));
        b.addEventListener('click', function () {
          var all = S.load(), list = blokSemua(all), html = {};
          BHS.forEach(function (l) { html[l] = cetak(o[0], l); });
          var baru = { id: 'b' + Date.now().toString(36), hal: SLUG, setelah: -1, html: html, asal: null, dibuat: Date.now() };
          if (info.blokId) {
            var ref = cariBlok(all, info.blokId);
            baru.setelah = ref ? ref.setelah : -1;
            list.splice(ref ? list.indexOf(ref) + 1 : list.length, 0, baru);
          } else { baru.setelah = info.setelah; insertSetelahSama(list, baru); }
          if (simpan(all)) { tutup(); terapkan(); pesan('Bagian baru ditambahkan. Klik tulisannya untuk mengubah.'); }
        });
        k.appendChild(b);
      });
      k.appendChild(tombol('Batal', 'background:#fff;color:' + DEEP + ';box-shadow:inset 0 0 0 1px #CBD5E1;height:36px;padding:0 16px', tutup));
    });
  }
  // bagian baru langsung di bawah bagian bawaan = sebelum bagian tambahan lain yang berjangkar sama
  function insertSetelahSama(list, baru) {
    var i = -1;
    list.forEach(function (b, k) { if (i < 0 && b.hal === baru.hal && b.setelah === baru.setelah) i = k; });
    if (i < 0) list.push(baru); else list.splice(i, 0, baru);
  }

  /* ------------------------------------------------------------ ubah semua bahasa sekaligus */
  function ubahSemua(id, fn) {
    var all = S.load(), b = cariBlok(all, id);
    if (!b) return;
    BHS.forEach(function (l) {
      var h = b.html[l]; if (!h) return;
      var t = d.createElement('template'); t.innerHTML = h.trim();
      var sec = t.content.firstElementChild; if (!sec) return;
      fn(sec, l); b.html[l] = sec.outerHTML;
    });
    if (simpan(all)) terapkan();
  }
  function simpanTeksBlok(sec) {
    var id = sec.getAttribute('data-pas-blok'), all = S.load(), b = cariBlok(all, id);
    if (!b) return;
    b.html[LANG] = bersih(sec);
    simpan(all);
  }
  function geserBlok(id, arah) {
    var sec = d.querySelector('section[data-pas-blok="' + id + '"]');
    if (!sec) return;
    var sib = arah < 0 ? sec.previousElementSibling : sec.nextElementSibling;
    while (sib && sib.tagName !== 'SECTION') sib = arah < 0 ? sib.previousElementSibling : sib.nextElementSibling;
    if (!sib) { pesan(arah < 0 ? 'Sudah paling atas.' : 'Sudah paling bawah.'); return; }
    if (arah < 0) sib.parentNode.insertBefore(sec, sib); else sib.parentNode.insertBefore(sec, sib.nextSibling);
    // hitung ulang jangkar & urutan bagian tambahan di halaman ini sesuai susunan baru
    var all = S.load(), list = blokSemua(all), statis = S.idx.geser, jangkar = -1, urut = [];
    Array.prototype.forEach.call(sec.parentNode.children, function (x) {
      if (x.tagName !== 'SECTION') return;
      var si = statis.indexOf(x);
      if (si >= 0) { jangkar = si; return; }
      var bid = x.getAttribute('data-pas-blok');
      var b = bid && cariBlok(all, bid);
      if (b) { b.setelah = jangkar; urut.push(b); }
    });
    var lain = list.filter(function (b) { return b.hal !== SLUG; });
    situs(all).blok = lain.concat(urut);
    if (simpan(all)) terapkan();
  }
  function hapusBlok(id) {
    var all = S.load(), b = cariBlok(all, id);
    if (!b) return;
    var list = blokSemua(all); list.splice(list.indexOf(b), 1);
    var kembali = '';
    if (b.asal) {
      var v = all['v/' + b.asal.hal];
      if (v && v.hid && v.hid[b.asal.i] === 'pindah') { delete v.hid[b.asal.i]; if (!Object.keys(v.hid).length) delete v.hid; }
      kembali = b.asal.hal;
    }
    if (simpan(all)) {
      terapkan();
      pesan(kembali ? 'Bagian dikembalikan ke halaman ' + namaHal(kembali) + '.' : 'Bagian tambahan dihapus.');
    }
  }
  function gantiFotoBlok(sec, img) {
    var inp = d.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.addEventListener('change', function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var r = new FileReader();
      r.onload = function () {
        var im = new Image();
        im.onload = function () {
          var maks = 1600, sk = Math.min(1, maks / Math.max(im.width, im.height));
          var c = d.createElement('canvas'); c.width = Math.round(im.width * sk); c.height = Math.round(im.height * sk);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          var data = c.toDataURL('image/jpeg', 0.82);
          var n = Array.prototype.indexOf.call(sec.querySelectorAll('img'), img);
          ubahSemua(sec.getAttribute('data-pas-blok'), function (s2) { var x = s2.querySelectorAll('img')[n]; if (x) x.setAttribute('src', data); });
          pesan('Foto diganti (semua bahasa).');
        };
        im.src = r.result;
      };
      r.readAsDataURL(f);
    });
    inp.click();
  }

  /* ------------------------------------------------------------ tampilan Mode Edit */
  var aktif = false, lapisan = null, chips = [], gaya = null, timer = null;
  function pasangGaya() {
    if (gaya) return;
    gaya = el('style');
    gaya.textContent = 'section[data-pas-blok]{outline:2px dashed #2E9BD6;outline-offset:-2px;position:relative}' +
      '.pas-blok-ed{cursor:text;border-radius:2px}.pas-blok-ed:hover{outline:1px dashed ' + SAND + ';outline-offset:2px}.pas-blok-ed:focus{outline:2px solid ' + SAND + ';outline-offset:3px}' +
      'section[data-pas-blok] img{cursor:pointer}';
    d.head.appendChild(gaya);
  }
  function chip(sec, isi) {
    var w = el('div', 'position:absolute;display:flex;flex-wrap:wrap;gap:4px;align-items:center;max-width:calc(100vw - 40px);background:#fff;border-radius:18px;padding:3px;box-shadow:0 2px 10px rgba(10,34,64,.32);z-index:2147480500');
    isi.forEach(function (x) { w.appendChild(x); });
    lapisan.appendChild(w); chips.push({ w: w, sec: sec });
  }
  var B_NAVY = 'background:' + DEEP + ';color:#fff;', B_PUTIH = 'background:#fff;color:' + DEEP + ';box-shadow:inset 0 0 0 1px #CBD5E1;';
  function pasangEdit() {
    lepasEdit(true);
    pasangGaya();
    lapisan = el('div', 'position:absolute;left:0;top:0;width:0;height:0');
    d.body.appendChild(lapisan);
    // bagian bawaan
    (S.idx.geser || []).forEach(function (sec, asal) {
      if (sec.hasAttribute('data-pas-sembunyi')) return;
      chip(sec, [
        tombol('Pindah ke…', B_NAVY, function () { dialogPindah({ jenis: 'bawaan', asal: asal }); }, 'Pindahkan bagian ini ke halaman (tab) lain'),
        tombol('+ Bagian baru', 'background:#1B7A43;color:#fff;', function () { dialogBaru({ setelah: asal }); }, 'Sisipkan bagian buatan sendiri di bawah bagian ini')
      ]);
    });
    // bagian tambahan
    Array.prototype.forEach.call(d.querySelectorAll('section[data-pas-blok]'), function (sec) {
      var id = sec.getAttribute('data-pas-blok'), b = cariBlok(S.load(), id) || {};
      var isi = [el('span', 'padding:0 6px 0 9px;font:700 12px/1 Barlow,Arial,sans-serif;color:#13508C', b.asal ? 'Dipindah dari ' + namaHal(b.asal.hal) : 'Bagian tambahan')];
      isi.push(tombol('↑', B_NAVY + 'padding:0 10px', function () { geserBlok(id, -1); }, 'Geser ke atas'));
      isi.push(tombol('↓', B_NAVY + 'padding:0 10px', function () { geserBlok(id, 1); }, 'Geser ke bawah'));
      isi.push(tombol('Pindah ke…', B_NAVY, function () { dialogPindah({ jenis: 'blok', id: id }); }));
      isi.push(tombol('+ Bagian baru', 'background:#1B7A43;color:#fff;', function () { dialogBaru({ blokId: id }); }));
      isi.push(tombol('Latar', B_PUTIH, function () {
        ubahSemua(id, function (s2) { var bg = (s2.style.background || s2.style.backgroundColor || '').toLowerCase(); s2.style.background = /243, 247, 250|f3f7fa/.test(bg) ? '#FFFFFF' : '#F3F7FA'; });
      }, 'Ganti warna latar: putih / abu muda'));
      if (sec.querySelector('table tbody tr')) {
        isi.push(tombol('+ Baris', B_PUTIH, function () { ubahSemua(id, function (s2) { var tb = s2.querySelector('table tbody'); if (tb && tb.lastElementChild) tb.appendChild(tb.lastElementChild.cloneNode(true)); }); }));
        isi.push(tombol('− Baris', B_PUTIH, function () { ubahSemua(id, function (s2) { var tb = s2.querySelector('table tbody'); if (tb && tb.children.length > 1) tb.removeChild(tb.lastElementChild); }); }));
      }
      var dl = sec.querySelector('[data-list]');
      if (dl && dl.children.length) {
        isi.push(tombol('+ Kotak', B_PUTIH, function () { ubahSemua(id, function (s2) { var x = s2.querySelector('[data-list]'); if (x && x.lastElementChild) x.appendChild(x.lastElementChild.cloneNode(true)); }); }));
        isi.push(tombol('− Kotak', B_PUTIH, function () { ubahSemua(id, function (s2) { var x = s2.querySelector('[data-list]'); if (x && x.children.length > 1) x.removeChild(x.lastElementChild); }); }));
      }
      var hb = tombol(b.asal ? 'Kembalikan ke asal' : 'Hapus', 'background:#fff;color:#7F1D1D;box-shadow:inset 0 0 0 1px #F1C4C4;', function (btn) {
        if (btn.getAttribute('data-yakin') !== '1') {
          btn.setAttribute('data-yakin', '1'); btn.textContent = b.asal ? 'Yakin kembalikan?' : 'Yakin hapus?'; btn.style.background = '#7F1D1D'; btn.style.color = '#fff';
          setTimeout(function () { if (btn.isConnected) { btn.removeAttribute('data-yakin'); btn.textContent = b.asal ? 'Kembalikan ke asal' : 'Hapus'; btn.style.background = '#fff'; btn.style.color = '#7F1D1D'; } }, 3500);
          return;
        }
        hapusBlok(id);
      }, b.asal ? 'Hapus dari halaman ini dan tampilkan lagi di halaman asalnya' : 'Hapus bagian tambahan ini (semua bahasa)');
      isi.push(hb);
      chip(sec, isi);
      // tulisan bisa diedit langsung
      Array.prototype.forEach.call(sec.querySelectorAll('h1,h2,h3,h4,p,li,td,th,figcaption,a,strong,span,div'), function (x) {
        if (x.closest('[data-pas-editor]')) return;
        var punyaTeks = Array.prototype.some.call(x.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); });
        if (!punyaTeks || x.closest('.pas-blok-ed')) return;
        x.classList.add('pas-blok-ed'); x.contentEditable = 'true'; x.spellcheck = false;
      });
      sec.addEventListener('input', onInput, true);
      sec.addEventListener('click', onKlik, true);
      sec.addEventListener('keydown', onKey, true);
    });
    letakkan();
    timer = setInterval(letakkan, 600);
    g.addEventListener('scroll', letakkan, true); g.addEventListener('resize', letakkan);
  }
  var tundaSimpan = null;
  function onInput(ev) {
    var sec = ev.currentTarget;
    clearTimeout(tundaSimpan);
    tundaSimpan = setTimeout(function () { simpanTeksBlok(sec); }, 500);
  }
  function onKlik(ev) {
    if (!aktif) return;
    var a = ev.target.closest && ev.target.closest('a');
    if (a) ev.preventDefault();
    var im = ev.target.tagName === 'IMG' ? ev.target : null;
    if (im) { ev.preventDefault(); gantiFotoBlok(ev.currentTarget, im); }
  }
  function onKey(ev) {
    if (ev.key === 'Enter' && ev.target.classList && ev.target.classList.contains('pas-blok-ed')) { ev.preventDefault(); ev.target.blur(); simpanTeksBlok(ev.currentTarget); pesan('Teks tersimpan (bahasa ' + NAMA_BHS[LANG] + ').'); }
  }
  function letakkan() {
    chips.forEach(function (c) {
      var r = c.sec.getBoundingClientRect();
      var tampil = r.height > 30 && getComputedStyle(c.sec).display !== 'none';
      c.w.style.display = tampil ? 'flex' : 'none';
      c.w.style.left = Math.max(8, r.left + g.scrollX + 14) + 'px';
      c.w.style.top = (r.top + g.scrollY + (c.sec.hasAttribute('data-pas-blok') ? 12 : 56)) + 'px';
    });
  }
  function lepasEdit(sementara) {
    clearInterval(timer); timer = null;
    g.removeEventListener('scroll', letakkan, true); g.removeEventListener('resize', letakkan);
    if (lapisan && lapisan.parentNode) lapisan.parentNode.removeChild(lapisan);
    lapisan = null; chips = [];
    Array.prototype.forEach.call(d.querySelectorAll('section[data-pas-blok]'), function (sec) {
      sec.removeEventListener('input', onInput, true); sec.removeEventListener('click', onKlik, true); sec.removeEventListener('keydown', onKey, true);
      Array.prototype.forEach.call(sec.querySelectorAll('.pas-blok-ed'), function (x) { x.classList.remove('pas-blok-ed'); x.removeAttribute('contenteditable'); x.removeAttribute('spellcheck'); if (!x.className) x.removeAttribute('class'); });
    });
    if (!sementara && gaya && gaya.parentNode) { gaya.parentNode.removeChild(gaya); gaya = null; }
  }
  function periksa() {
    var on = d.documentElement.hasAttribute('data-pas-edit') && boleh();
    if (on === aktif) return;
    aktif = on;
    if (on) { pasangEdit(); pesan('Super Admin: setiap bagian punya tombol "Pindah ke…" dan "+ Bagian baru" di pojok kiri atas.'); }
    else lepasEdit(false);
  }
  new MutationObserver(periksa).observe(d.documentElement, { attributes: true, attributeFilter: ['data-pas-edit'] });
  g.PASBlok = { terapkan: terapkan };
})(window, document);
