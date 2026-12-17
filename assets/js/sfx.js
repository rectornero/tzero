// LIC-049: all sounds synthesized here, no samples or audio files. A recorded or AI sound needs its own register entry.
/* Sound effects (Nero, 3 Dec 2026: "bring back the audio, in the form of sound effects").
   Short interface sounds only: no music, no voices, nothing plays on page load.
   - Every sound is synthesized here with Web Audio: no audio files, nothing downloaded, nothing licensed, no AI audio
     (Licensing LIC-049, own-made).
   - ON for everyone (Nero, 17 Dec 2026: the page settings menu is gone). Was off by default with a switch until then
     (localStorage tz-sfx, now cleared). The older tz-sound key is ignored.
   - Autoplay rules: the audio engine is only created after a real click, tap or key press. After a reload with sound on,
     it waits for the first one; hover ticks before that are skipped, never queued.
   - No open audio channel while quiet (Nero, 4 Dec 2026: his speakers buzz while a page holds the sound card open):
     with sound off nothing is ever created, and with sound on the engine is CLOSED 3 s after the last sound and
     opened again for the next one. So the device is only in use for a few seconds around each sound.
   - Reduced motion or Motion: Still = no hover ticks and no travel sequence (the click still answers, once).
   - Hover ticks only with a mouse (fine pointer), at most one every 90 ms, only when the arrow enters a new control.
   Palette: paper and brass, to match the journal and its travel passes. Every sound is under 0.8 s. */
(() => {
  if (window.TZSFX) return;
  const KEY = 'tz-sfx', root = document.documentElement;
  let on = true, ac = null, out = null, noiseBuf = null, lastHover = 0, hoverEl = null, quietUntil = 0, idle = null;
  // Sound effects are on for everyone (Nero, 17 Dec 2026: no settings menu, "leave sound effects on")
  try { localStorage.removeItem(KEY) } catch (e) {}
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || root.dataset.motion === '2';
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const live = () => ac && ac.state === 'running';
  // Phones (Nero, 17 Dec 2026: audio glitched): a bigger audio buffer, a little lead time before each sound, and the
  // channel kept open 20 s instead of 3, so it is not torn down and rebuilt (with a click) between taps
  const PHONE = matchMedia('(pointer: coarse)').matches, LEAD = PHONE ? .04 : .005, IDLE = PHONE ? 20000 : 3000;
  // after a first gesture on this page the browser lets audio start again without a new one
  const activated = () => !navigator.userActivation || navigator.userActivation.hasBeenActive;
  function shut() {
    clearTimeout(idle); idle = null;
    if (ac) { const a = ac; ac = out = noiseBuf = null; a.close().catch(() => {}) }
  }
  function rest(ms) { clearTimeout(idle); idle = setTimeout(shut, ms || IDLE) }

  // Only ever called from inside a user gesture (click, key, the toggle), so the browser lets the audio start.
  function wake() {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ac = PHONE ? new AC({ latencyHint: 'playback' }) : new AC();
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
      out = ac.createGain(); out.gain.value = .5; out.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
    rest(); // nothing played within 3 s of opening: close again
    return true;
  }

  // The two building blocks: a tone with a quick attack and an exponential tail, and a filtered noise burst.
  function tone(f, t, dur, { type = 'sine', vol = .1, to = null, att = .004, pan = 0, lp = null } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(); let n = o;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (lp) { const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    n.connect(g); route(g, pan); o.start(t); o.stop(t + dur + .03);
  }
  function noise(t, dur, { vol = .1, f = 2000, to = null, type = 'bandpass', Q = 1, att = .002, pan = 0 } = {}) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.Q.value = Q; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(fl); fl.connect(g); route(g, pan); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
  }
  function route(node, pan) {
    if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(out) } else node.connect(out);
  }

  // The sound book. k = name, t = start time.
  const BOOK = {
    // interface
    hover: t => tone(2400, t, .025, { vol: .012, att: .001 }),
    click: t => { noise(t, .035, { vol: .09, f: 2600, Q: 1.6 }); tone(1150, t, .05, { type: 'triangle', vol: .035, to: 900 }) },
    open: t => { noise(t, .06, { vol: .05, f: 3200, Q: 1.2 }); tone(660, t, .12, { type: 'triangle', vol: .04, to: 990 }) },
    close: t => { noise(t, .05, { vol: .045, f: 2400, Q: 1.2 }); tone(880, t, .1, { type: 'triangle', vol: .035, to: 620 }) },
    on: t => [523, 784].forEach((f, i) => tone(f, t + i * .07, .22, { vol: .06 })),
    off: t => [784, 523].forEach((f, i) => tone(f, t + i * .07, .2, { vol: .045 })),
    // travel: the gates close (left, right), the pass slides in, the stamp lands (times follow worlds.css)
    travel: t => {
      noise(t, .3, { vol: .05, f: 500, to: 2400, Q: .8, att: .08 });
      tone(110, t + .3, .14, { vol: .09, to: 80, pan: -.4 }); tone(104, t + .34, .14, { vol: .09, to: 76, pan: .4 });
      noise(t + .14, .4, { vol: .03, f: 5000, to: 2500, Q: .7, att: .1 });
      BOOK.stamp(t + .7);
    },
    stamp: t => { noise(t, .09, { vol: .2, f: 240, type: 'lowpass' }); tone(150, t, .12, { vol: .1, to: 70 }); noise(t + .01, .05, { vol: .05, f: 4200, Q: 2 }) },
    // Ache, the red star (its bed, its thread, its fight): small bells, nothing loud
    wake: t => [659, 880, 1175].forEach((f, i) => tone(f, t + i * .07, .35, { vol: .045 })),
    sleep: t => [1175, 880, 659].forEach((f, i) => tone(f, t + i * .09, .4, { vol: .04 })),
    catch: t => { tone(700, t, .1, { type: 'triangle', vol: .06, to: 1200 }); tone(1400, t + .08, .18, { vol: .03 }) },
    menu: t => BOOK.click(t),
    stake: t => BOOK.stamp(t),
    hit: t => tone(990, t, .07, { type: 'triangle', vol: .05, to: 620 }),
    hurt: t => { noise(t, .16, { vol: .1, f: 500, to: 160, type: 'lowpass' }); tone(240, t, .16, { type: 'triangle', vol: .05, to: 120 }) },
    drop: t => [880, 1320].forEach((f, i) => tone(f, t + i * .06, .14, { vol: .04 })),
    win: t => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .1, .4, { type: 'triangle', vol: .05 })),
    ko: t => [523, 440, 349].forEach((f, i) => tone(f, t + i * .14, .35, { type: 'triangle', vol: .045 }))
  };

  function play(k, { force = false } = {}) {
    if ((!on && !force) || !BOOK[k] || document.hidden) return;
    if (!ac) { if (!activated()) return; wake() } // never before the reader's first gesture
    if (!ac) return;
    const go = () => { if (!ac || !live()) return; try { BOOK[k](ac.currentTime + LEAD) } catch (e) {} rest() };
    if (live()) go(); else { const t0 = performance.now(); ac.resume().then(() => { if (performance.now() - t0 < 200) go() }).catch(() => {}) }
  }

  // The switch, in page settings next to Ache and Motion
  let btn = null;
  function label() {
    if (!btn) return;
    btn.textContent = on ? 'Sound: On' : 'Sound: Off';
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.title = on ? 'Mute the interface sounds' : 'Short interface sounds: clicks, menus, travel. No music';
  }
  function set(v) {
    on = !!v; try { localStorage.setItem(KEY, on ? '1' : '0') } catch (e) {}
    label();
    if (on) { wake(); quietUntil = performance.now() + 60; setTimeout(() => play('on'), 30) }
    else { if (live()) { BOOK.off(ac.currentTime + .005); setTimeout(() => { if (!on) shut() }, 400) } else shut() }
  }
  function mount() {
    const pop = document.querySelector('.tweaks-pop'); if (!pop || document.getElementById('sfx-toggle')) return;
    btn = document.createElement('button'); btn.className = 'skin'; btn.id = 'sfx-toggle'; btn.type = 'button';
    btn.addEventListener('click', e => { e.stopPropagation(); set(!on) });
    const sm = pop.querySelector(':scope>small'); sm ? pop.insertBefore(btn, sm) : pop.appendChild(btn);
    label();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  // Clicks: one sound per gesture. Specific sounds (travel, Ache) claim the gesture; the generic click fills in otherwise.
  const CTRL = 'a[href],button,summary,[role=button],[role=tab],[role=menuitem],label,select,input[type=checkbox],input[type=radio],input[type=submit],input[type=button]';
  let claimed = 0;
  addEventListener('pointerdown', () => { if (on) wake() }, true);
  addEventListener('keydown', e => { if (on && (e.key === 'Enter' || e.key === ' ')) wake() }, true);
  // Decided a tick after the click, so every handler (even ones that stop the click from bubbling) has had its say
  addEventListener('click', e => {
    if (!on || e.button !== 0) return;
    wake();
    const c = e.target.closest && e.target.closest(CTRL), at = performance.now();
    if (!c || c.id === 'sfx-toggle' || c.disabled) return;
    const sum = c.tagName === 'SUMMARY' && c.parentElement, wasOpen = sum && sum.open;
    setTimeout(() => {
      if (claimed >= at - 5 || at < quietUntil) return;
      if (sum) { play(wasOpen ? 'close' : 'open'); return }
      if (c.hasAttribute('aria-expanded')) { play(c.getAttribute('aria-expanded') === 'true' ? 'open' : 'close'); return }
      play('click');
    }, 0);
  }, true);
  // Hover: a whisper of a tick when the mouse arrow enters a new control
  document.addEventListener('pointerover', e => {
    if (!on || !activated() || e.pointerType !== 'mouse' || !finePointer.matches || calm()) return;
    const c = e.target.closest && e.target.closest(CTRL); if (!c || c === hoverEl) return;
    hoverEl = c; const n = performance.now(); if (n - lastHover < 90) return; lastHover = n; play('hover');
  });
  document.addEventListener('pointerout', e => { if (hoverEl && !hoverEl.contains(e.relatedTarget)) hoverEl = null });
  addEventListener('pagehide', shut);
  document.addEventListener('visibilitychange', () => { if (document.hidden) shut() });

  // For the rest of the site: TZSFX.fx(name) from scene.js (Ache), TZSFX.travel() from worlds.js
  window.TZSFX = {
    fx(k) { if (!BOOK[k] || k === 'hover') return; claimed = performance.now(); play(k) },
    travel() { claimed = performance.now(); if (!on) return; wake(); if (calm()) play('click'); else play('travel') },
    get on() { return on }, set
  };
})();
