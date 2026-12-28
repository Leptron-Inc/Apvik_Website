/* The private page for adding, editing and deleting testimonials. */
(function () {
  var FIELDS = ['name', 'university', 'joining', 'course', 'consulting', 'infrastructure', 'support', 'overall'];
  var $ = function (id) { return document.getElementById(id); };
  var editing = null, photo = null, removePhoto = false;

  async function call(url, method, body) {
    var r;
    try {
      r = await fetch(url, { method: method || 'GET', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { throw new Error('No connection. Please try again.'); }
    var data = await r.json().catch(function () { return {}; });
    if (r.status === 401 && url.indexOf('/api/login') !== 0) screen(false);
    if (!r.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
    return data;
  }

  function screen(signedIn) {
    $('login').hidden = signedIn; $('app').hidden = !signedIn; $('out').hidden = !signedIn;
    if (signedIn) load().catch(function (e) { say(e.message, true); }); else $('pw').focus();
  }
  function say(t, bad) { $('msg').textContent = t; $('msg').className = 'msg' + (bad ? ' err' : ''); }
  function showPhoto(src) { $('preview').hidden = !src; $('noPhoto').hidden = !src; if (src) $('preview').src = src; else $('preview').removeAttribute('src'); }

  function reset() {
    editing = null; photo = null; removePhoto = false;
    $('edit').reset(); showPhoto(null);
    $('formTitle').textContent = 'Add a testimonial'; $('save').textContent = 'Publish testimonial'; $('cancel').hidden = true;
  }

  async function load() {
    var items = await call('/api/testimonials?fresh=1');
    $('list').textContent = ''; $('empty').hidden = items.length > 0;
    items.forEach(function (t) {
      var li = document.createElement('li'), pic = document.createElement(t.photo ? 'img' : 'span'), who = document.createElement('div');
      if (t.photo) { pic.src = t.photo; pic.alt = ''; } else pic.className = 'none';
      who.className = 'who';
      var b = document.createElement('strong'), s = document.createElement('small');
      b.textContent = t.name; s.textContent = [t.university, t.joining].filter(Boolean).join(', '); who.append(b, s);
      var ed = document.createElement('button'), del = document.createElement('button');
      ed.textContent = 'Edit'; ed.setAttribute('aria-label', 'Edit ' + t.name);
      del.textContent = 'Delete'; del.className = 'bad'; del.setAttribute('aria-label', 'Delete ' + t.name);
      ed.onclick = function () {
        reset(); editing = t.id;
        FIELDS.forEach(function (f) { $(f).value = t[f]; });
        showPhoto(t.photo); say('');
        $('formTitle').textContent = 'Edit testimonial'; $('save').textContent = 'Save changes'; $('cancel').hidden = false;
        $('formTitle').scrollIntoView(); $('name').focus();
      };
      del.onclick = async function () {
        if (!confirm('Delete the testimonial from ' + t.name + '? This cannot be undone.')) return;
        try { await call('/api/testimonials?id=' + t.id, 'DELETE'); if (editing === t.id) reset(); say('Deleted.'); await load(); } catch (e) { say(e.message, true); }
      };
      li.append(pic, who, ed, del); $('list').append(li);
    });
  }

  /* Photos are shrunk in the browser, so large phone pictures are fine. */
  $('photo').onchange = async function () {
    var f = this.files[0]; if (!f) return;
    try {
      var bmp = await createImageBitmap(f), k = Math.min(1, 900 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height);
      photo = c.toDataURL('image/jpeg', 0.85); removePhoto = false; showPhoto(photo); say('');
    } catch (e) { this.value = ''; say('That photo could not be opened. Please use a JPG or PNG.', true); }
  };
  $('noPhoto').onclick = function () { photo = null; removePhoto = true; $('photo').value = ''; showPhoto(null); };
  $('cancel').onclick = function () { reset(); say(''); };

  $('edit').onsubmit = async function (e) {
    e.preventDefault();
    var body = { photo: photo, removePhoto: removePhoto }, was = editing;
    FIELDS.forEach(function (f) { body[f] = $(f).value; });
    $('save').disabled = true; say('Saving…');
    try {
      await call('/api/testimonials' + (was ? '?id=' + was : ''), was ? 'PUT' : 'POST', body);
      reset(); say(was ? 'Changes saved. The website updates within a minute.' : 'Published. It appears on the website within a minute.'); await load();
    } catch (err) { say(err.message, true); }
    $('save').disabled = false;
  };

  $('login').onsubmit = async function (e) {
    e.preventDefault(); $('loginMsg').textContent = '';
    try { await call('/api/login', 'POST', { password: $('pw').value }); $('pw').value = ''; screen(true); } catch (err) { $('loginMsg').textContent = err.message; }
  };
  $('out').onclick = async function () { await call('/api/login', 'DELETE').catch(function () {}); reset(); say(''); screen(false); };

  call('/api/login').then(function (r) { screen(r.signedIn); }).catch(function (e) { screen(false); $('loginMsg').textContent = e.message; });
})();
