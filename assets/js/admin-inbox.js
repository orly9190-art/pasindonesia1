/*
 * Panel admin: KOTAK MASUK customer (permintaan penawaran) dan pelamar (lamaran kerja).
 * Data lewat PASApi, jadi sama untuk mode demo dan mode Google.
 * Yang terlihat bergantung hak: inbox.customer / inbox.pelamar / inbox.dokumen / inbox.proses.
 */
(function () {
  'use strict';
  var A = window.PASAdmin, h = A.h, API = window.PASApi;
  var JUDUL = { pesan: 'Inbox customer', lamaran: 'Inbox pelamar' };
  var SUB = {
    pesan: 'Permintaan penawaran dari formulir di halaman Kontak.',
    lamaran: 'Lamaran kerja dari halaman Karir, lengkap dengan dokumen pelamar.'
  };
  var WARNA = {
    'Baru': ['#FBEBD0', '#7A4F10'], 'Diproses': ['#DCEBFA', '#13508C'], 'Penawaran dikirim': ['#E8E2FA', '#4B3A8C'],
    'Selesai': ['#DDF1E6', '#1E7A4C'], 'Batal': ['#ECEFF3', '#56697E'],
    'Disaring': ['#DCEBFA', '#13508C'], 'Interview': ['#E8E2FA', '#4B3A8C'], 'Diterima': ['#DDF1E6', '#1E7A4C'], 'Ditolak': ['#F8E1DF', '#B3261E']
  };

  var css = document.createElement('style');
  css.textContent =
    '.ib-ring{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin:0 0 22px}' +
    '.ib-kartu{background:#fff;border:1px solid var(--line);border-radius:4px;padding:18px 20px;text-decoration:none;color:inherit;display:block}' +
    '.ib-kartu:hover{border-color:var(--gold)}.ib-kartu h3{margin:0 0 4px;color:var(--navy);font-size:18px}' +
    '.ib-kartu .angka{font-size:34px;font-weight:700;color:var(--gold);line-height:1.1}.ib-kartu .ket{color:var(--mut);font-size:14px}' +
    '.ib-kartu .bar{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}' +
    '.ib-pill{display:inline-block;padding:3px 10px;border-radius:12px;font-size:12.5px;font-weight:700;white-space:nowrap}' +
    '.ib-saring{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 12px}' +
    '.ib-saring button{border:1px solid #BCCBDA;background:#fff;border-radius:16px;padding:6px 12px;font-weight:600;font-size:13.5px;min-height:34px}' +
    '.ib-saring button.on{background:var(--navy);border-color:var(--navy);color:#fff}' +
    '.ib-saring input{flex:1 1 220px;min-height:38px;border:1px solid #BCCBDA;border-radius:2px;padding:0 12px}' +
    '.ib-tab{width:100%;border-collapse:collapse;background:#fff;border:1px solid var(--line)}' +
    '.ib-tab th,.ib-tab td{padding:11px 12px;text-align:left;border-bottom:1px solid var(--line);font-size:14.5px;vertical-align:top}' +
    '.ib-tab th{background:var(--bg);color:var(--navy);font-size:12px;letter-spacing:1px;text-transform:uppercase}' +
    '.ib-tab tbody tr{cursor:pointer}.ib-tab tbody tr:hover{background:#FAFCFE}.ib-tab tr.baru td:first-child{border-left:3px solid var(--gold)}' +
    '.ib-tab .kecil{display:block;color:var(--mut);font-size:13px}.ib-contoh{font-size:11px;font-weight:700;color:#7A4F10;background:#FFF1D6;border-radius:8px;padding:1px 6px;margin-left:6px}' +
    '.ib-mov{position:fixed;inset:0;background:rgba(10,34,64,.55);z-index:90;display:flex;justify-content:flex-end}' +
    '.ib-laci{background:#fff;width:min(680px,100%);height:100%;overflow:auto;padding:24px 26px 40px;box-shadow:-10px 0 40px rgba(0,0,0,.25)}' +
    '.ib-laci h2{margin:0 0 2px;color:var(--navy);font-size:24px}.ib-laci .sub{color:var(--mut);margin:0 0 14px}' +
    '.ib-dl{display:grid;grid-template-columns:170px 1fr;gap:6px 14px;margin:0 0 18px;font-size:14.5px}.ib-dl dt{color:var(--mut)}.ib-dl dd{margin:0;font-weight:600;color:var(--ink);word-break:break-word}' +
    '.ib-sek{margin:20px 0 8px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--gold)}' +
    '.ib-dok{display:flex;align-items:center;gap:10px;padding:9px 12px;border:1px solid var(--line);border-radius:3px;margin-bottom:6px;flex-wrap:wrap}' +
    '.ib-dok b{flex:1 1 200px;color:var(--navy)}.ib-dok span{color:var(--mut);font-size:13px}' +
    '.ib-st{display:flex;flex-wrap:wrap;gap:6px}.ib-st button{border:1px solid #BCCBDA;background:#fff;border-radius:16px;padding:6px 12px;font-weight:700;font-size:13px;min-height:34px}' +
    '.ib-st button.on{color:#fff}' +
    '.ib-cat{border-left:3px solid var(--line);padding:4px 0 4px 12px;margin:0 0 10px;font-size:14.5px}.ib-cat small{display:block;color:var(--mut);font-size:12.5px}' +
    '.ib-laci textarea{width:100%;min-height:70px;border:1px solid #BCCBDA;border-radius:2px;padding:10px 12px;font:inherit}' +
    '.ib-pratinjau{margin-top:10px;border:1px solid var(--line);border-radius:3px;overflow:hidden;background:#F3F7FA}' +
    '.ib-pratinjau iframe{width:100%;height:480px;border:0;display:block}.ib-pratinjau img{max-width:100%;display:block;margin:auto}' +
    '.ib-tab .hp{display:none}@media (max-width:700px){.ib-tab .hp{display:block;margin-top:6px}.ib-tab .st{display:none}.ib-dl{grid-template-columns:1fr}.ib-dl dt{margin-top:6px}.ib-tab .opt{display:none}}';
  document.head.appendChild(css);

  function pill(st) {
    var w = WARNA[st] || ['#ECEFF3', '#56697E'];
    return h('span', { class: 'ib-pill', style: 'background:' + w[0] + ';color:' + w[1], text: st });
  }
  function tgl(v, jam) {
    if (!v) return '—';
    var d = new Date(v);
    return jam === false ? d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) :
      d.toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function jenisBoleh() { return ['pesan', 'lamaran'].filter(function (j) { return API.boleh(API.IZIN_INBOX[j]); }); }
  function waLink(hp) {
    var n = String(hp || '').replace(/[^0-9]/g, '');
    if (!n) return null;
    if (n.charAt(0) === '0') n = '62' + n.slice(1);
    return 'https://wa.me/' + n;
  }
  function simpanBerkas(nama, isi, tipe) {
    var B = window.parent !== window && window.parent.__PASBUNDLE;
    if (B) return B.save(nama, typeof isi === 'string' ? isi : isi);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(isi instanceof Blob ? isi : new Blob([isi], { type: tipe || 'text/plain;charset=utf-8' }));
    a.download = nama; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    return Promise.resolve(true);
  }
  function dataKeBlob(uri) {
    var p = uri.split(','), tipe = (/data:([^;]+)/.exec(p[0]) || [])[1] || 'application/octet-stream';
    var bin = atob(p[1] || ''), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: tipe });
  }

  /* ------------------------------------------------------------ ringkasan di dashboard */
  function ringkasan() {
    var J = jenisBoleh();
    if (!J.length) return null;
    var wadah = h('div', { class: 'ib-ring' });
    J.forEach(function (j) {
      var k = h('a', { class: 'ib-kartu', href: '#inbox/' + j }, h('h3', { text: JUDUL[j] }), h('div', { class: 'ket', text: 'Memuat…' }));
      wadah.appendChild(k);
      API.inbox(j).then(function (list) {
        var hit = {}; list.forEach(function (x) { hit[x.status] = (hit[x.status] || 0) + 1; });
        while (k.childNodes.length > 1) k.removeChild(k.lastChild);
        k.appendChild(h('div', { class: 'angka', text: String(hit.Baru || 0) }));
        k.appendChild(h('div', { class: 'ket', text: 'baru belum diproses · ' + list.length + ' total' }));
        k.appendChild(h('div', { class: 'bar' }, API.STATUS[j].filter(function (s) { return hit[s]; }).map(function (s) {
          var p = pill(s + ' ' + hit[s]); p.style.background = (WARNA[s] || [])[0]; p.style.color = (WARNA[s] || [])[1]; return p;
        })));
      }, function (e) { k.lastChild.textContent = e.message; });
    });
    if (API.mode === 'demo' && API.boleh('user.kelola')) {
      var ada = API.adaContoh();
      wadah.appendChild(h('div', { class: 'ib-kartu', style: 'cursor:default' },
        h('h3', { text: 'Data contoh' }),
        h('div', { class: 'ket', text: ada ? 'Inbox berisi pelamar dan customer contoh (bertanda "contoh") untuk mencoba fitur.' : 'Data contoh sudah dihapus.' }),
        h('div', { class: 'bar' },
          h('button', { type: 'button', class: 'btn btn-line btn-sm', text: ada ? 'Hapus data contoh' : 'Isi data contoh lagi',
            onclick: function () { if (ada) API.hapusContoh(); else API.isiContoh(); A.toast(ada ? 'Data contoh dihapus.' : 'Data contoh diisi.'); A.route(); } }))));
    }
    return wadah;
  }
  function hitungBaru(cb) {
    jenisBoleh().forEach(function (j) {
      API.inbox(j).then(function (list) { cb(j, list.filter(function (x) { return x.status === 'Baru'; }).length); }, function () {});
    });
  }

  /* ------------------------------------------------------------ daftar */
  var saringan = { pesan: 'Semua', lamaran: 'Semua' }, kata = { pesan: '', lamaran: '' };

  function view(jenis) {
    var isi = h('div', null, h('p', { style: 'color:#56697E', text: 'Memuat…' }));
    A.shell('inbox/' + jenis, JUDUL[jenis], [
      h('p', { class: 'eyebrow', text: 'Kotak masuk' }),
      h('h1', { class: 'pt', text: JUDUL[jenis] }),
      h('p', { class: 'lead', text: SUB[jenis] + (API.boleh('inbox.proses') ? ' Klik baris untuk membuka detail, mengubah status, dan menulis catatan.' : ' Anda bisa melihat saja (tanpa hak memproses).') }),
      isi
    ]);
    API.inbox(jenis).then(function (list) { gambar(jenis, list, isi); }, function (e) { isi.innerHTML = ''; isi.appendChild(h('div', { class: 'note', text: e.message })); });
  }

  function gambar(jenis, list, isi) {
    isi.innerHTML = '';
    var hit = { Semua: list.length };
    list.forEach(function (x) { hit[x.status] = (hit[x.status] || 0) + 1; });
    var bar = h('div', { class: 'ib-saring' });
    ['Semua'].concat(API.STATUS[jenis]).forEach(function (s) {
      bar.appendChild(h('button', { type: 'button', class: saringan[jenis] === s ? 'on' : '', text: s + ' (' + (hit[s] || 0) + ')',
        onclick: function () { saringan[jenis] = s; gambar(jenis, list, isi); } }));
    });
    var cari = h('input', { type: 'search', placeholder: jenis === 'lamaran' ? 'Cari nama, posisi, sertifikat…' : 'Cari nama, perusahaan, muatan…', 'aria-label': 'Cari' });
    cari.value = kata[jenis];
    bar.appendChild(cari);
    bar.appendChild(h('button', { type: 'button', text: 'Unduh Excel (.csv)', onclick: function () { unduhCsv(jenis, list); } }));
    isi.appendChild(bar);

    var tb = h('tbody');
    var tabel = h('div', { style: 'overflow-x:auto' }, h('table', { class: 'ib-tab' },
      h('thead', null, h('tr', null,
        h('th', { text: 'Nama' }),
        h('th', { text: jenis === 'lamaran' ? 'Posisi' : 'Perusahaan' }),
        h('th', { class: 'opt', text: jenis === 'lamaran' ? 'Sertifikat · pengalaman' : 'Muatan · volume' }),
        h('th', { class: 'st', text: 'Status' }),
        h('th', { class: 'opt', text: 'Masuk' }))),
      tb));
    isi.appendChild(tabel);
    var kosong = h('p', { style: 'color:#56697E;margin:14px 0', text: 'Tidak ada data yang cocok.' });
    isi.appendChild(kosong);

    function isiBaris() {
      tb.innerHTML = '';
      var q = kata[jenis].toLowerCase(), n = 0;
      list.forEach(function (x) {
        if (saringan[jenis] !== 'Semua' && x.status !== saringan[jenis]) return;
        if (q && JSON.stringify([x.nama, x.perusahaan, x.posisi, x.muatan, x.sertifikat, x.email, x.hp, x.domisili]).toLowerCase().indexOf(q) < 0) return;
        n++;
        var nama = h('td', null, h('b', { text: x.nama || '—' }), x.contoh ? h('span', { class: 'ib-contoh', text: 'contoh' }) : null,
          h('span', { class: 'kecil', text: x.email || x.hp || '' }), h('span', { class: 'hp' }, pill(x.status)));
        var kedua = jenis === 'lamaran'
          ? h('td', null, x.posisi || '—', h('span', { class: 'kecil', text: (x.dokumen || []).length + ' dokumen' }))
          : h('td', { text: x.perusahaan || '—' });
        var ketiga = jenis === 'lamaran'
          ? h('td', { class: 'opt', text: [x.sertifikat, x.pengalaman ? x.pengalaman + ' th' : ''].filter(Boolean).join(' · ') || '—' })
          : h('td', { class: 'opt', text: [x.muatan, x.volume ? x.volume + ' MT' : ''].filter(Boolean).join(' · ') || '—' });
        tb.appendChild(h('tr', { class: x.status === 'Baru' ? 'baru' : '', tabindex: '0',
          onclick: function () { detail(jenis, x, list, isi); },
          onkeydown: function (e) { if (e.key === 'Enter') detail(jenis, x, list, isi); } },
          nama, kedua, ketiga, h('td', { class: 'st' }, pill(x.status)), h('td', { class: 'opt', text: tgl(x.dibuat) })));
      });
      kosong.hidden = n > 0;
    }
    cari.addEventListener('input', function () { kata[jenis] = cari.value; isiBaris(); });
    isiBaris();
  }

  function unduhCsv(jenis, list) {
    var kol = jenis === 'lamaran'
      ? [['dibuat', 'Masuk'], ['status', 'Status'], ['nama', 'Nama'], ['posisi', 'Posisi'], ['email', 'Email'], ['hp', 'HP'], ['lahir', 'Tgl lahir'], ['domisili', 'Domisili'], ['sertifikat', 'Sertifikat'], ['pengalaman', 'Pengalaman (th)'], ['kapal_terakhir', 'Kapal terakhir'], ['pesan', 'Pesan'], ['dokumen', 'Dokumen']]
      : [['dibuat', 'Masuk'], ['status', 'Status'], ['nama', 'Nama'], ['perusahaan', 'Perusahaan'], ['email', 'Email'], ['hp', 'HP'], ['muat', 'Pelabuhan muat'], ['bongkar', 'Pelabuhan bongkar'], ['muatan', 'Muatan'], ['volume', 'Volume (MT)'], ['tanggal', 'Tanggal muat'], ['pesan', 'Keterangan']];
    function sel(v) { v = v == null ? '' : String(v); return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
    var baris = ['sep=;', kol.map(function (k) { return k[1]; }).join(';')];
    list.forEach(function (x) {
      baris.push(kol.map(function (k) {
        var v = x[k[0]];
        if (k[0] === 'dibuat') v = tgl(v);
        if (k[0] === 'dokumen') v = (v || []).map(function (f) { return f.label; }).join(', ');
        return sel(v);
      }).join(';'));
    });
    var nama = (jenis === 'lamaran' ? 'inbox-pelamar-' : 'inbox-customer-') + new Date().toISOString().slice(0, 10) + '.csv';
    simpanBerkas(nama, '﻿' + baris.join('\r\n'), 'text/csv;charset=utf-8');
    API.catat('Unduh inbox', JUDUL[jenis] + ' (' + list.length + ' baris)');
  }

  /* ------------------------------------------------------------ detail (laci kanan) */
  function detail(jenis, x, list, isiDaftar) {
    var ov = h('div', { class: 'ib-mov' });
    var laci = h('div', { class: 'ib-laci', role: 'dialog', 'aria-modal': 'true', 'aria-label': x.nama });
    function tutup() { ov.remove(); document.removeEventListener('keydown', esc); }
    function esc(e) { if (e.key === 'Escape') tutup(); }
    document.addEventListener('keydown', esc);
    ov.addEventListener('click', function (e) { if (e.target === ov) tutup(); });

    laci.appendChild(h('div', { style: 'display:flex;justify-content:space-between;gap:10px;align-items:flex-start' },
      h('div', null,
        h('h2', { text: x.nama || '—' }),
        h('p', { class: 'sub', text: (jenis === 'lamaran' ? x.posisi : x.perusahaan) + ' · masuk ' + tgl(x.dibuat) })),
      h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Tutup ✕', onclick: tutup })));
    laci.appendChild(h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:0 0 6px' },
      pill(x.status), x.contoh ? h('span', { class: 'ib-contoh', style: 'margin:0', text: 'data contoh' }) : null));

    var hub = h('div', { class: 'actions', style: 'margin:12px 0 4px;display:flex;gap:8px;flex-wrap:wrap' });
    if (x.email) hub.appendChild(h('a', { class: 'btn btn-line btn-sm', href: 'mailto:' + x.email, target: '_blank', rel: 'noopener', text: 'Email' }));
    if (waLink(x.hp)) hub.appendChild(h('a', { class: 'btn btn-line btn-sm', href: waLink(x.hp), target: '_blank', rel: 'noopener', text: 'WhatsApp' }));
    if (x.hp) hub.appendChild(h('a', { class: 'btn btn-line btn-sm', href: 'tel:' + String(x.hp).replace(/[^0-9+]/g, ''), text: 'Telepon' }));
    laci.appendChild(hub);

    var F = jenis === 'lamaran'
      ? [['posisi', 'Posisi'], ['email', 'Email'], ['hp', 'HP / WhatsApp'], ['lahir', 'Tanggal lahir'], ['domisili', 'Domisili'], ['sertifikat', 'Sertifikat keahlian'], ['pengalaman', 'Pengalaman (tahun)'], ['kapal_terakhir', 'Kapal / posisi terakhir'], ['pesan', 'Pesan'], ['bahasa', 'Bahasa formulir'], ['setuju', 'Persetujuan data pribadi']]
      : [['perusahaan', 'Perusahaan'], ['email', 'Email'], ['hp', 'HP / WhatsApp'], ['muat', 'Pelabuhan muat'], ['bongkar', 'Pelabuhan bongkar'], ['muatan', 'Jenis muatan'], ['volume', 'Volume (MT)'], ['tanggal', 'Tanggal muat'], ['pesan', 'Keterangan'], ['bahasa', 'Bahasa formulir']];
    laci.appendChild(h('p', { class: 'ib-sek', text: 'Data' }));
    var dl = h('dl', { class: 'ib-dl' });
    F.forEach(function (f) {
      var v = x[f[0]];
      if (f[0] === 'lahir' && v) v = tgl(v, false);
      if (f[0] === 'setuju') v = v ? 'Ya, disetujui saat mengirim' : 'Tidak tercatat';
      if (f[0] === 'bahasa' && v) v = { id: 'Indonesia', en: 'Inggris', zh: 'China' }[v] || v;
      dl.appendChild(h('dt', { text: f[1] })); dl.appendChild(h('dd', { text: v == null || v === '' ? '—' : String(v) }));
    });
    laci.appendChild(dl);

    if (jenis === 'lamaran') {
      laci.appendChild(h('p', { class: 'ib-sek', text: 'Dokumen (' + (x.dokumen || []).length + ')' }));
      var pratinjau = h('div', { class: 'ib-pratinjau', hidden: true });
      if (!(x.dokumen || []).length) laci.appendChild(h('p', { style: 'color:#56697E;margin:0', text: 'Tidak ada dokumen.' }));
      (x.dokumen || []).forEach(function (f, i) {
        var baris = h('div', { class: 'ib-dok' }, h('b', { text: f.label || f.nama }), h('span', { text: f.nama + (f.ukuran ? ' · ' + Math.max(1, Math.round(f.ukuran / 1024)) + ' KB' : '') }));
        if (!API.boleh('inbox.dokumen')) baris.appendChild(h('span', { text: 'Tidak ada hak membuka dokumen' }));
        else if (f.ada === false) baris.appendChild(h('span', { text: f.catatan || 'Isi berkas tidak tersedia' }));
        else {
          baris.appendChild(h('button', { type: 'button', class: 'btn btn-line btn-sm', text: 'Lihat', onclick: function () {
            API.dokumen(x.id, i).then(function (d) {
              pratinjau.innerHTML = ''; pratinjau.hidden = false;
              var url = URL.createObjectURL(dataKeBlob(d.data));
              if (/^image\//.test(d.tipe)) pratinjau.appendChild(h('img', { src: url, alt: f.label }));
              else {
                pratinjau.appendChild(h('p', { style: 'margin:0;padding:8px 12px;font-size:13px;color:#56697E;background:#fff;border-bottom:1px solid var(--line)', text: f.label + ' · bila pratinjau kosong (tergantung browser), klik Unduh.' }));
                pratinjau.appendChild(h('iframe', { src: url, title: f.label }));
              }
              pratinjau.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }, function (e) { A.toast(e.message); });
          } }));
          baris.appendChild(h('button', { type: 'button', class: 'btn btn-gold btn-sm', text: 'Unduh', onclick: function () {
            API.dokumen(x.id, i).then(function (d) { simpanBerkas(d.nama, dataKeBlob(d.data)); }, function (e) { A.toast(e.message); });
          } }));
        }
        laci.appendChild(baris);
      });
      laci.appendChild(pratinjau);
    }

    var proses = API.boleh('inbox.proses');
    laci.appendChild(h('p', { class: 'ib-sek', text: 'Status' }));
    var stBox = h('div', { class: 'ib-st' });
    API.STATUS[jenis].forEach(function (s) {
      var on = x.status === s, w = WARNA[s] || ['#ECEFF3', '#56697E'];
      var b = h('button', { type: 'button', class: on ? 'on' : '', text: s, disabled: !proses && !on ? true : null });
      if (on) { b.style.background = w[1]; b.style.borderColor = w[1]; }
      if (proses && !on) b.addEventListener('click', function () {
        API.ubahInbox(jenis, x.id, { status: s }).then(function () {
          x.status = s; (x.riwayat = x.riwayat || []).push({ waktu: new Date().toISOString(), user: API.sesi().user.username, status: s });
          A.toast('Status diubah ke ' + s + '.'); tutup(); gambar(jenis, list, isiDaftar); detail(jenis, x, list, isiDaftar);
        }, function (e) { A.toast(e.message); });
      });
      stBox.appendChild(b);
    });
    laci.appendChild(stBox);
    if (!proses) laci.appendChild(h('p', { style: 'color:#56697E;font-size:13.5px;margin:8px 0 0', text: 'Anda hanya bisa melihat. Hak "Proses inbox" diatur oleh Super Admin.' }));

    laci.appendChild(h('p', { class: 'ib-sek', text: 'Catatan internal' }));
    (x.catatan || []).forEach(function (c) {
      laci.appendChild(h('div', { class: 'ib-cat' }, h('small', { text: tgl(c.waktu) + ' · ' + c.user }), c.teks));
    });
    if (!(x.catatan || []).length) laci.appendChild(h('p', { style: 'color:#56697E;margin:0 0 8px', text: 'Belum ada catatan.' }));
    if (proses) {
      var ta = h('textarea', { placeholder: jenis === 'lamaran' ? 'mis. Jadwal interview, hasil cek sertifikat…' : 'mis. Sudah ditelepon, penawaran dikirim…', 'aria-label': 'Catatan baru' });
      laci.appendChild(ta);
      laci.appendChild(h('div', { style: 'margin-top:8px' }, h('button', { type: 'button', class: 'btn btn-gold btn-sm', text: 'Simpan catatan', onclick: function () {
        var t = ta.value.trim(); if (!t) return;
        API.ubahInbox(jenis, x.id, { catatan: t }).then(function () {
          (x.catatan = x.catatan || []).push({ waktu: new Date().toISOString(), user: API.sesi().user.username, teks: t });
          A.toast('Catatan tersimpan.'); tutup(); detail(jenis, x, list, isiDaftar);
        }, function (e) { A.toast(e.message); });
      } })));
    }

    laci.appendChild(h('p', { class: 'ib-sek', text: 'Riwayat status' }));
    (x.riwayat || []).forEach(function (r) {
      laci.appendChild(h('div', { class: 'ib-cat' }, h('small', { text: tgl(r.waktu) + ' · ' + r.user }), r.status));
    });

    if (API.boleh('user.kelola')) {
      var hapus = h('button', { type: 'button', class: 'btn btn-danger btn-sm', text: 'Hapus data ini' });
      hapus.addEventListener('click', function () {
        if (hapus.getAttribute('data-yakin') !== '1') { hapus.setAttribute('data-yakin', '1'); hapus.textContent = 'Klik lagi untuk menghapus permanen'; return; }
        API.hapusInbox(jenis, x.id).then(function () {
          var i = list.indexOf(x); if (i >= 0) list.splice(i, 1);
          A.toast('Data dihapus.'); tutup(); gambar(jenis, list, isiDaftar);
        }, function (e) { A.toast(e.message); });
      });
      laci.appendChild(h('div', { style: 'margin-top:26px;padding-top:16px;border-top:1px solid var(--line)' },
        h('p', { style: 'color:#56697E;font-size:13.5px;margin:0 0 8px', text: 'Khusus Super Admin: hapus permanen, mis. data lamaran yang sudah lewat masa simpan.' }), hapus));
    }

    ov.appendChild(laci);
    (document.getElementById('app') || document.body).appendChild(ov);
    window.addEventListener('hashchange', function lepas() { tutup(); window.removeEventListener('hashchange', lepas); });
    laci.focus && laci.setAttribute('tabindex', '-1');
    laci.focus();
  }

  window.PASAdminInbox = { view: view, ringkasan: ringkasan, hitungBaru: hitungBaru };
})();
