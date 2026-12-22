(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;
  function $(id) { return document.getElementById(id); }
  function all(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  // ---------------------------------------------------------------
  // Mobile menu
  // ---------------------------------------------------------------
  var burger = $('burger');
  var nav = $('nav');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    burger.setAttribute('aria-label', open ? 'إغلاق القائمة' : 'فتح القائمة');
  }
  burger.addEventListener('click', function () {
    setMenu(burger.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') setMenu(false);
  });

  // ---------------------------------------------------------------
  // Reveal on scroll (staggered inside each group)
  // ---------------------------------------------------------------
  var items = all('.reveal');
  items.forEach(function (el) {
    var sibs = all('.reveal', el.parentNode).filter(function (n) { return n.parentNode === el.parentNode; });
    var idx = Math.max(0, sibs.indexOf(el));
    el.style.setProperty('--d', Math.min(idx, 7) * 90 + 'ms');
  });
  if (hasIO && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  // ---------------------------------------------------------------
  // Animated counters
  // ---------------------------------------------------------------
  var counters = all('[data-count]');
  if (counters.length && hasIO && !reduce) {
    counters.forEach(function (el) {
      el.textContent = (el.getAttribute('data-prefix') || '') + '0';
    });
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        co.unobserve(en.target);
        runCounter(en.target);
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { co.observe(el); });
  }
  function runCounter(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var dur = target > 50 ? 1700 : 1100;
    var start = null;
    function tick(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = prefix + Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  // ---------------------------------------------------------------
  // Scroll handler: smart navbar, active link, journey line, FAB
  // ---------------------------------------------------------------
  var header = document.querySelector('.site-header');
  var fab = $('fab');
  var navLinks = all('.nav a[href^="#"]').filter(function (a) { return !a.classList.contains('nav-cta'); });
  var spy = navLinks.map(function (a) {
    return { link: a, sec: document.querySelector(a.getAttribute('href')) };
  }).filter(function (o) { return o.sec; });
  var journey = $('journey');
  var jSteps = journey ? all('li', journey) : [];
  var ticking = false;

  function update() {
    ticking = false;
    var y = window.pageYOffset || doc.scrollTop;
    var vh = window.innerHeight;

    header.classList.toggle('scrolled', y > 24);
    if (fab) fab.classList.toggle('show', y > 420);

    // active nav link: the last tracked section whose top has passed the header
    var line = y + 140, current = null;
    for (var i = 0; i < spy.length; i++) {
      if (spy[i].sec.getBoundingClientRect().top + y <= line) current = spy[i];
    }
    var contact = $('contact');
    if (contact && contact.getBoundingClientRect().top + y <= line) current = null;
    spy.forEach(function (o) {
      var on = o === current;
      o.link.classList.toggle('active', on);
      if (on) o.link.setAttribute('aria-current', 'location');
      else o.link.removeAttribute('aria-current');
    });

    // journey: gold line fills while scrolling
    if (journey) {
      var r = journey.getBoundingClientRect();
      var p = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.62 - r.top) / r.height));
      journey.style.setProperty('--p', p.toFixed(4));
      var lineY = r.top + r.height * p;
      jSteps.forEach(function (li) {
        var b = li.getBoundingClientRect();
        li.classList.toggle('on', reduce || b.top + b.height / 2 <= lineY + 2);
      });
    }
  }
  function onScroll() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  update();

  // ---------------------------------------------------------------
  // Contact form -> WhatsApp (and helpers to prefill it)
  // ---------------------------------------------------------------
  var form = $('contactForm');
  var err = $('formErr');
  var WA = '966508550844';
  var autoText = '';

  function goContact(service, text) {
    if (!form) return;
    var f = form.elements;
    if (service) {
      for (var i = 0; i < f.service.options.length; i++) {
        if (f.service.options[i].text === service) { f.service.selectedIndex = i; break; }
      }
    }
    if (text && (!f.msg.value.trim() || f.msg.value === autoText)) {
      f.msg.value = text;
      autoText = text;
    }
    if (err) err.hidden = true;
    var target = $('contact');
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(function () {
      try { f.name.focus({ preventScroll: true }); } catch (e) { f.name.focus(); }
    }, reduce ? 0 : 700);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var name = f.name.value.trim();
      var msg = f.msg.value.trim();
      if (!name || !msg) { err.hidden = false; return; }
      err.hidden = true;
      var phone = f.phone.value.trim();
      var lines = [
        '*طلب استفسار - الجيل الجديد للاستشارات الهندسية*',
        '',
        'السلام عليكم ورحمة الله وبركاته،',
        '',
        '*الاسم:* ' + name
      ];
      if (phone) lines.push('*رقم الجوال:* ' + phone);
      lines.push('*نوع الخدمة:* ' + f.service.value, '', '*تفاصيل الطلب:*', msg);
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(lines.join('\n'));
      var w = window.open(url, '_blank', 'noopener');
      if (!w) { window.location.href = url; }
    });
  }

  // Municipal services -> prefill form
  all('.muni-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      var s = b.getAttribute('data-muni');
      goContact('الخدمات البلدية', 'الخدمة البلدية المطلوبة: ' + s + '\nالتفاصيل: ');
    });
  });

  // ---------------------------------------------------------------
  // Projects: filter + counter
  // ---------------------------------------------------------------
  var tabs = all('.ptab');
  var pitems = all('.pitem');
  var pcount = $('pcount');
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-filter');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('on', on);
        t.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      var n = 0;
      pitems.forEach(function (it) {
        var show = key === 'all' || it.getAttribute('data-cat') === key;
        it.hidden = !show;
        if (show) {
          it.style.setProperty('--pd', Math.min(n, 8) * 55 + 'ms');
          // restart the pop animation
          it.style.animation = 'none';
          void it.offsetWidth;
          it.style.animation = '';
          n++;
        }
      });
      if (pcount) pcount.textContent = n;
    });
  });

  // ---------------------------------------------------------------
  // Lightbox
  // ---------------------------------------------------------------
  var lb = $('lightbox');
  var lbList = [], lbIndex = 0, lbOpener = null, lbTimer = null;
  var lbImg = $('lbImg'), lbTag = $('lbTag'), lbTitle = $('lbTitle'),
      lbDesc = $('lbDesc'), lbLoc = $('lbLoc'), lbLocTxt = $('lbLocTxt'),
      lbCta = $('lbCta'), lbPrev = $('lbPrev'), lbNext = $('lbNext'), lbPos = $('lbPos');

  function lbFill(btn) {
    lbImg.src = btn.getAttribute('data-img');
    lbImg.alt = btn.getAttribute('data-alt') || btn.getAttribute('data-title');
    lbTag.textContent = btn.getAttribute('data-tag');
    lbTitle.textContent = btn.getAttribute('data-title');
    lbDesc.textContent = btn.getAttribute('data-desc');
    var loc = btn.getAttribute('data-location');
    lbLoc.hidden = !loc;
    lbLocTxt.textContent = loc || '';
    lbCta.setAttribute('data-service', btn.getAttribute('data-service') || '');
    lbCta.textContent = btn.classList.contains('stage') ? 'اطلب خدمة الإشراف الهندسي' : 'اطلب مشروعاً مماثلاً';
    lbPos.textContent = (lbIndex + 1) + ' / ' + lbList.length;
    lbPrev.disabled = lbIndex === 0;
    lbNext.disabled = lbIndex === lbList.length - 1;
  }
  function lbOpen(btn) {
    var scope = btn.closest('.pgrid') || btn.closest('.stages');
    lbList = all('.lb-trigger', scope).filter(function (b) {
      var it = b.closest('.pitem');
      return !it || !it.hidden;
    });
    lbIndex = Math.max(0, lbList.indexOf(btn));
    lbOpener = btn;
    lbFill(btn);
    clearTimeout(lbTimer);
    lb.hidden = false;
    document.body.classList.add('lb-open');
    requestAnimationFrame(function () { lb.classList.add('open'); });
    lb.querySelector('.lb-x').focus();
  }
  function lbClose() {
    lb.classList.remove('open');
    document.body.classList.remove('lb-open');
    lbTimer = setTimeout(function () { lb.hidden = true; lbImg.src = ''; }, reduce ? 0 : 260);
    if (lbOpener) lbOpener.focus();
  }
  function lbStep(d) {
    var n = lbIndex + d;
    if (n < 0 || n >= lbList.length) return;
    lbIndex = n;
    lbFill(lbList[n]);
  }
  all('.lb-trigger').forEach(function (b) {
    b.addEventListener('click', function () { lbOpen(b); });
  });
  if (lb) {
    lb.addEventListener('click', function (e) {
      if (e.target.hasAttribute('data-close')) lbClose();
    });
    lbPrev.addEventListener('click', function () { lbStep(-1); });
    lbNext.addEventListener('click', function () { lbStep(1); });
    lbCta.addEventListener('click', function (e) {
      e.preventDefault();
      var title = lbTitle.textContent;
      var service = lbCta.getAttribute('data-service');
      lbClose();
      goContact(service, 'أرغب في مشروع مماثل لـ: ' + title + '\nالتفاصيل: ');
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') lbClose();
      else if (e.key === 'ArrowLeft') lbStep(1);
      else if (e.key === 'ArrowRight') lbStep(-1);
      else if (e.key === 'Tab') {
        var f = all('button:not([disabled]),a[href]', lb);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && lb && lb.hidden) setMenu(false);
  });

  // ---------------------------------------------------------------
  // Year
  // ---------------------------------------------------------------
  var yr = $('yr');
  if (yr) yr.textContent = new Date().getFullYear();
})();
