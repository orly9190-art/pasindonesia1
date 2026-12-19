;
  var bingkai = document.getElementById('halaman');
  var kunciAktif = null;

  function tukar(teks, awal, peta) {
    Object.keys(peta).forEach(function (k) { teks = teks.split(awal + k + '__').join(peta[k]); });
    return teks;
  }

  function rakit(kunci) {
    var h = HALAMAN[kunci];
    h = tukar(h, '__CSS__', CSS);
    h = tukar(h, '__JS__', JS);
    h = tukar(h, '__IMG__', IMG);
    return h;
  }

  function kunciDariHash() {
    var x = (location.hash || '').replace(/^#/, '');
    if (x === 'admin') return 'admin';
    var m = /^(en|id|zh)-([a-z]+)$/.exec(x);
    if (m && HALAMAN[m[1] + '/' + m[2]]) return m[1] + '/' + m[2];
    return 'en/index';
  }

  function hashDariKunci(k) { return k === 'admin' ? 'admin' : k.replace('/', '-'); }

  function tampilkan() {
    var k = kunciDariHash();
    if (k === kunciAktif) return;
    kunciAktif = k;
    bingkai.srcdoc = rakit(k);
  }

  function folderDari(k) { return k === 'admin' ? 'admin/' : (k.indexOf('en/') === 0 ? '' : k.split('/')[0] + '/'); }

  function normal(jalur) {
    var bagian = [];
    jalur.split('/').forEach(function (p) {
      if (p === '..') bagian.pop();
      else if (p && p !== '.') bagian.push(p);
    });
    return bagian.join('/');
  }

  function kunciDariHref(href, dari) {
    var bersih = href.split('#')[0].split('?')[0];
    if (!/\.html$/.test(bersih)) return null;
    var j = normal(folderDari(dari || kunciAktif) + bersih);
    if (j === 'admin/index.html') return 'admin';
    var m = /^(?:(id|zh)\/)?([a-z]+)\.html$/.exec(j);
    if (!m) return null;
    var k = (m[1] || 'en') + '/' + m[2];
    return HALAMAN[k] ? k : null;
  }

  bingkai.addEventListener('load', function () {
    var doc;
    try { doc = bingkai.contentDocument; } catch (e) { return; }
    if (!doc) return;
    if (doc.title) document.title = doc.title;
    doc.addEventListener('click', function (ev) {
      if (ev.defaultPrevented) return;
      var a = ev.target.closest && ev.target.closest('a[href]');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (/^(https?:|mailto:|tel:)/i.test(href)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); return; }
      if (href.charAt(0) === '#') {
        // srcdoc memakai alamat induk sebagai dasar, jadi tautan "#..." harus diarahkan manual
        ev.preventDefault();
        try { doc.defaultView.location.hash = href; } catch (e) { /* abaikan */ }
        return;
      }
      var k = kunciDariHref(href);
      if (!k) return;
      ev.preventDefault();
      location.hash = hashDariKunci(k);
    });
  });

  // halaman di dalam bingkai meminta pindah halaman (mis. Alt+Shift+L ke admin);
  // dijalankan dari sini agar diizinkan saat dibuka lewat Google Apps Script
  window.addEventListener('message', function (ev) {
    var d = ev.data;
    if (!d || typeof d.pasBuka !== 'string' || ev.source !== bingkai.contentWindow) return;
    if (d.pasBuka === 'admin' || HALAMAN[d.pasBuka]) location.hash = hashDariKunci(d.pasBuka);
  });

  window.__PASBUNDLE = {
    img: function (nama) { return IMG[nama] || null; },
    js: function (nama) { return JS[nama] || null; },
    resolve: function (href, dari) { return kunciDariHref(href, dari); },
    page: function (kunci) { return rakit(kunci); },

    // kembalikan salinan halaman ke bentuk berkas GitHub sebelum diunduh
    restore: function (akar, kunci) {
      var awalan = (kunci.indexOf('en/') !== 0) ? '../' : '';
      Array.prototype.forEach.call(akar.querySelectorAll('[data-bundle-boot]'), function (x) { x.remove(); });
      Array.prototype.forEach.call(akar.querySelectorAll('script[data-bundle-src]'), function (x) {
        var baru = x.ownerDocument.createElement('script');
        baru.setAttribute('src', awalan + x.getAttribute('data-bundle-src'));
        Array.prototype.forEach.call(x.attributes, function (at) {
          if (at.name !== 'data-bundle-src') baru.setAttribute(at.name, at.value);
        });
        x.parentNode.replaceChild(baru, x);
      });
      Array.prototype.forEach.call(akar.querySelectorAll('style[data-bundle-href]'), function (x) {
        var l = x.ownerDocument.createElement('link');
        l.setAttribute('rel', 'stylesheet');
        l.setAttribute('href', awalan + x.getAttribute('data-bundle-href'));
        x.parentNode.replaceChild(l, x);
      });
      Array.prototype.forEach.call(akar.querySelectorAll('img[data-bundle-img]'), function (x) {
        var asal = x.getAttribute('data-bundle-img');
        var nama = asal.split('/').pop();
        if (x.getAttribute('src') === IMG[nama]) x.setAttribute('src', awalan + asal);
        x.removeAttribute('data-bundle-img');
      });
      Array.prototype.forEach.call(akar.querySelectorAll('link[data-bundle-icon]'), function (x) {
        x.setAttribute('href', awalan + x.getAttribute('data-bundle-icon'));
        x.removeAttribute('data-bundle-icon');
      });
    },

    // simpan berkas: lewat kemampuan unduh Claude bila tersedia, selain itu unduhan biasa
    save: function (nama, isi) {
      var c = window.claude;
      if (c && c.use) {
        return c.use('downloads').then(function (dl) {
          if (!dl) return Promise.reject({ code: 'unavailable' });
          return dl.save({ filename: nama, data: isi }).then(function () { return true; });
        });
      }
      return new Promise(function (ok) {
        var url = URL.createObjectURL(new Blob([isi], { type: /\.json$/.test(nama) ? 'application/json' : 'text/html;charset=utf-8' }));
        var a = document.createElement('a');
        a.href = url; a.download = nama;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        ok(true);
      });
    }
  };

  window.addEventListener('hashchange', tampilkan);
  tampilkan();
})();
</script>
</body>
</html>
