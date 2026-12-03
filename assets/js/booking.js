/* ==========================================================================
   AKAYA VILLA — Sistema de reservas (DEMONSTRAÇÃO)
   - Disponibilidade simulada (determinística) + reservas feitas neste navegador
   - Preço por noite: desconto de segunda a quinta
   - Extras, decoração, dados do hóspede, sinal de 50% (Pix/cartão simulados)
   - Nada é enviado a servidores: as reservas ficam no localStorage do visitante
   ========================================================================== */
(function () {
  'use strict';

  var A = window.AKAYA;
  var cfg = A.config;
  var B = cfg.booking;
  var ui = A.ui;
  var $ = ui.$, $$ = ui.$$, brl = ui.brl, esc = ui.esc, icon = ui.icon;

  /* ======================= Datas ======================= */
  var WD = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  var WDS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var WD1 = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  var MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  function pad(n) { return String(n).padStart(2, '0'); }
  function toISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromISO(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(iso, n) { var d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); }
  function today() { return toISO(new Date()); }
  function diffDays(a, b) { return Math.round((fromISO(b) - fromISO(a)) / 86400000); }
  function fmtShort(iso) { var d = fromISO(iso); return WDS[d.getDay()] + ', ' + d.getDate() + ' ' + MS[d.getMonth()]; }
  function fmtLong(iso) { var d = fromISO(iso); return WD[d.getDay()] + ', ' + d.getDate() + ' de ' + MONTHS[d.getMonth()] + ' de ' + d.getFullYear(); }
  function fmtNum(iso) { var d = fromISO(iso); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function round2(n) { return Math.round(n * 100) / 100; }

  /* ======================= Armazenamento ======================= */
  var memoryFallback = null; // usado se o navegador bloquear o localStorage

  function loadReservations() {
    if (memoryFallback) return memoryFallback.slice();
    try {
      var raw = window.localStorage.getItem(B.storageKey);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function saveReservations(list) {
    try {
      window.localStorage.setItem(B.storageKey, JSON.stringify(list));
      memoryFallback = null;
      return true;
    } catch (e) {
      memoryFallback = list.slice();
      return false;
    }
  }

  function updateReservation(code, patch) {
    var list = loadReservations();
    var found = null;
    list.forEach(function (r) { if (r.code === code) { Object.assign(r, patch); found = r; } });
    saveReservations(list);
    return found;
  }

  /* ======================= Disponibilidade simulada ======================= */
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var simCache = {};
  /** Noites ocupadas "por outros hóspedes" — estáveis entre visitas (semente fixa). */
  function simulatedNights(stayId) {
    if (simCache[stayId]) return simCache[stayId];
    var set = new Set();
    var rand = mulberry32(hash('akaya:' + stayId));
    var iso = '2026-01-01';
    var end = addDays(today(), 31 * (B.monthsAhead + 2));
    while (iso < end) {
      var wd = fromISO(iso).getDay();
      var p = (wd === 5 || wd === 6) ? 0.42 : 0.1;
      if (rand() < p) {
        var len = 1 + Math.floor(rand() * 3);
        for (var i = 0; i < len; i++) set.add(addDays(iso, i));
        iso = addDays(iso, len + 1);
      } else {
        iso = addDays(iso, 1);
      }
    }
    simCache[stayId] = set;
    return set;
  }

  /** Noites ocupadas por reservas feitas neste navegador (exceto canceladas). */
  function ownNights(stayId) {
    var set = new Set();
    loadReservations().forEach(function (r) {
      if (r.stayId !== stayId || r.status === 'cancelada') return;
      for (var d = r.checkin; d < r.checkout; d = addDays(d, 1)) set.add(d);
    });
    return set;
  }

  function bookedSet(stayId) {
    var set = new Set(simulatedNights(stayId));
    ownNights(stayId).forEach(function (d) { set.add(d); });
    return set;
  }

  function rangeFree(booked, from, to) {
    for (var d = from; d < to; d = addDays(d, 1)) if (booked.has(d)) return false;
    return true;
  }

  /* ======================= Preço ======================= */
  function nightInfo(stay, iso) {
    var promo = B.promoWeekdays.indexOf(fromISO(iso).getDay()) !== -1;
    return { iso: iso, promo: promo, price: promo ? stay.promoPrice : stay.price };
  }

  function quote(s) {
    var stay = ui.getStay(s.stayId);
    if (!stay || !s.checkin || !s.checkout) return null;
    var nights = [];
    for (var d = s.checkin; d < s.checkout; d = addDays(d, 1)) nights.push(nightInfo(stay, d));
    var lodging = nights.reduce(function (t, n) { return t + n.price; }, 0);
    var promoNights = nights.filter(function (n) { return n.promo; }).length;
    var bfQty = s.breakfast ? nights.length : 0;
    var bfTotal = bfQty * cfg.extras.breakfast.price;
    var total = lodging + bfTotal;
    var deposit = round2(total * B.depositPct / 100);
    var cardFee = s.payment === 'cartao' ? round2(deposit * B.cardFeePct / 100) : 0;
    return {
      stay: stay, nights: nights, promoNights: promoNights, fullNights: nights.length - promoNights,
      lodging: lodging, bfQty: bfQty, bfTotal: bfTotal, total: total,
      deposit: deposit, cardFee: cardFee, payNow: round2(deposit + cardFee), remaining: round2(total - deposit)
    };
  }

  function decorationById(id) {
    if (id === 'nenhuma') return { id: 'nenhuma', name: 'Sem decoração' };
    for (var i = 0; i < cfg.decorations.length; i++) if (cfg.decorations[i].id === id) return cfg.decorations[i];
    return cfg.decorations[0];
  }

  /* ======================= Estado ======================= */
  var STEPS = [
    { n: 1, t: 'Datas' },
    { n: 2, t: 'Experiência' },
    { n: 3, t: 'Seus dados' },
    { n: 4, t: 'Pagamento' }
  ];

  var dlg, root, state, booked;

  function fresh(opts) {
    var now = new Date();
    return {
      step: 1, maxStep: 1,
      stayId: (opts && opts.stayId && ui.getStay(opts.stayId)) ? opts.stayId : cfg.stays[0].id,
      checkin: null, checkout: null, hover: null,
      viewY: now.getFullYear(), viewM: now.getMonth(),
      breakfast: !!(opts && opts.breakfast),
      horse: !!(opts && opts.horse),
      decoration: 'escapada', phrase: '', notes: '',
      guest: { name: '', email: '', phone: '', arrival: '' },
      consent: false,
      payment: 'pix',
      errors: {},
      result: null
    };
  }

  /* ======================= Renderização ======================= */
  function render() {
    root.innerHTML = '' +
      '<header class="bk-head" data-bk-head></header>' +
      '<div class="bk-body" data-bk-body>' +
        '<div class="bk-main" data-bk-main></div>' +
        '<aside class="bk-summary" aria-label="Resumo da reserva" data-bk-summary></aside>' +
      '</div>' +
      '<footer class="bk-foot" data-bk-foot></footer>';
    renderHead();
    renderMain();
    renderSummary();
    renderFoot();
  }

  function renderHead() {
    var steps = state.result ? '' : '<ol class="bk-steps">' + STEPS.map(function (st) {
      var cls = st.n === state.step ? 'is-current' : (st.n < state.step || st.n <= state.maxStep ? 'is-done' : '');
      var can = st.n <= state.maxStep && st.n !== state.step;
      return '<li><button class="bk-step ' + cls + '" type="button" data-bk-step="' + st.n + '"' + (can ? '' : ' disabled') +
        (st.n === state.step ? ' aria-current="step"' : '') + '><span class="n">' + st.n + '</span><span class="t">' + st.t + '</span></button></li>';
    }).join('') + '</ol>';
    $('[data-bk-head]', root).innerHTML = '' +
      '<div><p class="eyebrow">' + (state.result ? 'Tudo certo' : 'Reserva online') + '</p>' +
      '<h2 class="bk-title" id="bk-title">' + (state.result ? 'Reserva registrada' : 'Sua estadia') + '</h2></div>' +
      steps +
      '<button class="modal-close" type="button" data-close aria-label="Fechar reserva">' + icon('i-close') + '</button>';
  }

  function renderMain() {
    var main = $('[data-bk-main]', root);
    if (state.result) main.innerHTML = doneHTML();
    else if (state.step === 1) main.innerHTML = step1HTML();
    else if (state.step === 2) main.innerHTML = step2HTML();
    else if (state.step === 3) main.innerHTML = step3HTML();
    else main.innerHTML = step4HTML();
    if (!state.result && state.step === 1) renderCalendar();
    main.scrollTop = 0;
    var body = $('[data-bk-body]', root);
    if (body) body.scrollTop = 0;
  }

  /* ---------- Etapa 1: acomodação + calendário ---------- */
  function step1HTML() {
    var opts = cfg.stays.map(function (s) {
      return '<div class="stay-opt">' +
        '<input type="radio" name="bk-stay" id="bk-stay-' + s.id + '" value="' + s.id + '"' + (s.id === state.stayId ? ' checked' : '') + '>' +
        '<label for="bk-stay-' + s.id + '"><img src="' + A.img((s.cover || s.images[0]).id, 160, 160) + '" alt="">' +
        '<span><strong>' + esc(s.name) + '</strong><small>a partir de ' + brl(s.promoPrice, true) + '</small></span></label></div>';
    }).join('');
    return '' +
      '<div class="bk-block">' +
        '<h3 class="bk-h">Escolha a acomodação</h3>' +
        '<p class="bk-sub">Diárias para casal, com decoração romântica inclusa.</p>' +
        '<div class="stay-pick" role="radiogroup" aria-label="Acomodação">' + opts + '</div>' +
      '</div>' +
      '<div class="bk-block">' +
        '<h3 class="bk-h">Datas da estadia</h3>' +
        '<p class="bk-sub">Toque no dia de chegada e depois no dia de saída. Noites de segunda a quinta têm desconto.</p>' +
        '<div class="cal-wrap" data-cal></div>' +
      '</div>';
  }

  function monthHTML(y, m, ctx) {
    var first = new Date(y, m, 1);
    var startWd = first.getDay();
    var daysIn = new Date(y, m + 1, 0).getDate();
    var cells = WD1.map(function (w, i) { return '<span class="cal-wd" aria-hidden="true" title="' + WD[i] + '">' + w + '</span>'; }).join('');
    for (var b = 0; b < startWd; b++) cells += '<span aria-hidden="true"></span>';

    for (var day = 1; day <= daysIn; day++) {
      var iso = toISO(new Date(y, m, day));
      var past = iso < ctx.today;
      var isBooked = booked.has(iso);
      var info = nightInfo(ctx.stay, iso);
      var asCheckout = ctx.selectingCheckout && iso > state.checkin && iso <= ctx.maxCheckout;
      var asCheckin = !past && !isBooked;
      var enabled = asCheckout || asCheckin;

      var cls = ['cal-day'];
      if (past) cls.push('is-past');
      if (isBooked && !past) cls.push('is-booked');
      if (info.promo && !past && !isBooked) cls.push('is-promo');
      if (iso === ctx.today) cls.push('is-today');
      if (iso === state.checkin) { cls.push('is-start'); if (state.checkout) cls.push('has-range'); }
      if (iso === state.checkout) cls.push('is-end');
      if (state.checkin && state.checkout && iso > state.checkin && iso < state.checkout) cls.push('is-range');
      if (asCheckout) cls.push('can-checkout');

      var status = past ? 'indisponível' : isBooked ? (asCheckout ? 'disponível apenas para check-out' : 'ocupado') : 'disponível';
      var label = fmtLong(iso) + ' — ' + status + (!past && !isBooked ? ', diária ' + brl(info.price, true) : '');
      var pressed = iso === state.checkin || iso === state.checkout;

      cells += '<button type="button" class="' + cls.join(' ') + '" data-iso="' + iso + '"' + (enabled ? '' : ' disabled') +
        ' aria-label="' + label + '"' + (pressed ? ' aria-pressed="true"' : '') + '>' +
        '<span class="n">' + day + '</span><span class="p">' + (info.price) + '</span></button>';
    }
    return '<div class="cal-month"><h4>' + MONTHS[m] + ' ' + y + '</h4><div class="cal-grid">' + cells + '</div></div>';
  }

  function calendarContext() {
    var stay = ui.getStay(state.stayId);
    var ctx = { stay: stay, today: today(), selectingCheckout: !!(state.checkin && !state.checkout), maxCheckout: null };
    if (ctx.selectingCheckout) {
      // checkout pode ir até a primeira noite ocupada (inclusive: sai pela manhã) e no máx. maxNights
      var limit = addDays(state.checkin, B.maxNights);
      var d = state.checkin;
      while (d < limit && !booked.has(d)) d = addDays(d, 1);
      ctx.maxCheckout = d;
    }
    return ctx;
  }

  function statusHTML() {
    var stay = ui.getStay(state.stayId);
    if (!state.checkin) return 'Selecione a data de <strong>check-in</strong>.';
    if (!state.checkout) return 'Check-in em <strong>' + fmtShort(state.checkin) + '</strong>. Agora escolha o <strong>check-out</strong>.';
    var n = diffDays(state.checkin, state.checkout);
    return '<strong>' + plural(n, 'noite', 'noites') + '</strong> · ' + fmtShort(state.checkin) + ' → ' + fmtShort(state.checkout) +
      ' · entrada a partir das ' + esc(stay.checkin) + ', saída até as ' + esc(stay.checkout) + '.';
  }

  function renderCalendar() {
    var wrap = $('[data-cal]', root);
    if (!wrap) return;
    var ctx = calendarContext();
    var now = new Date();
    var offset = (state.viewY - now.getFullYear()) * 12 + (state.viewM - now.getMonth());
    var m2 = new Date(state.viewY, state.viewM + 1, 1);
    wrap.innerHTML = '' +
      '<div class="cal-nav">' +
        '<button class="icon-btn" type="button" data-cal-prev aria-label="Mês anterior"' + (offset <= 0 ? ' disabled' : '') + '>' + icon('i-chevron-left') + '</button>' +
        '<button class="icon-btn" type="button" data-cal-next aria-label="Próximo mês"' + (offset >= B.monthsAhead - 1 ? ' disabled' : '') + '>' + icon('i-chevron-right') + '</button>' +
      '</div>' +
      '<div class="cal-months">' +
        monthHTML(state.viewY, state.viewM, ctx) +
        monthHTML(m2.getFullYear(), m2.getMonth(), ctx) +
      '</div>' +
      '<div class="cal-legend" aria-hidden="true">' +
        '<span><i class="lg-free"></i>Disponível</span>' +
        '<span><i class="lg-sel"></i>Selecionado</span>' +
        '<span><i class="lg-booked"></i>Ocupado</span>' +
        '<span><i class="lg-promo"></i>Diária com desconto (seg a qui)</span>' +
      '</div>' +
      '<p class="cal-status" aria-live="polite">' + statusHTML() + '</p>';
  }

  function paintHover() {
    $$('.cal-day[data-iso]', root).forEach(function (b) {
      var iso = b.getAttribute('data-iso');
      var on = !!(state.hover && state.checkin && !state.checkout && iso > state.checkin && iso <= state.hover);
      b.classList.toggle('is-hover', on);
    });
  }

  function pickDay(iso) {
    var ctx = calendarContext();
    if (ctx.selectingCheckout && iso > state.checkin) {
      if (iso <= ctx.maxCheckout) {
        state.checkout = iso;
      } else if (!booked.has(iso)) {
        var tooLong = diffDays(state.checkin, iso) > B.maxNights;
        ui.toast(tooLong ? 'Estadia máxima de ' + B.maxNights + ' noites — iniciamos uma nova seleção.' : 'Há noites ocupadas nesse intervalo — iniciamos uma nova seleção.', 'i-info');
        state.checkin = iso; state.checkout = null;
      }
    } else {
      if (booked.has(iso) || iso < ctx.today) return;
      state.checkin = iso; state.checkout = null;
    }
    state.hover = null;
    renderCalendar();
    renderSummary();
    renderFoot();
    var focusBtn = $('.cal-day[data-iso="' + iso + '"]', root);
    if (focusBtn && !focusBtn.disabled) focusBtn.focus({ preventScroll: true });
  }

  function setStay(id) {
    state.stayId = id;
    booked = bookedSet(id);
    if (state.checkin && (booked.has(state.checkin) || (state.checkout && !rangeFree(booked, state.checkin, state.checkout)))) {
      state.checkin = null; state.checkout = null;
      ui.toast('As datas escolhidas não estão livres nesta acomodação. Escolha novamente.', 'i-info');
    }
    renderCalendar();
    renderSummary();
    renderFoot();
  }

  /* ---------- Etapa 2: extras e decoração ---------- */
  function step2HTML() {
    var bf = cfg.extras.breakfast;
    var decos = cfg.decorations.concat([{ id: 'nenhuma', name: 'Sem decoração', desc: 'Preferimos a acomodação sem decoração especial.' }]);
    var radios = decos.map(function (d) {
      var desc = esc(d.desc) + (d.phrase ? ' “' + esc(d.phrase) + '”.' : '');
      return '<div class="radio-card"><input type="radio" name="bk-decor" id="bk-decor-' + d.id + '" value="' + d.id + '"' + (state.decoration === d.id ? ' checked' : '') + '>' +
        '<label for="bk-decor-' + d.id + '"><strong>' + esc(d.name) + '</strong><small>' + desc + '</small></label></div>';
    }).join('');
    var e = state.errors;
    var hz = cfg.extras.horse;
    return '' +
      '<div class="bk-block">' +
        '<h3 class="bk-h">Extras</h3>' +
        '<p class="bk-sub">Opcional — deixamos tudo pronto antes da sua chegada.</p>' +
        '<label class="opt-card' + (state.breakfast ? ' is-on' : '') + '" data-bf-card>' +
          '<img src="' + bf.image + '" alt="">' +
          '<span><strong>' + esc(bf.name) + '</strong><span class="opt-desc">' + esc(bf.desc) + '</span></span>' +
          '<span class="opt-right"><span><span class="price">' + brl(bf.price, true) + '</span> <small class="muted">' + esc(bf.unit) + '</small></span>' +
            '<span class="switch"><input type="checkbox" id="bk-breakfast" aria-label="Incluir ' + esc(bf.name) + '"' + (state.breakfast ? ' checked' : '') + '><span></span></span>' +
          '</span>' +
        '</label>' +
        '<label class="opt-card' + (state.horse ? ' is-on' : '') + '" data-horse-card>' +
          '<img src="' + hz.image + '" alt="">' +
          '<span><strong>' + esc(hz.name) + '</strong><span class="opt-desc">' + esc(hz.desc) + '</span></span>' +
          '<span class="opt-right"><span><span class="price">A combinar</span></span>' +
            '<span class="switch"><input type="checkbox" id="bk-horse" aria-label="Incluir ' + esc(hz.name) + '"' + (state.horse ? ' checked' : '') + '><span></span></span>' +
          '</span>' +
        '</label>' +
      '</div>' +
      '<div class="bk-block">' +
        '<h3 class="bk-h">Decoração romântica</h3>' +
        '<p class="bk-sub">Inclusa na diária. Escolha o tema e nós preparamos antes do check-in.</p>' +
        '<div class="decor-pick" role="radiogroup" aria-label="Decoração">' + radios + '</div>' +
        '<div class="field field--full' + (e.phrase ? ' has-error' : '') + '" data-phrase-field style="margin-top:16px"' + (state.decoration === 'surpresa' ? '' : ' hidden') + '>' +
          '<label for="bk-phrase">Frase personalizada</label>' +
          '<input id="bk-phrase" maxlength="40" placeholder="Ex.: 10 ANOS DE NÓS" value="' + esc(state.phrase) + '">' +
          '<span class="hint">Até 40 caracteres — vai no balão de coração.</span>' +
          '<span class="err" data-err="phrase">' + esc(e.phrase || '') + '</span>' +
        '</div>' +
      '</div>' +
      '<div class="bk-block">' +
        '<div class="field">' +
          '<label for="bk-notes">Ocasião ou pedido especial <span class="opt">(opcional)</span></label>' +
          '<textarea id="bk-notes" maxlength="400" placeholder="Conte se é aniversário, pedido de casamento ou outra ocasião especial.">' + esc(state.notes) + '</textarea>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Etapa 3: dados do hóspede ---------- */
  function arrivalOptions() {
    var stay = ui.getStay(state.stayId);
    var start = parseInt(stay.checkin, 10) || 14;
    var html = '<option value="">Prefiro informar depois</option>';
    for (var h = start; h <= 22; h++) html += '<option value="' + h + 'h"' + (state.guest.arrival === h + 'h' ? ' selected' : '') + '>Por volta das ' + h + 'h</option>';
    return html;
  }

  function field(id, key, label, attrs, hint) {
    var e = state.errors[key];
    return '<div class="field' + (e ? ' has-error' : '') + '">' +
      '<label for="' + id + '">' + label + '</label>' +
      '<input id="' + id + '" ' + attrs + ' value="' + esc(state.guest[key]) + '"' + (e ? ' aria-invalid="true"' : '') + ' aria-describedby="' + id + '-err">' +
      (hint ? '<span class="hint">' + hint + '</span>' : '') +
      '<span class="err" id="' + id + '-err" data-err="' + key + '">' + esc(e || '') + '</span></div>';
  }

  function step3HTML() {
    var e = state.errors;
    return '' +
      '<h3 class="bk-h">Seus dados</h3>' +
      '<p class="bk-sub">Pedimos só o necessário para identificar a reserva. Nesta demonstração nada é enviado: os dados ficam salvos apenas neste navegador.</p>' +
      '<div class="form-grid">' +
        '<div class="field--full">' + field('bk-name', 'name', 'Nome completo', 'type="text" autocomplete="name" maxlength="80" placeholder="Como devemos chamar você?"') + '</div>' +
        field('bk-email', 'email', 'E-mail', 'type="email" autocomplete="email" maxlength="120" placeholder="voce@email.com"') +
        field('bk-phone', 'phone', 'WhatsApp', 'type="tel" autocomplete="tel" inputmode="tel" maxlength="16" placeholder="(67) 99999-9999"') +
        '<div class="field field--full"><label for="bk-arrival">Horário previsto de chegada <span class="opt">(opcional)</span></label>' +
          '<select id="bk-arrival">' + arrivalOptions() + '</select></div>' +
        '<div class="field field--full' + (e.consent ? ' has-error' : '') + '">' +
          '<label class="check" style="text-transform:none;letter-spacing:0;font-weight:400;font-size:.9rem">' +
            '<input type="checkbox" id="bk-consent"' + (state.consent ? ' checked' : '') + '>' +
            '<span>Concordo com o uso destes dados exclusivamente para esta reserva, conforme a LGPD.</span>' +
          '</label>' +
          '<span class="err" data-err="consent">' + esc(e.consent || '') + '</span>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Etapa 4: pagamento ---------- */
  function step4HTML() {
    var q = quote(state);
    var stay = q.stay;
    var deco = decorationById(state.decoration);
    var decoTxt = deco.name + (state.decoration === 'surpresa' && state.phrase ? ' — “' + state.phrase + '”' : '');
    var rows = [
      ['Acomodação', stay.name],
      ['Check-in', fmtShort(state.checkin) + ' · a partir das ' + stay.checkin],
      ['Check-out', fmtShort(state.checkout) + ' · até as ' + stay.checkout],
      ['Hóspedes', '2 adultos (casal)'],
      ['Decoração', decoTxt],
      ['Kit café da manhã', state.breakfast ? plural(q.bfQty, 'manhã', 'manhãs') : 'Não incluído'],
      ['Passeio a cavalo', state.horse ? 'Sim — horário e valor a combinar' : 'Não incluído'],
      ['Titular', state.guest.name],
      ['Contato', state.guest.phone + ' · ' + state.guest.email]
    ];
    return '' +
      '<h3 class="bk-h">Pagamento do sinal</h3>' +
      '<p class="bk-sub">Para garantir sua reserva, solicitamos ' + B.depositPct + '% do valor antecipadamente. O restante é pago no check-in.</p>' +
      '<div class="pay-pick" role="radiogroup" aria-label="Forma de pagamento">' +
        '<div class="pay-opt"><input type="radio" name="bk-pay" id="bk-pay-pix" value="pix"' + (state.payment === 'pix' ? ' checked' : '') + '>' +
          '<label for="bk-pay-pix"><span class="pi">' + icon('i-pix') + '</span><span><strong>Pix</strong><small>Sem acréscimo · confirmação imediata</small></span></label></div>' +
        '<div class="pay-opt"><input type="radio" name="bk-pay" id="bk-pay-card" value="cartao"' + (state.payment === 'cartao' ? ' checked' : '') + '>' +
          '<label for="bk-pay-card"><span class="pi">' + icon('i-card') + '</span><span><strong>Cartão de crédito</strong><small>Acréscimo de ' + B.cardFeePct + '% (taxa ilustrativa) · link de pagamento pelo WhatsApp</small></span></label></div>' +
      '</div>' +
      '<div class="bk-block">' +
        '<h3 class="bk-h" style="font-size:1.3rem">Revise sua reserva</h3>' +
        '<ul class="review" role="list" style="margin-top:12px">' + rows.map(function (r) {
          return '<li><span>' + esc(r[0]) + '</span><span>' + esc(r[1]) + '</span></li>';
        }).join('') + '</ul>' +
      '</div>' +
      '<div class="bk-block"><div class="note">' + icon('i-lock') +
        '<p><strong>Ambiente de demonstração.</strong> Nenhum pagamento é processado e nenhum dado sai do seu navegador. Ao confirmar, geramos um código de pré-reserva fictício.</p></div></div>';
  }

  /* ---------- Confirmação ---------- */
  function pseudoQR(seedText) {
    // Desenho ILUSTRATIVO (não é um QR Code válido)
    var n = 25, rand = mulberry32(hash(seedText)), d = '';
    function finder(x, y) {
      d += 'M' + x + ' ' + y + 'h7v7h-7zM' + (x + 1) + ' ' + (y + 1) + 'v5h5v-5zM' + (x + 2) + ' ' + (y + 2) + 'h3v3h-3z';
    }
    function inFinder(x, y) { return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); }
    finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if (!inFinder(x, y) && rand() < 0.48) d += 'M' + x + ' ' + y + 'h1v1h-1z';
    }
    return '<svg viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" aria-hidden="true"><path fill="#2A1404" fill-rule="evenodd" d="' + d + '"/></svg>';
  }

  function resMessage(r) {
    return 'Olá! Fiz uma pré-reserva pelo site da ' + cfg.brand.name + '.\n' +
      'Código: ' + r.code + '\n' +
      'Acomodação: ' + r.stayName + '\n' +
      'Check-in: ' + fmtNum(r.checkin) + '\n' +
      'Check-out: ' + fmtNum(r.checkout) + ' (' + plural(r.nights, 'noite', 'noites') + ')\n' +
      'Decoração: ' + r.decoration.name + (r.decoration.phrase ? ' — "' + r.decoration.phrase + '"' : '') + '\n' +
      (r.breakfast ? 'Kit café da manhã: sim\n' : '') +
      (r.horse ? 'Passeio a cavalo: sim (horário e valor a combinar)\n' : '') +
      'Total: ' + brl(r.total) + ' | Sinal: ' + brl(r.payNow) + ' (' + (r.payment === 'pix' ? 'Pix' : 'cartão') + ')';
  }

  function statusBadge(st) {
    if (st === 'confirmada') return '<span class="status status--ok">Confirmada</span>';
    if (st === 'cancelada') return '<span class="status status--cancel">Cancelada</span>';
    return '<span class="status status--pending">Aguardando sinal</span>';
  }

  function doneHTML() {
    var r = state.result;
    var first = esc((r.guest.name || '').split(' ')[0] || '');
    var paid = r.status === 'confirmada';
    var payBox = '';
    if (!paid && r.payment === 'pix') {
      var pixCode = 'DEMO.PIX/' + cfg.brand.name.toUpperCase().replace(/\s+/g, '-') + '/' + r.code + '/' + r.payNow.toFixed(2);
      payBox = '<div class="pix-box">' +
        '<div class="pix-qr">' + pseudoQR(r.code) + '<span>Ilustrativo</span></div>' +
        '<div><strong>Pix copia e cola (simulado)</strong>' +
        '<div class="pix-code">' + esc(pixCode) + '</div>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-copy="' + esc(pixCode) + '">' + icon('i-copy') + ' Copiar código</button></div></div>';
    } else if (!paid) {
      payBox = '<div class="note" style="text-align:left;margin:22px 0">' + icon('i-card') +
        '<p>No site real, você receberia um <strong>link de pagamento seguro</strong> pelo WhatsApp para pagar ' + brl(r.payNow) + ' no cartão.</p></div>';
    }
    return '' +
      '<div class="done">' +
        '<svg class="done-mark" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="40"/><path d="M27 43l10 10 20-22"/></svg>' +
        '<h3 class="bk-h">' + (paid ? 'Reserva confirmada' : 'Que venha o descanso') + (first ? ', ' + first : '') + '!</h3>' +
        '<div class="code-pill">' + esc(r.code) +
          '<button class="icon-btn" type="button" data-copy="' + esc(r.code) + '" aria-label="Copiar código da reserva" style="width:32px;height:32px">' + icon('i-copy') + '</button></div>' +
        '<div>' + statusBadge(r.status) + '</div>' +
        '<p class="bk-sub" style="margin-top:14px">' + (paid
          ? 'Sinal recebido (simulação). Esperamos vocês em <strong>' + esc(fmtLong(r.checkin)) + '</strong>, a partir das ' + esc(ui.getStay(r.stayId).checkin) + '.'
          : 'Guarde o código. Para confirmar, pague o sinal de <strong>' + brl(r.payNow) + '</strong>. O restante (' + brl(r.remaining) + ') é pago no check-in.') +
        '</p>' +
        payBox +
        (r.savedLocally ? '' : '<div class="note" style="text-align:left">' + icon('i-info') + '<p>Seu navegador bloqueou o armazenamento local: esta reserva só existe até você fechar a página.</p></div>') +
        '<div class="done-actions">' +
          (paid ? '' : '<button class="btn btn-primary" type="button" data-pay="' + esc(r.code) + '">Simular pagamento do sinal</button>') +
          '<a class="btn btn-ghost" href="' + ui.waLink(resMessage(r)) + '" target="_blank" rel="noopener">' + icon('i-whatsapp') + ' Enviar resumo no WhatsApp</a>' +
        '</div>' +
      '</div>';
  }

  /* ---------- Resumo lateral ---------- */
  function renderSummary() {
    var box = $('[data-bk-summary]', root);
    if (!box) return;
    var s = state.result || state;
    var stay = ui.getStay(s.stayId);
    var q = state.result ? null : quote(state);
    var r = state.result;

    var html = '' +
      '<div class="sum-media"><img src="' + A.img((stay.cover || stay.images[0]).id, 720, 450) + '" alt=""><span class="stay-tag">' + icon(stay.icon) + esc(stay.type) + '</span></div>' +
      '<h3 class="sum-name">' + esc(stay.name) + '</h3>' +
      '<div class="sum-dates">' +
        '<div><small>Check-in</small><strong>' + (s.checkin ? fmtShort(s.checkin) : '—') + '</strong><span>a partir das ' + esc(stay.checkin) + '</span></div>' +
        '<div><small>Check-out</small><strong>' + (s.checkout ? fmtShort(s.checkout) : '—') + '</strong><span>até as ' + esc(stay.checkout) + '</span></div>' +
      '</div>';

    if (r) {
      html += '<ul class="sum-lines" role="list">' +
        '<li><span>' + plural(r.nights, 'noite', 'noites') + ' de hospedagem</span><span>' + brl(r.lodging) + '</span></li>' +
        (r.breakfast ? '<li><span>Kit café da manhã</span><span>' + brl(r.breakfastTotal) + '</span></li>' : '') +
        (r.horse ? '<li><span>Passeio a cavalo</span><span class="muted">a combinar</span></li>' : '') +
        '<li><span>Decoração</span><span class="incl">Inclusa</span></li></ul>' +
        '<div class="sum-total"><span>Total</span><strong>' + brl(r.total) + '</strong></div>' +
        '<div class="sum-deposit">' +
          '<div><span>Sinal (' + B.depositPct + '%)</span><span>' + brl(r.deposit) + '</span></div>' +
          (r.cardFee ? '<div><span>Taxa do cartão</span><span>' + brl(r.cardFee) + '</span></div>' : '') +
          '<div class="now"><span>' + (r.status === 'confirmada' ? 'Pago (simulado)' : 'A pagar agora') + '</span><span>' + brl(r.payNow) + '</span></div>' +
          '<div><span>Restante no check-in</span><span>' + brl(r.remaining) + '</span></div>' +
        '</div>';
    } else if (q) {
      var deco = decorationById(state.decoration);
      var breakdown = '';
      if (q.fullNights) breakdown += '<div><span>' + q.fullNights + ' × ' + brl(stay.price, true) + ' (sex a dom)</span><span>' + brl(q.fullNights * stay.price, true) + '</span></div>';
      if (q.promoNights) breakdown += '<div><span>' + q.promoNights + ' × ' + brl(stay.promoPrice, true) + ' (seg a qui)</span><span>' + brl(q.promoNights * stay.promoPrice, true) + '</span></div>';
      html += '<ul class="sum-lines" role="list">' +
        '<li><span>' + plural(q.nights.length, 'noite', 'noites') + ' de hospedagem</span><span>' + brl(q.lodging) + '</span></li>' +
        '<li><div class="sum-nights" style="width:100%">' + breakdown + '</div></li>' +
        (q.bfQty ? '<li><span>Kit café da manhã × ' + q.bfQty + '</span><span>' + brl(q.bfTotal) + '</span></li>' : '') +
        (state.horse ? '<li><span>Passeio a cavalo</span><span class="muted">a combinar</span></li>' : '') +
        '<li><span>Decoração: ' + esc(deco.name) + '</span><span class="incl">' + (deco.id === 'nenhuma' ? '—' : 'Inclusa') + '</span></li>' +
        '<li><span>Hóspedes</span><span>2 adultos</span></li>' +
      '</ul>' +
      '<div class="sum-total"><span>Total</span><strong>' + brl(q.total) + '</strong></div>' +
      '<div class="sum-deposit">' +
        '<div><span>Sinal (' + B.depositPct + '%)</span><span>' + brl(q.deposit) + '</span></div>' +
        (q.cardFee ? '<div><span>Taxa do cartão (' + B.cardFeePct + '%)</span><span>' + brl(q.cardFee) + '</span></div>' : '') +
        '<div class="now"><span>A pagar agora</span><span>' + brl(q.payNow) + '</span></div>' +
        '<div><span>Restante no check-in</span><span>' + brl(q.remaining) + '</span></div>' +
      '</div>';
    } else {
      html += '<div class="sum-empty">' + icon('i-calendar') +
        '<p>Escolha as datas para ver o valor total.</p>' +
        '<p class="muted" style="font-size:.8rem;margin:0">Diária ' + brl(stay.price, true) + ' · seg a qui ' + brl(stay.promoPrice, true) + '</p></div>';
    }
    box.innerHTML = html;
  }

  /* ---------- Rodapé do modal ---------- */
  function renderFoot() {
    var foot = $('[data-bk-foot]', root);
    if (!foot) return;
    if (state.result) {
      foot.innerHTML = '<button class="btn btn-ghost" type="button" data-bk-mybookings>Minhas reservas</button>' +
        '<span class="spacer"></span><button class="btn btn-primary" type="button" data-close>Concluir</button>';
      return;
    }
    var q = quote(state);
    var canNext = state.step !== 1 || !!q;
    var nextLabel = state.step === 4 ? 'Confirmar<span class="lbl-long">&nbsp;pré-reserva</span>' : 'Continuar';
    foot.innerHTML = '' +
      (state.step > 1 ? '<button class="btn btn-ghost" type="button" data-bk-back aria-label="Voltar">' + icon('i-arrow-left') + '<span class="lbl">Voltar</span></button>' : '') +
      '<span class="bk-demo">' + icon('i-info') + 'Demonstração — sem cobrança real</span>' +
      '<span class="spacer"></span>' +
      '<span class="bk-foot-total">' + (q ? 'Total<strong>' + brl(q.total) + '</strong>' : 'Selecione as datas') + '</span>' +
      '<button class="btn btn-primary" type="button" data-bk-next' + (canNext ? '' : ' disabled') + '>' + nextLabel + ' ' + icon(state.step === 4 ? 'i-check' : 'i-arrow-right') + '</button>';
  }

  /* ======================= Validação e navegação ======================= */
  function validate(step) {
    var e = {};
    if (step === 2 && state.decoration === 'surpresa' && !state.phrase.trim()) e.phrase = 'Escreva a frase que vai no balão.';
    if (step === 3) {
      var g = state.guest;
      if (g.name.trim().length < 3) e.name = 'Informe seu nome.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(g.email.trim())) e.email = 'Informe um e-mail válido.';
      if (g.phone.replace(/\D/g, '').length < 10) e.phone = 'Informe um WhatsApp com DDD.';
      if (!state.consent) e.consent = 'É preciso concordar para continuar.';
    }
    state.errors = e;
    return Object.keys(e).length === 0;
  }

  function showErrors() {
    var keys = Object.keys(state.errors);
    $$('[data-err]', root).forEach(function (el) {
      var k = el.getAttribute('data-err');
      el.textContent = state.errors[k] || '';
      var f = el.closest('.field');
      if (f) f.classList.toggle('has-error', !!state.errors[k]);
    });
    if (keys.length) {
      var first = $('[data-err="' + keys[0] + '"]', root);
      var input = first && first.closest('.field') && first.closest('.field').querySelector('input, textarea, select');
      if (input) input.focus();
    }
  }

  function goTo(step) {
    state.step = step;
    state.maxStep = Math.max(state.maxStep, step);
    state.errors = {};
    renderHead();
    renderMain();
    renderSummary();
    renderFoot();
    var main = $('[data-bk-main]', root);
    var heading = main && main.querySelector('.bk-h');
    if (heading) { heading.setAttribute('tabindex', '-1'); heading.focus({ preventScroll: true }); }
  }

  function next() {
    if (state.step === 1 && !quote(state)) return;
    if (!validate(state.step)) { showErrors(); return; }
    if (state.step < 4) { goTo(state.step + 1); return; }
    confirmReservation();
  }

  function newCode(existing) {
    var chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    var code;
    do {
      var buf = new Uint32Array(5);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
      else for (var i = 0; i < 5; i++) buf[i] = Math.floor(Math.random() * 1e9);
      code = 'AKV-' + Array.prototype.map.call(buf, function (v) { return chars[v % chars.length]; }).join('');
    } while (existing.some(function (r) { return r.code === code; }));
    return code;
  }

  function confirmReservation() {
    // revalida disponibilidade (outra aba pode ter reservado as mesmas noites)
    booked = bookedSet(state.stayId);
    if (!rangeFree(booked, state.checkin, state.checkout)) {
      ui.toast('Essas datas acabaram de ficar indisponíveis. Escolha outras.', 'i-info');
      state.checkin = null; state.checkout = null;
      goTo(1);
      return;
    }
    var q = quote(state);
    var list = loadReservations();
    var deco = decorationById(state.decoration);
    var res = {
      code: newCode(list),
      stayId: state.stayId,
      stayName: q.stay.name,
      checkin: state.checkin,
      checkout: state.checkout,
      nights: q.nights.length,
      lodging: q.lodging,
      breakfast: state.breakfast,
      horse: state.horse,
      breakfastTotal: q.bfTotal,
      decoration: { id: deco.id, name: deco.name, phrase: state.decoration === 'surpresa' ? state.phrase.trim() : (deco.phrase || '') },
      notes: state.notes.trim(),
      guest: { name: state.guest.name.trim(), email: state.guest.email.trim(), phone: state.guest.phone, arrival: state.guest.arrival },
      payment: state.payment,
      total: q.total, deposit: q.deposit, cardFee: q.cardFee, payNow: q.payNow, remaining: q.remaining,
      status: 'pendente',
      createdAt: new Date().toISOString()
    };
    list.unshift(res);
    res.savedLocally = saveReservations(list);
    state.result = res;
    renderHead();
    renderMain();
    renderSummary();
    renderFoot();
    ui.toast('Pré-reserva ' + res.code + ' registrada.');
  }

  function maskPhone(v) {
    var d = v.replace(/\D/g, '').slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }

  function copyText(text) {
    function done() { ui.toast('Copiado para a área de transferência.', 'i-copy'); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      (document.querySelector('dialog[open]') || document.body).appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) { ui.toast('Não foi possível copiar.', 'i-info'); }
      ta.remove();
    }
  }

  /* ======================= Eventos do modal ======================= */
  function bindBookingEvents() {
    root.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('.cal-day[data-iso]'))) { if (!el.disabled) pickDay(el.getAttribute('data-iso')); return; }
      if (e.target.closest('[data-cal-prev]')) { shiftMonth(-1); return; }
      if (e.target.closest('[data-cal-next]')) { shiftMonth(1); return; }
      if ((el = e.target.closest('[data-bk-step]'))) { if (!el.disabled) goTo(Number(el.getAttribute('data-bk-step'))); return; }
      if (e.target.closest('[data-bk-next]')) { next(); return; }
      if (e.target.closest('[data-bk-back]')) { goTo(Math.max(1, state.step - 1)); return; }
      if ((el = e.target.closest('[data-copy]'))) { copyText(el.getAttribute('data-copy')); return; }
      if ((el = e.target.closest('[data-pay]'))) {
        var upd = updateReservation(el.getAttribute('data-pay'), { status: 'confirmada', paidAt: new Date().toISOString() });
        state.result = Object.assign({}, state.result, upd || { status: 'confirmada' });
        renderMain(); renderSummary();
        ui.toast('Sinal recebido (simulação). Reserva confirmada!');
        return;
      }
      if (e.target.closest('[data-bk-mybookings]')) { dlg.close(); openMyBookings(); }
    });

    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.name === 'bk-stay') setStay(t.value);
      else if (t.id === 'bk-breakfast') {
        state.breakfast = t.checked;
        var card = $('[data-bf-card]', root);
        if (card) card.classList.toggle('is-on', t.checked);
        renderSummary(); renderFoot();
      } else if (t.id === 'bk-horse') {
        state.horse = t.checked;
        var hcard = $('[data-horse-card]', root);
        if (hcard) hcard.classList.toggle('is-on', t.checked);
        renderSummary();
      } else if (t.name === 'bk-decor') {
        state.decoration = t.value;
        var pf = $('[data-phrase-field]', root);
        if (pf) pf.hidden = t.value !== 'surpresa';
        renderSummary();
      } else if (t.name === 'bk-pay') {
        state.payment = t.value; renderSummary();
      } else if (t.id === 'bk-arrival') {
        state.guest.arrival = t.value;
      } else if (t.id === 'bk-consent') {
        state.consent = t.checked;
        if (t.checked && state.errors.consent) { delete state.errors.consent; showErrors(); }
      }
    });

    root.addEventListener('input', function (e) {
      var t = e.target, key = null;
      if (t.id === 'bk-name') key = 'name';
      else if (t.id === 'bk-email') key = 'email';
      else if (t.id === 'bk-phone') { t.value = maskPhone(t.value); key = 'phone'; }
      if (key) {
        state.guest[key] = t.value;
        if (state.errors[key]) { delete state.errors[key]; showErrors(); t.focus(); }
        return;
      }
      if (t.id === 'bk-phrase') { state.phrase = t.value.toUpperCase(); if (state.errors.phrase) { delete state.errors.phrase; showErrors(); t.focus(); } }
      if (t.id === 'bk-notes') state.notes = t.value;
    });

    root.addEventListener('mouseover', function (e) {
      var b = e.target.closest('.cal-day.can-checkout');
      var iso = b ? b.getAttribute('data-iso') : null;
      if (iso !== state.hover) { state.hover = iso; paintHover(); }
    });
    root.addEventListener('mouseout', function (e) {
      var cal = $('[data-cal]', root);
      if (cal && state.hover && (!e.relatedTarget || !cal.contains(e.relatedTarget))) { state.hover = null; paintHover(); }
    });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.matches('input[type=text], input[type=email], input[type=tel]')) { e.preventDefault(); next(); }
    });
  }

  function shiftMonth(delta) {
    var d = new Date(state.viewY, state.viewM + delta, 1);
    state.viewY = d.getFullYear();
    state.viewM = d.getMonth();
    renderCalendar();
  }

  /* ======================= Minhas reservas ======================= */
  var mbDlg, mbRoot;

  function renderMyBookings() {
    var list = loadReservations();
    var body = list.length ? list.map(function (r) {
      var stay = ui.getStay(r.stayId) || cfg.stays[0];
      return '<article class="res-card">' +
        '<div class="res-top"><img src="' + A.img((stay.cover || stay.images[0]).id, 200, 200) + '" alt="">' +
          '<div><div class="res-meta"><span class="res-code">' + esc(r.code) + '</span>' + statusBadge(r.status) + '</div>' +
          '<h4>' + esc(r.stayName) + '</h4>' +
          '<p>' + fmtShort(r.checkin) + ' → ' + fmtShort(r.checkout) + ' · ' + plural(r.nights, 'noite', 'noites') + '</p>' +
          '<p>Total ' + brl(r.total) + ' · sinal ' + brl(r.payNow) + '</p></div></div>' +
        '<div class="res-actions">' +
          (r.status === 'pendente' ? '<button class="btn btn-primary" type="button" data-mb-pay="' + esc(r.code) + '">Pagar sinal (simulação)</button>' : '') +
          (r.status !== 'cancelada' ? '<a class="btn btn-ghost" href="' + ui.waLink(resMessage(r)) + '" target="_blank" rel="noopener">' + icon('i-whatsapp') + ' WhatsApp</a>' : '') +
          (r.status !== 'cancelada' ? '<button class="btn btn-ghost" type="button" data-mb-cancel="' + esc(r.code) + '">Cancelar</button>' : '') +
        '</div></article>';
    }).join('') : '<div class="empty"><svg aria-hidden="true"><use href="#leaves"/></svg>' +
      '<p><strong>Nenhuma reserva por aqui ainda.</strong></p><p>As pré-reservas feitas neste navegador aparecem nesta lista.</p></div>';

    mbRoot.innerHTML = '' +
      '<header class="drawer-head"><div><p class="eyebrow">Área do hóspede</p><h2 class="bk-title" id="mb-title">Minhas reservas</h2></div>' +
      '<button class="modal-close" type="button" data-close aria-label="Fechar">' + icon('i-close') + '</button></header>' +
      '<div class="drawer-body">' + body + '</div>' +
      '<footer class="drawer-foot">' +
        (list.length ? '<button class="btn-link" type="button" data-mb-clear>Limpar demonstração</button>' : '<span></span>') +
        '<button class="btn btn-primary btn-sm" type="button" data-open-booking>Nova reserva</button>' +
      '</footer>';
  }

  function bindMyBookingsEvents() {
    mbRoot.addEventListener('click', function (e) {
      var el;
      if ((el = e.target.closest('[data-mb-pay]'))) {
        updateReservation(el.getAttribute('data-mb-pay'), { status: 'confirmada', paidAt: new Date().toISOString() });
        renderMyBookings();
        ui.toast('Sinal recebido (simulação). Reserva confirmada!');
        return;
      }
      if ((el = e.target.closest('[data-mb-cancel]'))) {
        if (el.getAttribute('data-armed') !== '1') {
          el.setAttribute('data-armed', '1');
          el.textContent = 'Confirmar cancelamento';
          return;
        }
        updateReservation(el.getAttribute('data-mb-cancel'), { status: 'cancelada', cancelledAt: new Date().toISOString() });
        renderMyBookings();
        ui.toast('Reserva cancelada. As datas voltaram a ficar livres.', 'i-info');
        return;
      }
      if ((el = e.target.closest('[data-mb-clear]'))) {
        if (el.getAttribute('data-armed') !== '1') {
          el.setAttribute('data-armed', '1');
          el.textContent = 'Clique de novo para apagar tudo';
          return;
        }
        saveReservations([]);
        try { window.localStorage.removeItem(B.storageKey); } catch (err) { /* sem acesso ao storage */ }
        renderMyBookings();
        ui.toast('Dados de demonstração apagados.', 'i-info');
      }
    });
  }

  function openMyBookings(opener) {
    renderMyBookings();
    ui.openDialog(mbDlg, opener);
  }

  /* ======================= API ======================= */
  function open(opts, opener) {
    state = fresh(opts || {});
    booked = bookedSet(state.stayId);
    render();
    ui.openDialog(dlg, opener);
  }

  document.addEventListener('DOMContentLoaded', function () {
    dlg = $('#booking-modal');
    root = $('[data-booking-root]');
    mbDlg = $('#mybookings');
    mbRoot = $('[data-mybookings-root]');
    if (root) bindBookingEvents();
    if (mbRoot) bindMyBookingsEvents();
  });

  A.booking = { open: open, openMyBookings: openMyBookings, quote: quote };
})();
