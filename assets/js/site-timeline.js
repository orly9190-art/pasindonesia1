/*
 * PT Prima Armada Samudra - garis waktu milestone (halaman Tentang Kami).
 * Tombol tahun untuk menyaring, dan animasi kartu serta bar armada saat digulir.
 * Tombol tahun dibuat ulang dari kartu yang ada, jadi milestone baru (Mode Edit:
 * "+ Tambah" pada kartu) otomatis punya tombol tahunnya sendiri.
 * Tanpa skrip ini semua kartu tetap tampil lengkap.
 */
(function () {
  'use strict';
  var wrap = document.querySelector('.tl-wrap');
  if (!wrap) return;
  var pillBox = document.querySelector('.tl-pills');
  var gerak = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var pilihan = 'all';

  function items() { return Array.prototype.slice.call(wrap.querySelectorAll('.tl-item')); }
  function pills() { return pillBox ? Array.prototype.slice.call(pillBox.querySelectorAll('.tl-pill')) : []; }

  function tahunDari(it) {
    var y = it.querySelector('.tl-year');
    var t = y ? y.textContent.replace(/\s+/g, ' ').trim() : '';
    var m = /\d{4}/.exec(t);
    return m ? m[0] : (t || it.getAttribute('data-year') || '');
  }

  function sisi() {
    var n = 0;
    items().forEach(function (it) {
      if (it.hidden) return;
      it.classList.toggle('kanan', n % 2 === 1);
      n++;
    });
  }

  function saring(tahun) {
    pilihan = tahun;
    pills().forEach(function (p) {
      var on = p.getAttribute('data-year') === tahun;
      p.classList.toggle('on', on);
      p.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    items().forEach(function (it) { it.hidden = tahun !== 'all' && it.getAttribute('data-year') !== tahun; });
    sisi();
  }

  // Samakan tombol tahun dengan kartu yang ada (tombol lama dipakai ulang agar teksnya tetap).
  function susunPill() {
    if (!pillBox) return;
    var tahun = [];
    items().forEach(function (it) { var y = tahunDari(it); it.setAttribute('data-year', y); if (y && tahun.indexOf(y) < 0) tahun.push(y); });
    var ada = {};
    pills().forEach(function (p) { ada[p.getAttribute('data-year')] = p; });
    var semua = ada.all;
    pills().forEach(function (p) { if (p !== semua) p.remove(); });
    tahun.forEach(function (y) {
      var p = ada[y];
      if (!p) {
        p = document.createElement('button');
        p.type = 'button'; p.className = 'tl-pill'; p.setAttribute('data-year', y); p.setAttribute('aria-pressed', 'false');
        p.textContent = y;
      }
      pillBox.appendChild(p);
    });
    if (pilihan !== 'all' && tahun.indexOf(pilihan) < 0) pilihan = 'all';
    saring(pilihan);
  }

  if (pillBox) pillBox.addEventListener('click', function (ev) {
    var p = ev.target.closest('.tl-pill');
    if (!p) return;
    if (document.body.hasAttribute('data-ed-aktif') || p.isContentEditable || p.querySelector('[contenteditable="true"]')) return;
    saring(p.getAttribute('data-year'));
  });

  var sisa = [];
  function cek() {
    var batas = window.innerHeight * 0.9;
    sisa = sisa.filter(function (it) {
      if (it.getBoundingClientRect().top < batas) { it.classList.add('in'); return false; }
      return true;
    });
  }
  if (gerak) {
    document.documentElement.classList.add('tl-js');
    sisa = items();
    window.addEventListener('scroll', cek, { passive: true });
    window.addEventListener('resize', cek);
    setTimeout(cek, 60);
    // pengaman: jika karena sesuatu tidak terpicu, tampilkan semua
    setTimeout(function () { items().forEach(function (it) { it.classList.add('in'); }); }, 8000);
  }

  susunPill();
  // dipanggil saat kotak ditambah / dihapus / digeser atau tahun diubah di Mode Edit
  document.addEventListener('pas-daftar', function () {
    items().forEach(function (it) { it.classList.add('in'); });
    susunPill();
  });
})();
