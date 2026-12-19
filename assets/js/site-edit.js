/*
 * PT Prima Armada Samudra - penerap perubahan dari halaman admin.
 *
 * Perubahan disimpan di localStorage browser (kunci KEY) oleh admin/index.html,
 * lalu skrip ini menerapkannya ke halaman saat dimuat.
 *
 * Elemen yang bisa diubah dikenali dari URUTANNYA di halaman:
 *   - teks  : setiap node teks yang tidak kosong di dalam <body>
 *   - gambar: setiap <img>
 * Setiap perubahan menyimpan teks/gambar aslinya (o). Jika isi halaman sudah
 * berbeda dari aslinya (misalnya file HTML diedit), perubahan itu dilewati
 * supaya tidak salah menimpa teks lain.
 *
 * Elemen dengan atribut data-noedit (mis. tombol Login) tidak ikut dihitung.
 *
 * Foto, posisi foto, warna latar, dan warna tulisan disimpan BERSAMA untuk versi
 * EN dan ID (kunci "v/<halaman>"), karena susunan kedua versi sama. Teks tetap
 * per bahasa. Data lama per bahasa dipindahkan otomatis ke penyimpanan bersama.
 */
(function (global) {
  'use strict';

  var KEY = 'pas_site_edits_v1';

  function load() {
    try { return JSON.parse(global.localStorage.getItem(KEY)) || {}; }
    catch (e) { return {}; }
  }

  // Bisa melempar error (mis. penyimpanan penuh); pemanggil yang menangani.
  function save(all) {
    all.__ts = Date.now(); // kapan perubahan terakhir dibuat
    global.localStorage.setItem(KEY, JSON.stringify(all));
  }

  function textNodes(doc) {
    var out = [];
    var walker = doc.createTreeWalker(doc.body, 4 /* SHOW_TEXT */, null);
    var n;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      var p = n.parentNode;
      if (!p || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(p.nodeName)) continue;
      if (p.closest && p.closest('[data-noedit]')) continue;
      out.push(n);
    }
    return out;
  }

  function images(doc) {
    return Array.prototype.filter.call(doc.body.querySelectorAll('img'), function (im) {
      return !im.closest('[data-noedit]');
    });
  }

  function sections(doc) {
    return Array.prototype.filter.call(doc.body.querySelectorAll('section'), function (el) {
      return !el.closest('[data-noedit]');
    });
  }


  /* ---------- warna tulisan per bagian ---------- */
  // Tulisan yang diwarnai: elemen di dalam bagian yang punya teks langsung dan
  // TIDAK berada di dalam kotak berlatar sendiri (kartu putih, tombol), supaya
  // tombol dan kartu tetap terbaca. Teks sekunder (paragraf, daftar) dibuat
  // sedikit lebih pudar agar hierarki judul tetap terasa.
  var SEKUNDER = /^(P|LI|FIGCAPTION|DD|SMALL|TD|LABEL)$/;
  var MIX = !!(global.CSS && global.CSS.supports && global.CSS.supports('color', 'color-mix(in srgb, red 50%, transparent)'));

  function punyaTeks(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3 && c.nodeValue.trim()) return true;
      if (c.nodeType === 1 && c.classList && c.classList.contains('pas-ed-t') && c.textContent.trim()) return true;
    }
    return false;
  }

  function transparan(v) { return !v || v === 'transparent' || /rgba\(\s*0,\s*0,\s*0,\s*0\s*\)/.test(v); }

  function latarSendiri(el, sek) {
    for (var x = el; x && x !== sek; x = x.parentElement) {
      var cs = global.getComputedStyle(x);
      if (!transparan(cs.backgroundColor)) return true;
      if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
    }
    return false;
  }

  function targetTulisan(sek) {
    return Array.prototype.filter.call(sek.querySelectorAll('*'), function (el) {
      if (el.closest('svg,[data-pas-editor],[data-noedit]')) return false;
      if (/^(SCRIPT|STYLE|IMG|INPUT|TEXTAREA|SELECT|OPTION|BUTTON)$/.test(el.tagName)) return false;
      if (el.classList.contains('pas-ed-t')) return false;
      return punyaTeks(el) && !latarSendiri(el, sek);
    });
  }

  function applyFg(sek, warna) {
    targetTulisan(sek).forEach(function (el) {
      if (!el.hasAttribute('data-orig-fg')) {
        el.setAttribute('data-orig-fg', el.style.getPropertyValue('color') + '|' + el.style.getPropertyPriority('color'));
      }
      var w = (MIX && SEKUNDER.test(el.tagName)) ? 'color-mix(in srgb, ' + warna + ' 84%, transparent)' : warna;
      el.style.setProperty('color', w, 'important');
    });
  }

  function clearFg(sek) {
    Array.prototype.forEach.call(sek.querySelectorAll('[data-orig-fg]'), function (el) {
      var p = el.getAttribute('data-orig-fg').split('|');
      el.style.removeProperty('color');
      if (p[0]) el.style.setProperty('color', p[0], p[1] || '');
      el.removeAttribute('data-orig-fg');
    });
  }

  // Peta urutan dibuat SEKALI saat halaman dimuat, sebelum skrip lain menyuntikkan
  // elemen (tombol WhatsApp, kartu berita dari panel admin, dll). Editor di halaman
  // memakai peta ini supaya nomor urut selalu sama dengan yang dipakai apply().
  function buildIndex(doc) {
    var t = new Map(), m = new Map(), s = new Map();
    textNodes(doc).forEach(function (n, i) { t.set(n, i); });
    images(doc).forEach(function (el, i) { m.set(el, i); });
    sections(doc).forEach(function (el, i) { s.set(el, i); });
    var pn = new Map();
    panels(doc).forEach(function (el, i) { pn.set(el, i); });
    return { t: t, im: m, sec: s, geser: movable(doc), L: daftar(doc), pn: pn };
  }

  /* ---------- kotak berlatar di dalam bagian (kartu, panel) ----------
   * Elemen di dalam <section> yang punya latar sendiri di atributnya (warna / gradasi).
   * Urutannya dihitung dari HTML (tidak bergantung lebar layar), sama di semua bahasa. */
  function panels(doc) {
    var view = doc.defaultView || global;
    return Array.prototype.filter.call(doc.body.querySelectorAll('section div, section aside, section li, section figure, section article'), function (el) {
      if (el.closest('[data-noedit],[data-pas-editor],header,footer,nav,form,table,[data-list-new]')) return false;
      if (el.tagName === 'ARTICLE' || el.closest('article')) return false;          // kartu berita diatur dari panel admin
      var ortu = el.parentNode;
      if (ortu && ortu.hasAttribute && ortu.hasAttribute('data-list')) {                                        // setiap kotak daftar
        var sel = ortu.getAttribute('data-list-item');
        if (sel ? el.matches(sel) : el.getAttribute('aria-hidden') !== 'true') return true;
      }
      var cs = view.getComputedStyle(el), bg = cs.backgroundColor, bi = cs.backgroundImage;
      var ada = (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) || (bi && bi !== 'none');
      return ada && !!el.querySelector('div,p,h1,h2,h3,h4,img,ul,figure');
    });
  }

  /* ---------- foto latar untuk bagian / kotak ----------
   * nilai: data URI = pasang foto latar (dengan lapisan gelap agar tulisan terbaca);
   *        'none'   = tanpa foto (sembunyikan foto latar bawaan, tampil warna saja). */
  function fotoBawaan(el) {
    var im = el.querySelector(':scope > img');
    return im && global.getComputedStyle(im).position === 'absolute' ? im : null;
  }
  function pasangFotoLatar(el, nilai) {
    if (!el.hasAttribute('data-orig-bgimg')) el.setAttribute('data-orig-bgimg', el.style.backgroundImage || '');
    var im = fotoBawaan(el);
    if (im && !im.hasAttribute('data-orig-disp')) im.setAttribute('data-orig-disp', im.style.display || '');
    if (!nilai) {
      el.style.backgroundImage = el.getAttribute('data-orig-bgimg') || '';
      if (im) im.style.display = im.getAttribute('data-orig-disp') || '';
      return;
    }
    if (nilai === 'none') { if (im) im.style.display = 'none'; el.style.backgroundImage = 'none'; return; }
    if (im) im.style.display = 'none';
    el.style.backgroundImage = 'linear-gradient(rgba(10,34,64,.58),rgba(10,34,64,.58)),url("' + nilai + '")';
    el.style.backgroundSize = 'cover';
    el.style.backgroundPosition = 'center';
  }

  /* ---------- foto di dalam kotak daftar: pakai foto / teks saja ----------
   * m = { mode: 'foto', img: dataURI } atau { mode: 'teks' } */
  function pulihkanMedia(k) {
    Array.prototype.forEach.call(k.querySelectorAll('[data-ed-media]'), function (x) { x.remove(); });
    Array.prototype.forEach.call(k.querySelectorAll('[data-ed-sembunyi]'), function (x) {
      x.style.display = x.getAttribute('data-ed-sembunyi'); if (!x.getAttribute('style')) x.removeAttribute('style');
      x.removeAttribute('data-ed-sembunyi');
    });
    Array.prototype.forEach.call(k.querySelectorAll('img[data-ed-mediasrc]'), function (x) {
      x.setAttribute('src', x.getAttribute('data-ed-mediasrc')); x.removeAttribute('data-ed-mediasrc');
    });
  }
  function sembunyikan(x) { if (!x.hasAttribute('data-ed-sembunyi')) x.setAttribute('data-ed-sembunyi', x.style.display || ''); x.style.display = 'none'; }
  function terapkanMedia(k, m, wadah) {
    pulihkanMedia(k);
    if (!m) return;
    var imgs = Array.prototype.slice.call(k.querySelectorAll('img'));
    if (m.mode === 'teks') {
      imgs.forEach(function (im) {
        var p = im.parentNode;
        // sembunyikan juga pembungkus yang hanya berisi foto itu
        if (p && p !== k && p.children.length === 1 && !p.textContent.trim()) sembunyikan(p); else sembunyikan(im);
      });
      return;
    }
    if (m.mode === 'foto' && m.img) {
      if (imgs.length) { var a = imgs[0]; a.setAttribute('data-ed-mediasrc', a.getAttribute('src') || ''); a.removeAttribute('srcset'); a.setAttribute('src', m.img); return; }
      var baru = document.createElement('img');
      baru.setAttribute('data-ed-media', ''); baru.alt = '';
      // tiru gaya foto di kotak lain dalam daftar yang sama, bila ada
      var contoh = wadah && Array.prototype.filter.call(wadah.querySelectorAll('img:not([data-ed-media])'), function (x) { return !k.contains(x); })[0];
      baru.setAttribute('style', contoh ? (contoh.getAttribute('style') || '') : 'display:block;max-width:100%;max-height:110px;width:auto;height:auto;margin:0 auto 12px;object-fit:contain');
      if (contoh && contoh.className) baru.className = contoh.className;
      baru.setAttribute('src', m.img);
      k.insertBefore(baru, k.firstChild);
    }
  }

  /* ---------- kumpulan kotak berulang (data-list): tambah / hapus / geser ----------
   * Wadah bertanda data-list berisi kotak-kotak sejenis (kartu muatan, milestone, baris
   * tabel, dll). Susunan disimpan BERSAMA untuk semua bahasa di v/<halaman>.L:
   *   L<n>: { seq: ['o0','o2','n…'], add: { 'n…': { en: html, id: html, zh: html } } }
   * 'oK' = kotak asli ke-K (elemen aslinya dipakai ulang, jadi edit teks biasa tetap jalan),
   * 'n…' = kotak baru; isinya disimpan per bahasa. Bahasa yang belum punya isi memakai
   * salinan bahasa lain dan ditandai "perlu diterjemahkan". */
  function isiDaftar(c) {
    var sel = c.getAttribute('data-list-item');
    return Array.prototype.filter.call(c.children, function (x) {
      if (x.hasAttribute('data-pas-editor') || x.hasAttribute('data-runtime') || x.hasAttribute('data-list-new')) return false;
      if (/^(SCRIPT|STYLE|TEMPLATE)$/.test(x.tagName)) return false;
      return sel ? x.matches(sel) : x.getAttribute('aria-hidden') !== 'true';
    });
  }
  function daftar(doc) {
    return Array.prototype.filter.call(doc.body.querySelectorAll('[data-list]'), function (c) {
      return !c.parentNode.closest('[data-noedit]');
    }).map(function (c, i) { return { id: 'L' + i, el: c, items: isiDaftar(c) }; });
  }
  function akarAset(pageKey) { return String(pageKey || '').indexOf('en/') === 0 ? '' : '../'; }
  function buatKotak(rec, id, lang, root) {
    if (!rec) return null;
    var html = rec[lang], tl = false;
    if (!html) { tl = true; html = rec.en || rec.id || rec.zh || ''; }
    if (!html) return null;
    html = html.replace(/(\ssrc=")(?!data:|https?:|blob:|\/|\.\.\/)/g, '$1' + root);
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    var n = t.content.firstElementChild;
    if (!n) return null;
    n.setAttribute('data-list-new', id);
    if (tl) n.setAttribute('data-list-tl', ''); else n.removeAttribute('data-list-tl');
    return n;
  }
  // Susun ulang satu wadah sesuai catatan st (atau susunan asli bila st kosong).
  function susunDaftar(info, st, lang, root) {
    var c = info.el;
    if (!info.mark) { info.mark = document.createComment('pas-daftar'); c.insertBefore(info.mark, info.items[0] || null); }
    Array.prototype.slice.call(c.children).forEach(function (x) { if (x.hasAttribute('data-list-new')) c.removeChild(x); });
    info.items.forEach(function (x) { if (x.parentNode === c) c.removeChild(x); });
    var seq = st && Array.isArray(st.seq) ? st.seq : info.items.map(function (x, i) { return 'o' + i; });
    seq.forEach(function (s) {
      var n = s.charAt(0) === 'o' ? info.items[+s.slice(1)] : buatKotak(st.add && st.add[s], s, lang, root);
      if (n) { c.insertBefore(n, info.mark); terapkanMedia(n, st && st.media && st.media[s], c); }
    });
  }
  function terapkanDaftar(L, pageKey) {
    var idx = global.PASSite && global.PASSite.idx;
    if (!idx || !idx.L) return;
    var lang = String(pageKey).split('/')[0], root = akarAset(pageKey);
    idx.L.forEach(function (info) { if (L && L[info.id]) susunDaftar(info, L[info.id], lang, root); });
    try { document.dispatchEvent(new CustomEvent('pas-daftar')); } catch (e) { /* abaikan */ }
  }
  // Salinan bersih satu kotak untuk disimpan (tanpa tanda editor, jalur gambar dari akar situs).
  function rekamKotak(el) {
    var k = el.cloneNode(true);
    Array.prototype.forEach.call(k.querySelectorAll('[data-pas-editor]'), function (x) { x.remove(); });
    Array.prototype.forEach.call(k.querySelectorAll('span.pas-ed-t'), function (sp) { sp.parentNode.replaceChild(document.createTextNode(sp.textContent), sp); });
    [k].concat(Array.prototype.slice.call(k.querySelectorAll('*'))).forEach(function (x) {
      Array.prototype.slice.call(x.attributes).forEach(function (a) {
        if (/^data-(list-new|list-tl|ed-|orig-)/.test(a.name) || a.name === 'contenteditable' || a.name === 'hidden') x.removeAttribute(a.name);
      });
      if (x.classList) { x.classList.remove('in'); x.classList.remove('pas-ed-t'); x.classList.remove('pas-ed-kotak'); x.classList.remove('pas-ed-on'); if (!x.className) x.removeAttribute('class'); }
      if (x.tagName === 'IMG') {
        var asal = x.getAttribute('data-bundle-img') || x.getAttribute('src') || '';
        x.removeAttribute('data-bundle-img');
        if (!/^(data:|https?:|blob:)/.test(asal)) asal = asal.replace(/^(\.\.\/)+/, '');
        x.setAttribute('src', asal);
      }
    });
    return k.outerHTML;
  }

  /* ---------- urutan bagian (naik/turun) ---------- */
  // Bagian yang bisa dipindah: <section> tingkat atas yang berinduk sama.
  function movable(doc) {
    var all = sections(doc);
    if (!all.length) return [];
    var par = all[0].parentNode;
    return all.filter(function (el) { return el.parentNode === par; });
  }
  function urutanSah(ord, n) {
    if (!Array.isArray(ord) || ord.length !== n) return false;
    var lihat = {};
    for (var i = 0; i < n; i++) { if (typeof ord[i] !== 'number' || ord[i] < 0 || ord[i] >= n || lihat[ord[i]]) return false; lihat[ord[i]] = 1; }
    return true;
  }
  // ord[k] = nomor asli bagian yang kini menempati slot ke-k
  function reorder(ord) {
    var L = global.PASSite && global.PASSite.idx && global.PASSite.idx.geser;
    if (!L || !L.length) return;
    if (!urutanSah(ord, L.length)) ord = L.map(function (x, i) { return i; });
    var par = L[0].parentNode, doc = par.ownerDocument;
    var tanda = L.map(function (el) { var c = doc.createComment('pas-slot'); par.insertBefore(c, el); return c; });
    var urutDom = Array.prototype.filter.call(par.childNodes, function (n) { return tanda.indexOf(n) >= 0; });
    urutDom.forEach(function (c, k) { par.replaceChild(L[ord[k]], c); });
  }

  /* ---------- posisi & perbesaran foto ----------
   * Nilai tersimpan: "x% y%" atau "x% y% / z" (z = perbesaran, 1 = normal).
   * Perbesaran memakai transform: scale lalu clip-path, sehingga foto tetap
   * mengisi kotak aslinya dan hanya bagian yang dipilih yang terlihat. */
  function bacaPos(v) {
    var bag = String(v || '50% 50%').split('/');
    var xy = bag[0].trim().split(/\s+/);
    var x = parseFloat(xy[0]), y = parseFloat(xy[1]);
    var z = parseFloat(bag[1]);
    x = isNaN(x) ? 50 : x; y = isNaN(y) ? 50 : y; z = isNaN(z) || z < 1 ? 1 : Math.min(z, 4);
    return { x: x, y: y, z: z, pos: bag[0].trim() || '50% 50%' };
  }
  function aturZoom(el, x, y, z) {
    if (!el.hasAttribute('data-orig-zoom')) el.setAttribute('data-orig-zoom', JSON.stringify([el.style.transform || '', el.style.transformOrigin || '', el.style.clipPath || '']));
    if (!z || z <= 1.001) {
      var o = []; try { o = JSON.parse(el.getAttribute('data-orig-zoom') || '[]'); } catch (err) { o = []; }
      el.style.transform = o[0] || ''; el.style.transformOrigin = o[1] || ''; el.style.clipPath = o[2] || '';
      return;
    }
    var k = (1 - 1 / z) * 100;
    el.style.transformOrigin = x + '% ' + y + '%';
    el.style.transform = 'scale(' + z + ')';
    el.style.clipPath = 'inset(' + (y / 100 * k).toFixed(3) + '% ' + ((100 - x) / 100 * k).toFixed(3) + '% ' + ((100 - y) / 100 * k).toFixed(3) + '% ' + (x / 100 * k).toFixed(3) + '%)';
  }
  // kotak foto sebelum diperbesar (untuk menaruh tombol editor di tempat yang benar)
  function kotakFoto(el) {
    var r = el.getBoundingClientRect();
    var m = /scale\(([\d.]+)\)/.exec(el.style.transform || '');
    var z = m ? parseFloat(m[1]) : 1;
    if (!z || z <= 1.001) return r;
    var o = (el.style.transformOrigin || '50% 50%').split(/\s+/);
    var ox = parseFloat(o[0]) / 100, oy = parseFloat(o[1]) / 100;
    var w = r.width / z, h = r.height / z;
    var left = r.left + ox * (r.width - w), top = r.top + oy * (r.height - h);
    return { left: left, top: top, width: w, height: h, right: left + w, bottom: top + h };
  }

  /* ---------- penyimpanan bersama EN + ID ---------- */
  var VIS = ['im', 'pos', 'sec', 'fg'];
  function vkey(pageKey) { return 'v/' + String(pageKey).split('/')[1]; }
  function pairKey(pageKey) { var p = String(pageKey).split('/'); return (p[0] === 'en' ? 'id/' : 'en/') + p[1]; }
  function norm(s) {
    s = String(s || '');
    if (/^data:/.test(s)) return s;
    return s.replace(/^(\.\.\/)+/, '').replace(/-(en|id)(\.[a-z0-9]+)$/i, '$2');
  }
  function origSrc(el) { return el.getAttribute('data-bundle-img') || el.getAttribute('src') || ''; }
  function cocokSrc(el, o) {
    return norm(origSrc(el)) === norm(o) || el.getAttribute('src') === o;
  }

  // Pindahkan foto/warna yang masih tersimpan per bahasa ke penyimpanan bersama.
  function migrate(all, pageKey, doc) {
    var vk = vkey(pageKey), ims = images(doc), ubah = false;
    [pairKey(pageKey), pageKey].forEach(function (k) {
      var e = all[k];
      if (!e) return;
      VIS.forEach(function (f) {
        if (!e[f]) return;
        var v = all[vk] || (all[vk] = {});
        v[f] = v[f] || {};
        var sisa = {};
        Object.keys(e[f]).forEach(function (i) {
          var val = e[f][i];
          // foto bertanda data-ed-lang tetap tersimpan per bahasa
          if ((f === 'im' || f === 'pos') && ims[+i] && ims[+i].hasAttribute('data-ed-lang')) { sisa[i] = val; return; }
          if (f === 'im') {
            var el = ims[+i];
            if (!el || !val) return;
            if (!(/^data:/.test(val.o) || norm(val.o) === norm(origSrc(el)))) return;
            val = { o: norm(origSrc(el)), v: val.v };
          }
          v[f][i] = val;
        });
        if (Object.keys(sisa).length) { if (Object.keys(sisa).length !== Object.keys(e[f]).length) ubah = true; e[f] = sisa; }
        else { delete e[f]; ubah = true; }
      });
      if (!Object.keys(e).length) delete all[k];
    });
    if (ubah) { try { save(all); } catch (err) { /* penyimpanan penuh: tetap terapkan */ } }
    return all;
  }

  /* ---------- logo perusahaan: satu untuk seluruh situs (semua halaman & bahasa) ----------
   * Disimpan di all['v/_situs'].logo (data URI). Berlaku untuk setiap <img data-situs-logo>. */
  var KUNCI_SITUS = 'v/_situs';
  function terapkanLogo(all, doc) {
    doc = doc || document;
    var st = (all || load())[KUNCI_SITUS] || {};
    Array.prototype.forEach.call(doc.querySelectorAll('img[data-situs-logo]'), function (im) {
      if (!im.hasAttribute('data-logo-asli')) im.setAttribute('data-logo-asli', im.getAttribute('src') || '');
      if (st.logo) { im.removeAttribute('srcset'); if (im.getAttribute('src') !== st.logo) im.setAttribute('src', st.logo); }
      else {
        var asli = im.getAttribute('data-logo-asli');
        if (asli && im.getAttribute('src') !== asli) im.setAttribute('src', asli);
      }
    });
  }

  /* ---------- Menu website: halaman mana yang tampil di menu atas & menu bawah ----------
   * Diatur Super Admin di panel admin (Pengaturan > Menu website) atau di kepala editor halaman.
   * Disimpan di all['v/_situs'].menu = { organisasi: true, harga: false, ... } dan berlaku untuk 3 bahasa.
   * Tanpa pengaturan, dipakai MENU_BAWAAN (sesuai tampilan website saat ini).
   * Halaman yang disembunyikan tetap ada dan tetap bisa dibuka lewat alamatnya; hanya tautannya yang hilang. */
  var MENU = [
    { slug: 'index',         en: 'About Us',       id: 'Tentang Kami',   zh: '关于我们', kunci: true },
    { slug: 'organisasi',    en: 'Organisation',   id: 'Organisasi',     zh: '组织架构' },
    { slug: 'layanan',       en: 'Our Services',   id: 'Layanan Kami',   zh: '我们的服务' },
    { slug: 'keberlanjutan', en: 'Sustainability', id: 'Keberlanjutan',  zh: '可持续发展' },
    { slug: 'media',         en: 'Media',          id: 'Media',          zh: '媒体' },
    { slug: 'karir',         en: 'Career',         id: 'Karir',          zh: '招聘' },
    { slug: 'kontak',        en: 'Contact',        id: 'Kontak',         zh: '联系我们' },
    { slug: 'tautan',        en: 'Links',          id: 'Tautan',         zh: '推荐链接' },
    { slug: 'harga',         en: 'Pricing',        id: 'Harga',          zh: '价格' },
    { slug: 'legal',         en: 'Legal Notice',   id: 'Legal Notice',   zh: '法律声明', bawahSaja: true }
  ];
  var MENU_BAWAAN = { index: true, organisasi: false, layanan: true, keberlanjutan: false, media: false, karir: false, kontak: true, tautan: false, harga: false, legal: true };
  function statusMenu(all) {
    var st = ((all || load())[KUNCI_SITUS] || {}).menu || {}, out = {};
    MENU.forEach(function (m) { out[m.slug] = m.kunci ? true : (typeof st[m.slug] === 'boolean' ? st[m.slug] : MENU_BAWAAN[m.slug]); });
    return out;
  }
  function namaFile(a) { var m = /([a-z]+)\.html$/.exec(a.getAttribute('href') || ''); return m ? m[1] : ''; }
  function tautanDi(wadah, slug) {
    return Array.prototype.filter.call(wadah.querySelectorAll('a[href]'), function (a) { return namaFile(a) === slug; })[0] || null;
  }
  // wadah tautan bawah = induk tautan layanan.html di footer
  function wadahBawah(doc) {
    var f = doc.querySelector('footer'); if (!f) return null;
    var a = tautanDi(f, 'layanan') || tautanDi(f, 'kontak');
    return a ? a.parentNode : null;
  }
  function bahasaDoc(doc) {
    var l = (doc.documentElement.getAttribute('lang') || 'en').slice(0, 2);
    return l === 'id' || l === 'zh' ? l : 'en';
  }
  function setTampil(a, on) {
    if (on) { a.removeAttribute('data-hidden'); if (a.style.display === 'none') a.style.display = ''; }
    else { a.setAttribute('data-hidden', 'true'); a.style.display = 'none'; }
  }
  // tautan yang belum ada di HTML (mis. Organisasi) dibuat dari salinan tautan lain di wadah yang sama
  function buatTautan(wadah, m, lg, halamanIni) {
    var semua = Array.prototype.filter.call(wadah.querySelectorAll('a[href]'), function (a) { return namaFile(a); });
    if (!semua.length) return null;
    var aktif = semua.filter(function (a) { return /C9872F|201, 135, 47/i.test(a.style.borderBottom || a.style.borderBottomColor || ''); })[0];
    var contoh = (m.slug === halamanIni && aktif) ? aktif : (semua.filter(function (a) { return a !== aktif && a.style.display !== 'none'; })[0] || semua[0]);
    var a = contoh.cloneNode(false);
    a.setAttribute('href', (contoh.getAttribute('href') || '').replace(/[a-z]+\.html$/, m.slug + '.html'));
    a.removeAttribute('aria-current');
    if (m.slug === halamanIni) a.setAttribute('aria-current', 'page');
    a.setAttribute('data-noedit', ''); a.setAttribute('data-menu-tambah', '');
    a.textContent = m[lg] || m.en;
    // sisipkan sesuai urutan MENU
    var urut = MENU.map(function (x) { return x.slug; }), pos = urut.indexOf(m.slug), sebelum = null;
    for (var i = pos + 1; i < urut.length && !sebelum; i++) sebelum = tautanDi(wadah, urut[i]);
    if (sebelum && sebelum.parentNode === wadah) wadah.insertBefore(a, sebelum);
    else {
      var terakhir = semua[semua.length - 1];
      if (terakhir.parentNode === wadah) wadah.insertBefore(a, terakhir.nextSibling); else wadah.appendChild(a);
    }
    return a;
  }
  function terapkanMenu(all, doc) {
    doc = doc || document;
    var status = statusMenu(all), lg = bahasaDoc(doc);
    var sp = doc.querySelector('script[data-page]'), halamanIni = sp ? (sp.getAttribute('data-page').split('/')[1] || '') : '';
    var nav = doc.querySelector('header nav') || doc.querySelector('body > div nav') || doc.querySelector('nav');
    var bawah = wadahBawah(doc);
    var footer = doc.querySelector('footer');
    MENU.forEach(function (m) {
      var on = status[m.slug];
      [[m.bawahSaja ? null : nav, nav, true], [bawah, footer, false]].forEach(function (x) {
        var w = x[0], cari = x[1], atas = x[2];
        if (!w || !cari) return;
        var a = tautanDi(cari, m.slug); // cari di seluruh menu/footer agar tidak dobel
        if (!a && on) {
          a = buatTautan(w, m, lg, halamanIni);
          if (a && atas && m.slug === halamanIni) { a.style.color = '#0A2240'; a.style.borderBottom = '3px solid #C9872F'; }
        }
        if (a) setTampil(a, on);
      });
    });
  }
  /* Tombol Login di bilah atas website. Bawaan: tersembunyi (masuk lewat Alt + Shift + L).
   * Disimpan di all['v/_situs'].login = true/false, berlaku untuk 3 bahasa.
   * style.css menyembunyikan tombol ini; bila ditampilkan, gaya inline !important menimpanya
   * (ikut tertanam saat website diunduh). */
  function statusLogin(all) { return ((all || load())[KUNCI_SITUS] || {}).login === true; }
  function terapkanLogin(all, doc) {
    doc = doc || document;
    var on = statusLogin(all);
    Array.prototype.forEach.call(doc.querySelectorAll('a[data-noedit][href$="admin/index.html"]'), function (a) {
      if (on) a.style.setProperty('display', 'inline-flex', 'important');
      else a.style.removeProperty('display');
    });
  }

  /* ---------- Bagian tambahan / dipindah (Super Admin, Mode Edit) ----------
   * all['v/_situs'].blok = [{ id, hal, setelah, html: {en,id,zh}, asal: {hal, i} | null, dibuat }]
   *   hal     : halaman tujuan (slug, mis. 'kontak')
   *   setelah : nomor asli bagian bawaan di halaman tujuan; -1 = paling atas
   *   asal    : diisi bila bagian ini dipindah dari bagian bawaan halaman lain (yang di sana disembunyikan 'pindah')
   * Disisipkan sebagai <section data-pas-blok> (data-noedit: tidak mengganggu nomor urut teks/foto bawaan). */
  function daftarBlok(all) { return ((all || load())[KUNCI_SITUS] || {}).blok || []; }
  function terapkanBlok(all, pageKey, doc) {
    doc = doc || document;
    if (!pageKey || !doc.body) return;
    var lang = pageKey.split('/')[0], slug = pageKey.split('/')[1];
    Array.prototype.forEach.call(doc.querySelectorAll('section[data-pas-blok]'), function (x) { x.parentNode.removeChild(x); });
    var list = daftarBlok(all).filter(function (b) { return b && b.hal === slug; });
    if (!list.length) return;
    var idx = global.PASSite && global.PASSite.idx;
    var L = (idx && idx.geser && idx.geser.length) ? idx.geser : movable(doc);
    if (!L.length) return;
    var pre = lang === 'en' ? '' : '../', akhir = {};
    list.forEach(function (b) {
      var h = b.html ? (b.html[lang] || b.html.en || b.html.id || b.html.zh) : '';
      if (!h) return;
      var t = doc.createElement('template'); t.innerHTML = String(h).trim();
      var sec = t.content.firstElementChild;
      if (!sec) return;
      if (sec.tagName !== 'SECTION') { var w = doc.createElement('section'); w.appendChild(sec); sec = w; }
      Array.prototype.forEach.call(sec.querySelectorAll('script'), function (x) { x.parentNode.removeChild(x); });
      sec.setAttribute('data-pas-blok', b.id); sec.setAttribute('data-noedit', '');
      Array.prototype.forEach.call(sec.querySelectorAll('img'), function (im) {
        var sr = im.getAttribute('src') || '';
        if (/^assets\//.test(sr)) im.setAttribute('src', pre + sr);
      });
      var key = String(b.setelah), ref = akhir[key];
      if (!ref && b.setelah >= 0) ref = L[b.setelah] || L[L.length - 1];
      if (ref) ref.parentNode.insertBefore(sec, ref.nextSibling);
      else L[0].parentNode.insertBefore(sec, L[0]);
      akhir[key] = sec;
    });
  }

  /* ---------- Bagian opsional (Super Admin → Menu website) ----------
   * Elemen bertanda data-opsi="kunci" disembunyikan sampai opsi itu dinyalakan.
   * data-opsi="!kunci" kebalikannya: tampil selama opsi mati (teks pengganti).
   * Disimpan di all['v/_situs'].opsi = { kunci: true/false }, berlaku untuk 3 bahasa. Bawaan: mati. */
  var OPSI = [
    { kunci: 'tabel-armada', label: 'Tabel ukuran tongkang & kapal tunda', ket: 'Halaman Layanan: tabel ukuran, GT, kapasitas, dan kelas armada.' },
    { kunci: 'penghargaan', label: 'Penghargaan', ket: 'Halaman Tentang Kami: penghargaan laporan keuangan tahunan (4 sertifikat).' },
    { kunci: 'telepon', label: 'Nomor telepon', ket: 'Halaman Kontak dan footer semua halaman: +6221 6332418.' },
    { kunci: 'kantor-pusat', label: 'Kantor pusat (head office)', ket: 'Kartu & alamat kantor pusat Jakarta, penanda di peta, keterangan di profil, layanan, dan footer.' }
  ];
  function statusOpsi(all) { return ((all || load())[KUNCI_SITUS] || {}).opsi || {}; }
  function terapkanOpsi(all, doc) {
    doc = doc || document;
    var st = statusOpsi(all);
    Array.prototype.forEach.call(doc.querySelectorAll('[data-opsi]'), function (el) {
      var k = el.getAttribute('data-opsi'), neg = k.charAt(0) === '!';
      var on = st[neg ? k.slice(1) : k] === true;
      var tampil = neg ? !on : on;
      el.style.display = tampil ? (el.getAttribute('data-opsi-disp') || '') : 'none';
      if (!el.getAttribute('style')) el.removeAttribute('style');
    });
  }

  /* ---------- Sembunyikan / hapus bagian (Mode Edit) ----------
   * Disimpan di all['v/<halaman>'].hid = { <nomor asli bagian>: 'sembunyi' | 'hapus' }, berlaku untuk 3 bahasa.
   * Pengunjung tidak melihat keduanya. Di Mode Edit: 'sembunyi' tampil samar, 'hapus' tampil sebagai pita tipis.
   * Isi bagian tidak dibuang dari berkas, jadi selalu bisa dikembalikan. */
  function terapkanSembunyi(sh, doc) {
    doc = doc || document;
    var hid = (sh && sh.hid) || {};
    var idx = global.PASSite && global.PASSite.idx;
    var L = (idx && idx.geser && idx.geser.length) ? idx.geser : movable(doc);
    L.forEach(function (el, i) {
      var m = hid[i];
      if (m === 'sembunyi' || m === 'hapus' || m === 'pindah') {
        if (!el.hasAttribute('data-pas-sembunyi')) {
          el.setAttribute('data-pas-disp-asli', el.style.display || '');
          var cs = (doc.defaultView || global).getComputedStyle(el).display;
          el.style.setProperty('--pas-disp', cs && cs !== 'none' ? cs : 'block');
        }
        el.setAttribute('data-pas-sembunyi', m);
        el.style.display = 'none';
      } else if (el.hasAttribute('data-pas-sembunyi')) {
        el.style.display = el.getAttribute('data-pas-disp-asli') || '';
        el.style.removeProperty('--pas-disp');
        el.removeAttribute('data-pas-disp-asli'); el.removeAttribute('data-pas-sembunyi');
        if (!el.getAttribute('style')) el.removeAttribute('style');
      }
    });
  }
  (function gayaSembunyi() {
    if (!document.head || document.getElementById('pas-gaya-sembunyi')) return;
    var st = document.createElement('style'); st.id = 'pas-gaya-sembunyi'; st.setAttribute('data-runtime', '');
    st.textContent =
      'html[data-pas-edit] section[data-pas-sembunyi]{display:var(--pas-disp,block)!important}' +
      'html[data-pas-edit] section[data-pas-sembunyi="sembunyi"]{opacity:.38;outline:3px dashed #C9872F;outline-offset:-3px}' +
      'html[data-pas-edit] section[data-pas-sembunyi="hapus"]{min-height:0!important;height:64px!important;padding:0!important;overflow:hidden!important;' +
      'background:repeating-linear-gradient(45deg,#F3F7FA 0 10px,#E2E8EF 10px 20px)!important;outline:3px dashed #7F1D1D;outline-offset:-3px}' +
      'html[data-pas-edit] section[data-pas-sembunyi="hapus"]>*{visibility:hidden!important}' +
      'html[data-pas-edit] section[data-pas-sembunyi="pindah"]{min-height:0!important;height:64px!important;padding:0!important;overflow:hidden!important;' +
      'background:repeating-linear-gradient(45deg,#EFF6FF 0 10px,#DBEAFE 10px 20px)!important;outline:3px dashed #13508C;outline-offset:-3px}' +
      'html[data-pas-edit] section[data-pas-sembunyi="pindah"]>*{visibility:hidden!important}';
    document.head.appendChild(st);
  })();

  function apply(pageKey, data) {
    if (global.PASSite && !global.PASSite.idx) global.PASSite.idx = buildIndex(document);
    var all = data || load();
    // Halaman hasil "Unduh website + perubahan" sudah memuat perubahan sampai saat ekspor.
    var exp = +(document.documentElement.getAttribute('data-pas-export') || 0);
    if (exp && (+all.__ts || 0) <= exp) return;
    terapkanLogo(all);
    terapkanMenu(all); terapkanLogin(all); terapkanBlok(all, pageKey); terapkanOpsi(all);
    all = migrate(all, pageKey, document);
    var own = all[pageKey] || {}, sh = all[vkey(pageKey)] || {};
    var e = {};
    Object.keys(own).forEach(function (k) { e[k] = own[k]; });
    VIS.forEach(function (k) {
      if (!sh[k]) return;
      // foto bertanda data-ed-lang boleh berbeda per bahasa: milik bahasa ini didahulukan
      var m = {};
      Object.keys(sh[k]).forEach(function (i) { m[i] = sh[k][i]; });
      if (own[k]) Object.keys(own[k]).forEach(function (i) { m[i] = own[k][i]; });
      e[k] = m;
    });
    if (!Object.keys(e).length && !sh.ord && !sh.L && !sh.pn && !sh.pnf && !sh.sbg && !sh.pnbg && !sh.hid) return;

    if (e.title && document.title === e.title.o) document.title = e.title.v;

    if (e.t) {
      var tn = textNodes(document);
      Object.keys(e.t).forEach(function (i) {
        var r = e.t[i], n = tn[+i];
        if (!n || n.nodeValue.trim() !== r.o) return;
        var cur = n.nodeValue;
        n.nodeValue = cur.match(/^\s*/)[0] + r.v + cur.match(/\s*$/)[0];
      });
    }

    if (e.im) {
      var im = images(document);
      Object.keys(e.im).forEach(function (i) {
        var r = e.im[i], el = im[+i];
        if (!el || !cocokSrc(el, r.o)) return;
        if (!el.hasAttribute('data-orig-src')) el.setAttribute('data-orig-src', el.getAttribute('src') || '');
        el.removeAttribute('srcset');
        el.setAttribute('src', r.v);
      });
    }

    if (e.pos) {
      var ip = images(document);
      Object.keys(e.pos).forEach(function (i) {
        var el = ip[+i];
        if (!el) return;
        if (!el.hasAttribute('data-orig-pos')) el.setAttribute('data-orig-pos', el.style.objectPosition || '');
        var p = bacaPos(e.pos[i]);
        el.style.objectPosition = p.pos;
        aturZoom(el, p.x, p.y, p.z);
      });
    }

    if (e.sec) {
      var sc = sections(document);
      Object.keys(e.sec).forEach(function (i) {
        var el = sc[+i];
        if (!el) return;
        if (!el.hasAttribute('data-orig-bg')) el.setAttribute('data-orig-bg', el.style.background || '');
        el.style.background = e.sec[i];
      });
    }

    if (e.fg) {
      var sf = sections(document);
      Object.keys(e.fg).forEach(function (i) {
        var el = sf[+i];
        if (el) applyFg(el, e.fg[i]);
      });
    }

    var idxNow = global.PASSite && global.PASSite.idx;
    var daftarPanel = idxNow && idxNow.pn ? (function () { var a = []; idxNow.pn.forEach(function (i, el) { a[i] = el; }); return a; })() : panels(document);
    if (sh.pn) Object.keys(sh.pn).forEach(function (i) {
      var el = daftarPanel[+i]; if (!el) return;
      if (!el.hasAttribute('data-orig-bg')) el.setAttribute('data-orig-bg', el.style.background || '');
      el.style.background = sh.pn[i];
    });
    if (sh.pnf) Object.keys(sh.pnf).forEach(function (i) { var el = daftarPanel[+i]; if (el) applyFg(el, sh.pnf[i]); });
    if (sh.sbg) { var sb = sections(document); Object.keys(sh.sbg).forEach(function (i) { if (sb[+i]) pasangFotoLatar(sb[+i], sh.sbg[i]); }); }
    if (sh.pnbg) Object.keys(sh.pnbg).forEach(function (i) { if (daftarPanel[+i]) pasangFotoLatar(daftarPanel[+i], sh.pnbg[i]); });

    if (sh.ord) reorder(sh.ord);
    if (sh.L) terapkanDaftar(sh.L, pageKey);
    if (sh.hid) terapkanSembunyi(sh);
  }

  global.PASSite = { KEY: KEY, load: load, save: save, vkey: vkey, pairKey: pairKey, norm: norm, origSrc: origSrc, textNodes: textNodes, images: images, sections: sections, buildIndex: buildIndex, apply: apply, reorder: reorder, bacaPos: bacaPos, aturZoom: aturZoom, kotakFoto: kotakFoto, applyFg: applyFg, clearFg: clearFg, panels: panels, pasangFotoLatar: pasangFotoLatar, fotoBawaan: fotoBawaan, terapkanMedia: terapkanMedia, terapkanLogo: terapkanLogo, terapkanMenu: terapkanMenu, statusMenu: statusMenu, terapkanLogin: terapkanLogin, terapkanSembunyi: terapkanSembunyi, terapkanOpsi: terapkanOpsi, terapkanBlok: terapkanBlok, daftarBlok: daftarBlok, movable: movable, statusOpsi: statusOpsi, OPSI: OPSI, statusLogin: statusLogin, MENU: MENU, MENU_BAWAAN: MENU_BAWAAN, KUNCI_SITUS: KUNCI_SITUS, susunDaftar: susunDaftar, rekamKotak: rekamKotak, akarAset: akarAset };

  // Penerapan otomatis di halaman publik: <script src="..." data-page="en/index">
  var s = document.currentScript;
  var page = s && s.getAttribute('data-page');
  if (page) {
    // Mode Google: pengunjung (tanpa draf lokal) melihat isi yang terakhir diterbitkan.
    var pakai = null, cfg = global.PAS_CONFIG || {};
    if (cfg.apiUrl && !load().__ts) {
      try { var c = JSON.parse(global.localStorage.getItem('pas_pub_cache')); if (c && c.data) pakai = c.data; } catch (e) { /* abaikan */ }
    }
    apply(page, pakai);
  }
})(window);
