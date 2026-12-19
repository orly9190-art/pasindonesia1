/*
 * PT Prima Armada Samudra - TERJEMAHAN OTOMATIS (ID / EN / 中文)
 *
 * Saat admin mengubah teks di satu bahasa (Mode Edit), teks itu dikirim ke Google Apps Script
 * (LanguageApp) di latar belakang dan hasilnya disimpan untuk dua bahasa lain, sama seperti
 * teks yang diketik sendiri. Pengunjung tidak pernah menunggu: yang tampil adalah hasil tersimpan.
 *
 * Aturan:
 *  - Hanya di MODE GOOGLE (PAS_CONFIG.apiUrl terisi) dan untuk user dengan hak "Edit isi website".
 *  - Terjemahan buatan manusia TIDAK ditimpa. Hasil otomatis ditandai auto:true (tidak terlihat
 *    di halaman; daftarnya ada di Dashboard admin).
 *  - Bila teks sumber diubah lagi, terjemahan otomatisnya ikut diperbarui.
 *  - Kotak baru (+ Tambah) ikut diterjemahkan per teks di dalam kotak.
 *  - Teks yang hanya angka / simbol (mis. "64+", "2014") disalin apa adanya.
 */
(function (g, d) {
  'use strict';
  var BAHASA = ['id', 'en', 'zh'];
  var NAMA = { id: 'ID', en: 'EN', zh: '中文' };
  var PER_KIRIM = 40;

  function api() { return g.PASApi; }
  function S() { return g.PASSite; }
  /* Penerjemah yang tersedia, berurutan:
   *  1) Google Apps Script (mode Google, website di GitHub / hosting sendiri)
   *  2) tidak ada (mode demo) -> kamus kecil bawaan (angka & istilah umum) untuk perubahan kecil */
  function bundel() { try { return g.parent !== g && g.parent.__PASBUNDLE; } catch (e) { return null; } }
  function mesin() {
    var A = api();
    if (!A || !A.boleh('web.edit')) return null;
    if (A.mode === 'google') return 'google';
    return null;
  }
  // items: [{lama, baru, sekarang:{id:'..', zh:'..'}}] -> Promise {id:[...], zh:[...]}
  function terjemahItem(dari, ke, items) {
    var m = mesin();
    if (m === 'google') return api().terjemah(dari, ke, items.map(function (x) { return x.baru; }));
    return Promise.reject(new Error('Penerjemah tidak tersedia.'));
  }
  function aktif() { return !!mesin(); }
  function lain(dari) { return BAHASA.filter(function (b) { return b !== dari; }); }
  function adaHuruf(t) { return /[A-Za-zÀ-ɏ一-鿿]/.test(t); }

  /* ---- daftar teks asli tiap halaman (admin-data.js), dipakai sebagai pengaman "o" ---- */
  var janjiM = null;
  function manifest() {
    if (g.PAS_MANIFEST) return Promise.resolve(g.PAS_MANIFEST);
    if (janjiM) return janjiM;
    janjiM = new Promise(function (ok, no) {
      // versi satu berkas (artifact): skrip diambil dari bundel induk
      var B = g.parent !== g && g.parent.__PASBUNDLE;
      if (B && B.js) {
        var isi = B.js('admin-data.js');
        if (isi) { try { (new Function(isi.replace(/window\.PAS_MANIFEST\s*=/, 'window.PAS_MANIFEST=')))(); } catch (e) { /* abaikan */ } }
        if (g.PAS_MANIFEST) { ok(g.PAS_MANIFEST); return; }
      }
      var tag = d.querySelector('script[data-page]');
      var page = tag && tag.getAttribute('data-page');
      var root = page ? (page.indexOf('en/') === 0 ? '' : '../') : '../';
      var sc = d.createElement('script');
      sc.src = root + 'assets/js/admin-data.js';
      sc.onload = function () { g.PAS_MANIFEST ? ok(g.PAS_MANIFEST) : no(new Error('Daftar teks asli kosong.')); };
      sc.onerror = function () { janjiM = null; no(new Error('Daftar teks asli (admin-data.js) tidak bisa dimuat.')); };
      d.head.appendChild(sc);
    });
    return janjiM;
  }
  function teksAsli(M, key, idx) { var p = M[key], t = p && p.texts && p.texts[+idx]; return t ? t[3] : null; }

  /* ---- antrean: digabung tiap ±1,2 detik supaya sekali panggil untuk beberapa perubahan ---- */
  var antre = [], jam = null, jalan = false, pengamat = [];
  function kabari(status, info) { pengamat.forEach(function (f) { try { f(status, info); } catch (e) { /* abaikan */ } }); }

  // Teks biasa (punya nomor urut): page 'id/layanan', idx 12, teks baru, teks asli sumber
  function antrekanTeks(page, idx, teks, asliSumber) {
    if (!aktif()) return false;
    antre.push({ jenis: 't', page: page, idx: String(idx), teks: teks, kembali: teks === asliSumber });
    jadwal(); return true;
  }

  /* ---- "Semua bahasa": satu perubahan ikut ke bahasa lain ----
   * 1) Tambal: perubahan kecil (nama, angka, kata yang sama di semua bahasa) ditempelkan
   *    langsung ke teks bahasa lain di posisi yang sama, mis. "SAMUDRA" -> "SAMUDRA ONE",
   *    "64+" -> "70+". Tidak butuh internet.
   * 2) Kalau tidak bisa ditambal: mode Google -> diterjemahkan otomatis (menimpa);
   *    mode demo -> bahasa itu dilaporkan belum ikut berubah. */
  var HURUF = 'A-Za-z0-9\u00C0-\u024F';
  function rapi(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function escRx(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function kapital(t) { return /[A-Za-z].*[A-Za-z]/.test(t) && t === t.toUpperCase(); }
  function cari(teks, frasa) {
    // posisi semua kemunculan frasa (tanpa beda huruf besar/kecil), dibatasi per kata untuk huruf latin
    var cjk = /[\u4e00-\u9fff]/.test(frasa);
    var rx = new RegExp((cjk ? '()' : '(^|[^' + HURUF + '])') + '(' + escRx(frasa) + ')' + (cjk ? '' : '(?![' + HURUF + '])'), 'gi');
    var out = [], m;
    while ((m = rx.exec(teks))) { out.push({ i: m.index + m[1].length, t: m[2] }); rx.lastIndex = m.index + Math.max(1, m[0].length); }
    return out;
  }
  function sesuaikan(sisip, contohSumber, contohTujuan) {
    if (!sisip) return sisip;
    if (kapital(contohTujuan)) return sisip.toUpperCase();
    if (kapital(contohSumber) && kapital(sisip) && /[a-z]/.test(contohTujuan)) {
      return sisip.toLowerCase().replace(/(^|\s)([a-z\u00C0-\u024F])/g, function (m, a, b) { return a + b.toUpperCase(); });
    }
    return sisip;
  }
  var KAMUS = [
    ['one', 'satu', '一'], ['two', 'dua', '二'], ['three', 'tiga', '三'], ['four', 'empat', '四'], ['five', 'lima', '五'],
    ['six', 'enam', '六'], ['seven', 'tujuh', '七'], ['eight', 'delapan', '八'], ['nine', 'sembilan', '九'], ['ten', 'sepuluh', '十'],
    ['first', 'pertama', '第一'], ['second', 'kedua', '第二'], ['third', 'ketiga', '第三'],
    ['million', 'juta', '百万'], ['thousand', 'ribu', '千'], ['year', 'tahun', '年'], ['years', 'tahun', '年'],
    ['group', 'grup', '集团'], ['new', 'baru', '新'], ['coal', 'batubara', '煤炭'], ['timber', 'kayu', '木材'],
    ['nickel', 'nikel', '镍'], ['sand', 'pasir', '沙'], ['barge', 'tongkang', '驳船'], ['tugboat', 'kapal tunda', '拖轮'],
    ['vessel', 'kapal', '船舶'], ['vessels', 'kapal', '船舶'], ['and', 'dan', '和'],
    ['eleven', 'sebelas', '十一'], ['twelve', 'dua belas', '十二'], ['twenty', 'dua puluh', '二十'], ['hundred', 'ratus', '百'],
    ['ship', 'kapal', '船'], ['ships', 'kapal', '船'], ['fleet', 'armada', '船队'], ['tug', 'tug', '拖轮'], ['tugs', 'tug', '拖轮'],
    ['cargo', 'muatan', '货物'], ['bulk', 'curah', '散装'], ['port', 'pelabuhan', '港口'], ['river', 'sungai', '河'], ['sea', 'laut', '海'],
    ['crew', 'kru', '船员'], ['captain', 'nakhoda', '船长'], ['engineer', 'masinis', '轮机员'], ['office', 'kantor', '办公室'],
    ['branch', 'cabang', '分公司'], ['head', 'kantor pusat', '总部'], ['service', 'layanan', '服务'], ['services', 'layanan', '服务'],
    ['customer', 'pelanggan', '客户'], ['customers', 'pelanggan', '客户'], ['partner', 'mitra', '合作伙伴'], ['partners', 'mitra', '合作伙伴'],
    ['safety', 'keselamatan', '安全'], ['safe', 'aman', '安全'], ['quality', 'kualitas', '质量'], ['reliable', 'andal', '可靠'],
    ['fast', 'cepat', '快速'], ['big', 'besar', '大'], ['large', 'besar', '大型'], ['small', 'kecil', '小'], ['main', 'utama', '主要'],
    ['total', 'total', '总计'], ['owned', 'milik sendiri', '自有'], ['managed', 'dikelola', '管理'], ['chartered', 'disewa', '租用'],
    ['tons', 'ton', '吨'], ['ton', 'ton', '吨'], ['day', 'hari', '天'], ['days', 'hari', '天'], ['month', 'bulan', '月'], ['months', 'bulan', '月'],
    ['since', 'sejak', '自'], ['today', 'hari ini', '今天'], ['now', 'sekarang', '现在'], ['more', 'lebih', '更多'], ['best', 'terbaik', '最佳'],
    ['indonesia', 'indonesia', '印度尼西亚'], ['indonesian', 'indonesia', '印度尼西亚'], ['east', 'timur', '东'], ['south', 'selatan', '南'],
    ['north', 'utara', '北'], ['west', 'barat', '西'], ['award', 'penghargaan', '奖项'], ['awards', 'penghargaan', '奖项'],
    ['certificate', 'sertifikat', '证书'], ['news', 'berita', '新闻'], ['career', 'karir', '职业'], ['contact', 'kontak', '联系'],
    ['vision', 'visi', '愿景'], ['mission', 'misi', '使命'], ['team', 'tim', '团队'], ['company', 'perusahaan', '公司'],
    ['ore', 'bijih', '矿石'], ['mineral', 'mineral', '矿物'], ['oil', 'minyak', '石油'], ['palm', 'sawit', '棕榈'], ['silica', 'silika', '石英'],
    ['open', 'buka', '开放'], ['closed', 'tutup', '关闭'], ['available', 'tersedia', '可用'], ['update', 'pembaruan', '更新']
  ];
  var KOL = { en: 0, id: 1, zh: 2 };
  function alihKata(sisip, dari, ke) {
    if (!dari || !ke || dari === ke) return sisip;
    var cjk = ke === 'zh';
    var hasil = sisip.split(' ').map(function (w) {
      var bersih = w.toLowerCase().replace(/[^a-z\u00C0-\u024F\u4e00-\u9fff]/g, '');
      var baris = KAMUS.filter(function (r) { return r[KOL[dari]] === bersih; })[0];
      if (!baris) return w;
      var t = baris[KOL[ke]];
      if (!cjk && kapital(w)) t = t.toUpperCase();
      else if (!cjk && /^[A-Z]/.test(w)) t = t.charAt(0).toUpperCase() + t.slice(1);
      return w.replace(/[A-Za-z\u00C0-\u024F\u4e00-\u9fff]+/, t);
    });
    return hasil.reduce(function (acc, w) { return acc ? sambung(acc, w) : w; }, '');
  }
  function tambal(lama, baru, tujuan, dari, ke) {
    lama = rapi(lama); baru = rapi(baru); tujuan = rapi(tujuan);
    if (!tujuan || lama === baru) return null;
    // cari bagian yang berubah; dua cara (awalan dulu / akhiran dulu), pilih yang bagian terhapusnya paling kecil
    function huruf(c) { return !!c && /[A-Za-z0-9\u00C0-\u024F]/.test(c); }   // huruf Mandarin dihitung per karakter
    function beda(akhirDulu) {
      var n = Math.min(lama.length, baru.length), p = 0, s = 0;
      if (akhirDulu) { while (s < n && lama[lama.length - 1 - s] === baru[baru.length - 1 - s]) s++; while (p < n - s && lama[p] === baru[p]) p++; }
      else { while (p < n && lama[p] === baru[p]) p++; while (s < n - p && lama[lama.length - 1 - s] === baru[baru.length - 1 - s]) s++; }
      // batas perubahan jatuh di tengah kata -> geser ke batas kata
      while (p > 0 && huruf(lama[p - 1]) && (huruf(lama[p]) || huruf(baru[p]))) p--;
      while (s > 0 && huruf(lama[lama.length - s]) && (huruf(lama[lama.length - s - 1]) || huruf(baru[baru.length - s - 1]))) s--;
      return { p: p, s: s, hapus: rapi(lama.slice(p, lama.length - s)) };
    }
    var c1 = beda(false), c2 = beda(true), c = c2.hapus.length < c1.hapus.length ? c2 : c1, p = c.p, s = c.s;
    var hapus = rapi(lama.slice(p, lama.length - s)), sisip = rapi(baru.slice(p, baru.length - s));
    if (ke && sisip && !bisaDialihkan(sisip, dari, ke, p === 0)) return null;   // kata biasa perlu diterjemahkan sungguhan
    if (hapus) {
      if (hapus.split(' ').length > 4) return null;              // perubahan besar: biarkan diterjemahkan
      var k = cari(tujuan, hapus);
      if (!k.length) k = cari(tujuan, alihKata(hapus, dari, ke));   // mis. THREE sudah jadi TIGA di ID
      if (k.length > 1) {
        // muncul beberapa kali: pakai kemunculan ke-n yang sama seperti di teks sumber
        var diSumber = cari(lama, hapus), ke_n = diSumber.filter(function (x) { return x.i < p; }).length;
        k = diSumber.length === k.length ? [k[ke_n]] : [];
      }
      if (k.length !== 1) return null;
      var isi = sesuaikan(alihKata(sisip, dari, ke), hapus, k[0].t);
      return rapi(tujuan.slice(0, k[0].i) + isi + tujuan.slice(k[0].i + k[0].t.length));
    }
    if (!sisip || sisip.split(' ').length > 4) return null;
    var kiri = rapi(lama.slice(0, p)).split(' ').filter(String), kanan = rapi(lama.slice(lama.length - s)).split(' ').filter(String);
    for (var w = 1; w <= 3; w++) {
      if (kiri.length >= w) {
        var a = kiri.slice(-w).join(' '), ka = cari(tujuan, a);
        if (ka.length === 1) { var x = ka[0].i + ka[0].t.length; return sambung(sambung(tujuan.slice(0, x), sesuaikan(alihKata(sisip, dari, ke), a, ka[0].t)), tujuan.slice(x)); }
      }
      if (kanan.length >= w) {
        var b = kanan.slice(0, w).join(' '), kb = cari(tujuan, b);
        if (kb.length === 1) return sambung(sambung(tujuan.slice(0, kb[0].i), sesuaikan(alihKata(sisip, dari, ke), b, kb[0].t)), tujuan.slice(kb[0].i));
      }
    }
    // Sisipan di awal / di akhir teks (mis. "Lima Mitra angkutan…"): tempel di awal / akhir teks bahasa lain
    var isi = alihKata(sisip, dari, ke);
    if (!kiri.length) return sambung(sesuaikan(isi, kanan[0] || '', tujuan.split(' ')[0]), tujuan);
    if (!kanan.length) return sambung(tujuan, sesuaikan(isi, kiri[kiri.length - 1] || '', tujuan.split(' ').pop()));
    return null;
  }
  function sambung(a, b) {
    var cjk = /[\u3000-\u9fff\uff00-\uffef]/;
    var tanpaSpasi = cjk.test(rapi(a).slice(-1)) && cjk.test(rapi(b).charAt(0));
    if (!rapi(a)) return rapi(b);
    if (!rapi(b)) return rapi(a);
    return rapi(rapi(a) + (tanpaSpasi ? '' : ' ') + rapi(b));
  }
  // Kata yang aman disalin ke bahasa lain tanpa diterjemahkan: angka, kode / nama (huruf besar), atau ada di kamus
  function bisaDialihkan(sisip, dari, ke, diAwal) {
    return sisip.split(' ').every(function (w, i) {
      var bersih = w.replace(/[^A-Za-z0-9\u00C0-\u024F\u4e00-\u9fff+%.,&\/-]/g, '');
      if (!bersih) return true;
      if (/\d/.test(bersih)) return true;
      if (/[A-Z]/.test(bersih) && bersih === bersih.toUpperCase() && bersih.length >= 2) return true;
      if (alihKata(w, dari, ke) !== w) return true;
      if (/[\u4e00-\u9fff]/.test(bersih)) return dari === ke;
      if (/^[A-Z]/.test(bersih) && !(diAwal && i === 0)) return true;     // nama diri di tengah kalimat
      return false;
    });
  }

  // page 'en/index', idx, teks sebelum diubah, teks baru.
  // Hasil: Promise {ikut:[bahasa], gagal:[bahasa], mesin:'google'|'claude'|'kamus'}
  function sebarkan(page, idx, lama, baru, hanya) {
    var dari = page.split('/')[0], slug = page.split('/')[1];
    baru = rapi(baru); lama = rapi(lama);
    return manifest().then(function (M) {
      var tujuan = lain(dari).filter(function (k) { return !hanya || hanya.indexOf(k) >= 0; });
      var oSumber = teksAsli(M, page, idx), all = S().load();
      var kembali = baru === rapi(oSumber);
      if (kembali) {                                     // sumber dikembalikan ke teks asli: bahasa lain ikut kembali
        tujuan.forEach(function (ke) { var e = all[ke + '/' + slug]; if (e && e.t) delete e.t[idx]; });
        S().save(all);
        return { ikut: tujuan, gagal: [], mesin: 'asli' };
      }
      var sekarang = {};
      tujuan.forEach(function (ke) {
        var e = all[ke + '/' + slug], o = teksAsli(M, ke + '/' + slug, idx);
        sekarang[ke] = e && e.t && e.t[idx] ? e.t[idx].v : (o || '');
      });
      var m = mesin();
      var jalan = (m && adaHuruf(baru))
        ? terjemahItem(dari, tujuan, [{ lama: lama, baru: baru, sekarang: sekarang }]).then(function (h) { return h; }, function (e) { return { _gagal: e }; })
        : Promise.resolve(null);
      return jalan.then(function (h) {
        var pakaiMesin = h && !h._gagal;
        var hasil = { ikut: [], gagal: [], mesin: pakaiMesin ? m : 'kamus', pesan: h && h._gagal ? h._gagal.message : '' };
        all = S().load();
        tujuan.forEach(function (ke) {
          var key = ke + '/' + slug, o = teksAsli(M, key, idx);
          if (o == null) { hasil.gagal.push(ke); return; }
          var e = all[key] || (all[key] = {}); e.t = e.t || {};
          var v = pakaiMesin && h[ke] && h[ke][0] ? rapi(h[ke][0]) : null;
          if (v == null) {
            var kini = sekarang[ke];
            v = tambal(lama, baru, kini, dari, ke);
            // bahasa tujuan belum pernah ikut berubah / sudah berbeda: hitung ulang dari teks asli kedua bahasa
            if (v == null && oSumber != null) v = tambal(oSumber, baru, o, dari, ke);
            if (v == null && !adaHuruf(baru)) v = baru;      // hanya angka/simbol
          }
          if (v == null) { hasil.gagal.push(ke); return; }
          if (v === o) delete e.t[idx]; else e.t[idx] = { o: o, v: v, src: { l: dari, v: baru } };
          hasil.ikut.push(ke);
        });
        S().save(all);
        return hasil;
      });
    });
  }

  /* ---- penyelarasan: teks yang diubah (bukan "Bahasa ini saja") tapi bahasa lain belum ikut / sudah usang ----
   * Dipanggil saat Mode Edit dibuka/ditutup dan di Dashboard. Memperbaiki juga perubahan lama. */
  var sedangSinkron = false;
  function perluSinkron(all) {
    var out = [];
    Object.keys(all).forEach(function (key) {
      var p = key.split('/');
      if (BAHASA.indexOf(p[0]) < 0 || !all[key] || !all[key].t) return;
      Object.keys(all[key].t).forEach(function (idx) {
        var r = all[key].t[idx];
        if (!r || r.c === 'ini' || r.src || r.auto) return;   // hanya teks yang diketik sebagai sumber
        var kurang = lain(p[0]).filter(function (ke) {
          var e = all[ke + '/' + p[1]], te = e && e.t && e.t[idx];
          if (!te) return true;
          return !!(te.src && te.src.l === p[0] && te.src.v !== rapi(r.v));
        });
        if (kurang.length) out.push({ page: key, idx: idx, o: r.o, v: r.v, kurang: kurang });
      });
    });
    return out;
  }
  function sinkron() {
    if (sedangSinkron) return Promise.resolve({ jumlah: 0 });
    var A = api(); if (!A || !A.boleh('web.edit') || !S()) return Promise.resolve({ jumlah: 0 });
    var daftar = perluSinkron(S().load()).filter(function (x) {
      try { return g.sessionStorage.getItem('pas_sinkron_gagal:' + x.page + '#' + x.idx) !== x.v; } catch (e) { return true; }
    });
    if (!daftar.length) return Promise.resolve({ jumlah: 0 });
    sedangSinkron = true;
    var n = 0;
    return daftar.reduce(function (pr, x) {
      return pr.then(function () {
        return sebarkan(x.page, x.idx, x.o, x.v, x.kurang).then(function (h) {
          n += h.ikut.length;
          if (h.gagal.length) { try { g.sessionStorage.setItem('pas_sinkron_gagal:' + x.page + '#' + x.idx, x.v); } catch (e) { /* abaikan */ } }
        }, function () { /* lanjut */ });
      });
    }, Promise.resolve()).then(function () { sedangSinkron = false; return { jumlah: n }; });
  }

  // Kotak baru di kumpulan kotak: page, id daftar (L3), id kotak (n...), html bahasa sumber
  function antrekanKotak(page, listId, nid, html) {
    if (!aktif()) return false;
    antre = antre.filter(function (j) { return !(j.jenis === 'k' && j.nid === nid && j.page === page); });
    antre.push({ jenis: 'k', page: page, listId: listId, nid: nid, html: html });
    jadwal(); return true;
  }
  function jadwal() { clearTimeout(jam); jam = setTimeout(proses, 1200); }

  function teksKotak(html) {
    var t = d.createElement('template'); t.innerHTML = html;
    var w = d.createTreeWalker(t.content, 4, null), n, out = [];
    while ((n = w.nextNode())) {
      if (!n.nodeValue.trim()) continue;
      if (n.parentNode && n.parentNode.closest && n.parentNode.closest('svg,script,style')) continue;
      out.push(n);
    }
    return { tpl: t, nodes: out };
  }

  // Kirim sekelompok teks dari satu bahasa ke bahasa lain; teks tanpa huruf tidak dikirim.
  function terjemahkan(dari, teks) {
    var ke = lain(dari), kirim = [], posisi = [];
    teks.forEach(function (t, i) { if (adaHuruf(t)) { posisi.push(i); kirim.push(t); } });
    var hasil = {}; ke.forEach(function (k) { hasil[k] = teks.slice(); });
    if (!kirim.length) return Promise.resolve(hasil);
    var potong = [];
    for (var i = 0; i < kirim.length; i += PER_KIRIM) potong.push(kirim.slice(i, i + PER_KIRIM));
    var mulai = 0;
    return potong.reduce(function (p, bag) {
      return p.then(function () {
        var awal = mulai; mulai += bag.length;
        return terjemahItem(dari, ke, bag.map(function (t) { return { lama: '', baru: t, sekarang: {} }; })).then(function (r) {
          ke.forEach(function (k) { (r[k] || []).forEach(function (h, j) { hasil[k][posisi[awal + j]] = h; }); });
        });
      });
    }, Promise.resolve()).then(function () { return hasil; });
  }

  function proses() {
    if (jalan || !antre.length) return;
    jalan = true;
    var kerja = antre; antre = [];
    // gabungkan per bahasa sumber
    var grup = {};
    kerja.forEach(function (j) { var b = j.page.split('/')[0]; (grup[b] = grup[b] || []).push(j); });
    kabari('mulai', { jumlah: kerja.length });
    manifest().then(function (M) {
      return Object.keys(grup).reduce(function (p, dari) {
        return p.then(function () { return prosesGrup(M, dari, grup[dari]); });
      }, Promise.resolve());
    }).then(function () { return { ok: true }; }, function (e) { return { ok: false, pesan: (e && e.message) || String(e) }; })
      .then(function (r) {
        jalan = false;
        if (r.ok) kabari('selesai', { jumlah: kerja.length }); else kabari('gagal', { pesan: r.pesan });
        if (antre.length) jadwal();
      });
  }

  function prosesGrup(M, dari, kerja) {
    var teks = [], peta = [];
    kerja.forEach(function (j) {
      if (j.jenis === 't') { if (!j.kembali) { peta.push({ j: j, i: teks.length, n: 1 }); teks.push(j.teks); } else peta.push({ j: j }); }
      else {
        var tk = teksKotak(j.html); j._tk = tk;
        peta.push({ j: j, i: teks.length, n: tk.nodes.length });
        tk.nodes.forEach(function (n) { teks.push(n.nodeValue.replace(/\s+/g, ' ').trim()); });
      }
    });
    return terjemahkan(dari, teks).then(function (hasil) {
      var all = S().load(), ubah = false;
      peta.forEach(function (m) {
        var j = m.j, slug = j.page.split('/')[1];
        lain(dari).forEach(function (ke) {
          var key = ke + '/' + slug;
          if (j.hanya && j.hanya.indexOf(ke) < 0) return;
          if (j.jenis === 't') {
            var e = all[key] || (all[key] = {}); e.t = e.t || {};
            var ada = e.t[j.idx];
            if (ada && !ada.auto && !j.paksa) return;     // terjemahan manusia: jangan ditimpa
            if (j.kembali) { if (ada) { delete e.t[j.idx]; ubah = true; } return; }
            var o = teksAsli(M, key, j.idx);
            if (o == null) return;
            var v = hasil[ke][m.i];
            if (!v || v === o) { if (ada) { delete e.t[j.idx]; ubah = true; } return; }
            e.t[j.idx] = { o: o, v: v, auto: true, dari: dari };
            ubah = true;
          } else {
            var vk = S().vkey(j.page), st = all[vk] && all[vk].L && all[vk].L[j.listId];
            var rec = st && st.add && st.add[j.nid];
            if (!rec) return;
            rec.auto = rec.auto || {};
            if (rec[ke] && !rec.auto[ke]) return;           // sudah diterjemahkan manusia
            j._tk.nodes.forEach(function (n, k) {
              var asli = n.nodeValue, h = hasil[ke][m.i + k];
              var dpn = /^\s*/.exec(asli)[0], blk = /\s*$/.exec(asli)[0];
              n.nodeValue = dpn + h + blk;
            });
            rec[ke] = j._tk.tpl.innerHTML.trim();
            rec.auto[ke] = true;
            // kembalikan isi template ke bahasa sumber untuk bahasa berikutnya
            j._tk = teksKotak(j.html);
            ubah = true;
          }
        });
      });
      if (ubah) S().save(all);
    });
  }

  /* ---- sapu bersih: semua teks yang belum punya pasangan di bahasa lain (Dashboard / sebelum Terbitkan) ---- */
  function belumDiterjemahkan(all) {
    var out = [];
    Object.keys(all).forEach(function (key) {
      var p = key.split('/');
      if (BAHASA.indexOf(p[0]) < 0 || !all[key] || !all[key].t) return;
      Object.keys(all[key].t).forEach(function (idx) {
        var r = all[key].t[idx];
        if (!r || r.auto) return;
        var kurang = lain(p[0]).filter(function (k) { var e = all[k + '/' + p[1]]; return !(e && e.t && e.t[idx]); });
        if (kurang.length) out.push({ jenis: 't', page: key, idx: idx, teks: r.v, asli: r.o, kurang: kurang });
      });
    });
    Object.keys(all).forEach(function (key) {
      if (key.indexOf('v/') !== 0 || !all[key] || !all[key].L) return;
      var slug = key.slice(2);
      Object.keys(all[key].L).forEach(function (lid) {
        var add = all[key].L[lid].add || {};
        Object.keys(add).forEach(function (nid) {
          var rec = add[nid], auto = rec.auto || {};
          var sumber = BAHASA.filter(function (b) { return rec[b] && !auto[b]; })[0];
          if (!sumber) return;
          var kurang = lain(sumber).filter(function (b) { return !rec[b]; });
          if (kurang.length) out.push({ jenis: 'k', page: sumber + '/' + slug, listId: lid, nid: nid, html: rec[sumber], kurang: kurang });
        });
      });
    });
    return out;
  }
  function terjemahkanSemua() {
    if (!aktif()) return Promise.reject(new Error('Terjemahan otomatis aktif setelah website tersambung ke Google.'));
    var daftar = belumDiterjemahkan(S().load());
    if (!daftar.length) return Promise.resolve(0);
    daftar.forEach(function (x) {
      if (x.jenis === 't') antre.push({ jenis: 't', page: x.page, idx: x.idx, teks: x.teks, kembali: false });
      else antre.push({ jenis: 'k', page: x.page, listId: x.listId, nid: x.nid, html: x.html });
    });
    return new Promise(function (ok, no) {
      function f(st, info) {
        if (st === 'selesai' && !antre.length) { lepas(); ok(daftar.length); }
        if (st === 'gagal') { lepas(); no(new Error(info.pesan)); }
      }
      function lepas() { pengamat = pengamat.filter(function (x) { return x !== f; }); }
      pengamat.push(f);
      clearTimeout(jam); proses();
    });
  }

  // Daftar hasil otomatis (untuk dicek di Dashboard)
  function daftarOtomatis(all) {
    var out = [];
    Object.keys(all).forEach(function (key) {
      var p = key.split('/');
      if (BAHASA.indexOf(p[0]) < 0 || !all[key] || !all[key].t) return;
      Object.keys(all[key].t).forEach(function (idx) {
        var r = all[key].t[idx];
        if (r && r.auto) {
          var src = all[(r.dari || 'id') + '/' + p[1]], sr = src && src.t && src.t[idx];
          out.push({ page: key, slug: p[1], ke: p[0], idx: idx, v: r.v, dari: r.dari, sumber: sr ? sr.v : '' });
        }
      });
    });
    return out;
  }
  function tandaiDicek(page, idx) {
    var all = S().load(), e = all[page];
    if (e && e.t && e.t[idx]) { delete e.t[idx].auto; delete e.t[idx].dari; S().save(all); }
  }

  g.PASTerjemah = {
    aktif: aktif,
    antrekanTeks: antrekanTeks,
    antrekanKotak: antrekanKotak,
    sebarkan: sebarkan,
    sinkron: sinkron,
    perluSinkron: perluSinkron,
    mesin: mesin,
    tambal: tambal,
    belumDiterjemahkan: belumDiterjemahkan,
    terjemahkanSemua: terjemahkanSemua,
    daftarOtomatis: daftarOtomatis,
    tandaiDicek: tandaiDicek,
    pantau: function (f) { pengamat.push(f); },
    NAMA: NAMA
  };
})(window, document);
