/*
 * PT Prima Armada Samudra - data situs: kotak masuk tamu + konten yang dikelola admin.
 * Disimpan di localStorage (kunci pas_data_v1). Koleksi: pesan, lamaran, berita, lowongan, blok.
 * Agar kiriman tamu juga diteruskan ke luar browser (email/Sheet), isi PAS_CONFIG.submitUrl
 * dengan alamat layanan formulir (Formspree, Web3Forms, Google Apps Script, dsb.).
 */
(function (g) {
  'use strict';
  var KEY = 'pas_data_v1';
  var CFG = g.PAS_CONFIG = g.PAS_CONFIG || {};
  if (CFG.submitUrl === undefined) CFG.submitUrl = '';   // alamat layanan formulir (Formspree/Web3Forms/Apps Script)
  if (CFG.waNumber === undefined) CFG.waNumber = '';     // nomor WhatsApp, mis. '628123456789'. Kosong = tombol tidak muncul.
  var SEED = {"berita": [{"id": "b1", "kategori": "Armada", "kategori_en": "Fleet", "tanggal": "Januari – Juni 2026", "tanggal_en": "January – June 2026", "gambar": "assets/img/berita-armada-2026-1.jpg", "judul_id": "Sembilan kapal baru bergabung dengan armada", "judul_en": "Nine new vessels join the fleet", "isi_id": "Tiga tug (Seal 1603, Cahaya 1602, Cahaya 1603) dan enam barge (Sea Lion 2701, 2702, 2703 serta Cahaya Prima 2701, 2702, 2703) bergabung dengan armada antara Januari dan Mei 2026.", "isi_en": "Three tugs (Seal 1603, Cahaya 1602, Cahaya 1603) and six barges (Sea Lion 2701, 2702, 2703 and Cahaya Prima 2701, 2702, 2703) joined the fleet between January and May 2026.", "kategori_zh": "船队", "tanggal_zh": "2026 年 1 月 – 6 月", "judul_zh": "九艘新船加入船队", "isi_zh": "三艘拖轮（Seal 1603、Cahaya 1602、Cahaya 1603）和六艘驳船（Sea Lion 2701、2702、2703 及 Cahaya Prima 2701、2702、2703）于 2026 年 1 月至 5 月间加入船队。"}, {"id": "b2", "kategori": "Klasifikasi", "kategori_en": "Classification", "tanggal": "[Tanggal]", "tanggal_en": "[Date]", "gambar": "assets/img/kapal-tunda.jpg", "judul_id": "Survei kelas RINA untuk armada", "judul_en": "RINA class survey across the fleet", "isi_id": "[Ringkas survei tahunan RINA: kapal yang diperiksa, jenis survei, dan hasilnya.]", "isi_en": "[Summarise the RINA annual survey: vessels inspected, survey type, and result.]", "kategori_zh": "入级", "tanggal_zh": "[日期]", "judul_zh": "全船队 RINA 船级检验", "isi_zh": "[概述 RINA 年度检验：受检船舶、检验类型及结果。]"}, {"id": "b3", "kategori": "Armada", "kategori_en": "Fleet", "tanggal": "Juli – Desember 2025", "tanggal_en": "July – December 2025", "gambar": "assets/img/berita-armada-2025-2.jpg", "judul_id": "Lima kapal baru bergabung dengan armada", "judul_en": "Five new vessels join the fleet", "isi_id": "Tug WHA 1602 (Agustus), Cahaya 1601 (Oktober), Dolphin 1602 (November), dan WHA 1601 (Desember) bergabung dengan armada, bersama barge Prima 2702 (Desember 2025).", "isi_en": "Tugs WHA 1602 (August), Cahaya 1601 (October), Dolphin 1602 (November), and WHA 1601 (December) joined the fleet, together with barge Prima 2702 (December 2025).", "kategori_zh": "船队", "tanggal_zh": "2025 年 7 月 – 12 月", "judul_zh": "五艘新船加入船队", "isi_zh": "拖轮 WHA 1602（8 月）、Cahaya 1601（10 月）、Dolphin 1602（11 月）和 WHA 1601（12 月）加入船队，驳船 Prima 2702 亦于 2025 年 12 月加入。"}, {"id": "b4", "kategori": "Klasifikasi", "kategori_en": "Classification", "tanggal": "[Tanggal]", "tanggal_en": "[Date]", "gambar": "assets/img/anjungan.jpg", "judul_id": "Survei antara dan pembaruan kelas RINA", "judul_en": "RINA intermediate survey and class renewal", "isi_id": "[Catat kapal yang disurvei RINA, temuan, dan tindak lanjutnya.]", "isi_en": "[Record the vessels surveyed by RINA, the findings, and the follow-up.]", "kategori_zh": "入级", "tanggal_zh": "[日期]", "judul_zh": "RINA 中间检验与船级换证", "isi_zh": "[记录 RINA 检验的船舶、发现的问题及后续跟进。]"}, {"id": "b5", "kategori": "Armada", "kategori_en": "Fleet", "tanggal": "Januari – Juni 2025", "tanggal_en": "January – June 2025", "gambar": "assets/img/berita-armada-2025-1.jpg", "judul_id": "Barge baru Prima 2701 dan tug Dolphin 1601", "judul_en": "New barge Prima 2701 and tug Dolphin 1601", "isi_id": "Barge Prima 2701 (270 ft) bergabung dengan armada pada Maret 2025, disusul tug 26 meter Dolphin 1601 pada Juni 2025.", "isi_en": "Barge Prima 2701 (270 ft) joined the fleet in March 2025, followed by the 26-metre tug Dolphin 1601 in June 2025.", "kategori_zh": "船队", "tanggal_zh": "2025 年 1 月 – 6 月", "judul_zh": "新驳船 Prima 2701 与拖轮 Dolphin 1601", "isi_zh": "驳船 Prima 2701（270 英尺）于 2025 年 3 月加入船队，26 米拖轮 Dolphin 1601 随后于 2025 年 6 月加入。"}], "lowongan": [{"id": "l1", "judul_id": "[Nama posisi]", "judul_en": "[Position title]", "penempatan": "[Penempatan]", "jenis": "[Jenis kerja]", "tutup": "[tanggal]", "status": "Aktif", "judul_zh": "[职位名称]"}, {"id": "l2", "judul_id": "[Nama posisi]", "judul_en": "[Position title]", "penempatan": "[Penempatan]", "jenis": "[Jenis kerja]", "tutup": "[tanggal]", "status": "Aktif", "judul_zh": "[职位名称]"}]};
  var st = document.querySelector('script[data-page]');
  var PAGE = st ? st.getAttribute('data-page') : '';          // mis. "id/media"
  var LANG = PAGE.split('/')[0], SLUG = PAGE.split('/')[1];
  var ROOT = LANG === 'en' ? '' : '../';

  function load() { try { return JSON.parse(g.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function put(d) { g.localStorage.setItem(KEY, JSON.stringify(d)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  (function () { try { var d = load(); if (d.berita && d.berita.length === 6 && d.berita.some(function (x) { return x.judul_en === '[Company news headline]'; })) { delete d.berita; put(d); } else if (d.berita && d.berita.length === 5 && !d.berita.some(function (x) { return x.judul_zh; }) && JSON.stringify(d.berita.map(function (x) { return [x.id, x.judul_en, x.isi_en, x.judul_id]; })) === JSON.stringify(SEED.berita.map(function (x) { return [x.id, x.judul_en, x.isi_en, x.judul_id]; }))) { delete d.berita; put(d); } } catch (e) {} })();
  function list(c) { var d = load(); return d[c] !== undefined ? d[c] : JSON.parse(JSON.stringify(SEED[c] || [])); }
  function write(c, l) { var d = load(); d[c] = l; put(d); }
  var D = g.PASData = {
    list: list,
    add: function (c, it) { it.id = uid(); it.dibuat = new Date().toISOString(); var l = list(c); l.unshift(it); write(c, l); return it; },
    update: function (c, id, p) { var l = list(c); l.forEach(function (x) { if (x.id === id) Object.keys(p).forEach(function (k) { x[k] = p[k]; }); }); write(c, l); },
    remove: function (c, id) { write(c, list(c).filter(function (x) { return x.id !== id; })); },
    submit: function (c, data) {
      data.status = 'Baru'; var it = D.add(c, data);
      if (CFG.submitUrl) { try { fetch(CFG.submitUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jenis: c, data: it }) }); } catch (e) {} }
      return it;
    },
    all: load, replaceAll: put, seed: SEED
  };

  function img(s) { return !s || /^(data:|https?:|\/)/.test(s) ? s : ROOT + s; }
  // zh memakai isi bahasa Inggris bila terjemahan China belum diisi
  function pick(it, f) { return it[f + '_' + LANG] || (LANG === 'id' ? (it[f + '_id'] || it[f + '_en']) : (it[f + '_en'] || it[f + '_id'])) || ''; }
  function el(t, css, txt) { var e = document.createElement(t); if (css) e.style.cssText = css; if (txt != null) e.textContent = txt; return e; }

  /* ---- halaman Media: kartu berita ---- */
  function renderBerita() {
    var first = document.querySelector('main article, section article'); if (!first) return;
    var box = first.parentNode, items = list('berita');
    var tpl = first.cloneNode(true);
    box.querySelectorAll(':scope > article').forEach(function (a) { a.remove(); });
    items.forEach(function (it) {
      var a = tpl.cloneNode(true), im = a.querySelector('img'), sp = a.querySelectorAll('span');
      if (im) { im.setAttribute('src', img(it.gambar)); im.setAttribute('alt', ''); }
      var en = LANG !== 'id'; if (sp[0]) sp[0].textContent = it['kategori_' + LANG] || (en && it.kategori_en) || it.kategori || ''; if (sp[1]) sp[1].textContent = it['tanggal_' + LANG] || (en && it.tanggal_en) || it.tanggal || '';
      a.querySelector('h3').textContent = pick(it, 'judul'); a.querySelector('p').textContent = pick(it, 'isi');
      box.appendChild(a);
    });
  }

  /* ---- halaman Karir: daftar lowongan + formulir lamaran ---- */
  function renderLowongan() {
    var a0 = document.querySelector('a[href$="kontak.html"].tautan'); var link = null;
    document.querySelectorAll('section a.tautan').forEach(function (a) { if (/kontak\.html$/.test(a.getAttribute('href')) && a.parentNode.querySelector('h3')) link = link || a; });
    if (!link) return;
    var row = link.parentNode, box = row.parentNode, tpl = row.cloneNode(true);
    box.querySelectorAll(':scope > *').forEach(function (r) { r.remove(); });
    var en = LANG !== 'id';
    var items = list('lowongan').filter(function (x) { return x.status !== 'Nonaktif'; });
    if (!items.length) box.appendChild(el('p', 'color:#56697E', en ? 'No open positions at the moment.' : 'Belum ada lowongan saat ini.'));
    items.forEach(function (it) {
      var r = tpl.cloneNode(true), t = pick(it, 'judul');
      r.querySelector('h3').textContent = t;
      r.querySelector('p').textContent = [it.penempatan, it.jenis, it.tutup ? (en ? 'Closes ' : 'Ditutup ') + it.tutup : ''].filter(Boolean).join(' · ');
      var a = r.querySelector('a'); a.setAttribute('href', '#lamar'); a.addEventListener('click', function (e) { e.preventDefault(); lamarModal(t); });
      box.appendChild(r);
    });
    var T = teks(), umum = el('div', 'margin-top:18px;padding:16px 18px;background:#F3F7FA;border:1px solid #DEE6EE;border-radius:3px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between');
    umum.setAttribute('data-runtime', ''); umum.setAttribute('data-noedit', '');
    umum.appendChild(el('span', 'color:#1C2733;font-size:15px;flex:1 1 280px', T.ketUmum));
    var bu = el('button', 'min-height:44px;padding:0 18px;border:0;border-radius:2px;background:#0A2240;color:#fff;font:inherit;font-weight:700;cursor:pointer', T.tombolUmum);
    bu.type = 'button'; bu.addEventListener('click', function () { lamarModal(''); });
    umum.appendChild(bu); box.parentNode.insertBefore(umum, box.nextSibling);
  }
  /* ---- formulir lamaran lengkap dengan unggah dokumen ---- */
  var TL = {
    id: { judul: 'Kirim lamaran', umum: 'Lamaran umum', posisi: 'Posisi yang dilamar', nama: 'Nama lengkap', email: 'Email', hp: 'Nomor HP / WhatsApp',
      lahir: 'Tanggal lahir', domisili: 'Kota domisili', sert: 'Sertifikat keahlian tertinggi', peng: 'Pengalaman kerja (tahun)', kapal: 'Kapal / posisi terakhir',
      pesan: 'Pesan singkat (opsional)', dok: 'Dokumen', dokKet: 'PDF, JPG, atau PNG. Maksimal 4 MB per berkas.', wajib: 'wajib',
      cv: 'CV / Daftar riwayat hidup', ktp: 'KTP', bp: 'Buku Pelaut', coc: 'Sertifikat COC / COP', bst: 'Sertifikat BST / lainnya', mcu: 'Medical Check Up',
      setuju: 'Saya setuju data dan dokumen ini disimpan dan diproses PT Prima Armada Samudra hanya untuk keperluan rekrutmen, dan dihapus bila tidak lagi diperlukan.',
      kirim: 'Kirim lamaran', tutup: 'Tutup', mengirim: 'Mengirim…', besar: 'terlalu besar (maks. 4 MB)', isi: 'Lengkapi kolom bertanda *: ', centang: 'Centang persetujuan data pribadi.',
      ok: 'Lamaran terkirim', okKet: 'Terima kasih. Tim Crewing kami akan memeriksa lamaran Anda dan menghubungi bila sesuai.', lain: 'Lainnya / tidak ada',
      tombolUmum: 'Kirim lamaran umum', ketUmum: 'Lamar secara online, lengkap dengan dokumen (CV, KTP, buku pelaut, sertifikat).' },
    en: { judul: 'Apply', umum: 'General application', posisi: 'Position applied for', nama: 'Full name', email: 'Email', hp: 'Phone / WhatsApp',
      lahir: 'Date of birth', domisili: 'City of residence', sert: 'Highest certificate of competency', peng: 'Work experience (years)', kapal: 'Last vessel / position',
      pesan: 'Short message (optional)', dok: 'Documents', dokKet: 'PDF, JPG, or PNG. Maximum 4 MB per file.', wajib: 'required',
      cv: 'CV / Résumé', ktp: 'National ID card (KTP)', bp: "Seaman's book", coc: 'COC / COP certificate', bst: 'BST / other certificate', mcu: 'Medical check-up',
      setuju: 'I agree that this data and these documents are stored and processed by PT Prima Armada Samudra for recruitment only, and deleted when no longer needed.',
      kirim: 'Send application', tutup: 'Close', mengirim: 'Sending…', besar: 'is too large (max 4 MB)', isi: 'Please complete the fields marked *: ', centang: 'Please tick the personal data consent.',
      ok: 'Application sent', okKet: 'Thank you. Our crewing team will review your application and contact you if suitable.', lain: 'Other / none',
      tombolUmum: 'Send a general application', ketUmum: 'Apply online with your documents (CV, ID card, seaman\'s book, certificates).' },
    zh: { judul: '提交申请', umum: '一般申请', posisi: '申请职位', nama: '姓名', email: '电子邮箱', hp: '电话 / WhatsApp',
      lahir: '出生日期', domisili: '居住城市', sert: '最高适任证书', peng: '工作经验（年）', kapal: '最近任职船舶 / 职位',
      pesan: '简短留言（可选）', dok: '文件', dokKet: 'PDF、JPG 或 PNG，每个文件不超过 4 MB。', wajib: '必填',
      cv: '简历', ktp: '身份证（KTP）', bp: '海员证', coc: 'COC / COP 证书', bst: 'BST / 其他证书', mcu: '体检报告',
      setuju: '本人同意 PT Prima Armada Samudra 仅为招聘目的保存和处理上述资料及文件，不再需要时予以删除。',
      kirim: '提交申请', tutup: '关闭', mengirim: '正在提交…', besar: '过大（最大 4 MB）', isi: '请填写带 * 的栏目：', centang: '请勾选个人资料同意书。',
      ok: '申请已提交', okKet: '谢谢。我们的船员部门将审阅您的申请，如合适将与您联系。', lain: '其他 / 无',
      tombolUmum: '提交一般申请', ketUmum: '在线提交申请并上传文件（简历、身份证、海员证、证书）。' }
  };
  function teks() { return TL[LANG] || TL.en; }
  var MAKS = 4 * 1024 * 1024;
  function bacaBerkas(f) {
    return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(r.result); }; r.onerror = no; r.readAsDataURL(f); });
  }
  function lamarModal(posisi) {
    var T = teks(), ov = el('div', 'position:fixed;inset:0;background:rgba(10,34,64,.6);z-index:200;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto');
    ov.setAttribute('data-runtime', ''); ov.setAttribute('data-noedit', '');
    var box = el('form', 'background:#fff;max-width:640px;width:100%;margin:auto;padding:26px 26px 22px;border-radius:4px;box-sizing:border-box');
    box.noValidate = true;
    box.appendChild(el('h3', 'margin:0 0 4px;color:#0A2240;font-size:24px', T.judul));
    box.appendChild(el('p', 'margin:0 0 6px;color:#56697E', posisi || T.umum));
    var LBL = 'display:block;font-weight:600;font-size:14px;margin:12px 0 4px;color:#0A2240';
    var INP = 'width:100%;min-height:42px;border:1px solid #A9BACB;border-radius:3px;padding:0 12px;font:inherit;box-sizing:border-box;background:#fff';
    var grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:0 16px');
    var ins = {};
    function kolom(k, label, opsi) {
      var w = el('div'), wajib = opsi && opsi.wajib;
      var l = el('label', LBL, label + (wajib ? ' *' : '')); l.htmlFor = 'lm-' + k; w.appendChild(l);
      var e;
      if (opsi && opsi.pilihan) { e = el('select', INP); opsi.pilihan.forEach(function (o) { var op = el('option', null, o); op.value = o; e.appendChild(op); }); }
      else if (opsi && opsi.area) { e = el('textarea', INP.replace('min-height:42px', 'min-height:80px') + ';padding:10px 12px'); e.rows = 3; }
      else { e = el('input', INP); e.type = (opsi && opsi.tipe) || 'text'; }
      e.id = 'lm-' + k; if (wajib) e.required = true; if (opsi && opsi.nilai) e.value = opsi.nilai;
      if (opsi && opsi.ac) e.autocomplete = opsi.ac;
      w.appendChild(e); ins[k] = e; ins[k]._label = label; ins[k]._wajib = wajib;
      if (opsi && opsi.lebar) w.style.gridColumn = '1 / -1';
      grid.appendChild(w);
    }
    kolom('posisi', T.posisi, { wajib: true, nilai: posisi || T.umum, lebar: true });
    kolom('nama', T.nama, { wajib: true, ac: 'name' });
    kolom('email', T.email, { wajib: true, tipe: 'email', ac: 'email' });
    kolom('hp', T.hp, { wajib: true, tipe: 'tel', ac: 'tel' });
    kolom('lahir', T.lahir, { tipe: 'date' });
    kolom('domisili', T.domisili, {});
    kolom('sertifikat', T.sert, { pilihan: ['ANT-I', 'ANT-II', 'ANT-III', 'ANT-IV', 'ANT-V', 'ATT-I', 'ATT-II', 'ATT-III', 'ATT-IV', 'ATT-V', 'Rating (ANT-D / ATT-D)', T.lain] });
    kolom('pengalaman', T.peng, { tipe: 'number' });
    kolom('kapal_terakhir', T.kapal, {});
    kolom('pesan', T.pesan, { area: true, lebar: true });
    box.appendChild(grid);
    ins.sertifikat.value = T.lain;

    box.appendChild(el('h4', 'margin:20px 0 2px;color:#0A2240;font-size:16px', T.dok));
    box.appendChild(el('p', 'margin:0 0 6px;color:#56697E;font-size:13.5px', T.dokKet));
    var DOK = [['cv', T.cv, true], ['ktp', T.ktp, true], ['bp', T.bp], ['coc', T.coc], ['bst', T.bst], ['mcu', T.mcu]], berkas = {};
    var gdok = el('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:8px 16px');
    DOK.forEach(function (x) {
      var w = el('label', 'display:block;border:1px dashed #A9BACB;border-radius:3px;padding:10px 12px;cursor:pointer;font-size:14px');
      w.appendChild(el('span', 'display:block;font-weight:600;color:#0A2240', x[1] + (x[2] ? ' *' : '')));
      var f = el('input', 'margin-top:6px;font:inherit;font-size:13px;max-width:100%'); f.type = 'file'; f.accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/*';
      var info = el('span', 'display:block;font-size:12.5px;color:#56697E;margin-top:2px');
      f.addEventListener('change', function () {
        var fl = f.files && f.files[0]; info.style.color = '#56697E';
        if (!fl) { info.textContent = ''; return; }
        if (fl.size > MAKS) { info.style.color = '#B3261E'; info.textContent = fl.name + ' ' + T.besar; f.value = ''; return; }
        info.textContent = fl.name + ' · ' + Math.max(1, Math.round(fl.size / 1024)) + ' KB';
      });
      w.appendChild(f); w.appendChild(info); gdok.appendChild(w); berkas[x[0]] = { input: f, label: x[1], wajib: !!x[2] };
    });
    box.appendChild(gdok);

    var setuju = el('label', 'display:flex;gap:10px;align-items:flex-start;margin:16px 0 0;font-size:13.5px;color:#1C2733;line-height:1.55;cursor:pointer');
    var cb = el('input', 'margin-top:3px;width:18px;height:18px;flex:none'); cb.type = 'checkbox';
    setuju.appendChild(cb); setuju.appendChild(el('span', null, T.setuju + ' *'));
    box.appendChild(setuju);
    var msg = el('p', 'margin:12px 0 0;font-weight:600;color:#B3261E'); msg.setAttribute('role', 'alert'); box.appendChild(msg);
    var bar = el('div', 'display:flex;gap:10px;margin-top:14px;flex-wrap:wrap');
    var ok = el('button', 'min-height:46px;padding:0 22px;border:0;background:#C9872F;color:#fff;font:inherit;font-weight:700;cursor:pointer;border-radius:2px', T.kirim);
    var no = el('button', 'min-height:46px;padding:0 20px;border:1px solid #A9BACB;background:#fff;font:inherit;font-weight:600;cursor:pointer;border-radius:2px', T.tutup);
    ok.type = 'submit'; no.type = 'button';
    function tutup() { ov.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') tutup(); }
    document.addEventListener('keydown', esc);
    no.onclick = tutup;
    ov.addEventListener('click', function (e) { if (e.target === ov) tutup(); });
    box.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var kurang = [];
      Object.keys(ins).forEach(function (k) { if (ins[k]._wajib && !ins[k].value.trim()) kurang.push(ins[k]._label); });
      if (ins.email.value.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(ins.email.value.trim())) kurang.push(T.email);
      Object.keys(berkas).forEach(function (k) { if (berkas[k].wajib && !(berkas[k].input.files && berkas[k].input.files[0])) kurang.push(berkas[k].label); });
      if (kurang.length) { msg.textContent = T.isi + kurang.join(', '); return; }
      if (!cb.checked) { msg.textContent = T.centang; return; }
      msg.textContent = ''; ok.disabled = true; ok.textContent = T.mengirim;
      var d = { bahasa: LANG, setuju: true };
      Object.keys(ins).forEach(function (k) { d[k] = ins[k].value.trim(); });
      var tugas = Object.keys(berkas).filter(function (k) { return berkas[k].input.files && berkas[k].input.files[0]; }).map(function (k) {
        var fl = berkas[k].input.files[0];
        return bacaBerkas(fl).then(function (data) { return { label: berkas[k].label, nama: fl.name, tipe: fl.type || 'application/octet-stream', ukuran: fl.size, data: data }; });
      });
      Promise.all(tugas).then(function (dok) {
        d.dokumen = dok;
        return g.PASApi ? g.PASApi.kirim('lamaran', d) : Promise.resolve(D.submit('lamaran', d));
      }).then(function () {
        box.innerHTML = '';
        box.appendChild(el('h3', 'color:#1E7A4C;margin:0 0 8px;font-size:22px', T.ok));
        box.appendChild(el('p', 'margin:0 0 16px;color:#1C2733', T.okKet));
        box.appendChild(no);
      }, function (e) {
        ok.disabled = false; ok.textContent = T.kirim;
        msg.textContent = (e && e.message) || 'Error';
      });
    });
    bar.appendChild(ok); bar.appendChild(no); box.appendChild(bar); ov.appendChild(box); document.body.appendChild(ov); ins.nama.focus();
  }
  g.PASLamar = lamarModal;

  /* ---- halaman Kontak: formulir permintaan penawaran ---- */
  function wireKontak() {
    var nm = document.getElementById('f-nama'); if (!nm) return;
    var map = { nama: 'f-nama', perusahaan: 'f-pt', email: 'f-email', hp: 'f-hp', muat: 'f-asal', bongkar: 'f-tujuan', muatan: 'f-muatan', volume: 'f-volume', tanggal: 'f-tgl', pesan: 'f-pesan' };
    var btn = nm.closest('section').querySelector('button'), en = LANG !== 'id';
    var msg = el('p', 'margin:12px 0 0;font-weight:600'); btn.parentNode.appendChild(msg);
    btn.addEventListener('click', function () {
      var d = {}; Object.keys(map).forEach(function (k) { d[k] = document.getElementById(map[k]).value.trim(); });
      if (!d.nama || !(d.email || d.hp)) { msg.style.color = '#B3261E'; msg.textContent = en ? 'Please fill in your name and an email or phone number.' : 'Isi nama lengkap dan minimal email atau nomor HP.'; return; }
      d.bahasa = LANG;
      var selesai = function () {
        Object.keys(map).forEach(function (k) { document.getElementById(map[k]).value = ''; });
        msg.style.color = '#1E7A4C'; msg.textContent = LANG === 'zh' ? '谢谢。我们已收到您的询价。' : (en ? 'Thank you. Your request has been received.' : 'Terima kasih. Permintaan Anda sudah kami terima.');
        btn.disabled = false;
      };
      var galat = function (e) { msg.style.color = '#B3261E'; msg.textContent = (en ? 'Could not send: ' : 'Gagal mengirim: ') + ((e && e.message) || e); btn.disabled = false; };
      btn.disabled = true;
      if (g.PASApi) g.PASApi.kirim('pesan', d).then(selesai, galat);
      else { try { D.submit('pesan', d); selesai(); } catch (e) { galat(e); } }
    });
  }

  /* ---- blok tambahan (semua halaman) ---- */
  function renderBlok() {
    var ft = document.querySelector('footer'); if (!ft) return;
    list('blok').forEach(function (b) {
      if (b.halaman !== SLUG || (b.bahasa && b.bahasa !== 'semua' && b.bahasa !== LANG)) return;
      var s = el('section', 'background:#F3F7FA'), w = el('div', 'max-width:1200px;margin:0 auto;padding:56px 32px');
      if (b.judul) w.appendChild(el('h2', 'margin:0 0 14px;color:#0A2240;font-size:32px;line-height:1.2', b.judul));
      if (b.gambar) { var im = el('img', 'max-width:100%;max-height:420px;display:block;margin:0 0 16px;border-radius:3px'); im.src = img(b.gambar); im.alt = b.judul || ''; w.appendChild(im); }
      (b.isi || '').split(/\n\s*\n/).forEach(function (p) { if (p.trim()) w.appendChild(el('p', 'margin:0 0 12px;max-width:820px', p.trim())); });
      s.appendChild(w); ft.parentNode.insertBefore(s, ft);
    });
  }

  function init() {
    if (!SLUG) return;
    if (SLUG === 'media') renderBerita();
    if (SLUG === 'karir') renderLowongan();
    if (SLUG === 'kontak') wireKontak();
    renderBlok();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
