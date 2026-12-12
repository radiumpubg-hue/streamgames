// Рушій режимів: Сортування, Придумай історію, Меми-підписи, Вгадай малюнок, Вечір ігор.
// (Вікторини «Хто швидше» і CS лишаються у quiz.js.) Уся логіка на сервері, клієнти лише показують стан.
// Кожен гравець отримує свій «погляд» на стан (view), бо дещо секретне: слово художника, попереднє речення тощо.
const data = require('./data/other_modes');
const WORDS = require('./data/words');
const { pickFresh } = require('./fresh');

const MIN = { sort: 1, story: 2, meme: 3, draw: 2, night: 1 };      // мінімум гравців
const NIGHT_OK = ['quick', 'cs', 'odd', 'blank', 'film', 'sort', 'story', 'meme', 'draw'];  // що можна поставити у «Вечір ігор»
const NIGHT_N = { quick: 6, cs: 6, odd: 6, blank: 6, film: 5, sort: 4, story: 3, meme: 3, draw: 3 }; // раундів на гру у вечорі
const PLACE = [10, 7, 5, 3, 2, 1];                                  // очки за місце у «Вечорі ігор»
const INTRO = { sort: 14000, story: 16000, meme: 16000, draw: 16000 };   // скільки показуємо правила перед грою
const COUNTDOWN = 12000, REVEAL = 6500;

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (n, lo, hi, d) => { n = parseInt(n); return isNaN(n) ? d : Math.min(Math.max(n, lo), hi); };
const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[’'`ʼ]/g, '').replace(/[^\p{L}\p{N}]+/gu, '');
const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const BOT_SENT = ['і тут усе пішло не за планом.', 'але ніхто не очікував, що це були дві качки в плащах.', 'тому ми просто зробили вигляд, що так і задумано.', 'і саме в цей момент згасло світло.', 'а потім усі дружно розсміялися.', 'це було найдивніше, що я бачив за тиждень.'];
const BOT_CAP = ['Коли сказав «я на хвилинку»', 'Мій мозок о 3-й ночі', 'Понеділок знову прийшов', 'Я і мої плани на вихідні', 'Коли побачив ціну', 'Клатч 1 на 5 (ні)'];

module.exports = function createParty(io, quiz, devGames) {
  const DEV = devGames || [];                                                   // ігри «в розробці» не беруть участі у «Вечорі ігор»
  const ENG = {};
  const ids = (room) => room.players.map(p => p.id);
  const has = (room, id) => room.players.some(p => p.id === id);
  const bots = (room) => room.players.filter(p => p.bot);
  const add = (run, id, n) => { run.scores[id] = (run.scores[id] || 0) + n; };
  const botLater = (run, fn, ms) => run.botTimers.push(setTimeout(fn, Math.max(0, ms)));
  const pub = (room, p, score) => ({ id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, score });
  const byScore = (a, b) => b.score - a.score || a.name.localeCompare(b.name);

  function boardOf(room) {
    const run = room.run;
    const src = run.kind === 'night' ? room.night.totals : run.scores;
    return room.players.map(p => pub(room, p, src[p.id] || 0)).sort(byScore);
  }

  // ---------- Стан для клієнтів ----------
  function view(room, pid) {
    const run = room.run, ex = run.expect ? run.expect() : [];
    const st = {
      kind: run.kind, game: room.game, phase: run.phase, idx: run.idx, total: run.total, seconds: run.seconds,
      dur: run.dur, endsAt: run.endsAt, now: Date.now(), paused: !!run.paused, hostAway: !!room.hostAway, left: run.paused ? run.left : 0,
      board: boardOf(room), answered: ex.filter(id => run.got[id]).length, of: ex.length
    };
    if (room.nightInfo) st.night = room.nightInfo();
    if (run.kind === 'night') { st.gains = room.night.gains; st.next = room.night.games[room.night.idx + 1] || null; }
    else if (room.night && run.phase === 'final') st.gains = room.night.gains;   // очки вечора за місце у щойно зіграній грі
    else if (ENG[run.kind]) ENG[run.kind].view(room, pid, st);
    return st;
  }
  function push(code, room) {
    io.to(room.host).emit('game:state', view(room, null));
    room.players.forEach(p => { if (p.sid) io.to(p.sid).emit('game:state', view(room, p.id)); });
  }
  function progress(code, room, extra) {
    const run = room.run, ex = run.expect ? run.expect() : [];
    io.to(code).emit('game:progress', Object.assign({ answered: ex.filter(id => run.got[id]).length, of: ex.length }, extra || {}));
  }

  // ---------- Фази, таймери, пауза ----------
  function setPhase(code, room, phase, ms, onEnd, ex) {
    const run = room.run;
    clearTimeout(run.timer);
    run.botTimers.forEach(clearTimeout); run.botTimers = [];
    Object.assign(run, { phase, onEnd, dur: ms || 0, endsAt: ms ? Date.now() + ms : 0, got: {}, expect: null, early: false, rebots: null, shift: null }, ex || {});
    push(code, room);
    if (ms) run.timer = setTimeout(onEnd, ms);
    if (run.rebots && ms) run.rebots(ms);
  }
  function checkEarly(code, room) {
    const run = room.run;
    if (!run || run.paused || !run.early || !run.expect) return;
    const ex = run.expect();
    if (ex.length && ex.every(id => run.got[id])) { clearTimeout(run.timer); run.timer = setTimeout(run.onEnd, 700); }
  }
  function pause(code, room) {
    const run = room.run;
    if (!run || run.paused || !run.endsAt || run.phase === 'final') return;
    clearTimeout(run.timer); run.botTimers.forEach(clearTimeout); run.botTimers = [];
    run.paused = true; run.pausedAt = Date.now(); run.left = Math.max(0, run.endsAt - run.pausedAt);
    push(code, room);
  }
  function resume(code, room) {
    const run = room.run;
    if (!run || !run.paused) return;
    const shift = Date.now() - run.pausedAt;
    run.paused = false; run.endsAt = Date.now() + run.left;
    if (run.shift) run.shift(shift);
    push(code, room);
    run.timer = setTimeout(run.onEnd, run.left);
    if (run.rebots) run.rebots(run.left);
    checkEarly(code, room);
  }
  function skip(code, room) {
    const run = room.run;
    if (!run || run.paused || !run.onEnd) return;
    if (run.phase === 'final' || !run.endsAt) return;
    clearTimeout(run.timer);
    run.onEnd();
  }
  function finish(code, room) {
    setPhase(code, room, 'final', 0, null);
    if (room.onFinish) room.onFinish(code, room);
  }
  function stop(code, room, silent) {
    if (room.night) clearTimeout(room.night.timer);
    room.night = null; room.nightInfo = null; room.onFinish = null;
    if (room.run) { clearTimeout(room.run.timer); (room.run.botTimers || []).forEach(clearTimeout); room.run = null; }
    if (!silent) io.to(code).emit('game:stopped');
  }

  const makeRun = (kind) => ({ kind, phase: 'countdown', idx: -1, total: 0, seconds: 0, scores: {}, botTimers: [], paused: false, timer: null, got: {}, names: {} });
  function startGame(code, room, kind, s) {
    room.run = makeRun(kind);
    room.players.forEach(p => { room.run.names[p.id] = p.name; });
    const err = ENG[kind].init(room, s || {});
    if (err) { room.run = null; return { error: err }; }
    setPhase(code, room, 'countdown', INTRO[kind] || COUNTDOWN, () => ENG[kind].next(code, room));
    return { ok: true };
  }

  // ======================= СОРТУВАННЯ =======================
  ENG.sort = {
    init(room, s) {
      const run = room.run;
      run.total = Math.min(clamp(s.count, 3, 15, 6), data.sort.length);
      run.seconds = clamp(s.seconds, 10, 90, 30);
      run.sets = pickFresh(room, 'sort', data.sort, run.total, x => x.c.uk);   // без повторів, поки не закінчаться всі набори
    },
    next(code, room) {
      const run = room.run;
      run.idx++;
      if (run.idx >= run.total) return finish(code, room);
      const perm = shuffle([0, 1, 2, 3, 4]);                 // perm[показана_позиція] = справжній_номер
      const cur = run.cur = { set: run.sets[run.idx], perm, subs: {} };
      setPhase(code, room, 'round', run.seconds * 1000, () => ENG.sort.end(code, room), {
        expect: () => ids(room), early: true,
        shift: (ms) => Object.values(cur.subs).forEach(x => { if (x.done) x.at += ms; }),
        rebots: (left) => bots(room).forEach(p => {
          if (cur.subs[p.id] && cur.subs[p.id].done) return;
          const order = [0, 1, 2, 3, 4].map(j => perm.indexOf(j));
          const swaps = Math.floor(Math.random() * 3);
          for (let k = 0; k < swaps; k++) { const a = Math.floor(Math.random() * 4); [order[a], order[a + 1]] = [order[a + 1], order[a]]; }
          botLater(run, () => ENG.sort.input(code, room, p.id, { order, done: true }), 800 + Math.random() * Math.max(0, left - 1600));
        })
      });
    },
    input(code, room, pid, d) {
      const run = room.run, o = d.order;
      if (run.phase !== 'round' || !has(room, pid)) return;
      if (!Array.isArray(o) || o.length !== 5 || new Set(o).size !== 5 || o.some(x => !Number.isInteger(x) || x < 0 || x > 4)) return;
      const prev = run.cur.subs[pid];
      if (prev && prev.done) return;
      run.cur.subs[pid] = { order: o, done: !!d.done, at: d.done ? Date.now() : 0 };
      if (d.done) { run.got[pid] = true; progress(code, room); checkEarly(code, room); }
    },
    end(code, room) {
      const run = room.run, cur = run.cur, total = run.seconds * 1000, results = [];
      room.players.forEach(p => {
        const s = cur.subs[p.id];
        let k = 0, gain = 0;
        if (s) {
          k = s.order.reduce((a, disp, j) => a + (cur.perm[disp] === j ? 1 : 0), 0);
          const remain = s.done ? Math.max(0, run.endsAt - s.at) / total : 0;   // бонус за швидкість лише з «Готово»
          gain = k * 100 + Math.round(200 * remain * k / 5);
        }
        add(run, p.id, gain);
        results.push({ id: p.id, k, gain });
      });
      const correct = [0, 1, 2, 3, 4].map(j => cur.perm.indexOf(j));            // показані номери у правильному порядку
      setPhase(code, room, 'reveal', REVEAL, () => ENG.sort.next(code, room), { reveal: { correct, results } });
    },
    view(room, pid, st) {
      const run = room.run, cur = run.cur;
      if (cur && (run.phase === 'round' || run.phase === 'reveal')) { st.crit = cur.set.c; st.items = cur.perm.map(i => cur.set.items[i]); }
      if (run.phase === 'reveal') st.reveal = run.reveal;
    }
  };

  // ======================= ПРИДУМАЙ ІСТОРІЮ =======================
  const storyFull = (run, s) => ({ opening: s.opening, starter: run.names[s.starter] || '…', parts: s.parts.map(p => ({ name: p.name, text: p.text })) });
  ENG.story = {
    init(room, s) {
      const run = room.run, list = ids(room), N = list.length;
      run.ids = list; run.N = N;
      run.total = Math.min(clamp(s.count, 2, 6, 4), N);                          // кількість кіл дописування
      run.seconds = clamp(s.seconds, 20, 120, 45);
      const op = pickFresh(room, 'story', data.story, Math.max(1, Math.min(N, data.story.length)), x => x.text.uk);
      run.stories = list.map((id, i) => ({ starter: id, opening: op[i % op.length].text, parts: [] }));
    },
    holder(run, s) { return run.ids[(s + run.idx) % run.N]; },
    next(code, room) {
      const run = room.run;
      run.idx++;
      if (run.idx >= run.total) { run.readIdx = -1; return ENG.story.read(code, room); }
      run.subs = {};
      setPhase(code, room, 'write', run.seconds * 1000, () => ENG.story.endWrite(code, room), {
        expect: () => run.ids.filter(id => has(room, id)), early: true,
        rebots: (left) => bots(room).forEach(p => {
          if (!run.ids.includes(p.id) || run.subs[p.id]) return;
          botLater(run, () => ENG.story.input(code, room, p.id, { text: BOT_SENT[Math.floor(Math.random() * BOT_SENT.length)] }), 1500 + Math.random() * Math.max(0, left - 2500));
        })
      });
    },
    input(code, room, pid, d) {
      const run = room.run;
      if (run.phase === 'write') {
        const t = clean(d.text, 200);
        if (!t || !run.ids.includes(pid) || run.subs[pid]) return;
        run.subs[pid] = t; run.got[pid] = true;
        progress(code, room); checkEarly(code, room);
      } else if (run.phase === 'vote') {
        const i = d.vote;
        if (!Number.isInteger(i) || i < 0 || i >= run.N || run.ids[i] === pid || run.votes[pid] !== undefined || !has(room, pid)) return;
        run.votes[pid] = i; run.got[pid] = true;
        progress(code, room); checkEarly(code, room);
      }
    },
    endWrite(code, room) {
      const run = room.run;
      run.stories.forEach((s, i) => {
        const h = ENG.story.holder(run, i);
        s.parts.push({ id: h, name: run.names[h] || '…', text: run.subs[h] || '…' });
      });
      ENG.story.next(code, room);
    },
    read(code, room) {                                                           // по черзі зачитуємо всі історії
      const run = room.run;
      run.readIdx++;
      if (run.readIdx >= run.N) return ENG.story.vote(code, room);
      const s = run.stories[run.readIdx];
      setPhase(code, room, 'read', 6000 + 3500 * (s.parts.length + 1), () => ENG.story.read(code, room));
    },
    vote(code, room) {
      const run = room.run;
      run.votes = {};
      setPhase(code, room, 'vote', 30000, () => ENG.story.endVote(code, room), {
        expect: () => ids(room), early: true,
        rebots: (left) => bots(room).forEach(p => botLater(run, () => ENG.story.input(code, room, p.id, { vote: Math.floor(Math.random() * run.N) }), 2000 + Math.random() * Math.max(0, left - 3000)))
      });
    },
    endVote(code, room) {
      const run = room.run, counts = run.stories.map(() => 0), gains = {};
      Object.values(run.votes).forEach(i => { counts[i]++; });
      run.stories.forEach((s, i) => {
        const authors = new Set([s.starter, ...s.parts.map(p => p.id)]);
        authors.forEach(id => { const g = counts[i] * 200; if (g) { add(run, id, g); gains[id] = (gains[id] || 0) + g; } });
      });
      const winner = counts.indexOf(Math.max(...counts));
      setPhase(code, room, 'reveal', 10000, () => finish(code, room), { reveal: { counts, winner, gains, story: storyFull(run, run.stories[winner]) } });
    },
    view(room, pid, st) {
      const run = room.run, N = run.N;
      st.round = { r: run.idx + 1, R: run.total };
      if (run.phase === 'write' && pid && run.ids.includes(pid)) {
        const s = (run.ids.indexOf(pid) - run.idx + N * 10) % N, st0 = run.stories[s];
        st.mine = true;
        st.prompt = run.idx === 0 ? st0.opening : st0.parts[run.idx - 1].text;
      }
      if (run.phase === 'read') { st.story = storyFull(run, run.stories[run.readIdx]); st.readIdx = run.readIdx; st.nStories = N; }
      if (run.phase === 'vote') {
        st.list = run.stories.map((s, i) => ({ i, text: s.opening, by: run.names[s.starter] || '…' }));
        st.own = pid ? run.ids.indexOf(pid) : -1;
      }
      if (run.phase === 'reveal') st.reveal = run.reveal;
    }
  };

  // ======================= МЕМИ-ПІДПИСИ =======================
  ENG.meme = {
    init(room, s) {
      const run = room.run;
      run.total = Math.min(clamp(s.count, 2, 10, 5), data.meme.length);
      run.seconds = clamp(s.seconds, 20, 90, 45);
      run.memes = pickFresh(room, 'meme', data.meme, run.total, x => x.n);
    },
    next(code, room) {
      const run = room.run;
      run.idx++;
      if (run.idx >= run.total) return finish(code, room);
      run.caps = {};
      setPhase(code, room, 'caption', run.seconds * 1000, () => ENG.meme.endCaption(code, room), {
        expect: () => ids(room), early: true,
        rebots: (left) => bots(room).forEach(p => botLater(run, () => ENG.meme.input(code, room, p.id, { text: BOT_CAP[Math.floor(Math.random() * BOT_CAP.length)] }), 1500 + Math.random() * Math.max(0, left - 2500)))
      });
    },
    input(code, room, pid, d) {
      const run = room.run;
      if (run.phase === 'caption') {
        const t = clean(d.text, 120);
        if (!t || !has(room, pid) || run.caps[pid]) return;
        run.caps[pid] = t; run.got[pid] = true;
        progress(code, room); checkEarly(code, room);
      } else if (run.phase === 'vote') {
        const i = d.vote;
        if (!Number.isInteger(i) || !run.list[i] || run.list[i].id === pid || run.votes[pid] !== undefined || !has(room, pid)) return;
        run.votes[pid] = i; run.got[pid] = true;
        progress(code, room); checkEarly(code, room);
      }
    },
    endCaption(code, room) {
      const run = room.run;
      run.list = shuffle(Object.entries(run.caps).filter(([id]) => has(room, id)).map(([id, text]) => ({ id, text })));
      run.votes = {};
      if (run.list.length < 2) return ENG.meme.endVote(code, room);
      setPhase(code, room, 'vote', 25000, () => ENG.meme.endVote(code, room), {
        expect: () => ids(room), early: true,
        rebots: (left) => bots(room).forEach(p => botLater(run, () => ENG.meme.input(code, room, p.id, { vote: Math.floor(Math.random() * run.list.length) }), 1500 + Math.random() * Math.max(0, left - 2500)))
      });
    },
    endVote(code, room) {
      const run = room.run, counts = run.list.map(() => 0);
      Object.values(run.votes).forEach(i => { counts[i]++; });
      const items = run.list.map((c, i) => { add(run, c.id, counts[i] * 300); return { text: c.text, name: run.names[c.id] || '…', votes: counts[i], gain: counts[i] * 300 }; });
      const top = Math.max(0, ...counts);
      setPhase(code, room, 'reveal', 9000, () => ENG.meme.next(code, room), { reveal: { items, top } });
    },
    view(room, pid, st) {
      const run = room.run, m = run.memes[run.idx];
      if (m) st.meme = { n: m.n, name: m.name, img: m.img };
      if (run.phase === 'vote') { st.caps = run.list.map((c, i) => ({ i, text: c.text })); st.own = pid ? run.list.findIndex(c => c.id === pid) : -1; }
      if (run.phase === 'reveal') st.reveal = run.reveal;
    }
  };

  // ======================= ВГАДАЙ МАЛЮНОК =======================
  const mask = (w) => w.split('').map(c => (/[\p{L}\p{N}]/u.test(c) ? '_' : c)).join(' ');
  ENG.draw = {
    init(room, s) {
      const run = room.run, real = room.players.filter(p => !p.bot).map(p => p.id);
      if (real.length < 1) return 'min_players';
      run.artists = shuffle(real);
      run.total = clamp(s.count, 2, 12, Math.min(real.length, 6));
      run.endOn = s.end === 'first' ? 'first' : 'all';                           // коли завершувати раунд: коли вгадали всі або щойно вгадав перший
      run.seconds = clamp(s.seconds, 30, 120, 60);
      run.words = pickFresh(room, 'draw', WORDS, Math.max(run.total, 1), w => w.uk);
      run.ops = [];
    },
    next(code, room) {
      const run = room.run;
      run.idx++;
      if (run.idx >= run.total) return finish(code, room);
      const artist = run.artists[run.idx % run.artists.length];
      if (!has(room, artist)) return ENG.draw.next(code, room);                  // художник вийшов: пропускаємо раунд
      const cur = run.cur = { artist, word: run.words[run.idx % run.words.length], guessed: {} };
      run.ops = [];
      setPhase(code, room, 'draw', run.seconds * 1000, () => ENG.draw.end(code, room), {
        expect: () => room.players.filter(p => p.id !== artist && !(cur.silent && cur.silent[p.id])).map(p => p.id), early: true,
        rebots: (left) => bots(room).forEach(p => {
          cur.silent = cur.silent || {}; delete cur.silent[p.id];
          if (cur.guessed[p.id]) return;
          if (Math.random() > 0.65) { cur.silent[p.id] = true; return; }          // цей бот у цьому раунді мовчить, на нього не чекаємо
          botLater(run, () => ENG.draw.input(code, room, p.id, { text: cur.word.uk }), 6000 + Math.random() * Math.max(0, left * 0.8 - 6000));
        })
      });
    },
    input(code, room, pid, d) {                                                  // здогадка
      const run = room.run, cur = run.cur;
      if (run.phase !== 'draw' || pid === cur.artist || cur.guessed[pid] !== undefined || !has(room, pid)) return;
      const g = norm(d.text);
      if (!g) return;
      const last = cur.last || (cur.last = {}), nowMs = Date.now();               // не частіше ніж раз на 0,4 с від одного гравця
      if (nowMs - (last[pid] || 0) < 400) return;
      last[pid] = nowMs;
      const who = (room.players.find(p => p.id === pid) || {}).name || run.names[pid] || '…';
      if (g !== norm(cur.word.uk) && g !== norm(cur.word.en)) {                   // неправильна здогадка бачить уся кімната
        io.to(code).emit('draw:chat', { name: who, text: clean(d.text, 30), ok: false });
        return;
      }
      const gain = 300 + Math.round(700 * Math.max(0, run.endsAt - nowMs) / run.dur);
      cur.guessed[pid] = gain; run.got[pid] = true;
      add(run, pid, gain); add(run, cur.artist, 150);
      io.to(code).emit('draw:chat', { name: who, ok: true });                     // слово у стрічку не потрапляє
      progress(code, room, { guessed: Object.keys(cur.guessed) });
      if (run.endOn === 'first') { clearTimeout(run.timer); run.timer = setTimeout(run.onEnd, 1200); }   // коротка пауза, щоб устигли й ті, хто вгадує одночасно
      else checkEarly(code, room);
    },
    op(code, room, pid, op, socket) {                                            // штрихи малюнка
      const run = room.run;
      if (!run || run.paused || run.kind !== 'draw' || run.phase !== 'draw' || run.cur.artist !== pid || !op) return;
      let o;
      if (op.clear) o = { clear: 1 };
      else if (Array.isArray(op.p) && op.p.length && op.p.length <= 200 && /^#[0-9a-f]{6}$/i.test(op.c)) {
        const p = op.p.map(q => [Math.min(1, Math.max(0, +q[0] || 0)), Math.min(1, Math.max(0, +q[1] || 0))]);
        o = { c: op.c, w: clamp(op.w, 1, 30, 5), p };
      } else return;
      if (run.ops.length > 6000) return;
      run.ops.push(o);
      socket.to(code).emit('draw:ops', { ops: [o] });
    },
    end(code, room) {
      const run = room.run, cur = run.cur;
      const n = Object.keys(cur.guessed).length, ex = run.expect ? run.expect() : [];
      const quick = n > 0 && (run.endOn === 'first' || (ex.length > 0 && ex.every(id => cur.guessed[id])));
      setPhase(code, room, 'reveal', quick ? 2800 : 6000, () => ENG.draw.next(code, room), {   // вгадали → одразу наступний малюнок
        reveal: { word: cur.word, artistGain: 150 * n, guessed: Object.entries(cur.guessed).map(([id, gain]) => ({ id, name: run.names[id] || '…', gain })) }
      });
    },
    view(room, pid, st) {
      const run = room.run, cur = run.cur;
      if (!cur) return;
      st.artist = { id: cur.artist, name: run.names[cur.artist] || '…' };
      st.guessedIds = Object.keys(cur.guessed);
      if (run.phase === 'draw' || run.phase === 'reveal') st.ops = run.ops;
      if (run.phase === 'draw') {
        if (pid === cur.artist) st.word = cur.word;
        else st.hint = { uk: mask(cur.word.uk), en: mask(cur.word.en) };
      }
      if (run.phase === 'reveal') { st.word = cur.word; st.reveal = run.reveal; }
    }
  };

  // ======================= ВЕЧІР ІГОР =======================
  function startChild(code, room, g) {
    const n = NIGHT_N[g];
    if (MIN[g] && room.players.length < MIN[g]) return { error: 'min_players' };
    if (['quick', 'cs', 'odd', 'blank', 'film'].includes(g)) return quiz.start(code, room, { count: n, seconds: 15, difficulty: 'all', bank: g });
    return startGame(code, room, g, { count: n });
  }
  function nightNext(code, room) {
    const n = room.night;
    if (!n) return;
    n.idx++;
    if (n.idx >= n.games.length) return nightFinal(code, room);
    room.run = null;
    n.gains = {};
    const res = startChild(code, room, n.games[n.idx]);
    if (res.error) return nightNext(code, room);
  }
  function nightChildDone(code, room) {                                          // дитяча гра дійшла до фіналу
    const n = room.night, sc = room.run.scores;
    const order = room.players.map(p => p.id).sort((a, b) => (sc[b] || 0) - (sc[a] || 0));
    n.gains = {};
    order.forEach((id, i) => {
      let place = i;
      while (place > 0 && (sc[order[place - 1]] || 0) === (sc[id] || 0)) place--; // однакові очки = те саме місце
      const g = PLACE[place] || 0;
      n.gains[id] = g; n.totals[id] = (n.totals[id] || 0) + g;
    });
    push(code, room);                                                            // фінальний екран гри тепер знає очки вечора
    n.timer = setTimeout(() => nightAdvance(code, room), 12000);
  }
  function nightAdvance(code, room) {                                            // після підсумків гри
    const n = room.night;
    if (!n) return;
    clearTimeout(n.timer);
    if (room.run) { clearTimeout(room.run.timer); (room.run.botTimers || []).forEach(clearTimeout); }
    if (n.idx >= n.games.length - 1) return nightFinal(code, room);
    room.run = makeRun('night');
    setPhase(code, room, 'between', 9000, () => nightNext(code, room));
  }
  function nightFinal(code, room) {
    room.run = makeRun('night');
    room.onFinish = null;
    setPhase(code, room, 'final', 0, null);
  }
  function startNight(code, room, s) {
    let list = (Array.isArray(s.games) ? s.games : []).filter(g => NIGHT_OK.includes(g) && !DEV.includes(g));
    list = list.filter((g, i) => list.indexOf(g) === i).slice(0, 3);
    if (!list.length) list = shuffle(NIGHT_OK.filter(g => !DEV.includes(g) && (MIN[g] || 0) <= room.players.length)).slice(0, 3);
    if (!list.length) return { error: 'min_players' };
    for (const g of list) if (MIN[g] > room.players.length) return { error: 'min_players', need: MIN[g] };
    const n = room.night = { games: list, idx: -1, totals: {}, gains: {}, timer: null };
    room.nightInfo = () => ({ step: n.idx + 1, of: n.games.length, game: n.games[n.idx] || null, next: n.games[n.idx + 1] || null });
    room.onFinish = nightChildDone;
    nightNext(code, room);
    return { ok: true };
  }

  // ---------- Публічне API ----------
  function start(code, room, s) {
    if (room.run) return { error: 'already' };
    if (!room.players.length) return { error: 'no_players' };
    const need = MIN[room.game] || 1;
    if (room.players.length < need) return { error: 'min_players', need };
    if (room.game === 'night') return startNight(code, room, s || {});
    return startGame(code, room, room.game, s || {});
  }
  function input(code, room, pid, d) {
    const run = room.run;
    if (!run || run.paused || !ENG[run.kind]) return;
    ENG[run.kind].input(code, room, pid, d || {});
  }
  function check(code, room) {                                                   // хтось вийшов з кімнати
    const run = room.run;
    if (!run) return;
    if (run.kind === 'draw' && run.phase === 'draw' && !has(room, run.cur.artist)) { clearTimeout(run.timer); return ENG.draw.end(code, room); }
    checkEarly(code, room);
  }

  const refresh = (code, room) => { if (room.run) push(code, room); };

  return { start, input, check, refresh, pause, resume, skip, stop, view, push, drawOp: (c, r, p, o, s) => ENG.draw.op(c, r, p, o, s), nightAdvance, MIN };
};
