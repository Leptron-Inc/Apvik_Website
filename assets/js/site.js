/* Behaviour for the Apvik site: menu, review slider, forms, new testimonials, WhatsApp chat. */
(function () {
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Menu */
  var burger = $('.burger'), menu = $('#menu');
  burger.addEventListener('click', function () {
    burger.setAttribute('aria-expanded', menu.classList.toggle('open'));
  });
  $$('.has-sub').forEach(function (li) {
    var b = $('.sub-btn', li);
    function set(open) { li.classList.toggle('open', open); b.setAttribute('aria-expanded', open); }
    b.addEventListener('click', function () { set(!li.classList.contains('open')); });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); b.focus(); } });
    li.addEventListener('focusout', function (e) { if (window.innerWidth >= 1100 && !li.contains(e.relatedTarget)) set(false); });
  });

  /* Review slider */
  var slider = $('.slider');
  if (slider) {
    var slides = $$('.slide', slider), dots = $$('.dots button', slider), cur = 0, timer;
    var go = function (n) {
      cur = (n + slides.length) % slides.length;
      slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); s.inert = i !== cur; });
      dots.forEach(function (d, i) { if (i === cur) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    };
    var stop = function () { clearInterval(timer); };
    var play = function () { stop(); if (!still) timer = setInterval(function () { go(cur + 1); }, 2000); };
    $('.prev', slider).addEventListener('click', function () { go(cur - 1); play(); });
    $('.next', slider).addEventListener('click', function () { go(cur + 1); play(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); play(); }); });
    /* pause only while the pointer rests on the words, so a long review can be read */
    $$('.quote', slider).forEach(function (q) { q.addEventListener('mouseenter', stop); q.addEventListener('mouseleave', play); });
    slider.addEventListener('focusin', stop);
    slider.addEventListener('focusout', play);
    play();
  }
  if (still) $$('video').forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });

  /* Services: a porthole opens its photo across the section. Moves on by itself until someone chooses. */
  (function (deck) {
    if (!deck) return;
    var shots = $$('.deck-photos > div', deck), ports = $$('.ports button', deck), says = $$('.deck-text article', deck), at = 0, tour, seen = false, held = false;
    var open = function (n) {
      if (n === at) return;
      var box = $('.deck-photos', deck).getBoundingClientRect(), p = $('.port', ports[n]).getBoundingClientRect(), s = shots[n].style, x = p.left + p.width / 2 - box.left, y = p.top + p.height / 2 - box.top;
      s.setProperty('--x', x + 'px'); s.setProperty('--y', y + 'px'); s.setProperty('--r', p.width / 2 + 'px');
      s.setProperty('--far', Math.hypot(Math.max(x, box.width - x), Math.max(y, box.height - y)) + 'px');
      shots.forEach(function (d, i) { d.className = i === n ? 'on open' : i === at ? 'was' : ''; });
      says.forEach(function (d, i) { d.classList.toggle('on', i === n); });
      ports.forEach(function (b, i) { b.setAttribute('aria-pressed', i === n); });
      at = n;
    };
    var next = function () { if (seen && !held && !document.hidden) { var n = (at + 1) % shots.length, i = $('img', shots[n]); i.loading = 'eager'; if (i.complete && i.naturalWidth) open(n); } };
    ports.forEach(function (b, i) { b.addEventListener('click', function () { clearInterval(tour); open(i); }); });
    [$('.deck-text', deck), $('.ports', deck)].forEach(function (el) {
      ['pointerenter', 'focusin'].forEach(function (e) { el.addEventListener(e, function () { held = true; }); });
      ['pointerleave', 'focusout'].forEach(function (e) { el.addEventListener(e, function () { held = false; }); });
    });
    new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) $$('.deck-photos img', deck).forEach(function (i) { i.loading = 'eager'; }); }, { threshold: .4 }).observe(deck);
    if (!still) tour = setInterval(next, 4500);
  })($('.deck'));

  /* Aeroplane windows: blinds lift one after another */
  var cabin = $('.windows');
  if (cabin) {
    var panes = $$('li', cabin), waiting = 0;
    var fit = function () { panes.forEach(function (li) { li.style.setProperty('--h', $('.blind', li).clientHeight + 'px'); }); };
    fit(); new ResizeObserver(fit).observe(cabin);
    if (!still) {
      panes.forEach(function (li) { li.classList.add('shut'); });
      var watch = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          watch.unobserve(e.target);
          setTimeout(function () { waiting--; e.target.classList.remove('shut'); }, 150 + 170 * waiting++);
        });
      }, { threshold: .35 });
      panes.forEach(function (li) { watch.observe(li); });
    }
  }

  /* University wheel. Turns by itself; drag, tap a name or use the arrow keys to choose. Page scrolling is never blocked. */
  var orbit = $('.orbit');
  if (orbit) {
    var wheel = $('.wheel', orbit), rows = $$('li', wheel), count = rows.length, now = $('.orbit-now', orbit), NS = 'http://www.w3.org/2000/svg';
    var inner = document.createElement('div'), globe = document.createElement('div'), needle = document.createElementNS(NS, 'svg'), tip = document.createElementNS(NS, 'path');
    inner.className = 'wheel-in'; globe.className = 'globe'; needle.setAttribute('class', 'needle'); needle.setAttribute('viewBox', '0 0 10 12');
    tip.setAttribute('d', 'M1.2 .6L9.4 6L1.2 11.4Q0 6 1.2 .6Z'); needle.append(tip);
    inner.append(globe, needle, $('ol', wheel)); wheel.append(inner);
    orbit.classList.add('live'); now.hidden = false;
    var attrs = { role: 'slider', tabindex: '0', 'aria-label': 'Universities our students got offers from', 'aria-orientation': 'vertical', 'aria-valuemin': 1, 'aria-valuemax': count };
    Object.keys(attrs).forEach(function (k) { wheel.setAttribute(k, attrs[k]); });
    /* the controls that show the wheel can be used: a flag per country and two arrows */
    var CODES = { 'United Kingdom': 'gb', USA: 'us', Australia: 'au', Germany: 'de', Ireland: 'ie', France: 'fr', 'New Zealand': 'nz', Switzerland: 'ch', Singapore: 'sg', Canada: 'ca', Italy: 'it', UAE: 'ae', Netherlands: 'nl', Spain: 'es', Sweden: 'se', Poland: 'pl', Malta: 'mt', Finland: 'fi', Denmark: 'dk', Norway: 'no', Austria: 'at', Belgium: 'be', Hungary: 'hu', Cyprus: 'cy', Malaysia: 'my', Japan: 'jp', 'South Korea': 'kr', China: 'cn' };
    var pick = document.createElement('div'), flags = [], rest = 0;
    pick.className = 'orbit-pick'; pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Choose a university');
    pick.innerHTML = '<p>Pick a flag or any university</p><div class="pick-flags"></div><div class="pick-turn"><button type="button" aria-label="Previous university"></button><span></span><button type="button" aria-label="Next university"></button></div>';
    orbit.insertBefore(pick, wheel);
    var chosen = function () { rest = performance.now() + 15000; }; /* after a choice the wheel stays put for a while */
    var landAt = function (i) { return $('.land', rows[i]).textContent; };
    var buildFlags = function () {
      var lands = []; rows.forEach(function (li, i) { var l = landAt(i); if (l && lands.indexOf(l) < 0) lands.push(l); });
      var box = $('.pick-flags', pick); box.textContent = '';
      flags = lands.map(function (l) {
        var b = document.createElement('button'), im = document.createElement('img'), s = document.createElement('span');
        b.type = 'button'; b.dataset.land = l; im.src = 'assets/img/flag-' + (CODES[l] || 'globe') + '.svg'; im.alt = ''; im.width = 640; im.height = 480; s.textContent = l; b.append(im, s);
        b.addEventListener('click', function () { /* first press: that country's first university; again: its next one */
          chosen();
          var mine = rows.map(function (x, i) { return i; }).filter(function (i) { return landAt(i) === l; }), here = mine.indexOf(mod(Math.round(goal), count));
          spin(goal + Math.round(near(mine[(here + 1) % mine.length] - mod(goal, count))));
        });
        box.append(b); return b;
      });
    };
    $$('.pick-turn button', pick).forEach(function (b, i) { b.addEventListener('click', function () { chosen(); spin(Math.round(goal) + (i ? 1 : -1)); }); });
    pick.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; }); pick.addEventListener('pointerleave', function () { over = false; });
    var pos = 0, speed = 0, goal = 0, tilt = 0, tiltSpeed = 0, active = -1, frame = 0, before = 0, geo, held = null, dragged = false, over = false, inView = false, swapTimer;
    var mod = function (n, m) { return ((n % m) + m) % m; }, near = function (n) { return mod(n + count / 2, count) - count / 2; };
    var text = function (li, c) { return $(c, li).textContent; };
    var say = function (li) { $('.now-land', now).textContent = text(li, '.land'); $('.now-who', now).textContent = text(li, '.who'); $('.now-course', now).textContent = text(li, '.course'); now.classList.remove('swap'); };
    var measure = function () {
      var w = wheel.clientWidth, h = wheel.clientHeight, wide = window.innerWidth >= 1024, row = parseFloat(getComputedStyle(wheel).fontSize) * (wide ? 2 : 1.9), s = row / 23;
      var edge = w * (wide ? .41 : w >= 560 ? .24 : .13), disc = h * (wide ? .98 : .9), r = disc + 36 * s, cx = edge - disc;
      geo = { r: r, step: row / r, limit: Math.asin(Math.min(1, h / 2 / r)) + row / r, row: row };
      globe.style.cssText = 'width:' + disc * 2 + 'px;height:' + disc * 2 + 'px;left:' + (cx - disc) + 'px;top:' + (h / 2 - disc) + 'px';
      needle.style.left = edge + 'px'; needle.style.top = h / 2 - 6 * s + 'px'; needle.style.width = 10 * s + 'px'; needle.style.height = 12 * s + 'px';
      wheel.style.setProperty('--s', s); wheel.style.setProperty('--room', (wide ? pick.getBoundingClientRect().left - wheel.getBoundingClientRect().left : w) - edge - (wide ? 28 + 36 : 6 + 36) * s - 12 + 'px'); wheel.style.setProperty('--shift', (wide ? 28 : 6) * s + 'px');
      rows.forEach(function (li) { li.style.left = cx + 'px'; li.style.top = (h - row) / 2 + 'px'; li.style.height = row + 'px'; });
      draw();
    };
    var draw = function () {
      rows.forEach(function (li, i) {
        var angle = near(i - pos) * geo.step;
        li.style.visibility = Math.abs(angle) > geo.limit ? 'hidden' : 'visible';
        li.style.transform = 'rotate(' + angle + 'rad) translateX(' + geo.r + 'px)';
      });
      needle.style.transform = 'rotate(' + tilt + 'deg)';
      var i = mod(Math.round(pos), count);
      if (i === active) return;
      if (rows[active]) rows[active].classList.remove('on');
      rows[i].classList.add('on');
      var here = landAt(i); rows.forEach(function (li, n) { li.classList.toggle('kin', !!here && landAt(n) === here); });
      flags.forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.land === here); }); $('.pick-turn span', pick).textContent = i + 1 + ' / ' + count;
      wheel.setAttribute('aria-valuenow', i + 1); wheel.setAttribute('aria-valuetext', text(rows[i], '.uni') + ', ' + text(rows[i], '.land'));
      clearTimeout(swapTimer);
      if (active < 0 || still) say(rows[i]); else { now.classList.add('swap'); swapTimer = setTimeout(function () { say(rows[i]); }, 260); }
      active = i;
    };
    var tick = function (t) {
      var dt = Math.min(.032, (t - before) / 1000 || .016); before = t;
      if (!held || !held.on) { var k = 7; speed += (-k * k * (pos - goal) - 2 * k * speed) * dt; pos += speed * dt; }
      var lean = Math.max(-18, Math.min(18, -speed * 5)); tiltSpeed += (140 * (lean - tilt) - 20 * tiltSpeed) * dt; tilt += tiltSpeed * dt;
      var done = !(held && held.on) && Math.abs(pos - goal) < .001 && Math.abs(speed) < .01 && Math.abs(tilt) < .05;
      if (done) { pos = goal; speed = tilt = tiltSpeed = 0; }
      draw();
      frame = done ? 0 : requestAnimationFrame(tick);
    };
    var wake = function () { if (!frame) { before = performance.now(); frame = requestAnimationFrame(tick); } };
    var spin = function (to) { goal = to; if (still) { pos = to; draw(); } else wake(); };
    setInterval(function () { if (!still && inView && !over && !held && !document.hidden && document.activeElement !== wheel && performance.now() > rest) spin(goal + 1); }, 2400);
    new IntersectionObserver(function (e) { inView = e[e.length - 1].isIntersecting; }, { threshold: .3 }).observe(wheel);
    wheel.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') over = true; });
    wheel.addEventListener('pointerleave', function () { over = false; });
    wheel.addEventListener('mousedown', function (e) { e.preventDefault(); });
    wheel.addEventListener('pointerdown', function (e) { if (e.button || held) return; dragged = false; held = { id: e.pointerId, x: e.clientX, y: e.clientY, from: pos, on: false, t: e.timeStamp, p: pos }; });
    wheel.addEventListener('pointermove', function (e) {
      if (!held || held.id !== e.pointerId) return;
      if (e.pointerType === 'mouse' && !e.buttons) { held = null; return; }
      /* a mouse drags up and down; a finger swipes sideways, so up and down still scrolls the page */
      var d = e.pointerType === 'mouse' ? e.clientY - held.y : e.clientX - held.x;
      if (!held.on) { if (Math.abs(d) < 5) return; held.on = dragged = true; held.from = pos; wheel.setPointerCapture(e.pointerId); }
      pos = held.from - d / geo.row;
      var gap = (e.timeStamp - held.t) / 1000; if (gap > 0) { speed = .6 * (pos - held.p) / gap + .4 * speed; held.t = e.timeStamp; held.p = pos; }
      if (still) draw(); else wake();
    });
    var release = function (e) { if (!held || held.id !== e.pointerId) return; var was = held; held = null; if (!was.on) return; chosen(); if (e.timeStamp - was.t > 80) speed = 0; spin(Math.round(pos + speed * .18)); };
    wheel.addEventListener('pointerup', release); wheel.addEventListener('pointercancel', release);
    wheel.addEventListener('click', function (e) { var i = rows.indexOf(e.target.closest('li')); if (i >= 0 && !dragged) { chosen(); spin(goal + Math.round(near(i - goal))); } });
    wheel.addEventListener('keydown', function (e) {
      var at = mod(goal, count), by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: near(-at), End: near(count - 1 - at) }[e.key];
      if (by === undefined) return; e.preventDefault(); chosen(); spin(goal + by);
    });
    new ResizeObserver(measure).observe(wheel);
    if (document.fonts) document.fonts.ready.then(measure);
    buildFlags(); measure();
    /* Testimonials added from manage.html join the wheel. A new university gets its own line and comes up next;
       a university already on the wheel shows its newest student instead. */
    var LANDS = [['United Kingdom', /\b(uk|u\.k|united kingdom|england|scotland|wales|northern ireland|london)\b/i], ['USA', /\b(usa|us|u\.s|united states|america)\b/i], ['UAE', /\b(uae|u\.a\.e|dubai|abu dhabi|united arab emirates)\b/i], ['New Zealand', /\bnew\s?zealand\b/i]]
      .concat('Australia,Canada,Ireland,Germany,France,Italy,Singapore,Switzerland,Netherlands,Spain,Sweden,Poland,Malta,Finland,Denmark,Norway,Austria,Belgium,Hungary,Cyprus,Malaysia,Japan,South Korea,China'.split(',').map(function (n) { return [n, new RegExp('\\b' + n + '\\b', 'i')]; }));
    var landOf = function (t) { var hit = LANDS.filter(function (l) { return l[1].test(t); })[0]; return hit ? hit[0] : ''; };
    var keyOf = function (n) { return n.toLowerCase().replace(/\b(the|of|university)\b/g, '').replace(/[^\p{L}\p{N}]+/gu, ''); };
    fetch('/api/testimonials').then(function (r) { return r.ok ? r.json() : []; }).then(function (items) {
      var seen = {}, fresh = [], at = mod(Math.round(goal), count);
      items.forEach(function (t) { /* newest first */
        var uni = (t.university || '').replace(/\s+/g, ' ').trim(), key = keyOf(uni);
        if (!key || seen[key]) return;
        seen[key] = true;
        var row = rows.filter(function (li) { return keyOf(text(li, '.uni')) === key; })[0], land = landOf(t.joining || '') || landOf(uni);
        if (!row) {
          row = document.createElement('li');
          ['uni', 'land', 'who', 'course'].forEach(function (c) { var x = document.createElement('span'); x.className = c; row.append(x, ' '); });
          $('.uni', row).textContent = uni;
          fresh.push(row);
        }
        if (land || fresh.indexOf(row) >= 0) $('.land', row).textContent = land;
        $('.who', row).textContent = t.name; $('.course', row).textContent = t.course || '';
      });
      /* regroup by country, new universities first in theirs, then carry on from the same place (or just before the newest) */
      var current = rows[at], lands = [], all = fresh.concat(rows), landText = function (li) { return $('.land', li).textContent; };
      rows.concat(fresh).forEach(function (li) { if (lands.indexOf(landText(li)) < 0) lands.push(landText(li)); });
      rows = all.map(function (li, i) { return [lands.indexOf(landText(li)), i, li]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (x) { return x[2]; });
      count = rows.length; rows.forEach(function (li) { $('ol', wheel).append(li); });
      at = fresh.length && !rest && !inView ? mod(rows.indexOf(fresh[0]) - 1, count) : rows.indexOf(current);
      goal = pos = at; speed = 0; active = -1; rows.forEach(function (li) { li.classList.remove('on'); }); buildFlags();
      wheel.setAttribute('aria-valuemax', count);
      measure();
    }).catch(function () { /* the wheel keeps its original universities */ });
  }

  /* Career path: the plane follows the route as the page scrolls */
  var trip = $('.journey');
  if (trip && !still) {
    var stops = $$('li', trip), queued = false, routes = $$('.route', trip).map(function (r) {
      var line = $('.flown', r);
      return { svg: r, line: line, plane: $('.plane', r), len: line.getTotalLength(), box: r.viewBox.baseVal, at: null };
    });
    trip.classList.add('live');
    var fly = function () {
      queued = false;
      var r = routes.filter(function (x) { return getComputedStyle(x.svg).display !== 'none'; })[0];
      if (!r) return;
      if (!r.at) { /* how far along the line each stop sits */
        var b = r.svg.getBoundingClientRect(), k = r.box.width / b.width;
        r.at = stops.map(function (li) {
          var c = $('.stop', li).getBoundingClientRect(), x = (c.left + c.width / 2 - b.left) * k, y = (c.top + c.height / 2 - b.top) * k, best = 0, near = 1e9;
          for (var i = 0; i <= 300; i++) { var q = r.line.getPointAtLength(r.len * i / 300), d = Math.hypot(q.x - x, q.y - y); if (d < near) { near = d; best = i / 300; } }
          return best;
        });
      }
      var vh = window.innerHeight, t = trip.getBoundingClientRect(), top = t.top + window.scrollY, max = document.documentElement.scrollHeight - vh;
      var from = top - vh * .7, to = Math.min(top + t.height * .9 - vh * .8, max), p = Math.max(0, Math.min(1, (window.scrollY - from) / Math.max(1, to - from)));
      p *= r.at[3] + (1 - r.at[3]) * .5; /* finish just past the last stop, still in view */
      var a = r.line.getPointAtLength(Math.max(0, r.len * p - 2)), z = r.line.getPointAtLength(Math.min(r.len, r.len * p + 2));
      r.line.style.strokeDashoffset = 1 - p;
      r.plane.style.visibility = 'visible';
      r.plane.setAttribute('transform', 'translate(' + (a.x + z.x) / 2 + ' ' + (a.y + z.y) / 2 + ') rotate(' + Math.atan2(z.y - a.y, z.x - a.x) * 180 / Math.PI + ') scale(1.25)');
      stops.forEach(function (li, i) { li.classList.toggle('reached', p >= r.at[i] - .02); });
    };
    var queue = function () { if (!queued) { queued = true; requestAnimationFrame(fly); } };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    window.addEventListener('load', queue);
    queue();
  }

  /* Date lists always start from today */
  $$('select[data-dates]').forEach(function (sel) {
    var now = new Date(), list = [], i, d, names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    if (sel.dataset.dates === 'months') {
      for (i = 0; i < 36; i++) { d = new Date(now.getFullYear(), now.getMonth() + i, 1); list.push(names[d.getMonth()] + ' ' + d.getFullYear()); }
    } else {
      for (i = 0; list.length < 4; i++) {
        d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        if (d.getMonth() === 0) list.push('JAN ' + d.getFullYear());
        if (d.getMonth() === 8) list.push('SEPT ' + d.getFullYear());
      }
    }
    list.forEach(function (t) { sel.add(new Option(t, t)); });
  });

  /* Forms: sent to /api/enquiry, which saves the enquiry and emails the office */
  $$('form.enquiry').forEach(function (form) {
    var note = $('.form-note', form), btn = $('button[type=submit]', form), tried = false, landed = false, sending = false;
    var many = $$('.chips', form).map(function (g) { return $$('input[type=checkbox]', g); }).filter(function (b) { return b.length; });
    var parts = $$('.fields > *', form), way = $('.trip-way', form), done = $('.trip-done', form), plane = $('.trip-plane', form), flag = $('.trip-flag', form), p = 0, goal = 0, raf = 0;
    form.noValidate = true; // our own messages replace the browser's bubbles

    function inputs(part) { return $$('input,select,textarea', part); }
    function wrong(part) { return inputs(part).find(function (f) { return !f.validity.valid; }); }
    function sync() { many.forEach(function (bs) { var any = bs.some(function (b) { return b.checked; }); bs.forEach(function (b) { b.required = !any; }); }); }
    function say(part, show) {
      var f = wrong(part), err = $('.err', part), v = f && f.validity;
      part.classList.toggle('ok', !f && !!inputs(part)[0].value);
      if (!f || !show) { if (!f) { part.classList.remove('bad'); if (err) err.remove(); inputs(part).forEach(function (x) { x.removeAttribute('aria-invalid'); x.removeAttribute('aria-describedby'); }); } return; }
      if (!err) { err = document.createElement('span'); err.className = 'err'; err.id = 'err-' + parts.indexOf(part); part.append(err); }
      err.textContent = part.matches('.check') ? 'Please switch this on so we can contact you.' : part.matches('.chips,.pick') ? 'Please choose an option.' : v.valueMissing ? 'Please fill this in.' : f.type === 'email' ? 'Please enter your full email address, like name@example.com.' : 'Please check this phone number.';
      part.classList.add('bad'); inputs(part).forEach(function (x) { x.setAttribute('aria-invalid', 'true'); x.setAttribute('aria-describedby', err.id); });
    }
    function draw() {
      var all = way.getTotalLength(), a = way.getPointAtLength(p * all), b = way.getPointAtLength(Math.max(0, p * all - 2)), z = way.getPointAtLength(Math.min(all, p * all + 2)), k = 600 / (way.ownerSVGElement.clientWidth || 600);
      plane.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ') rotate(' + Math.atan2(z.y - b.y, z.x - b.x) * 180 / Math.PI + ') scale(' + Math.max(.72, .72 * k) + ')');
      done.style.strokeDasharray = p + ' 1';
    }
    function fly() { raf = 0; p += (goal - p) * .09; if (Math.abs(goal - p) < .002 || still) p = goal; draw(); if (p !== goal) raf = requestAnimationFrame(fly); }
    function track() {
      var need = parts.filter(function (x) { return !x.matches('.area'); });
      goal = landed ? 1 : need.filter(function (x) { return !wrong(x); }).length / need.length;
      if (!raf) raf = requestAnimationFrame(fly);
      if (landed) return;
      var pick = $$('select', form).map(function (s) { return s.selectedOptions[0]; }).concat($$('.chips input:checked', form)).find(function (o) { return o && o.dataset.flag; });
      var src = 'assets/img/flag-' + (pick ? pick.dataset.flag : 'globe') + '.svg';
      if (flag.getAttribute('src') !== src) { flag.setAttribute('src', src); flag.classList.remove('pop'); void flag.offsetWidth; flag.classList.add('pop'); }
    }
    function changed(e) {
      var part = parts.find(function (x) { return x.contains(e.target); }); if (!part) return;
      if (landed) { landed = false; note.textContent = ''; note.classList.remove('good'); }
      sync(); say(part, part.classList.contains('bad')); track();
    }
    form.addEventListener('input', changed); form.addEventListener('change', changed);
    form.addEventListener('focusout', function (e) { var part = parts.find(function (x) { return x.contains(e.target); }); if (part && part.matches('.f') && !part.matches('.pick') && (e.target.value || tried)) { if (pressing) later.push(part); else say(part, true); } });
    // a message must not move the page while a button is being pressed, or the press would miss
    var pressing = false, later = [], release = function () { setTimeout(function () { pressing = false; later.splice(0).forEach(function (x) { say(x, true); }); }, 30); };
    document.addEventListener('pointerdown', function () { pressing = true; }, true); document.addEventListener('pointerup', release, true); document.addEventListener('pointercancel', release, true);
    sync(); parts.forEach(function (x) { say(x, false); }); track(); new ResizeObserver(draw).observe(form);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      tried = true; sync(); parts.forEach(function (x) { say(x, true); });
      var bad = parts.find(wrong);
      if (bad) { note.classList.remove('good'); note.textContent = ''; wrong(bad).focus(); return; }
      function val(n) { return form.elements[n].value; }
      var data = { page: document.title.split('|')[0].trim(), first: val('first-name'), last: val('last-name'), email: val('email'), phone: val('phone'), website: val('website'), details: [] };
      parts.forEach(function (x) {
        var f = $('select,textarea', x), label, value;
        if (x.matches('.chips')) { label = x.dataset.group; value = $$('input:checked', x).map(function (b) { return b.value; }).join(', '); }
        else if (x.matches('.check')) { label = $('span', x).textContent.trim(); value = $('input', x).checked ? 'Yes' : ''; }
        else if (f) { label = f.labels[0].textContent.replace(/\s*\*$/, ''); value = f.value; }
        if (value) data.details.push({ label: label, value: value });
      });
      sending = btn.disabled = true;
      note.classList.remove('good'); note.textContent = 'Sending…';
      fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ''); }); })
        .then(function () { landed = true; tried = false; form.reset(); sync(); parts.forEach(function (x) { say(x, false); }); track(); note.classList.add('good'); note.textContent = 'Thanks for submitting!'; })
        .catch(function (err) {
          var own = err instanceof TypeError ? '' : err.message;
          note.textContent = (own || 'Sorry, your enquiry could not be sent.') + ' You can also call +91 87478 75999 or email info@apvikabroadstudies.com.';
        })
        .then(function () { sending = btn.disabled = false; });
    });
  });

  /* Google reviews: fetched live for the banner badge and the section, where they are towed past one card at a time */
  var google = $('.google');
  if (google && 'IntersectionObserver' in window) (function () {
    var tow = $('.g-tow', google), track = $('.g-track', google), seen = false, busy = false, rest = 0;
    function el(tag, cls, words) { var e = document.createElement(tag); if (cls) e.className = cls; if (words) e.textContent = words; return e; }
    function rate(e, n) { e.style.setProperty('--n', n); e.setAttribute('role', 'img'); e.setAttribute('aria-label', n + ' out of 5 stars'); return e; }
    function out(tag, words, url) { var a = el(url ? 'a' : tag, '', words); if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; } return a; }
    function card(v) {
      var li = el('li', 'g-card'), who = el('div', 'g-who'), face = el('span', 'g-face', v.name.charAt(0).toUpperCase()), id = el('div'), name = el('b'), words = el('p', 'g-text short', v.text), foot = el('div', 'g-more');
      if (v.photo) { var im = el('img'); im.alt = ''; im.referrerPolicy = 'no-referrer'; im.onload = function () { face.textContent = ''; face.append(im); }; im.src = v.photo; }
      name.append(out('span', v.name, v.profile)); id.append(name, el('small', '', v.when)); who.append(face, id);
      var more = el('button', '', 'Read more'); more.type = 'button'; more.setAttribute('aria-expanded', 'false'); more.setAttribute('aria-label', 'Read more of the review by ' + v.name);
      more.addEventListener('click', function () { var small = words.classList.toggle('short'); more.textContent = small ? 'Read more' : 'Show less'; more.setAttribute('aria-expanded', !small); more.setAttribute('aria-label', more.textContent + ' of the review by ' + v.name); });
      foot.append(more); if (v.url) foot.append(out('a', 'View on Google Maps', v.url));
      li.append(who, rate(el('span', 'stars'), v.stars), words, foot); return li;
    }
    function fit() {
      $$('.g-card', track).forEach(function (c) { var t = $('.g-text', c); if (t.classList.contains('short')) $('button', c).hidden = t.scrollHeight <= t.clientHeight + 2; });
      $('.g-arrows', tow).hidden = track.scrollWidth <= track.clientWidth + 2;
    }
    /* the end card joins the other end, so the line of cards never runs out */
    function move(dir) {
      var c = track.children, step = c.length > 1 ? c[1].offsetLeft - c[0].offsetLeft : 0, x = track.scrollLeft;
      if (!step || track.scrollWidth <= track.clientWidth + 2) return;
      if (dir > 0 && x + track.clientWidth >= track.scrollWidth - 4) { track.append(c[0]); track.scrollLeft = x = x - step; }
      if (dir < 0 && x < 4) { track.prepend(c[c.length - 1]); track.scrollLeft = x = x + step; }
      track.scrollTo({ left: x + dir * step, behavior: still ? 'auto' : 'smooth' });
    }
    $$('.g-arrows button', tow).forEach(function (b, i) { b.addEventListener('click', function () { rest = Date.now() + 12000; move(i ? 1 : -1); }); });
    tow.addEventListener('mouseenter', function () { busy = true; }); tow.addEventListener('mouseleave', function () { busy = false; });
    track.addEventListener('touchstart', function () { rest = Date.now() + 12000; }, { passive: true });
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }, { threshold: .3 }).observe(tow);
    if (!still) setInterval(function () {
      if (seen && !busy && !document.hidden && Date.now() > rest && !tow.contains(document.activeElement) && !$('[aria-expanded="true"]', tow)) move(1);
    }, 4000);
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    fetch('/api/google-reviews').then(function (r) { return r.ok ? r.json() : {}; }).then(function (d) {
        if (!d.rating) return;
        var badge = $('.g-badge'), mark = $('.stars', badge), score = $('.g-num', badge), full = d.rating.toFixed(1);
        score.textContent = full; rate(mark, d.rating); score.hidden = mark.hidden = false;
        $('.g-count', badge).textContent = d.count.toLocaleString('en-IN') + ' Google review' + (d.count === 1 ? '' : 's');
        $('.g-num', google).textContent = d.rating.toFixed(1); rate($('.g-total .stars', google), d.rating);
        $('.g-count', google).textContent = d.count + ' Google review' + (d.count === 1 ? '' : 's'); $('.g-total', google).hidden = false;
        var list = d.reviews.filter(function (v) { return v.text; });
        if (!list.length) return;
        list.forEach(function (v) { track.append(card(v)); }); tow.hidden = false; fit();
      }).catch(function () { /* the links to Google are still shown */ });
  })();

  /* Testimonials added from manage.html appear above the original ones, newest first */
  var fresh = $('#new-reviews');
  if (fresh) {
    fetch('/api/testimonials').then(function (r) { return r.ok ? r.json() : []; }).then(function (items) {
      items.forEach(function (t) {
        var card = document.createElement('article'), text = document.createElement('div'), h = document.createElement('h2'), facts = document.createElement('div'), says = document.createElement('div');
        card.className = 'review' + (t.photo ? '' : ' no-photo'); text.className = 'review-text'; facts.className = 'facts'; says.className = 'says';
        h.textContent = 'Name :- ' + t.name;
        function line(box, label, value) {
          if (!value) return;
          value.split(/\n+/).forEach(function (part, i) {
            var p = document.createElement('p');
            if (!i) { var u = document.createElement('u'); u.textContent = label + ':'; p.append(u, ' '); }
            p.append(part); box.append(p);
          });
        }
        line(facts, 'Offered College/University', t.university); line(facts, 'Joining Date & Country', t.joining); line(facts, 'Course Name', t.course);
        line(says, 'Comment on Consulting Session', t.consulting); line(says, 'Comment on our Infrastructure feedback', t.infrastructure);
        line(says, 'Comment on our Support', t.support); line(says, 'Overall Comment', t.overall);
        text.append(h, facts, says); card.append(text);
        if (t.photo) { var img = document.createElement('img'); img.src = t.photo; img.alt = t.name; img.loading = 'lazy'; card.append(img); }
        fresh.append(card);
      });
    }).catch(function () { /* the original testimonials are still shown */ });
  }

  /* WhatsApp chat */
  var box = $('#wa-box'), open = $('.wa-open');
  function chat(show) { box.hidden = !show; open.setAttribute('aria-expanded', show); }
  open.addEventListener('click', function () { chat(box.hidden); });
  $('.wa-close').addEventListener('click', function () { chat(false); open.focus(); });
})();
