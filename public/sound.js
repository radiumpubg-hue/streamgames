// Звук для ЗГРАЯ. Усе синтезується прямо в браузері (Web Audio): ніяких аудіофайлів,
// тому немає проблем з авторським правом, і музику можна спокійно пускати на стрімі.
//
// Для ігор (далі):  Sound.play('correct')  Sound.play('tick')  Sound.music('game')  Sound.music(null)
const Sound = (() => {
  const KEY = 'zgraya_sound';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  const s = {
    // На телефоні гравця музика за замовчуванням вимкнена: глядач і так слухає стрім
    music: saved.music !== undefined ? saved.music : !/play\.html$/.test(location.pathname),
    sfx: saved.sfx !== undefined ? saved.sfx : true,
    musicVol: saved.musicVol !== undefined ? saved.musicVol : 0.4,
    sfxVol: saved.sfxVol !== undefined ? saved.sfxVol : 0.7
  };
  function save(k) { saved[k] = s[k]; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }

  let ctx = null, master, musicBus, sfxBus, noiseBuf;
  const musicLevel = () => (s.music ? s.musicVol * 0.5 : 0);
  const sfxLevel = () => (s.sfx ? s.sfxVol : 0);

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      master = ctx.createGain(); master.gain.value = 0.9;
      master.connect(comp); comp.connect(ctx.destination);
      musicBus = ctx.createGain(); musicBus.gain.value = musicLevel(); musicBus.connect(master);
      sfxBus = ctx.createGain(); sfxBus.gain.value = sfxLevel(); sfxBus.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // ---------- Базові «цеглинки» ----------
  const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function tone(bus, o) {
    const t = o.t, dur = o.dur || 0.15, vol = o.vol || 0.2, a = o.a || 0.005, rel = o.rel || 0.04;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.setValueAtTime(vol, t + Math.max(a, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.02);
    osc.connect(g); g.connect(bus);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  function noise(bus, o) {
    const t = o.t, dur = o.dur || 0.1;
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const flt = ctx.createBiquadFilter(); flt.type = o.type || 'highpass';
    flt.frequency.setValueAtTime(o.freq || 6000, t);
    if (o.f2) flt.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(bus);
    src.start(t); src.stop(t + dur + 0.02);
  }

  const kick = (bus, t, k) => { tone(bus, { type: 'sine', f: 140, f2: 42, t, dur: 0.17, vol: 0.55 * k, rel: 0.1 }); };
  const snare = (bus, t, k) => { noise(bus, { t, dur: 0.11, vol: 0.22 * k, type: 'bandpass', freq: 2200 }); tone(bus, { type: 'triangle', f: 190, f2: 110, t, dur: 0.08, vol: 0.12 * k }); };
  const hat = (bus, t, k) => { noise(bus, { t, dur: 0.035, vol: 0.12 * k, type: 'highpass', freq: 7500 }); };

  // ---------- Ефекти ----------
  const SFX = {
    click:   (t) => tone(sfxBus, { type: 'square', f: 520, f2: 780, t, dur: 0.06, vol: 0.16 }),
    hover:   (t) => tone(sfxBus, { type: 'sine', f: 950, t, dur: 0.03, vol: 0.05 }),
    back:    (t) => tone(sfxBus, { type: 'square', f: 560, f2: 330, t, dur: 0.09, vol: 0.15 }),
    join:    (t) => { tone(sfxBus, { type: 'triangle', f: 660, t, dur: 0.09, vol: 0.22 }); tone(sfxBus, { type: 'triangle', f: 880, t: t + 0.08, dur: 0.14, vol: 0.22 }); },
    leave:   (t) => { tone(sfxBus, { type: 'triangle', f: 760, t, dur: 0.09, vol: 0.18 }); tone(sfxBus, { type: 'triangle', f: 520, t: t + 0.08, dur: 0.14, vol: 0.18 }); },
    success: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(sfxBus, { type: 'triangle', f, t: t + i * 0.07, dur: 0.16, vol: 0.2 })),
    error:   (t) => { tone(sfxBus, { type: 'sawtooth', f: 220, f2: 120, t, dur: 0.18, vol: 0.14 }); tone(sfxBus, { type: 'sawtooth', f: 200, f2: 100, t: t + 0.2, dur: 0.22, vol: 0.14 }); },
    tick:    (t) => tone(sfxBus, { type: 'square', f: 1300, t, dur: 0.02, vol: 0.09 }),
    beep:    (t) => tone(sfxBus, { type: 'sine', f: 660, t, dur: 0.16, vol: 0.28 }),
    go:      (t) => tone(sfxBus, { type: 'sine', f: 990, t, dur: 0.45, vol: 0.3, rel: 0.2 }),
    correct: (t) => { tone(sfxBus, { type: 'triangle', f: 659, t, dur: 0.1, vol: 0.25 }); tone(sfxBus, { type: 'triangle', f: 988, t: t + 0.09, dur: 0.25, vol: 0.25 }); },
    wrong:   (t) => tone(sfxBus, { type: 'sawtooth', f: 180, f2: 90, t, dur: 0.35, vol: 0.17, rel: 0.15 }),
    vote:    (t) => { tone(sfxBus, { type: 'sine', f: 440, t, dur: 0.07, vol: 0.22 }); tone(sfxBus, { type: 'sine', f: 587, t: t + 0.06, dur: 0.1, vol: 0.22 }); },
    whoosh:  (t) => noise(sfxBus, { t, dur: 0.35, vol: 0.2, type: 'bandpass', freq: 300, f2: 3200 }),
    win:     (t) => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(sfxBus, { type: 'square', f, t: t + i * 0.11, dur: i === 6 ? 0.6 : 0.12, vol: 0.13, rel: 0.15 })); [523, 659, 784].forEach(f => tone(sfxBus, { type: 'triangle', f: f / 2, t: t + 0.66, dur: 0.6, vol: 0.14, rel: 0.3 })); }
  };

  let lastHover = 0;
  function play(name) {
    if (!s.sfx || !SFX[name]) return;
    if (name === 'hover') {                 // hover лише якщо звук уже «розбуджений», і не частіше за 50 мс
      const now = performance.now();
      if (!ctx || ctx.state !== 'running' || now - lastHover < 50) return;
      lastHover = now;
    }
    if (!ensure()) return;
    SFX[name](ctx.currentTime + 0.005);
  }

  // ---------- Музика ----------
  const TRACKS = {
    // Спокійна, для меню і лобі
    menu: {
      bpm: 96, drum: 0.55,
      kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.',
      bass: 'x.......x.....o.', arp: '0.1.2.1.0.1.2.1.', arpType: 'triangle',
      bassVol: 0.24, arpVol: 0.1, padVol: 0.07, leadVol: 0.12,
      chords: [{ bass: 45, tones: [57, 60, 64] }, { bass: 41, tones: [53, 57, 60] }, { bass: 48, tones: [55, 60, 64] }, { bass: 43, tones: [50, 55, 59] }],
      melody: { 0: 76, 4: 72, 7: 69, 8: 72, 12: 74, 14: 72, 16: 72, 20: 69, 23: 65, 24: 69, 28: 72, 30: 69, 32: 76, 36: 72, 39: 67, 40: 72, 44: 76, 46: 79, 48: 74, 52: 71, 55: 67, 56: 71, 60: 74, 62: 71 }
    },
    // Енергійна, для самих ігор
    game: {
      bpm: 124, drum: 0.7,
      kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.',
      bass: 'x.x.o.x.x.x.o.x.', arp: '0121012101210121', arpType: 'square',
      bassVol: 0.22, arpVol: 0.05, padVol: 0.05, leadVol: 0,
      chords: [{ bass: 45, tones: [57, 60, 64] }, { bass: 41, tones: [53, 57, 60] }, { bass: 43, tones: [50, 55, 59] }, { bass: 40, tones: [52, 56, 59] }],
      melody: {}
    }
  };

  let want = null, playing = null, timer = null, cur = null, step = 0, nextTime = 0, loopBus = null;

  function scheduleStep(i, t, dt) {
    const T = cur, k = i % 16, ch = T.chords[Math.floor(i / 16)];
    if (T.kick[k] === 'x') kick(loopBus, t, T.drum);
    if (T.snare[k] === 'x') snare(loopBus, t, T.drum);
    if (T.hat[k] === 'x') hat(loopBus, t, T.drum);
    const b = T.bass[k];
    if (b !== '.') tone(loopBus, { type: 'triangle', f: mf(ch.bass + (b === 'o' ? 12 : 0)), t, dur: dt * 1.8, vol: T.bassVol, a: 0.01, rel: 0.08 });
    const a = T.arp[k];
    if (a !== '.') tone(loopBus, { type: T.arpType, f: mf(ch.tones[+a] + 12), t, dur: dt * 1.5, vol: T.arpVol, rel: 0.06 });
    if (k === 0) ch.tones.forEach(n => tone(loopBus, { type: 'sine', f: mf(n), t, dur: dt * 15.5, vol: T.padVol, a: 0.4, rel: 0.8 }));
    const m = T.melody[i];
    if (m) tone(loopBus, { type: 'sine', f: mf(m), t, dur: dt * 2.2, vol: T.leadVol, a: 0.01, rel: 0.15 });
  }

  function pump() {
    if (!cur) return;
    const dt = 60 / cur.bpm / 4, total = 16 * cur.chords.length;
    while (nextTime < ctx.currentTime + 0.3) {
      scheduleStep(step, nextTime, dt);
      nextTime += dt;
      step = (step + 1) % total;
    }
  }

  function stopLoop() {
    if (timer) { clearInterval(timer); timer = null; }
    if (loopBus) {
      const old = loopBus, now = ctx.currentTime;
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(old.gain.value, now);
      old.gain.linearRampToValueAtTime(0, now + 0.4);
      setTimeout(() => { try { old.disconnect(); } catch (e) {} }, 700);
      loopBus = null;
    }
    cur = null; playing = null;
  }

  function startLoop(name) {
    stopLoop();
    if (!TRACKS[name]) return;
    cur = TRACKS[name]; playing = name; step = 0;
    nextTime = ctx.currentTime + 0.12;
    loopBus = ctx.createGain(); loopBus.connect(musicBus);
    loopBus.gain.setValueAtTime(0.0001, ctx.currentTime);
    loopBus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);   // плавний вхід
    timer = setInterval(pump, 40);
  }

  function music(name) {
    want = name;
    if (!ctx) return;                       // до першого кліку браузер звук не дозволяє: запустимо в unlock()
    if (!name) { stopLoop(); return; }
    if (!s.music || playing === name) return;
    startLoop(name);
  }

  // ---------- Налаштування ----------
  function setMusicOn(v) {
    s.music = v; save('music');
    if (ctx) {
      musicBus.gain.setTargetAtTime(musicLevel(), ctx.currentTime, 0.05);
      if (v && want && playing !== want) startLoop(want);
      if (!v) stopLoop();
    }
    refreshUI();
  }
  function setSfxOn(v) { s.sfx = v; save('sfx'); if (ctx) sfxBus.gain.setTargetAtTime(sfxLevel(), ctx.currentTime, 0.02); refreshUI(); }
  function setMusicVol(v) { s.musicVol = v; save('musicVol'); if (ctx) musicBus.gain.setTargetAtTime(musicLevel(), ctx.currentTime, 0.05); }
  function setSfxVol(v) { s.sfxVol = v; save('sfxVol'); if (ctx) sfxBus.gain.setTargetAtTime(sfxLevel(), ctx.currentTime, 0.02); }

  // Браузер вмикає звук лише після дії користувача (клік, дотик, клавіша)
  function unlock() {
    ensure();
    if (s.music && want && playing !== want) startLoop(want);
    ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(ev => document.removeEventListener(ev, unlock, true));
  }
  ['pointerdown', 'pointerup', 'keydown', 'touchend', 'click'].forEach(ev => document.addEventListener(ev, unlock, true));

  // Звуки всіх кнопок автоматично
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('button, .btn, a.back, .info');
    if (!el || el.disabled || el.classList.contains('disabled') || el.closest('[data-nosound]')) return;
    play(el.matches('a.back') ? 'back' : 'click');
  }, true);
  document.addEventListener('mouseover', (e) => {
    const el = e.target.closest && e.target.closest('.btn:not(.disabled), .game, .back, .lang button');
    if (!el || el.contains(e.relatedTarget) || el.closest('[data-nosound]')) return;
    play('hover');
  });

  // ---------- Панель керування звуком у верхній панелі ----------
  let ui = null;
  function refreshUI() {
    if (!ui) return;
    ui.btn.textContent = (s.music || s.sfx) ? '🔊' : '🔇';
    ui.musicChk.checked = s.music; ui.sfxChk.checked = s.sfx;
    ui.musicRange.value = Math.round(s.musicVol * 100); ui.sfxRange.value = Math.round(s.sfxVol * 100);
    ui.btn.title = t('soundTitle');
  }

  function row(labelKey, chk, range) {
    const r = document.createElement('div'); r.className = 'snd-row';
    const lb = document.createElement('label'); lb.appendChild(chk);
    const sp = document.createElement('span'); sp.dataset.i18n = labelKey; sp.textContent = t(labelKey); lb.appendChild(sp);
    r.appendChild(lb); r.appendChild(range);
    return r;
  }

  function buildUI() {
    const right = document.querySelector('.topbar .right');
    if (!right) return;
    const wrap = document.createElement('div'); wrap.className = 'snd'; wrap.dataset.nosound = '1';
    const btn = document.createElement('button'); btn.className = 'snd-btn';
    const panel = document.createElement('div'); panel.className = 'snd-panel';
    const h = document.createElement('h4'); h.dataset.i18n = 'soundTitle'; h.textContent = t('soundTitle'); panel.appendChild(h);

    const mk = () => { const c = document.createElement('input'); c.type = 'checkbox'; return c; };
    const rg = () => { const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 100; return r; };
    const musicChk = mk(), sfxChk = mk(), musicRange = rg(), sfxRange = rg();
    panel.appendChild(row('musicLabel', musicChk, musicRange));
    panel.appendChild(row('sfxLabel', sfxChk, sfxRange));
    wrap.appendChild(btn); wrap.appendChild(panel);
    right.insertBefore(wrap, right.querySelector('.lang'));

    ui = { btn, musicChk, sfxChk, musicRange, sfxRange };
    btn.addEventListener('click', (e) => { e.stopPropagation(); panel.classList.toggle('open'); });
    panel.addEventListener('click', (e) => e.stopPropagation());
    document.addEventListener('click', () => panel.classList.remove('open'));
    musicChk.addEventListener('change', () => setMusicOn(musicChk.checked));
    sfxChk.addEventListener('change', () => { setSfxOn(sfxChk.checked); play('click'); });
    musicRange.addEventListener('input', () => { setMusicVol(musicRange.value / 100); if (!s.music) setMusicOn(true); });
    sfxRange.addEventListener('input', () => setSfxVol(sfxRange.value / 100));
    sfxRange.addEventListener('change', () => { if (!s.sfx) setSfxOn(true); play('correct'); });
    refreshUI();
  }
  document.addEventListener('DOMContentLoaded', buildUI);

  return { play, music, names: () => Object.keys(SFX), tracks: () => Object.keys(TRACKS), ensure };
})();
