/* Behaviour for the Apvik site: menus, review slider, forms, WhatsApp chat, back-to-top. */
(function () {
  var EMAIL = 'info@apvikabroadstudies.com';
  var WHATSAPP = '918747875999';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var mobile = document.body.classList.contains('device-mobile-optimized');

  /* Banner photos: keep each photo's focal point as close to the centre as the crop allows */
  $$('img[data-focal]').forEach(function (img) {
    var fp = img.getAttribute('data-focal').split(',').map(Number);
    function place() {
      var w = img.clientWidth, h = img.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
      if (!w || !nw) return;
      var k = Math.max(w / nw, h / nh);
      var pos = function (f, full, box) {
        var spare = full - box;
        return spare < 1 ? 50 : 100 * Math.min(Math.max(f * full - box / 2, 0), spare) / spare;
      };
      img.style.objectPosition = pos(fp[0], nw * k, w) + '% ' + pos(fp[1], nh * k, h) + '%';
    }
    img.addEventListener('load', place);
    window.addEventListener('resize', place);
    place();
  });

  /* Desktop drop-down menu */
  $$('nav li[data-item-depth="0"]').forEach(function (li) {
    var box = $('[data-testid="positionBox"]', li);
    if (!box) return;
    var link = $('a', li), btn = $('button', li), timer;
    function show() {
      clearTimeout(timer);
      var r = li.getBoundingClientRect();
      box.style.top = r.bottom + 'px';
      box.style.left = r.left + 'px';
      box.style.minWidth = r.width + 'px';
      box.style.marginTop = '0px';
      li.setAttribute('data-hovered', 'true');
      li.setAttribute('data-shown', 'true');
      link.setAttribute('aria-expanded', 'true');
    }
    function hide() {
      li.removeAttribute('data-hovered');
      li.removeAttribute('data-shown');
      link.setAttribute('aria-expanded', 'false');
    }
    li.addEventListener('mouseenter', show);
    li.addEventListener('mouseleave', function () { timer = setTimeout(hide, 120); });
    if (btn) btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (li.hasAttribute('data-shown')) hide(); else show();
    });
    li.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    li.addEventListener('focusout', function (e) { if (!li.contains(e.relatedTarget)) hide(); });
    window.addEventListener('scroll', hide, { passive: true });
  });

  /* Mobile full-screen menu */
  var tiny = $('#TINY_MENU');
  if (tiny) {
    var y = 0;
    $('[data-testid="tinymenu-menubutton"]', tiny).addEventListener('click', function () {
      var open = !tiny.classList.contains('kgNViD');
      if (open) y = window.scrollY;
      tiny.classList.toggle('kgNViD', open);
      document.body.classList.toggle('siteScrollingBlocked', open);
      this.setAttribute('aria-expanded', open);
      if (!open) window.scrollTo(0, y);
    });
    $$('.yfcILb', tiny).forEach(function (t) {
      t.setAttribute('role', 'button');
      t.setAttribute('tabindex', '0');
      t.setAttribute('aria-label', 'Toggle sub-menu');
      t.addEventListener('click', function () { t.closest('li').classList.toggle('aczmQ0'); });
      t.addEventListener('keydown', function (e) { if (e.key === 'Enter') t.click(); });
    });
  }

  /* Review slider */
  var show = $('.wixui-slideshow');
  if (show) {
    var slides = $$('[data-testid="slidesWrapper"] > *', show), dots = $$('ol li', show);
    var cur = 0, busy = false, auto;
    var go = function (n) {
      n = (n + slides.length) % slides.length;
      if (busy || n === cur) return;
      busy = true;
      var a = slides[cur], b = slides[n];
      b.hidden = false;
      b.classList.add('XWeqiF');
      a.classList.add('HTrn1j');
      void b.offsetWidth;
      b.classList.add('bWoigz');
      a.classList.add('sAGPNe');
      dots.forEach(function (d, i) {
        if (i === n) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        d.firstElementChild.classList.toggle('JPnvZO', i === n);
      });
      setTimeout(function () {
        a.hidden = true;
        a.classList.remove('HTrn1j', 'sAGPNe');
        b.classList.remove('XWeqiF', 'bWoigz');
        cur = n;
        busy = false;
      }, 1000);
    };
    var play = function () {
      clearInterval(auto);
      auto = setInterval(function () { go(cur + 1); }, mobile ? 5000 : 3000);
    };
    $('[data-testid="nextButton"]', show).addEventListener('click', function () { go(cur + 1); play(); });
    $('[data-testid="prevButton"]', show).addEventListener('click', function () { go(cur - 1); play(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function (e) { e.preventDefault(); go(i); play(); }); });
    show.addEventListener('mouseenter', function () { clearInterval(auto); });
    show.addEventListener('mouseleave', play);
    play();
  }

  /* Intake lists: always offer upcoming dates instead of a fixed list that runs out */
  $$('form select').forEach(function (sel) {
    var opts = $$('option', sel), last = opts[opts.length - 1], now = new Date(), i, d, list = [];
    if (!last) return;
    if (/^[A-Z][a-z]{2} 20\d\d$/.test(last.textContent.trim())) {
      for (i = 0; i < 36; i++) {
        d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        list.push(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear());
      }
    } else if (/^(JAN|SEPT) 20\d\d$/.test(last.textContent.trim())) {
      for (i = 0; list.length < 4; i++) {
        d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        if (d.getMonth() === 0) list.push('JAN ' + d.getFullYear());
        if (d.getMonth() === 8) list.push('SEPT ' + d.getFullYear());
      }
    } else return;
    opts.slice(1).forEach(function (o) { o.remove(); });
    list.forEach(function (t) { var o = last.cloneNode(false); o.value = t; o.textContent = t; o.selected = false; sel.appendChild(o); });
    sel.selectedIndex = 0;
  });

  /* Forms: sent to /api/enquiry, which saves the enquiry and emails the office */
  $$('form').forEach(function (form) {
    var groups = {}, trap = document.createElement('input');
    trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.setAttribute('aria-hidden', 'true');
    trap.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(trap);
    $$('input[type=checkbox][name]', form).forEach(function (c) { (groups[c.name] = groups[c.name] || []).push(c); });
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      if (g.length < 2) return;
      var sync = function () {
        var any = g.some(function (c) { return c.checked; });
        g.forEach(function (c) { c.required = !any; });
      };
      g.forEach(function (c) { c.addEventListener('change', sync); });
      form.addEventListener('reset', function () { setTimeout(sync); });
      sync();
    });
    var note = document.createElement('p');
    note.className = 'form-note';
    note.setAttribute('role', 'status');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var val = function (n) { return $('[name="' + n + '"]', form).value; };
      var data = { page: document.title.split('|')[0].trim(), first: val('first-name'), last: val('last-name'), email: val('email'), phone: val('phone'), website: trap.value, details: [] };
      var ticked = [];
      $$('input,select,textarea', form).forEach(function (f) {
        if (f === trap || /^(first-name|last-name|email|phone)$/.test(f.name)) return;
        var up = f.parentElement.parentElement;
        var lab = (f.id && $('label[for="' + f.id + '"]', form)) || f.closest('label') || (up && $('label', up));
        var name = (lab ? lab.textContent : f.getAttribute('aria-label') || 'Message').replace(/\s*\*\s*$/, '').trim();
        if (f.type === 'checkbox') {
          if (!f.checked) return;
          if (f.name && groups[f.name].length > 1) ticked.push(f.value.replace('*', '')); else data.details.push({ label: name, value: 'Yes' });
        } else if (f.value) data.details.push({ label: name, value: f.value });
      });
      if (ticked.length) data.details.push({ label: 'Countries', value: ticked.join(', ') });
      var btn = $('button[aria-label="Submit"]', form);
      btn.disabled = true;
      note.textContent = 'Sending…';
      form.appendChild(note);
      var fr = form.getBoundingClientRect(), br = btn.getBoundingClientRect();
      if (fr.bottom - br.bottom > 90) { /* room under the button: show the message there */
        form.style.position = 'relative';
        note.style.cssText = 'position:absolute;margin:0;top:' + (br.bottom - fr.top + 12) + 'px;left:' + Math.min(br.left - fr.left, 40) + 'px;right:16px';
      }
      fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ''); }); })
        .then(function () { form.reset(); note.textContent = 'Thanks for submitting!'; })
        .catch(function (err) {
          var own = err instanceof TypeError ? '' : err.message;
          note.textContent = (own || 'Sorry, your enquiry could not be sent.') + ' You can also call +91 87478 75999 or email ' + EMAIL + '.';
        })
        .then(function () { btn.disabled = false; });
    });
  });

  /* Testimonials added from manage.html appear above the original ones, newest first */
  if (/about-8(\.html)?$/.test(location.pathname)) {
    fetch('/api/testimonials').then(function (r) { return r.ok ? r.json() : []; }).then(function (items) {
      var home = $('main .wixui-section');
      if (!items.length || !home) return;
      var wrap = document.createElement('div');
      wrap.className = 'new-reviews';
      items.forEach(function (t) {
        var card = document.createElement('article'), body = document.createElement('div'), h = document.createElement('h2');
        h.textContent = 'Name :- ' + t.name;
        body.appendChild(h);
        var line = function (label, value, cls) {
          if (!value) return;
          var p = document.createElement('p'), u = document.createElement('u');
          p.className = cls; u.textContent = label + ':'; p.append(u, ' ' + value); body.appendChild(p);
        };
        line('Offered College/University', t.university, 'fact');
        line('Joining Date & Country', t.joining, 'fact');
        line('Course Name', t.course, 'fact');
        line('Comment on Consulting Session', t.consulting, 'say');
        line('Comment on our Infrastructure feedback', t.infrastructure, 'say');
        line('Comment on our Support', t.support, 'say');
        line('Overall Comment', t.overall, 'say');
        card.appendChild(body);
        if (t.photo) { var img = document.createElement('img'); img.src = t.photo; img.alt = t.name; img.loading = 'lazy'; card.appendChild(img); }
        wrap.appendChild(card);
      });
      var box = $('[id^="Container"]', $('main'));
      box.insertBefore(wrap, box.firstChild);
    }).catch(function () { /* the original testimonials are still shown */ });
  }

  /* WhatsApp chat bubble */
  var chat = $('#wchatPurplebear-live-chat .k-popup__chat-wrap');
  if (chat) {
    var main = $('.k-popup__chat-main', chat), item = $('.k-popup__chat-item', chat);
    $('.k-popup__chat-controller', chat).addEventListener('click', function () {
      chat.classList.add('opened');
      var p = $('.k-popup__chat-pending', chat);
      if (p) p.hidden = true;
    });
    $('.k-popup__chat-head-close', chat).addEventListener('click', function () {
      chat.classList.remove('opened');
      main.classList.remove('active');
    });
    $('.k-popup__chat-head__item-back', chat).addEventListener('click', function () { main.classList.remove('active'); });
    item.addEventListener('click', function () {
      $('.k-popup__chat-head__item-name', chat).textContent = $('.k-popup__chat-item__name', item).textContent.trim();
      $('.k-popup__chat-head__item-label', chat).textContent = $('.k-popup__chat-item__label', item).textContent.trim();
      $('.k-popup__chat-head__item-icon', chat).innerHTML = $('.k-popup__chat-item__icon', item).innerHTML;
      $('.k-popup__chat-body__item-desc', chat).textContent = 'Click on the Consulting Team Tab and you will directly connected to us';
      var b = $('.k-popup__chat-body__item-btn', chat);
      b.textContent = 'Start chat';
      b.href = 'https://wa.me/' + WHATSAPP;
      main.classList.add('active');
    });
  }

  /* Back to top (mobile) */
  var toTop = $('#BACK_TO_TOP_BUTTON');
  if (toTop) {
    var upd = function () { toTop.classList.toggle('z7UpAt', window.scrollY > 300); };
    window.addEventListener('scroll', upd, { passive: true });
    upd();
    toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }
})();
