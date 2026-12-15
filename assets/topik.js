/* Pilihan topik in-house training: cari, saring, lalu teruskan ke WhatsApp dan formulir */
(function () {
  var bar = document.querySelector('.tp-bar');
  if (!bar) return;
  var dipilih = [];
  var tombol = [].slice.call(document.querySelectorAll('.tp-add'));
  var kolom = document.getElementById('f-topik'), terakhir = '';

  function perbarui() {
    tombol.forEach(function (b) {
      var on = dipilih.indexOf(b.getAttribute('data-topik')) !== -1;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.closest('[data-card]').classList.toggle('on', on);
    });
    bar.hidden = !dipilih.length;
    document.body.classList.toggle('ada-topik', !!dipilih.length);
    bar.querySelector('.tp-n').textContent = dipilih.length + ' topik dipilih';
    bar.querySelector('.tp-names').textContent = dipilih.join(', ');
    var teks = dipilih.join(', ');
    // jangan menimpa tulisan pengunjung
    if (kolom && (kolom.value === terakhir || !kolom.value)) { kolom.value = teks; terakhir = teks; }
    document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
      try {
        var u = new URL(a.href), t = u.searchParams.get('text') || '';
        a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(t.replace(/(^|\n)Topik: [^\n]*/, '$1Topik: ' + teks));
      } catch (e) {}
    });
  }
  tombol.forEach(function (b) {
    b.addEventListener('click', function () {
      var t = b.getAttribute('data-topik'), i = dipilih.indexOf(t);
      if (i === -1) dipilih.push(t); else dipilih.splice(i, 1);
      perbarui();
    });
  });
  bar.querySelector('.tp-clear').addEventListener('click', function () { dipilih = []; perbarui(); });

  var cari = document.getElementById('tp-cari'), kat = 'semua';
  var tabs = [].slice.call(document.querySelectorAll('.tp-tab'));
  var grup = [].slice.call(document.querySelectorAll('.tp-group'));
  function saring() {
    var q = cari.value.trim().toLowerCase(), ada = 0;
    grup.forEach(function (g) {
      var cocokKat = q || kat === 'semua' || g.getAttribute('data-cat') === kat, n = 0;
      var judul = g.querySelector('.tp-cat').textContent.toLowerCase();
      g.querySelectorAll('.tp-row').forEach(function (r) {
        var ok = cocokKat && (!q || (r.textContent + ' ' + judul).toLowerCase().indexOf(q) !== -1);
        r.hidden = !ok; if (ok) n++;
      });
      g.hidden = !n; ada += n;
    });
    document.querySelector('.tp-empty').hidden = ada > 0;
  }
  function pilihTab(k) {
    kat = k;
    tabs.forEach(function (t) { var on = t.getAttribute('data-cat') === k; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    saring();
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { cari.value = ''; pilihTab(t.getAttribute('data-cat')); }); });
  cari.addEventListener('input', function () { if (cari.value && kat !== 'semua') pilihTab('semua'); else saring(); });
  pilihTab('ops');
})();
