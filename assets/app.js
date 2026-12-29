(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- signature poster band ---------- */
  var band = document.getElementById('band');
  if (band) {
    var inner = document.getElementById('bandin');
    var cards = [].slice.call(inner.children);
    var pos = 0, vel = 0, drag = null, last = 0, W = 0, CW = 0, loopW = 0;
    cards.forEach(function (c, i) { c.dataset.i = i; });
    function measure() {
      W = band.clientWidth;
      CW = cards[0].getBoundingClientRect().width + (W > 700 ? 18 : 10);
      loopW = CW * cards.length;
    }
    measure();
    addEventListener('resize', measure);
    function render() {
      for (var i = 0; i < cards.length; i++) {
        var c = cards[i];
        var x = ((c.dataset.i * CW + pos) % loopW + loopW) % loopW;
        if (x > W + CW) x -= loopW;
        var t = (x + CW / 2 - W / 2) / (W / 2);
        var d = Math.min(Math.abs(t), 1.6);
        var y = d * d * 42, rot = t * 7, sc = 1 - d * 0.16;
        c.style.transform = 'translate3d(' + x + 'px,calc(-50% + ' + y + 'px),0) rotateY(' + (-rot) + 'deg) scale(' + sc + ')';
        c.style.zIndex = String(100 - Math.round(d * 40));
        c.style.opacity = String(Math.max(0.2, 1 - d * 0.4));
      }
    }
    function tick(ts) {
      if (!last) last = ts;
      var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
      if (!drag && !reduce) pos -= 22 * dt;
      if (!drag && Math.abs(vel) > 0.5) { pos += vel * dt; vel *= Math.pow(0.02, dt); }
      render();
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
    band.addEventListener('pointerdown', function (e) {
      drag = { x: e.clientX, p: pos }; band.classList.add('drag');
      try { band.setPointerCapture(e.pointerId); } catch (_) {}
      vel = 0;
    });
    band.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x; pos = drag.p + dx; vel = dx * 8;
    });
    var end = function () { if (!drag) return; drag = null; band.classList.remove('drag'); };
    band.addEventListener('pointerup', end);
    band.addEventListener('pointercancel', end);
    band.addEventListener('pointerleave', end);
  }

  /* ---------- reveal ---------- */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { threshold: 0.1 });
    [].forEach.call(document.querySelectorAll('.rv'), function (el) { io.observe(el); });
    setTimeout(function () { [].forEach.call(document.querySelectorAll('.rv'), function (el) { el.classList.add('in'); }); }, 1500);
  } else {
    [].forEach.call(document.querySelectorAll('.rv'), function (el) { el.classList.add('in'); });
  }

  /* ---------- trailer facades ---------- */
  [].forEach.call(document.querySelectorAll('[data-trailer]'), function (el) {
    el.addEventListener('click', function (e) {
      e.preventDefault();
      var id = el.getAttribute('data-trailer');
      if (!id) return;
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      frame.title = 'تريلر رسمي';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      el.parentNode.innerHTML = '';
      el.parentNode.appendChild(frame);
    });
  });

  /* ---------- lightbox (cards) ---------- */
  var lb = document.getElementById('lb');
  if (lb) {
    var frame = document.getElementById('lbframe'), lt = document.getElementById('lbt'), ld = document.getElementById('lbd');
    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-yt]');
      if (t && t.getAttribute('data-yt')) {
        e.preventDefault();
        frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + t.getAttribute('data-yt') +
          '?autoplay=1&rel=0" title="تريلر" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
        lt.textContent = t.getAttribute('data-title') || '';
        ld.textContent = t.getAttribute('data-meta') || '';
        lb.classList.add('on');
        return;
      }
      if (e.target.id === 'lbx' || e.target === lb) { lb.classList.remove('on'); frame.innerHTML = ''; }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { lb.classList.remove('on'); frame.innerHTML = ''; }
    });
  }

  /* ---------- Arabic dates: freshness + countdown ---------- */
  var MONTHS = { 'يناير': 0, 'فبراير': 1, 'مارس': 2, 'أبريل': 3, 'ابريل': 3, 'مايو': 4, 'يونيو': 5, 'يوليو': 6, 'أغسطس': 7, 'اغسطس': 7, 'سبتمبر': 8, 'أكتوبر': 9, 'اكتوبر': 9, 'نوفمبر': 10, 'ديسمبر': 11 };
  var DATE_RE = /(?:(\d{1,2})\s+)?(يناير|فبراير|مارس|أبريل|ابريل|مايو|يونيو|يوليو|أغسطس|اغسطس|سبتمبر|أكتوبر|اكتوبر|نوفمبر|ديسمبر)\s+(\d{4})/;
  function parseArabicDate(text) {
    var m = DATE_RE.exec(text || '');
    if (!m) return null;
    var approx = !m[1];
    return { date: new Date(+m[3], MONTHS[m[2]], approx ? 1 : +m[1]), approx: approx };
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function daysUntil(text, ref) {
    var p = parseArabicDate(text);
    if (!p) return null;
    return Math.round((p.date - startOfDay(ref || new Date())) / 86400000);
  }
  function isPast(p, ref) {
    var today = startOfDay(ref || new Date());
    if (!p.approx) return p.date < today;
    /* month-only date: only "past" once the whole month has ended */
    return new Date(p.date.getFullYear(), p.date.getMonth() + 1, 1) <= today;
  }
  function countdownLabel(diff) {
    if (diff === 0) return 'اليوم';
    if (diff === 1) return 'غداً';
    if (diff === 2) return 'بعد يومين';
    if (diff <= 10) return 'بعد ' + diff + ' أيام';
    return 'بعد ' + diff + ' يوماً';
  }
  if (typeof window !== 'undefined') {
    window.__shasha = { parseArabicDate: parseArabicDate, daysUntil: daysUntil, countdownLabel: countdownLabel };
  }
  function freshenText(text) {
    var p = parseArabicDate(text);
    if (p && isPast(p)) return text.replace('موعد العرض:', 'معروض منذ:');
    return text;
  }
  function processDateEl(el, withBadge) {
    if (!el || el.dataset.shashaDate) return;
    el.dataset.shashaDate = '1';
    var p = parseArabicDate(el.textContent);
    if (!p) return;
    if (isPast(p)) {
      el.textContent = el.textContent.replace('موعد العرض:', 'معروض منذ:');
      return;
    }
    if (withBadge && !p.approx) {
      var diff = Math.round((p.date - startOfDay(new Date())) / 86400000);
      if (diff >= 0 && diff <= 90) {
        var badge = document.createElement('span');
        badge.className = 'cd-badge';
        badge.textContent = countdownLabel(diff);
        el.appendChild(document.createTextNode(' '));
        el.appendChild(badge);
      }
    }
  }
  function processDates(root) {
    var scope = root || document;
    [].forEach.call(scope.querySelectorAll('.card .date'), function (el) { processDateEl(el, true); });
    [].forEach.call(scope.querySelectorAll('.up-txt i'), function (el) { processDateEl(el, true); });
    [].forEach.call(scope.querySelectorAll('.bc-meta i'), function (el) { processDateEl(el, false); });
    [].forEach.call(scope.querySelectorAll('[data-meta]'), function (el) {
      el.setAttribute('data-meta', freshenText(el.getAttribute('data-meta') || ''));
    });
  }
  /* post page: .facts release date vs .note wording */
  (function () {
    var note = document.querySelector('.pbody .note');
    var facts = document.querySelector('.facts');
    if (!note || !facts) return;
    var release = null;
    [].forEach.call(facts.querySelectorAll('dt'), function (dt) {
      if (release) return;
      var label = dt.textContent.trim();
      if (label === 'موعد العرض' || label === 'الموعد') {
        var dd = dt.nextElementSibling;
        if (dd) release = parseArabicDate(dd.textContent);
        if (release && isPast(release) && label === 'موعد العرض') dt.textContent = 'معروض منذ';
      }
    });
    if (release && isPast(release)) {
      note.textContent = note.textContent
        .replace('فالعمل لم يُعرض بعد ولم نشاهده', 'وقد بدأ عرض العمل ولم نشاهده بعد')
        .replace('فالمسلسل يُطرح اليوم ولم نشاهده', 'وقد بدأ عرض المسلسل ولم نشاهده بعد')
        .replace('لم يُعرض بعد', 'بدأ عرضه');
    }
  })();

  /* ---------- watchlist «قائمتي» ---------- */
  var WL_KEY = 'shasha-watchlist-v1';
  var saved = [];
  try { saved = JSON.parse(localStorage.getItem(WL_KEY) || '[]') || []; } catch (_) { saved = []; }
  if (!Array.isArray(saved)) saved = [];
  var applyHomeFilter = null;
  function isSaved(slug) { return !!slug && saved.indexOf(slug) > -1; }
  function slugOf(card) {
    if (!card) return null;
    var a = card.tagName === 'A' ? card : card.querySelector('a[href]');
    var href = a ? (a.getAttribute('href') || '') : '';
    var m = /posts\/([^\/]+)\.html/.exec(href);
    return m ? m[1] : null;
  }
  function persistSaved() {
    try { localStorage.setItem(WL_KEY, JSON.stringify(saved)); } catch (_) {}
  }
  function updateWatchUI() {
    [].forEach.call(document.querySelectorAll('.watch-btn'), function (b) {
      var on = isSaved(b.dataset.slug);
      b.classList.toggle('on', on);
      b.textContent = on ? '★' : '☆';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.title = on ? 'إزالة من قائمتي' : 'حفظ في قائمتي';
      b.setAttribute('aria-label', b.title);
    });
    var count = document.querySelector('.watch-count');
    if (count) count.textContent = saved.length ? '(' + saved.length + ')' : '';
  }
  function addWatchBtn(card) {
    if (!card || card.querySelector(':scope > .watch-btn')) return;
    var slug = slugOf(card);
    if (!slug) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'watch-btn';
    b.dataset.slug = slug;
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var i = saved.indexOf(slug);
      if (i > -1) saved.splice(i, 1); else saved.push(slug);
      persistSaved();
      updateWatchUI();
      if (applyHomeFilter) applyHomeFilter();
    });
    card.appendChild(b);
  }
  function processCards(root) {
    var scope = root || document;
    [].forEach.call(scope.querySelectorAll('.card, .up'), addWatchBtn);
    processDates(scope);
    updateWatchUI();
  }
  processCards(document);
  /* «قائمتي» chip in the home filters (bound by the filter block below) */
  (function () {
    var filters = document.querySelector('.filters');
    var gridEl = document.getElementById('grid');
    if (!filters || !gridEl || gridEl.dataset.filterable !== '1') return;
    var chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip watch-chip';
    chip.dataset.f = '__watchlist';
    chip.innerHTML = '★ قائمتي <span class="watch-count"></span>';
    var search = filters.querySelector('.searchbox');
    if (search) filters.insertBefore(chip, search); else filters.appendChild(chip);
    updateWatchUI();
  })();

  /* ---------- home filters ---------- */
  var grid = document.getElementById('grid');
  if (grid && grid.dataset.filterable === '1') {
    var items = [].slice.call(grid.children), f = 'الكل', q = '';
    var emptyMsg = document.createElement('div');
    emptyMsg.className = 'watch-empty';
    emptyMsg.textContent = 'قائمتك فارغة هنا — اضغط نجمة ☆ على أي عمل باش تحفظو في «قائمتي».';
    emptyMsg.hidden = true;
    grid.parentNode.insertBefore(emptyMsg, grid.nextSibling);
    var apply = function () {
      var visible = 0;
      items.forEach(function (el) {
        var inFilter = f === 'الكل' || (f === '__watchlist' ? isSaved(slugOf(el)) : el.dataset.cat === f);
        var ok = inFilter && (!q || el.dataset.title.toLowerCase().indexOf(q) > -1);
        el.style.display = ok ? '' : 'none';
        if (ok) visible++;
      });
      /* saved upcoming titles live in the rail, not the grid: filter it too */
      var savedUp = 0;
      [].forEach.call(document.querySelectorAll('.up'), function (el) {
        var show = f !== '__watchlist' || isSaved(slugOf(el));
        el.style.display = show ? '' : 'none';
        if (f === '__watchlist' && show) savedUp++;
      });
      emptyMsg.hidden = !(f === '__watchlist' && visible === 0 && savedUp === 0);
    };
    applyHomeFilter = apply;
    [].forEach.call(document.querySelectorAll('.chip[data-f]'), function (c) {
      c.addEventListener('click', function () {
        [].forEach.call(document.querySelectorAll('.chip[data-f]'), function (x) { x.classList.remove('on'); });
        c.classList.add('on'); f = c.dataset.f; apply();
      });
    });
    var qi = document.getElementById('q');
    if (qi) qi.addEventListener('input', function (e) { q = e.target.value.trim().toLowerCase(); apply(); });
  }

  /* ---------- copy link ---------- */
  [].forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var url = location.href.split('#')[0];
      if (navigator.clipboard) navigator.clipboard.writeText(url);
      b.textContent = 'تم النسخ';
      setTimeout(function () { b.textContent = 'نسخ الرابط'; }, 1800);
    });
  });

  /* ---------- search page ---------- */
  var box = document.getElementById('sq'), out = document.getElementById('sres');
  if (box && out) {
    var data = null, ready = false;
    var draw = function (list, term) {
      if (!list.length) { out.innerHTML = '<p class="empty">لا نتائج لـ «' + term + '».</p>'; return; }
      out.innerHTML = list.slice(0, 60).map(function (p) {
        var art = p.p
          ? '<img src="img/poster/' + p.s + '.jpg" alt="بوستر" loading="lazy">'
          : (p.t2 ? '<img class="stillimg" src="img/still/' + p.s + '.jpg" alt="" aria-hidden="true" loading="lazy">' : '<div class="typo small"><b>' + p.t + '</b></div>');
        return '<article class="card" data-cat="' + p.g + '"><a class="card-hit" href="posts/' + p.s + '.html">' +
          '<span class="art">' + art + '</span><span class="tag">' + p.g + '</span></a>' +
          '<h3>' + p.t + '</h3><p class="date">' + p.m + '</p></article>';
      }).join('');
    };
    var run = function (term) {
      term = (term || '').trim().toLowerCase();
      if (!ready) return;
      if (!term) {
        draw(data.slice(0, 24), '');
        return;
      }
      var hits = data.filter(function (p) {
        return (p.t + ' ' + p.k + ' ' + p.g + ' ' + p.m).toLowerCase().indexOf(term) > -1;
      });
      draw(hits, term);
    };
    fetch('assets/search.json').then(function (r) { return r.json(); }).then(function (j) {
      data = j; ready = true;
      var params = new URLSearchParams(location.search);
      var q0 = params.get('q') || '';
      box.value = q0;
      run(q0);
    });
    box.addEventListener('input', function (e) { run(e.target.value); });
    /* search results are rendered dynamically: freshen dates + watchlist there too */
    if (typeof MutationObserver !== 'undefined') {
      new MutationObserver(function () { processCards(out); }).observe(out, { childList: true });
    }
  }
})();
