(function () {
  // menu HP
  var burger = document.querySelector('.burger'), mnav = document.querySelector('.mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var top = document.querySelector('.top');
      if (top) mnav.style.top = Math.max(0, top.getBoundingClientRect().bottom) + 'px';
      var open = mnav.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    mnav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { mnav.classList.remove('open'); }); });
  }

  // agenda: sembunyikan otomatis setelah tanggal acara lewat
  var today = new Date(); today.setHours(0, 0, 0, 0);
  document.querySelectorAll('[data-end]').forEach(function (el) {
    var d = el.getAttribute('data-end');
    if (d && new Date(d + 'T23:59:59') < today) el.classList.add('hide');
  });
  // panggung hero: video profil + agenda
  var stage = document.querySelector('.hero-stage');
  if (stage) {
    var slides = [].slice.call(stage.querySelectorAll('.stage-slide'));
    var dots = [].slice.call(stage.querySelectorAll('.stage-dot'));
    slides.forEach(function (sl, i) { if (sl.classList.contains('hide')) { sl.classList.add('gone'); if (dots[i]) dots[i].style.display = 'none'; } });
    var live = slides.filter(function (sl) { return !sl.classList.contains('gone'); });
    var nav = stage.querySelector('.stage-nav');
    if (live.length < 2 && nav) nav.style.display = 'none';
    var vid = stage.querySelector('video');
    var cur = 0;
    var show = function (n) {
      if (!live.length) return;
      cur = (n + live.length) % live.length;
      slides.forEach(function (sl) { sl.classList.remove('on'); });
      live[cur].classList.add('on');
      var idx = slides.indexOf(live[cur]);
      dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
      if (vid) { if (idx === 0) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () {}); } else vid.pause(); }
    };
    // geser otomatis: video 14 detik, agenda 8 detik; berhenti kalau pengunjung memilih sendiri
    var auto = live.length > 1 && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var timer = null, paused = false;
    var dur = function () { return slides.indexOf(live[cur]) === 0 ? 14000 : 8000; };
    var arm = function () {
      clearTimeout(timer);
      if (!auto) { stage.classList.remove('autoplay'); return; }
      stage.classList.add('autoplay');
      stage.style.setProperty('--slide-dur', dur() + 'ms');
      dots.forEach(function (d) { d.classList.remove('run'); void d.offsetWidth; });
      if (paused || document.hidden) { stage.classList.add('paused'); return; }
      stage.classList.remove('paused');
      var d = dots[slides.indexOf(live[cur])]; if (d) d.classList.add('run');
      timer = setTimeout(function () { show(cur + 1); arm(); }, dur());
    };
    var stopAuto = function () { auto = false; arm(); };
    stage.addEventListener('mouseenter', function () { paused = true; arm(); });
    stage.addEventListener('mouseleave', function () { paused = false; arm(); });
    stage.addEventListener('focusin', function () { paused = true; arm(); });
    stage.addEventListener('focusout', function () { paused = false; arm(); });
    document.addEventListener('visibilitychange', arm);
    var mb = stage.querySelector('.music-btn'); if (mb) mb.addEventListener('click', stopAuto);
    if (vid) vid.addEventListener('seeking', stopAuto);
    stage.querySelectorAll('[data-step]').forEach(function (b) { b.addEventListener('click', function () { stopAuto(); show(cur + (+b.getAttribute('data-step'))); }); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { stopAuto(); show(live.indexOf(slides[i])); }); });
    arm();
    document.querySelectorAll('.hero-pill').forEach(function (p) {
      p.addEventListener('click', function () {
        stopAuto();
        show(live.indexOf(slides[+p.getAttribute('data-goto')]));
        if (window.innerWidth < 900) stage.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }
  // pita pengumuman bisa ditutup
  var promo = document.querySelector('.promo');
  if (promo) {
    var key = 'promo-tutup-' + promo.getAttribute('data-id');
    try { if (sessionStorage.getItem(key)) promo.classList.add('hide'); } catch (e) {}
    var x = promo.querySelector('.promo-x');
    if (x) x.addEventListener('click', function () {
      promo.classList.add('hide');
      try { sessionStorage.setItem(key, '1'); } catch (e) {}
    });
  }

  // slider geser
  document.querySelectorAll('.slider').forEach(function (s) {
    var track = s.querySelector('.track');
    var step = function () { var c = track.children[0]; return c ? c.getBoundingClientRect().width + 20 : 320; };
    var prev = s.querySelector('[data-prev]'), next = s.querySelector('[data-next]');
    if (prev) prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
  });

  // FAQ
  document.querySelectorAll('.faq-q').forEach(function (b) {
    b.addEventListener('click', function () {
      var item = b.closest('.faq-item'), open = !item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(function (o) { o.classList.remove('open'); o.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
      if (open) { item.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });

  // muncul saat digulir
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('in'); });

  // partikel latar hero
  var bg = document.querySelector('.hero-bg');
  if (bg) {
    var seed = 7, r = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    var colors = ['#D9A62E', '#6FC984', '#5BC5E0', '#FFFFFF'];
    var h = bg.getBoundingClientRect().height || 700;
    for (var i = 0; i < 30; i++) {
      var p = document.createElement('span'), size = 2 + r() * 4;
      p.className = 'hero-p';
      p.style.cssText = 'left:' + (r() * 100) + '%;width:' + size + 'px;height:' + size + 'px;background:' + colors[Math.floor(r() * 4)] + ';animation-duration:' + (12 + r() * 14) + 's;animation-delay:' + (-r() * 26) + 's;--o:' + (0.25 + r() * 0.35) + ';--dy:' + (-(h + 40)) + 'px';
      bg.appendChild(p);
    }
  }

  // formulir konsultasi (Web3Forms)
  var form = document.getElementById('form-konsultasi');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var msg = form.querySelector('.form-msg'), btn = form.querySelector('button[type=submit]');
      msg.className = 'form-msg'; msg.textContent = '';
      if (!form.checkValidity()) { form.reportValidity(); return; }
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (data.botcheck) return;
      data.access_key = form.getAttribute('data-key');
      data.subject = 'Permintaan konsultasi baru dari website Verdetira';
      data.from_name = 'Website Verdetira';
      var label = btn.textContent; btn.disabled = true; btn.textContent = 'Mengirim...';
      fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.success) {
            try { document.dispatchEvent(new CustomEvent('vdt:form-terkirim', { detail: { kebutuhan: data.Kebutuhan || '' } })); } catch (e) {}
            form.reset(); msg.className = 'form-msg ok'; msg.textContent = 'Terima kasih, pesan Anda sudah kami terima. Kami membalas dalam 1 sampai 2 hari kerja.'; }
          else throw new Error('gagal');
        })
        .catch(function () { msg.className = 'form-msg err'; msg.textContent = 'Pesan belum terkirim. Silakan coba lagi atau hubungi kami lewat WhatsApp 0881-0801-51401 atau 0858-4278-1111.'; })
        .then(function () { btn.disabled = false; btn.textContent = label; });
    });
  }
})();
