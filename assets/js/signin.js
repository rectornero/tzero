/* Name + password sign-in on every admin gate (Nero, 17 Dec 2026). Finds the "Sign in with GitHub" button in a
   sign-in card, puts a plain name + password form above it and turns GitHub into the second choice. Browsers and
   password managers see a normal login form, so they can remember it. On success the page reloads, signed in. */
(() => {
  const css = `.tz-signin{display:flex;flex-direction:column;gap:10px;width:100%;max-width:320px;margin:4px auto 0;text-align:left}
.tz-signin label{display:flex;flex-direction:column;gap:4px;font:600 14px/1.3 system-ui,sans-serif;color:inherit}
.tz-signin input{font:16px/1.3 system-ui,sans-serif;padding:11px 12px;border:1.5px solid #b9c3d6;border-radius:10px;background:#fff;color:#13224b}
.tz-signin input:focus{outline:3px solid #f0b43c;outline-offset:1px;border-color:#13224b}
.tz-signin .tz-pass{display:flex;gap:6px}.tz-signin .tz-pass input{flex:1;min-width:0}
.tz-signin .tz-eye{font:14px system-ui,sans-serif;padding:0 12px;border:1.5px solid #b9c3d6;border-radius:10px;background:#fff;color:#13224b;cursor:pointer}
.tz-signin button[type=submit]{font:700 16px/1 system-ui,sans-serif;padding:13px;border:0;border-radius:999px;background:#13224b;color:#fff;cursor:pointer}
.tz-signin button[disabled]{opacity:.6;cursor:wait}
.tz-signin .tz-err{margin:0;min-height:1.3em;font:14px/1.3 system-ui,sans-serif;color:#b3261e}
a.tz-github{background:none!important;color:inherit!important;border:0!important;box-shadow:none!important;font-size:14px!important;font-weight:400!important;text-decoration:underline;padding:4px!important}`;

  function upgrade(a) {
    if (a.dataset.tzSignin) return;
    a.dataset.tzSignin = '1';
    const f = document.createElement('form');
    f.className = 'tz-signin';
    f.setAttribute('action', '#');
    f.innerHTML = `<label>Name<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
<label>Password<span class="tz-pass"><input name="password" type="password" autocomplete="current-password" required><button class="tz-eye" type="button" aria-pressed="false">Show</button></span></label>
<p class="tz-err" role="alert"></p><button type="submit">Sign in</button>`;
    const [name, pass] = f.querySelectorAll('input'), err = f.querySelector('.tz-err'), go = f.querySelector('[type=submit]'), eye = f.querySelector('.tz-eye');
    eye.onclick = () => { const show = pass.type === 'password'; pass.type = show ? 'text' : 'password'; eye.textContent = show ? 'Hide' : 'Show'; eye.setAttribute('aria-pressed', String(show)) };
    f.onsubmit = async e => {
      e.preventDefault();
      err.textContent = ''; go.disabled = true; go.textContent = 'Signing in…';
      try {
        const r = await fetch('/api/auth/password', { method: 'POST', credentials: 'same-origin', headers: { 'x-tz': '1', 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.value.trim(), password: pass.value }) });
        if (r.ok) { location.replace(location.pathname + location.hash); return }
        const j = await r.json().catch(() => ({}));
        err.textContent = j.error || 'Could not sign in';
      } catch (x) { err.textContent = 'No connection. Try again.' }
      go.disabled = false; go.textContent = 'Sign in';
    };
    a.parentNode.insertBefore(f, a);
    a.classList.add('tz-github');
    a.textContent = 'Or sign in with GitHub';
  }

  function run() {
    if (!document.getElementById('tz-signin-css')) { const s = document.createElement('style'); s.id = 'tz-signin-css'; s.textContent = css; document.head.append(s) }
    document.querySelectorAll('#gate a[href^="/api/auth/login"]').forEach(upgrade);
  }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', run) : run();
})();
