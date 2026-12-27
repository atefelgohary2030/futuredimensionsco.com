/* Future Dimensions — shared site behaviour
   - Language switch: English pages live at the site root and Arabic pages under /ar/;
     the language buttons move between the two versions of the same page.
   - Mobile menu, active link, services dropdown on touch, current year. */
(function () {
  function getLang() {
    try { return localStorage.getItem('fd_lang') === 'ar' ? 'ar' : 'en'; } catch (e) { return 'en'; }
  }
  function setLang(l) { try { localStorage.setItem('fd_lang', l); } catch (e) {} }

  // Language buttons (capture phase so page-level handlers don't run twice)
  window.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#langToggle, #mLangToggle, .fd-langbtn');
    if (!b) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var isAr = /\/ar\//.test(location.pathname);
    var file = location.pathname.split('/').pop() || 'index.html';
    setLang(isAr ? 'en' : 'ar');
    location.href = (isAr ? '../' : 'ar/') + file + location.hash;
  }, true);

  function ready(fn) { if (document.readyState !== 'loading') fn(); else document.addEventListener('DOMContentLoaded', fn); }

  ready(function () {
    var lang = getLang();
    var html = document.documentElement;
    if (html.getAttribute('lang') !== lang) { html.setAttribute('lang', lang); html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr'); }

    // Language button labels
    document.querySelectorAll('.fd-langbtn, .fdh #langToggle').forEach(function (b) {
      b.textContent = lang === 'ar' ? 'English' : 'العربية';
    });

    // Current year
    var y = String(new Date().getFullYear());
    document.querySelectorAll('.fd-year').forEach(function (s) { s.textContent = y; });

    // Header: mobile drawer
    var hdr = document.querySelector('.fdh');
    if (hdr) {
      var burger = hdr.querySelector('.fdh-burger');
      if (burger) burger.addEventListener('click', function () {
        var open = hdr.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        burger.textContent = open ? '✕' : '☰';
      });
      hdr.querySelectorAll('.fdh-drawer a').forEach(function (a) {
        a.addEventListener('click', function () { hdr.classList.remove('open'); if (burger) burger.textContent = '☰'; });
      });
      // Services dropdown: tap support
      var dd = hdr.querySelector('.fdh-dd');
      if (dd) {
        var btn = dd.querySelector('button');
        btn.addEventListener('click', function (e) { e.stopPropagation(); dd.classList.toggle('open'); });
        document.addEventListener('click', function () { dd.classList.remove('open'); });
      }
      // Active link
      var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
      var key = hdr.getAttribute('data-active') || page;
      hdr.querySelectorAll('[data-page]').forEach(function (a) {
        if (a.getAttribute('data-page') === key) a.classList.add('active');
      });
      if (['financial.html', 'administrative.html', 'growth.html'].indexOf(key) > -1 && dd) dd.classList.add('active');
    }
  });
})();
