/* Cek dokumen lingkungan: jawaban singkat diteruskan ke semua tautan WhatsApp di halaman */
(function () {
  var kotak = document.getElementById('cek');
  if (!kotak) return;
  var lok = document.getElementById('ck-lok'), hasil = kotak.querySelector('.ck-hasil'), pesan = document.getElementById('f-pesan'), terakhir = '';
  var TEKS = {
    'Belum punya dokumen lingkungan': 'Gambaran awal: usaha Anda kemungkinan perlu SPPL, UKL-UPL, atau AMDAL. Penentunya jenis kegiatan (KBLI), luas, dan lokasi.',
    'Sudah punya SPPL': 'Gambaran awal: SPPL bisa cukup selama kegiatan dan skalanya tidak berubah. Kalau usaha bertambah besar, dokumennya perlu dicek ulang.',
    'Sudah punya UKL-UPL atau AMDAL': 'Gambaran awal: ada laporan pelaksanaan yang wajib disampaikan tiap enam bulan lewat SIMPEL. Kami bisa bantu menyusunnya.',
    'Belum tahu': 'Tidak masalah. Kirim data yang ada, kami bantu cek dokumen yang sudah dan belum Anda miliki.'
  };
  function nilai(n) { var e = kotak.querySelector('input[name="' + n + '"]:checked'); return e ? e.value : ''; }
  function perbarui() {
    var j = nilai('ck-jenis'), l = lok.value.trim(), st = nilai('ck-status');
    hasil.hidden = !st; hasil.textContent = TEKS[st] || '';
    document.querySelectorAll('a[href*="wa.me/"]').forEach(function (a) {
      try {
        var u = new URL(a.href);
        // kalimat sapaan asli disimpan sekali; jawaban cek hanya ditambahkan kalau diisi
        if (a.dataset.waDasar === undefined) a.dataset.waDasar = (u.searchParams.get('text') || '').split('\n')[0];
        var t = a.dataset.waDasar;
        if (j) t += '\nJenis usaha: ' + j;
        if (l) t += '\nLokasi: ' + l;
        if (st) t += '\nStatus: ' + st;
        a.href = u.origin + u.pathname + '?text=' + encodeURIComponent(t);
      } catch (e) {}
    });
    var ringkas = [j, l].filter(Boolean).join(', ');
    if (pesan && (!pesan.value || pesan.value === terakhir)) { pesan.value = ringkas; terakhir = ringkas; }
  }
  // sembunyikan tombol mengambang saat tombol utama atau formulir sedang terlihat
  var apung = document.querySelector('.wa-float'), tampak = [];
  if (apung && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = tampak.indexOf(e.target); if (e.isIntersecting && i === -1) tampak.push(e.target); if (!e.isIntersecting && i !== -1) tampak.splice(i, 1); });
      apung.classList.toggle('sembunyi', tampak.length > 0);
    });
    [kotak, document.getElementById('form-konsultasi')].forEach(function (el) { if (el) io.observe(el); });
  }
  kotak.addEventListener('change', perbarui);
  lok.addEventListener('input', perbarui);
  document.querySelectorAll('a[href="#cek"]').forEach(function (a) { a.addEventListener('click', function () { setTimeout(function () { var r = kotak.querySelector('input'); if (r) r.focus({ preventScroll: true }); }, 500); }); });
})();
