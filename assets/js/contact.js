/* /contact (Nero, 17 Dec 2026): pick who opens your letter (Nero, Mist, Rain, Ache, Claude); the greeting, the
   placeholder, the Send button and the thank-you change to that voice. Letters go to the reader-letters inbox
   (POST /api/letters, post "contact", box "to-<who>", read on /admin/site -> Reader letters), like the partners
   form. The email, when given, rides in the question line (no server change). ?to=mist preselects a recipient. */
(() => {
  const form = document.getElementById('ct-form'); if (!form) return;
  const $ = id => document.getElementById(id);
  const VOICES = {
    '':     { name: 'Artache', dear: 'Dear Artache,', ph: "Write what's on your mind.", send: 'Send to Artache', thanks: 'Sent. It is in the studio inbox now.' },
    nero:   { name: 'Nero', dear: 'Dear Nero,', ph: "Tell me anything: an idea, a question, what you'd like to read next.", send: 'Send to Nero', thanks: "Sent. It's on my desk now. Thank you for writing." },
    mist:   { name: 'Mist', dear: 'Dear Mist,', ph: 'Hi Mist! I wanted to tell you...', send: 'Send to Mist', thanks: "Sent! I'll read it properly, with a cup of tea... thank you!" },
    rain:   { name: 'Rain', dear: 'Dear Rain,', ph: 'The game, the banner or the system, and what you measured or noticed.', send: 'Send to Rain', thanks: "Received. I'll reply when I have an answer worth sending." },
    ache:   { name: 'Ache', dear: 'Dear Ache (the boss),', ph: 'Make it good. The boss is busy.', send: 'Send to the boss', thanks: "Got it. Filed under ‘important’, because I said so." },
    claude: { name: 'Claude', dear: 'Hello Claude,', ph: 'What would you like to ask or report?', send: 'Send to Claude', thanks: 'Sent. It is in the studio inbox, and a person reads it too.' },
  };
  // Italian mode: the dictionary (i18n.js) leaves form fields alone, so the placeholder asks for its Italian here
  const L = s => (window.TZI18N && TZI18N.t) ? TZI18N.t(s) : s;
  let who = '';
  const text = $('ct-text'), mail = $('ct-mail'), msg = $('ct-msg'), btn = $('ct-send'), count = $('ct-count');

  function set(k, scroll) {
    who = VOICES[k] ? k : '';
    const v = VOICES[who];
    $('ct-dear').textContent = v.dear; text.placeholder = L(v.ph); btn.textContent = v.send;
    form.dataset.to = who;
    document.querySelectorAll('.ct-card').forEach(c => c.classList.toggle('on', c.dataset.to === who));
    if (scroll) $('letter').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  document.querySelectorAll('.ct-card input[name=to]').forEach(r => {
    r.addEventListener('change', () => set(r.value, false));
    // A click (not keyboard arrows) on a card means "this one": go to the letter
    r.closest('.ct-card').addEventListener('click', e => { if (e.detail > 0) setTimeout(() => set(r.value, true), 0) });
  });
  const pre = new URLSearchParams(location.search).get('to');
  if (pre && VOICES[pre] && pre) { const r = document.querySelector('.ct-card input[value="' + pre + '"]'); if (r) { r.checked = true; set(pre, false) } }

  if (window.TZI18N && TZI18N.ready) TZI18N.ready.then(() => set(who, false));
  const left = () => { count.textContent = (600 - text.value.length) + ' characters left' };
  text.addEventListener('input', left); left();

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const body = text.value.trim(), email = mail.value.trim();
    const topic = form.querySelector('input[name=topic]:checked');
    if (!body) { msg.textContent = 'Write a line first.'; text.focus(); return }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "That email doesn't look right. Fix it, or leave it empty."; mail.focus(); return }
    const v = VOICES[who];
    const label = topic ? topic.nextElementSibling.textContent : '';
    const question = ('Contact · to ' + v.name + (label ? ' · ' + label : '') + (email ? ' · reply to ' + email : ' · no reply address')).slice(0, 200);
    btn.disabled = true; msg.textContent = 'Sending…';
    try {
      const r = await fetch('/api/letters', { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', 'x-tz': '1' },
        body: JSON.stringify({ post: 'contact', box: 'to-' + (who || 'studio'), choice: topic ? +topic.value : -1, label, question, text: body, website: form.querySelector('.ct-hp').value }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'send');
      text.value = ''; left(); if (topic) topic.checked = false;
      msg.textContent = v.thanks + (email ? '' : ' (No email left, so no reply can reach you, but it is read all the same.)');
      form.classList.add('sent');
    } catch (err) { msg.textContent = 'That didn’t go through. Try again in a minute.' }
    btn.disabled = false;
  });
})();
