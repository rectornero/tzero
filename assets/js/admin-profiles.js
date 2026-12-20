/* /admin/profiles: the owner's own menu for the crew profiles (picture, name, pronouns, tag, bio, shown or not).
   Which profiles exist and what each may show comes from the server (GET /api/settings/crew, owner only;
   netlify/functions/site.mjs + netlify/lib/crew.mjs), so this file holds no names. The profile picked here is
   remembered in this browser only (localStorage "tz-profile") and shown in this page's bar only.
   Pictures are squared and re-encoded in the browser before upload, which also drops camera and location data.
   Everything is drawn with createElement/textContent; nothing typed here is parsed as HTML. */
(() => {
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e };
  const PICK = 'tz-profile';
  let list = [], limits = {}, cur = null, form = null, dirty = false;

  const status = (t, bad) => { const s = $('status'); s.textContent = t; s.classList.toggle('bad', Boolean(bad)) };
  async function api(path, opts = {}) {
    const r = await fetch(path, { credentials: 'same-origin', ...opts, headers: { 'x-tz': '1', ...(typeof opts.body === 'string' ? { 'Content-Type': 'application/json' } : {}), ...(opts.headers || {}) } });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { gate('Your session ended. Sign in again.'); throw new Error('signed out') }
    if (!r.ok) throw new Error((j.details || [j.error || r.status]).join(', '));
    return j;
  }
  const gate = msg => { $('app').hidden = true; $('gate').hidden = false; if (msg) $('gate-msg').textContent = msg };
  const remember = k => { try { localStorage.setItem(PICK, k) } catch (e) {} };
  const remembered = () => { try { return localStorage.getItem(PICK) } catch (e) { return null } };
  const when = iso => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  // A round picture, or the first letter of the name while there is none
  function face(p, size) {
    const f = el('span', 'pf-face'); f.style.setProperty('--s', size + 'px'); f.setAttribute('aria-hidden', 'true');
    if (p.pic) { const i = el('img'); i.src = p.pic; i.alt = ''; f.append(i) } else f.textContent = (p.name || '?').charAt(0);
    return f;
  }
  function badge() {
    const p = list.find(x => x.key === cur); const as = $('as');
    if (!p) { as.hidden = true; return }
    as.replaceChildren(face(p, 28), el('span', '', p.name)); as.hidden = false; as.title = 'The profile you picked';
  }

  // ---- The switch: one button per profile (a radio group: arrow keys move, Enter or Space picks) ----
  function drawSwitch() {
    const box = $('switch');
    box.replaceChildren(...list.map((p, i) => {
      const b = el('button', 'pf-pick'); b.type = 'button'; b.setAttribute('role', 'radio');
      const on = p.key === cur; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1;
      const t = el('span', 'pf-pick-t'); t.append(el('b', '', p.name), el('small', '', p.shared ? 'Shared with Claude' : (p.show ? 'On the site' : 'Not on the site')));
      b.append(face(p, 48), t);
      b.onclick = () => choose(p.key);
      b.onkeydown = e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
        e.preventDefault(); const n = list[(i + d + list.length) % list.length]; choose(n.key, true);
      };
      return b;
    }));
  }
  function choose(key, focus) {
    if (key === cur) return;
    if (dirty && !confirmLeave()) return;
    cur = key; remember(key); dirty = false;
    drawSwitch(); drawForm(); badge();
    if (focus) $('switch').querySelector('[aria-checked="true"]').focus();
  }
  // Unsaved words would be lost: ask in the page (no browser dialogs)
  function confirmLeave() {
    status('You have unsaved changes: Save them, or press "Undo changes" first.', true);
    form && form.querySelector('.pf-save').focus();
    return false;
  }

  // ---- Pictures: the middle square, 512 px, re-encoded (WebP, or PNG where the browser can't make WebP) ----
  async function square(file) {
    const bmp = await createImageBitmap(file);
    const side = Math.min(bmp.width, bmp.height), out = Math.min(512, side), c = el('canvas');
    c.width = c.height = out;
    c.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, out, out);
    let blob = await new Promise(r => c.toBlob(r, 'image/webp', .88));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/png'));
    return blob;
  }

  // ---- The form for the picked profile, with a live card beside it ----
  function drawForm() {
    const p = list.find(x => x.key === cur); const body = $('body');
    if (!p) { body.replaceChildren(el('p', 'al-empty', 'No profiles here.')); return }
    const v = { name: p.name, pronouns: p.pronouns || '', role: p.role || '', bio: p.bio || '', pic: p.pic || '', alt: p.alt || '', show: Boolean(p.show) };
    form = el('form', 'pf-form'); form.noValidate = true;
    const card = el('section', 'pf-card al-set'); card.setAttribute('aria-labelledby', 'pf-h');
    const h = el('h2', 'pf-h', 'Edit ' + p.name); h.id = 'pf-h';
    const where = el('p', 'pf-where'); where.append(el('b', '', 'Shows on: '), p.where || '');
    const ids = {}; let n = 0;
    const field = (label, ctrl, hint, max) => {
      const id = 'pf-f' + (++n); ctrl.id = id; ids[label] = id;
      const w = el('div', 'tza-field pf-field'); const l = el('label', '', label); l.htmlFor = id; w.append(l, ctrl);
      if (hint || max) { const s = el('small'); s.id = id + '-h'; ctrl.setAttribute('aria-describedby', s.id); w.append(s); const upd = () => { s.textContent = (hint || '') + (max ? (hint ? ' · ' : '') + ctrl.value.length + ' of ' + max : '') }; ctrl.addEventListener('input', upd); upd() }
      return w;
    };
    const input = (val, max, attrs = {}) => { const i = el(attrs.rows ? 'textarea' : 'input'); Object.assign(i, attrs); if (max) i.maxLength = max; i.value = val; return i };

    // Picture
    const picBox = el('div', 'pf-pic');
    const big = el('div', 'pf-pic-view');
    const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true; file.id = 'pf-file';
    const up = el('button', 'btn', v.pic ? 'Change picture' : 'Upload a picture'); up.type = 'button';
    const rm = el('button', 'btn ghost', 'Remove picture'); rm.type = 'button';
    const picNote = el('small', 'pf-note', 'Any photo or drawing. It is cut to the middle square (512 px), and camera or location data is removed before it leaves this computer. You can also drop a picture here. With no picture, the card keeps the picture or sign it has in the page, or shows the first letter of the name.');
    const drawPic = () => { big.replaceChildren(face(v, 120)); rm.hidden = !v.pic; up.textContent = v.pic ? 'Change picture' : 'Upload a picture' };
    const take = async f => {
      if (!f || !/^image\//.test(f.type)) return status('That is not a picture', true);
      up.disabled = true; status('Preparing the picture…');
      try {
        const blob = await square(f);
        status('Uploading…');
        const r = await api('/api/settings/crew/' + encodeURIComponent(p.key) + '/picture', { method: 'POST', body: blob, headers: { 'Content-Type': blob.type } });
        v.pic = r.url; changed(); drawPic(); status('Picture ready. Press Save to put it on the site.');
      } catch (e) { status('Picture not uploaded: ' + e.message, true) } finally { up.disabled = false }
    };
    up.onclick = () => file.click();
    file.onchange = () => file.files[0] && take(file.files[0]);
    rm.onclick = () => { v.pic = ''; changed(); drawPic(); status('Picture removed here. Press Save to put it on the site.') };
    picBox.addEventListener('dragover', e => { e.preventDefault(); picBox.classList.add('over') });
    picBox.addEventListener('dragleave', () => picBox.classList.remove('over'));
    picBox.addEventListener('drop', e => { e.preventDefault(); picBox.classList.remove('over'); take(e.dataTransfer.files[0]) });
    const picActs = el('div', 'pf-acts'); picActs.append(up, rm);
    const picSide = el('div', 'pf-pic-side'); picSide.append(picActs, picNote);
    picBox.append(big, picSide, file);

    const alt = input(v.alt, limits.alt, { placeholder: 'What the picture shows' });
    const name = input(v.name, limits.name, { required: true, autocomplete: 'off' });
    const pronouns = input(v.pronouns, limits.pronouns, { placeholder: 'e.g. she/her', autocomplete: 'off' });
    const role = input(v.role, limits.role, { autocomplete: 'off' });
    const bio = input(v.bio, limits.bio, { rows: 4 });
    const showBox = el('label', 'sd-check'); const show = el('input'); show.type = 'checkbox'; show.checked = v.show;
    const st = el('span'); st.append(el('b', '', 'Show on the site'), el('small', '', 'Off: the profile stays here and readers see the card as it is in the page.'));
    showBox.append(show, st);

    const row = el('div', 'sd-row');
    row.append(field('Name', name, '', limits.name), field('Pronouns (optional)', pronouns, 'Shown small after the name', limits.pronouns));
    const fields = el('div', 'pf-fields');
    fields.append(field('Picture description', alt, 'For screen readers. Leave empty when the picture only repeats the name', limits.alt), row,
      field('Tag line', role, 'The small line above the name', limits.role), field('About', bio, '', limits.bio), showBox);

    // Live card, as the studio page draws it
    const prev = el('div', 'pf-preview'); prev.setAttribute('aria-label', 'How the card looks'); prev.setAttribute('role', 'img');
    const paint = () => {
      const c = el('div', 'pf-member');
      const nm = el('h3', '', v.name || '…'); if (v.pronouns) nm.append(' ', el('small', '', v.pronouns));
      c.append(face(v, 56), el('span', 'tag', v.role), nm, el('p', '', v.bio));
      prev.replaceChildren(el('span', 'pf-prev-k', 'Preview'), c);
      prev.setAttribute('aria-label', 'Preview of the card: ' + [v.role, v.name, v.pronouns, v.bio].filter(Boolean).join(', '));
    };
    const changed = () => { dirty = true; form.classList.add('dirty'); unsaved.hidden = false; paint() };
    for (const [ctrl, k] of [[alt, 'alt'], [name, 'name'], [pronouns, 'pronouns'], [role, 'role'], [bio, 'bio']]) ctrl.addEventListener('input', () => { v[k] = ctrl.value; changed() });
    show.onchange = () => { v.show = show.checked; changed() };

    // Versions
    const vers = el('details', 'pf-vers'); const vs = el('summary', '', 'Earlier versions'); vers.append(vs);
    const vlist = el('div', 'pf-vlist'); vers.append(vlist);
    vers.addEventListener('toggle', async () => {
      if (!vers.open || vlist.dataset.done) return;
      vlist.textContent = 'Loading…';
      try {
        const { versions } = await api('/api/settings/crew/' + encodeURIComponent(p.key) + '/versions');
        vlist.dataset.done = '1';
        if (!versions.length) { vlist.textContent = 'No saves yet: the card is still the one in the page.'; return }
        const ul = el('ul', 'sd-rows');
        for (const at of versions.slice(0, 15)) {
          const li = el('li'); const t = el('time', '', when(at)); t.dateTime = at;
          const b = el('button', 'btn ghost small', 'Put back'); b.type = 'button';
          b.setAttribute('aria-label', 'Put back the version of ' + when(at));
          b.onclick = async () => {
            try {
              const r = await api('/api/settings/crew/' + encodeURIComponent(p.key) + '/version/' + encodeURIComponent(at));
              Object.assign(v, r.profile); name.value = v.name; pronouns.value = v.pronouns || ''; role.value = v.role || ''; bio.value = v.bio || ''; alt.value = v.alt || ''; show.checked = Boolean(v.show);
              for (const c of [name, pronouns, role, bio, alt]) c.dispatchEvent(new Event('input'));
              drawPic(); changed(); status('The version of ' + when(at) + ' is back in the form. Press Save to put it on the site.');
            } catch (e) { status('Could not load it: ' + e.message, true) }
          };
          li.append(t, b); ul.append(li);
        }
        vlist.replaceChildren(ul);
      } catch (e) { vlist.textContent = 'Could not load: ' + e.message }
    });

    const foot = el('div', 'sd-foot');
    const unsaved = el('span', 'sd-unsaved', 'Not saved yet'); unsaved.hidden = true;
    const undo = el('button', 'btn ghost', 'Undo changes'); undo.type = 'button';
    undo.onclick = () => { dirty = false; drawForm(); status('Changes undone') };
    const save = el('button', 'btn pf-save', 'Save'); save.type = 'submit';
    foot.append(unsaved, undo, save);
    form.onsubmit = async e => {
      e.preventDefault();
      if (!v.name.trim()) { status('A card needs a name', true); name.focus(); return }
      save.disabled = true; status('Saving…');
      try {
        const r = await api('/api/settings/crew/' + encodeURIComponent(p.key), { method: 'PUT', body: JSON.stringify(v) });
        Object.assign(p, r.profile); dirty = false; form.classList.remove('dirty'); unsaved.hidden = true;
        drawSwitch(); badge(); status(p.show ? 'Saved. On the site within a minute.' : 'Saved. Not on the site while "Show on the site" is off.');
      } catch (x) { status('Not saved: ' + x.message, true) } finally { save.disabled = false }
    };

    const top = el('div', 'pf-top'); const left = el('div', 'pf-left');
    left.append(picBox, fields);
    top.append(left, prev);
    card.append(h, where, top, vers, foot);
    form.append(card);
    body.replaceChildren(form);
    drawPic(); paint();
  }

  addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = '' } });

  fetch('/api/auth/me', { credentials: 'same-origin' }).then(async r => {
    if (!r.ok) { const j = await r.json().catch(() => ({})); return gate(j.ready === false ? 'GitHub sign-in is not set up yet.' : 'Sign in with GitHub to open your profiles.') }
    const me = await r.json();
    if (me.role !== 'owner') { $('signin').hidden = true; return gate('This menu is only for the site owner.') }
    const j = await api('/api/settings/crew');
    list = j.profiles || []; limits = j.limits || {};
    const want = remembered();
    cur = (list.find(p => p.key === want) || list[0] || {}).key;
    $('gate').hidden = true; $('app').hidden = false;
    drawSwitch(); drawForm(); badge();
  }).catch(e => gate('The profiles could not load: ' + e.message));
})();
