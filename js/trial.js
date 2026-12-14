/* 体験レッスン申し込みページ：カレンダー・時間帯・入力確認 */
(function () {
  'use strict';

  // ------------------------------------------------------------------
  // Lesson schedule.
  // SAMPLE DATA: replace with the real monthly schedule (or load it from
  // a JSON file / API). Key = 'YYYY-MM', value = { day: remaining seats
  // per time slot }. 0 seats = 満席. A day that is not listed has no lesson.
  // ------------------------------------------------------------------
  var SLOT_TIMES = ['10:00〜12:00', '13:30〜15:30', '18:30〜20:30'];
  var SCHEDULE = {
    '2027-01': {
      5: [3, 2, 4], 7: [2, 3, 1], 9: [4, 4, 2], 12: [1, 3, 3],
      14: [3, 1, 0], 16: [2, 2, 4], 19: [3, 4, 1], 21: [0, 2, 3],
      23: [4, 1, 2], 26: [2, 3, 4], 28: [3, 0, 2], 30: [1, 4, 3]
    },
    '2027-02': {
      2: [3, 2, 4], 4: [2, 3, 1], 6: [4, 4, 2], 9: [1, 3, 3],
      11: [3, 1, 0], 13: [2, 2, 4], 16: [3, 4, 1], 18: [0, 2, 3],
      20: [4, 1, 2], 23: [2, 3, 4], 25: [3, 0, 2], 27: [1, 4, 3]
    }
  };

  // Where to POST the application. Leave empty to only show the
  // thank-you screen (no data is sent) until a backend is connected.
  var FORM_ENDPOINT = '';

  var WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];
  var months = Object.keys(SCHEDULE).sort();

  var state = {
    monthIndex: 0,
    day: null,   // { key: 'YYYY-MM', day: n }
    slot: null,  // index into SLOT_TIMES
    infoStarted: false
  };

  // Default selection, as in the design.
  if (SCHEDULE['2027-01'] && SCHEDULE['2027-01'][14]) {
    state.day = { key: '2027-01', day: 14 };
    state.slot = 0;
  }

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var form = $('#trial-form');
  var grid = $('#cal-grid');
  var monthLabel = $('#cal-month');
  var slotsEl = $('#slots');
  var prevBtn = $('[data-cal="prev"]');
  var nextBtn = $('[data-cal="next"]');

  function parseKey(key) {
    var p = key.split('-');
    return { y: Number(p[0]), m: Number(p[1]) };
  }

  function dayLabel(sel) {
    if (!sel) return '未選択';
    var ym = parseKey(sel.key);
    var wd = WEEKDAYS[new Date(ym.y, ym.m - 1, sel.day).getDay()];
    return ym.m + '月' + sel.day + '日（' + wd + '）';
  }

  function seatsFor(sel) {
    return sel && SCHEDULE[sel.key] ? SCHEDULE[sel.key][sel.day] : null;
  }

  // ----- Calendar -----
  function renderCalendar() {
    var key = months[state.monthIndex];
    var ym = parseKey(key);
    var open = SCHEDULE[key] || {};
    var first = new Date(ym.y, ym.m - 1, 1).getDay();
    var last = new Date(ym.y, ym.m, 0).getDate();

    monthLabel.textContent = ym.y + '年 ' + ym.m + '月';
    prevBtn.disabled = state.monthIndex === 0;
    nextBtn.disabled = state.monthIndex === months.length - 1;

    var frag = document.createDocumentFragment();
    WEEKDAYS.forEach(function (w) {
      var s = document.createElement('span');
      s.className = 'cal__wd';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      frag.appendChild(s);
    });
    for (var i = 0; i < first; i++) {
      var blank = document.createElement('span');
      blank.className = 'cal__day cal__day--blank';
      frag.appendChild(blank);
    }
    for (var d = 1; d <= last; d++) {
      var seats = open[d];
      var avail = !!seats && seats.some(function (n) { return n > 0; });
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cal__day' + (avail ? ' cal__day--open' : '');
      b.textContent = String(d);
      b.disabled = !avail;
      b.dataset.day = String(d);
      var wd = WEEKDAYS[(first + d - 1) % 7];
      b.setAttribute('aria-label', ym.m + '月' + d + '日（' + wd + '）' + (avail ? '空きあり' : 'レッスンなし'));
      if (avail) {
        var selected = state.day && state.day.key === key && state.day.day === d;
        b.setAttribute('aria-pressed', String(!!selected));
      }
      frag.appendChild(b);
    }
    grid.innerHTML = '';
    grid.appendChild(frag);
  }

  grid.addEventListener('click', function (e) {
    var b = e.target.closest('.cal__day--open');
    if (!b) return;
    state.day = { key: months[state.monthIndex], day: Number(b.dataset.day) };
    state.slot = null;
    renderAll();
    var focusBack = grid.querySelector('[data-day="' + b.dataset.day + '"]');
    if (focusBack) focusBack.focus();
  });

  prevBtn.addEventListener('click', function () {
    if (state.monthIndex > 0) { state.monthIndex--; renderCalendar(); }
  });
  nextBtn.addEventListener('click', function () {
    if (state.monthIndex < months.length - 1) { state.monthIndex++; renderCalendar(); }
  });

  // ----- Time slots -----
  function renderSlots() {
    slotsEl.innerHTML = '';
    var seats = seatsFor(state.day);
    if (!seats) {
      var p = document.createElement('p');
      p.className = 'slots__empty';
      p.textContent = '先に日にちを選んでください。';
      slotsEl.appendChild(p);
      return;
    }
    SLOT_TIMES.forEach(function (time, i) {
      var n = seats[i] || 0;
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot';
      b.dataset.slot = String(i);
      b.disabled = n === 0;
      if (n > 0) b.setAttribute('aria-pressed', String(state.slot === i));
      b.innerHTML = '<span class="slot__time"></span><span class="slot__seat"></span>';
      b.firstChild.textContent = time;
      b.lastChild.textContent = n === 0 ? '満席' : '残り' + n + '席';
      slotsEl.appendChild(b);
    });
  }

  slotsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.slot');
    if (!b || b.disabled) return;
    state.slot = Number(b.dataset.slot);
    renderAll();
    var again = slotsEl.querySelector('[data-slot="' + b.dataset.slot + '"]');
    if (again) again.focus();
  });

  // ----- Summary & stepper -----
  function setStep(n) {
    $$('.stepper li').forEach(function (li) {
      var s = Number(li.dataset.step);
      li.classList.toggle('is-current', s === n);
      li.classList.toggle('is-done', s < n);
      if (s === n) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
    });
  }

  function renderSummary() {
    $$('[data-bind="day"]').forEach(function (el) { el.textContent = dayLabel(state.day); });
    $$('[data-bind="time"]').forEach(function (el) {
      el.textContent = state.slot === null ? '未選択' : SLOT_TIMES[state.slot];
    });
    setStep(state.day && state.slot !== null && state.infoStarted ? 2 : 1);
  }

  function renderAll() {
    renderCalendar();
    renderSlots();
    renderSummary();
  }

  // ----- Validation -----
  var KANA_RE = /^[ぁ-ゖー\s　]+$/;
  var MAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function setFieldError(input, msg) {
    var err = document.getElementById(input.id + '-err');
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  }

  function validate() {
    var firstBad = null;
    var checks = [
      [form.name, function (v) { return v ? '' : 'お名前を入力してください。'; }],
      [form.kana, function (v) {
        if (!v) return 'ふりがなを入力してください。';
        return KANA_RE.test(v) ? '' : 'ひらがなで入力してください。';
      }],
      [form.email, function (v) {
        if (!v) return 'メールアドレスを入力してください。';
        return MAIL_RE.test(v) ? '' : 'メールアドレスの形式をご確認ください。';
      }]
    ];
    checks.forEach(function (c) {
      var msg = c[1](c[0].value.trim());
      setFieldError(c[0], msg);
      if (msg && !firstBad) firstBad = c[0];
    });

    var formError = $('#form-error');
    if (!state.day || state.slot === null) {
      formError.textContent = '日にちと時間帯を選んでください。';
      if (!firstBad) firstBad = grid.querySelector('.cal__day--open') || grid;
    } else if (firstBad) {
      formError.textContent = '入力内容をご確認ください。';
    } else {
      formError.textContent = '';
    }
    return firstBad;
  }

  // Step 2 becomes current once the visitor starts on their details.
  $('#info-title').closest('.panel').addEventListener('focusin', function () {
    if (!state.infoStarted) { state.infoStarted = true; renderSummary(); }
  });

  ['name', 'kana', 'email'].forEach(function (n) {
    // Re-check while typing (not on blur, so the layout never shifts
    // under the visitor's click on the submit button).
    form[n].addEventListener('input', function () {
      if (form[n].getAttribute('aria-invalid') === 'true') validate();
    });
  });

  // ----- Confirm / send -----
  var confirmView = $('#confirm-view');
  var doneView = $('#done-view');

  function collect() {
    return {
      lesson: 'はじめての水彩（体験）',
      date: dayLabel(state.day),
      time: SLOT_TIMES[state.slot],
      name: form.name.value.trim(),
      kana: form.kana.value.trim(),
      email: form.email.value.trim(),
      tel: form.tel.value.trim(),
      experience: (form.querySelector('input[name="experience"]:checked') || {}).value || '',
      message: form.message.value.trim()
    };
  }

  function show(view) {
    form.hidden = view !== form;
    confirmView.hidden = view !== confirmView;
    doneView.hidden = view !== doneView;
    window.scrollTo({ top: 0, behavior: 'smooth' });
    var focusEl = view.querySelector('[tabindex="-1"]');
    if (focusEl) focusEl.focus({ preventScroll: true });
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = validate();
    if (bad) { bad.focus(); return; }

    var data = collect();
    var rows = [
      ['レッスン', data.lesson],
      ['日にち', data.date],
      ['時間', data.time],
      ['料金', '2,500円（画材貸出込み）'],
      ['お名前', data.name],
      ['ふりがな', data.kana],
      ['メールアドレス', data.email],
      ['電話番号', data.tel || '—'],
      ['絵を描いた経験', data.experience],
      ['ご質問・気になること', data.message || '—']
    ];
    var dl = $('#confirm-list');
    dl.innerHTML = '';
    rows.forEach(function (r) {
      var row = document.createElement('div');
      var dt = document.createElement('dt');
      var dd = document.createElement('dd');
      dt.textContent = r[0];
      dd.textContent = r[1];
      row.appendChild(dt);
      row.appendChild(dd);
      dl.appendChild(row);
    });
    setStep(3);
    show(confirmView);
  });

  confirmView.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (!btn) return;
    if (btn.dataset.action === 'back') {
      renderSummary();
      show(form);
      return;
    }
    // send
    var sendError = $('#send-error');
    sendError.textContent = '';
    if (!FORM_ENDPOINT) {
      finish();
      return;
    }
    btn.disabled = true;
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(collect())
    }).then(function (res) {
      if (!res.ok) throw new Error(res.status);
      finish();
    }).catch(function () {
      sendError.textContent = '送信できませんでした。時間をおいて再度お試しいただくか、公式LINEからご連絡ください。';
    }).then(function () { btn.disabled = false; });
  });

  function finish() {
    $$('.stepper li').forEach(function (li) {
      li.classList.remove('is-current');
      li.classList.add('is-done');
      li.removeAttribute('aria-current');
    });
    show(doneView);
  }

  // Start on the month of the default selection.
  if (state.day) state.monthIndex = Math.max(0, months.indexOf(state.day.key));
  renderAll();
})();
