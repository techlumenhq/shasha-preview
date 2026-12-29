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

  /* ---------- home filters ---------- */
  var grid = document.getElementById('grid');
  if (grid && grid.dataset.filterable === '1') {
    var items = [].slice.call(grid.children), f = 'الكل', q = '';
    var apply = function () {
      items.forEach(function (el) {
        var ok = (f === 'الكل' || el.dataset.cat === f) && (!q || el.dataset.title.toLowerCase().indexOf(q) > -1);
        el.style.display = ok ? '' : 'none';
      });
    };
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
  }
})();
