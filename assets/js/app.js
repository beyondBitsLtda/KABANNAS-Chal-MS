/* ==========================================================================
   AKAYA VILLA — Interface geral
   Cabeçalho, acomodações, detalhes, galeria, lightbox, mapa e animações.
   ========================================================================== */
(function () {
  'use strict';

  var A = window.AKAYA;
  var cfg = A.config;

  /* ---------------- Utilidades compartilhadas ---------------- */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var brlFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  var brlShort = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
  function brl(n, short) { return (short ? brlShort : brlFmt).format(n); }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function icon(id, cls) {
    return '<svg class="' + (cls || '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }

  function waLink(message) {
    return 'https://wa.me/' + cfg.contact.whatsapp + '?text=' + encodeURIComponent(message || '');
  }

  function getStay(id) {
    for (var i = 0; i < cfg.stays.length; i++) if (cfg.stays[i].id === id) return cfg.stays[i];
    return null;
  }

  /* ---------------- Toasts ---------------- */
  function toast(message, iconId) {
    var box = $('[data-toasts]');
    if (!box) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = icon(iconId || 'i-check') + '<span>' + esc(message) + '</span>';
    box.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () { el.remove(); }, 320);
    }, 3200);
  }

  /* ---------------- Diálogos ---------------- */
  var openers = new WeakMap();

  function syncScrollLock() {
    var anyOpen = $$('dialog').some(function (d) { return d.open; });
    document.documentElement.classList.toggle('modal-open', anyOpen);
  }

  function openDialog(dlg, opener) {
    if (!dlg) return;
    if (opener) openers.set(dlg, opener);
    if (!dlg.open) {
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    }
    syncScrollLock();
  }

  function onDialogClosed(dlg) {
    syncScrollLock();
    var opener = openers.get(dlg);
    openers.delete(dlg);
    if (opener && document.contains(opener) && typeof opener.focus === 'function') opener.focus({ preventScroll: true });
  }

  function initDialogs() {
    // Observa o atributo "open": cobre Esc, botão fechar, clique fora e dlg.close()
    // sem depender do evento assíncrono "close".
    var mo = 'MutationObserver' in window ? new MutationObserver(function (records) {
      records.forEach(function (r) { if (!r.target.open) onDialogClosed(r.target); else syncScrollLock(); });
    }) : null;
    $$('dialog').forEach(function (dlg) {
      if (mo) mo.observe(dlg, { attributes: true, attributeFilter: ['open'] });
      else dlg.addEventListener('close', function () { onDialogClosed(dlg); });
      // clique fora do conteúdo (no backdrop) fecha
      dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    });
  }

  /* ---------------- Revelação ao rolar ---------------- */
  var revealObserver = null;
  function observeReveal(scope) {
    var items = $$('[data-reveal]:not(.is-visible)', scope);
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    }
    items.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------------- Cabeçalho ---------------- */
  function initHeader() {
    var header = $('[data-header]');
    var toggle = $('[data-nav-toggle]');
    var menu = $('#mobile-menu');

    function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 40); }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    function setMenu(open) {
      header.classList.toggle('nav-open', open);
      menu.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
      toggle.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
      document.documentElement.classList.toggle('modal-open', open);
    }
    toggle.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
    A.ui.closeMenu = function () { if (!menu.hidden) setMenu(false); };

    // link ativo conforme a seção visível
    var links = $$('.main-nav a');
    if ('IntersectionObserver' in window) {
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id); });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      links.forEach(function (a) {
        var sec = $(a.getAttribute('href'));
        if (sec) spy.observe(sec);
      });
    }
  }

  /* ---------------- Profundidade (parallax) no hero ---------------- */
  function initParallax() {
    var hero = $('.hero');
    if (!hero) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ticking = false;
    function apply() {
      var y = window.scrollY;
      if (y < hero.offsetHeight + 300) hero.style.setProperty('--sy', y.toFixed(1));
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(apply); }
    }, { passive: true });
    apply();
  }

  /* ---------------- Links dinâmicos (contato) ---------------- */
  function initLinks() {
    $$('[data-wa]').forEach(function (a) {
      a.href = waLink(a.getAttribute('data-wa'));
      a.target = '_blank';
      a.rel = 'noopener';
    });
    $$('[data-instagram]').forEach(function (a) { a.href = 'https://instagram.com/' + cfg.contact.instagram; });
    $$('[data-instagram-label]').forEach(function (a) { a.textContent = '@' + cfg.contact.instagram; });
    $$('[data-maps]').forEach(function (a) {
      a.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(cfg.contact.mapsQuery);
    });
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    $$('[data-breakfast-price]').forEach(function (el) { el.textContent = brl(cfg.extras.breakfast.price, true); });

    var mapBtn = $('[data-map-load]');
    if (mapBtn) {
      mapBtn.addEventListener('click', function () {
        var frame = document.createElement('iframe');
        frame.src = 'https://www.google.com/maps?q=' + encodeURIComponent(cfg.contact.mapsQuery) + '&output=embed';
        frame.title = 'Mapa com a localização da ' + cfg.brand.name;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer-when-downgrade';
        mapBtn.replaceWith(frame);
      });
    }
  }

  /* ---------------- Acomodações ---------------- */
  function carouselHTML(stay, w, ratio) {
    var imgs = stay.images.map(function (im, i) {
      return '<img src="' + A.img(im.id, w, Math.round(w * ratio)) + '" srcset="' + A.srcset(im.id, ratio) +
        '" sizes="(max-width: 640px) 100vw, (max-width: 1180px) 50vw, 400px" alt="' + esc(im.alt) + '" loading="lazy" draggable="false"' +
        (i ? ' aria-hidden="true"' : '') + '>';
    }).join('');
    var dots = stay.images.map(function (_, i) { return '<span' + (i ? '' : ' class="is-active"') + '></span>'; }).join('');
    return '<div class="carousel-track" tabindex="-1">' + imgs + '</div>' +
      '<button class="carousel-btn carousel-btn--prev" type="button" aria-label="Foto anterior">' + icon('i-chevron-left') + '</button>' +
      '<button class="carousel-btn carousel-btn--next" type="button" aria-label="Próxima foto">' + icon('i-chevron-right') + '</button>' +
      '<div class="carousel-dots" aria-hidden="true">' + dots + '</div>';
  }

  function initCarousel(root) {
    var track = $('.carousel-track', root);
    var dots = $$('.carousel-dots span', root);
    var imgs = $$('img', track);
    var count = imgs.length;
    var ticking = false;

    function index() { return Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); }
    function update() {
      var i = index();
      dots.forEach(function (d, n) { d.classList.toggle('is-active', n === i); });
      imgs.forEach(function (im, n) { if (n === i) im.removeAttribute('aria-hidden'); else im.setAttribute('aria-hidden', 'true'); });
      ticking = false;
    }
    function go(i) {
      var target = (i + count) % count;
      track.scrollTo({ left: target * track.clientWidth, behavior: 'smooth' });
    }
    track.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    $('.carousel-btn--prev', root).addEventListener('click', function () { go(index() - 1); });
    $('.carousel-btn--next', root).addEventListener('click', function () { go(index() + 1); });
  }

  function renderStays() {
    var grid = $('[data-stays]');
    if (!grid) return;
    grid.innerHTML = cfg.stays.map(function (s, i) {
      return '' +
        '<article class="stay-card" data-reveal style="--d:' + i + '">' +
          '<div class="stay-media">' + carouselHTML(s, 800, 1.08) +
            '<span class="stay-tag">' + icon(s.icon) + esc(s.type) + '</span>' +
          '</div>' +
          '<div class="stay-body">' +
            '<h3 class="stay-name">' + esc(s.name) + '</h3>' +
            '<p class="stay-desc">' + esc(s.short) + '</p>' +
            '<ul class="chips" role="list">' + s.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
            '<div class="stay-times">' +
              '<span>' + icon('i-login') + 'Check-in ' + esc(s.checkin) + '</span>' +
              '<span>' + icon('i-logout') + 'Check-out ' + esc(s.checkout) + '</span>' +
            '</div>' +
            '<div class="stay-price">' +
              '<div class="price-col"><small>Sex a dom</small><strong>' + brl(s.price, true) + '</strong></div>' +
              '<div class="price-col price-col--promo"><small>Seg a qui</small><strong>' + brl(s.promoPrice, true) + '</strong></div>' +
            '</div>' +
            '<div class="stay-actions">' +
              '<button class="btn btn-ghost" type="button" data-details="' + s.id + '">Detalhes</button>' +
              '<button class="btn btn-primary" type="button" data-open-booking="' + s.id + '">Reservar ' + icon('i-arrow-right') + '</button>' +
            '</div>' +
          '</div>' +
        '</article>';
    }).join('');
    $$('.stay-media', grid).forEach(initCarousel);

    // opções da reserva rápida e horários do FAQ
    var select = $('[data-quickbar] select');
    if (select) {
      cfg.stays.forEach(function (s) {
        var opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = s.name;
        select.appendChild(opt);
      });
    }
    var times = $('[data-faq-times]');
    if (times) {
      times.innerHTML = cfg.stays.map(function (s) {
        return '<li><span>' + esc(s.name) + '</span><span>Check-in ' + esc(s.checkin) + ' · Check-out ' + esc(s.checkout) + '</span></li>';
      }).join('');
    }
  }

  function renderDecorations() {
    var list = $('[data-decorations]');
    if (!list) return;
    list.innerHTML = cfg.decorations.map(function (d, i) {
      var text = esc(d.desc) + (d.phrase ? ' <em>' + esc(d.phrase) + '</em>.' : '');
      return '<li class="decor-card" data-reveal style="--d:' + (i % 3) + '">' +
        '<span class="decor-num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<h4>' + esc(d.name) + '</h4><p>' + text + '</p></li>';
    }).join('');
  }

  /* ---------------- Detalhes da acomodação ---------------- */
  function openDetails(id, opener) {
    var s = getStay(id);
    var dlg = $('#details-modal');
    if (!s || !dlg) return;

    var groups = s.groups.map(function (g) {
      return '<div class="dt-group"><h4>' + icon(g.icon) + esc(g.title) + '</h4><ul>' +
        g.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
    }).join('');

    var thumbs = s.images.map(function (im, i) {
      return '<button type="button" data-thumb="' + i + '"' + (i ? '' : ' class="is-active"') + ' aria-label="Ver foto ' + (i + 1) + '">' +
        '<img src="' + A.img(im.id, 160, 160) + '" alt=""></button>';
    }).join('');

    $('[data-details-content]', dlg).innerHTML = '' +
      '<button class="modal-close" type="button" data-close aria-label="Fechar">' + icon('i-close') + '</button>' +
      '<div class="dt">' +
        '<div class="dt-gallery">' +
          '<img class="dt-main" data-dt-main src="' + A.img(s.images[0].id, 1200, 1300) + '" alt="' + esc(s.images[0].alt) + '">' +
          '<div class="dt-thumbs">' + thumbs + '</div>' +
        '</div>' +
        '<div class="dt-body">' +
          '<span class="stay-tag">' + icon(s.icon) + esc(s.type) + '</span>' +
          '<h2 class="dt-title" id="details-title">' + esc(s.name) + '</h2>' +
          '<p class="dt-desc">' + esc(s.description) + '</p>' +
          '<div class="dt-facts">' +
            '<div class="dt-fact"><small>Diária sex a dom</small><strong>' + brl(s.price, true) + '</strong></div>' +
            '<div class="dt-fact"><small>Diária seg a qui</small><strong>' + brl(s.promoPrice, true) + '</strong></div>' +
            '<div class="dt-fact"><small>Check-in</small><strong>' + esc(s.checkin) + '</strong></div>' +
            '<div class="dt-fact"><small>Check-out</small><strong>' + esc(s.checkout) + '</strong></div>' +
          '</div>' +
          '<ul class="chips" role="list">' + s.highlights.map(function (h) { return '<li>' + esc(h) + '</li>'; }).join('') + '</ul>' +
          '<div class="dt-groups">' + groups + '</div>' +
          '<div class="note">' + icon('i-leaf') + '<div><p><strong>Dicas para o seu conforto</strong></p><p>' + s.tips.map(esc).join('<br>') + '</p></div></div>' +
          '<div class="note">' + icon('i-card') + '<p>Para garantir sua reserva, solicitamos <strong>' + cfg.booking.depositPct + '% do valor antecipadamente</strong>, via Pix ou cartão de crédito (cartão com acréscimo de taxa).</p></div>' +
          '<div class="dt-cta">' +
            '<div class="from">Diárias para casal a partir de<strong>' + brl(s.promoPrice, true) + '</strong></div>' +
            '<button class="btn btn-primary" type="button" data-open-booking="' + s.id + '">Ver calendário e reservar ' + icon('i-arrow-right') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var main = $('[data-dt-main]', dlg);
    $$('[data-thumb]', dlg).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var im = s.images[Number(btn.getAttribute('data-thumb'))];
        main.src = A.img(im.id, 1200, 1300);
        main.alt = im.alt;
        $$('[data-thumb]', dlg).forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      });
    });

    openDialog(dlg, opener);
    var scroller = $('.modal-scroll', dlg);
    if (scroller) scroller.scrollTop = 0;
  }

  /* ---------------- Galeria + lightbox ---------------- */
  var lbIndex = 0;
  function renderGallery() {
    var box = $('[data-gallery]');
    if (!box) return;
    box.innerHTML = cfg.gallery.map(function (g, i) {
      return '<button class="masonry-item" type="button" data-reveal style="--d:' + (i % 3) + '" data-lb="' + i + '" aria-label="Ampliar: ' + esc(g.alt) + '">' +
        '<img src="' + A.img(g.id, g.w, g.h) + '" width="' + g.w + '" height="' + g.h + '" alt="' + esc(g.alt) + '" loading="lazy">' +
        '<span class="zoom">' + icon('i-expand') + '</span></button>';
    }).join('');
  }

  function showLightbox(i) {
    var n = cfg.gallery.length;
    lbIndex = (i + n) % n;
    var g = cfg.gallery[lbIndex];
    var dlg = $('#lightbox');
    var im = $('[data-lb-img]', dlg);
    im.src = A.img(g.id, 2000);
    im.alt = g.alt;
    $('[data-lb-caption]', dlg).textContent = g.alt;
    $('[data-lb-count]', dlg).textContent = String(lbIndex + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
  }

  function initLightbox() {
    var dlg = $('#lightbox');
    if (!dlg) return;
    $('[data-lb-prev]', dlg).addEventListener('click', function () { showLightbox(lbIndex - 1); });
    $('[data-lb-next]', dlg).addEventListener('click', function () { showLightbox(lbIndex + 1); });
    dlg.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') showLightbox(lbIndex - 1);
      if (e.key === 'ArrowRight') showLightbox(lbIndex + 1);
    });
    var startX = null;
    dlg.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    dlg.addEventListener('touchend', function (e) {
      if (startX == null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) showLightbox(lbIndex + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------------- Reserva rápida ---------------- */
  function initQuickbar() {
    var form = $('[data-quickbar]');
    if (!form) return;
    function go(opener) { A.booking.open({ stayId: form.elements.stay.value || null }, opener); }
    form.addEventListener('submit', function (e) { e.preventDefault(); go(form.querySelector('[type=submit]')); });
    $$('[data-qb-dates]', form).forEach(function (b) { b.addEventListener('click', function () { go(b); }); });
  }

  /* ---------------- Cliques globais ---------------- */
  function initDelegation() {
    document.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('[data-open-booking]'))) {
        e.preventDefault();
        A.ui.closeMenu && A.ui.closeMenu();
        var host = el.closest('dialog[open]');
        if (host && host.id !== 'booking-modal') host.close();
        A.booking.open({
          stayId: el.getAttribute('data-open-booking') || null,
          breakfast: el.hasAttribute('data-breakfast')
        }, host ? null : el);
        return;
      }
      if ((el = e.target.closest('[data-open-mybookings]'))) {
        e.preventDefault();
        A.ui.closeMenu && A.ui.closeMenu();
        var host2 = el.closest('dialog[open]');
        if (host2 && host2.id !== 'mybookings') host2.close();
        A.booking.openMyBookings(host2 ? null : el);
        return;
      }
      if ((el = e.target.closest('[data-details]'))) {
        openDetails(el.getAttribute('data-details'), el);
        return;
      }
      if ((el = e.target.closest('[data-lb]'))) {
        showLightbox(Number(el.getAttribute('data-lb')));
        openDialog($('#lightbox'), el);
        return;
      }
      if ((el = e.target.closest('[data-close]'))) {
        var dlg = el.closest('dialog');
        if (dlg) dlg.close();
      }
    });
  }

  /* ---------------- API pública ---------------- */
  A.ui = {
    $: $, $$: $$, brl: brl, esc: esc, icon: icon, waLink: waLink, getStay: getStay,
    toast: toast, openDialog: openDialog, observeReveal: observeReveal, closeMenu: null
  };

  document.addEventListener('DOMContentLoaded', function () {
    initDialogs();
    initHeader();
    initParallax();
    initLinks();
    renderStays();
    renderDecorations();
    renderGallery();
    initLightbox();
    initQuickbar();
    initDelegation();
    observeReveal(document);
  });
})();
