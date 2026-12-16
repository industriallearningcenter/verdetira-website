/* Pelacakan konversi Verdetira (Google Ads dan GA4).
   Isi ID di bawah setelah akun Google Ads / GA4 dibuat. Selama masih kosong,
   tidak ada skrip Google yang dimuat; peristiwa tetap dicatat di dataLayer. */
(function () {
  var CFG = {
    ga4: '',                               // contoh: 'G-XXXXXXXXXX'
    ads: 'AW-18627372864',                 // akun Google Ads Verdetira
    labelWhatsApp: 'gLK0CMWs6cwdEMDOnLJF', // konversi "Klik WhatsApp" (kategori Kontak)
    labelForm: '841gCOL688kdEMDOnLJF'      // konversi "Mengirim formulir lead"
  };

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  var first = CFG.ads || CFG.ga4;
  if (first) {
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(first);
    document.head.appendChild(s);
    window.gtag('js', new Date());
    if (CFG.ga4) window.gtag('config', CFG.ga4);
    if (CFG.ads) window.gtag('config', CFG.ads);
  }

  function track(name, params, label) {
    params = params || {};
    params.halaman = location.pathname;
    window.dataLayer.push({ event: name, halaman: params.halaman });
    if (!first) return;
    params.transport_type = 'beacon';
    window.gtag('event', name, params);
    if (CFG.ads && label) window.gtag('event', 'conversion', { send_to: CFG.ads + '/' + label, value: 1.0, currency: 'IDR', transport_type: 'beacon' });
  }

  // Pengunjung dari Google: tandai pesan WhatsApp agar admin tahu sumbernya
  var fromGoogle = false;
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid') || (q.get('utm_source') || '').toLowerCase() === 'google') {
      sessionStorage.setItem('vdt-google', '1');
    }
    fromGoogle = sessionStorage.getItem('vdt-google') === '1';
  } catch (e) {}

  function waLinks() { return document.querySelectorAll('a[href*="wa.me/"]'); }

  if (fromGoogle) {
    waLinks().forEach(function (a) {
      try {
        var base = a.href.split('?')[0];
        var t = new URL(a.href).searchParams.get('text') || '';
        if (t.indexOf('menemukan Anda di Google') !== -1) return;
        var satu = /^Halo Verdetira, saya ingin /;
        var re = /^Halo Verdetira,\s*(saya dari halaman [^.]*\.\s*)?/;
        if (satu.test(t)) t = t.replace(satu, 'Halo Verdetira, saya menemukan Anda di Google dan ingin ');
        else t = re.test(t)
          ? t.replace(re, 'Halo Verdetira, saya menemukan Anda di Google. ')
          : 'Saya menemukan Anda di Google. ' + t;
        a.href = base + '?text=' + encodeURIComponent(t);
      } catch (e) {}
    });
  }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href*="wa.me/"]');
    if (a) track('klik_whatsapp', { link_url: a.href.split('?')[0] }, CFG.labelWhatsApp);
  });

  document.addEventListener('vdt:form-terkirim', function (ev) {
    track('formulir_terkirim', { kebutuhan: (ev.detail && ev.detail.kebutuhan) || '' }, CFG.labelForm);
  });
})();
