// Рушій вікторини («Хто швидше» і CS-вікторина). Уся логіка тут, на сервері:
// клієнти лише показують стан і надсилають відповіді.
const banks = require('./data/questions');
const { pickFresh } = require('./fresh');
Object.values(banks).forEach(b => b.forEach((q, i) => { q.id = i; }));   // номер питання в банку: за ним пам'ятаємо, що вже було

const COUNTDOWN_MS = 12000;   // перед першим питанням показуємо правила гри (стример може пропустити кнопкою «Далі»)
const REVEAL_MS = parseInt(process.env.QUIZ_REVEAL_MS) || 6500;

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function clamp(n, lo, hi, d) { n = parseInt(n); return isNaN(n) ? d : Math.min(Math.max(n, lo), hi); }

module.exports = function createQuiz(io) {
  function boardOf(room) {
    const sc = room.run.scores;
    return room.players
      .map(p => ({ id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, score: sc[p.id] || 0 }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  }
  const answeredCount = (room) => room.players.filter(p => room.run.answers[p.id]).length;

  function publicState(room) {
    const run = room.run;
    if (!run) return null;
    const q = run.questions[run.idx];
    const st = {
      kind: 'quiz', game: room.game, phase: run.phase, idx: run.idx, total: run.total, seconds: run.seconds,
      endsAt: run.endsAt, now: Date.now(), paused: !!run.paused, left: run.paused ? run.left : 0, answered: answeredCount(room), of: room.players.length, board: boardOf(room), hostAway: !!room.hostAway
    };
    if (room.nightInfo) st.night = room.nightInfo();
    if (q && (run.phase === 'question' || run.phase === 'reveal')) st.q = { text: q.q, options: q.o, ic: q.ic || '', img: q.img || '' };
    if (run.phase === 'reveal') st.reveal = { correct: q.a, counts: run.counts, results: run.results, why: q.why || null };
    return st;
  }
  const broadcast = (code, room) => io.to(code).emit('game:state', publicState(room));

  function clearTimers(run) {
    clearTimeout(run.timer);
    run.botTimers.forEach(clearTimeout);
    run.botTimers = [];
  }

  function start(code, room, s) {
    if (room.run) return { error: 'already' };
    const bank = banks[s.bank || room.game];
    if (!bank) return { error: 'no_game' };
    if (!room.players.length) return { error: 'no_players' };

    const diff = ['all', 'e', 'm', 'h'].includes(s.difficulty) ? s.difficulty : 'all';
    const pool = bank.filter(q => diff === 'all' || q.d === diff);
    const total = Math.min(clamp(s.count, 3, 20, 10), pool.length);
    // питання, які вже були у цього стримера, не повторюються, поки не закінчиться весь банк
    const questions = pickFresh(room, s.bank || room.game, pool, total, q => q.id).map(q => {
      const order = shuffle([0, 1, 2, 3]);                      // перемішуємо варіанти
      return { q: q.q, o: order.map(i => q.o[i]), a: order.indexOf(q.a), ic: q.ic, img: q.img, why: q.why };
    });

    room.run = {
      kind: 'quiz', phase: 'countdown', idx: -1, total, seconds: clamp(s.seconds, 3, 60, 15), questions,
      scores: {}, streaks: {}, answers: {}, results: [], counts: [0, 0, 0, 0],
      endsAt: Date.now() + COUNTDOWN_MS, timer: null, botTimers: []
    };
    broadcast(code, room);
    room.run.timer = setTimeout(() => next(code, room), COUNTDOWN_MS);
    return { ok: true };
  }

  function next(code, room) {
    const run = room.run;
    if (!run) return;
    clearTimers(run);
    run.idx++;
    if (run.idx >= run.total) return finish(code, room);
    run.phase = 'question';
    run.answers = {};
    run.endsAt = Date.now() + run.seconds * 1000;
    broadcast(code, room);
    scheduleBots(code, room);
    run.timer = setTimeout(() => endQuestion(code, room), run.seconds * 1000);
  }

  // Боти (тільки для тестування) відповідають самі з різною точністю
  function scheduleBots(code, room, leftMs) {
    const run = room.run, q = run.questions[run.idx];
    const span = leftMs === undefined ? run.seconds * 750 : Math.max(0, leftMs - 500);
    room.players.filter(p => p.bot && !run.answers[p.id]).forEach(p => {
      const acc = 0.5 + ((p.id.length * 7 + p.name.charCodeAt(0)) % 35) / 100;
      const delay = leftMs === undefined ? Math.max(500, 1200 + Math.random() * (span - 1200)) : Math.random() * span;
      const choice = Math.random() < acc ? q.a : [0, 1, 2, 3].filter(i => i !== q.a)[Math.floor(Math.random() * 3)];
      run.botTimers.push(setTimeout(() => answer(code, room, p.id, choice), delay));
    });
  }

  function maybeEarly(code, room) {
    const run = room.run;
    if (!run || run.paused || run.phase !== 'question' || !room.players.length) return;
    if (answeredCount(room) >= room.players.length) {
      clearTimeout(run.timer);
      run.timer = setTimeout(() => endQuestion(code, room), 700);
    }
  }

  function answer(code, room, pid, choice) {
    const run = room.run;
    if (!run || run.paused || run.phase !== 'question') return;
    if (!Number.isInteger(choice) || choice < 0 || choice > 3) return;
    if (run.answers[pid] || !room.players.some(p => p.id === pid)) return;
    run.answers[pid] = { choice, at: Date.now() };
    io.to(code).emit('game:progress', { answered: answeredCount(room), of: room.players.length });
    maybeEarly(code, room);
  }

  function endQuestion(code, room) {
    const run = room.run;
    if (!run || run.phase !== 'question') return;
    clearTimers(run);
    const q = run.questions[run.idx], total = run.seconds * 1000;
    const counts = [0, 0, 0, 0], results = [];
    room.players.forEach(p => {
      const a = run.answers[p.id];
      let gain = 0, correct = false;
      if (a) {
        counts[a.choice]++;
        if (a.choice === q.a) {
          correct = true;
          const remain = Math.max(0, run.endsAt - a.at) / total;
          gain = Math.round(500 + 500 * remain);                 // 500–1000 за швидкість
          const streak = (run.streaks[p.id] || 0) + 1;
          run.streaks[p.id] = streak;
          if (streak >= 2) gain += 50 * (Math.min(streak, 5) - 1); // бонус за серію
        } else run.streaks[p.id] = 0;
      } else run.streaks[p.id] = 0;
      run.scores[p.id] = (run.scores[p.id] || 0) + gain;
      results.push({ id: p.id, choice: a ? a.choice : -1, correct, gain, streak: run.streaks[p.id] || 0 });
    });
    run.phase = 'reveal';
    run.results = results;
    run.counts = counts;
    run.endsAt = Date.now() + REVEAL_MS;
    broadcast(code, room);
    run.timer = setTimeout(() => next(code, room), REVEAL_MS);
  }

  function finish(code, room) {
    const run = room.run;
    clearTimers(run);
    run.phase = 'final';
    run.endsAt = 0;
    broadcast(code, room);
    if (room.onFinish) room.onFinish(code, room);
  }

  function skip(code, room) {
    const run = room.run;
    if (!run || run.paused) return;
    if (run.phase === 'question') endQuestion(code, room);
    else if (run.phase === 'reveal' || run.phase === 'countdown') next(code, room);
  }

  // Пауза: зупиняємо всі таймери й запам'ятовуємо, скільки часу лишилось
  function pause(code, room) {
    const run = room.run;
    if (!run || run.paused || run.phase === 'final') return;
    clearTimers(run);
    run.paused = true;
    run.pausedAt = Date.now();
    run.left = Math.max(0, run.endsAt - run.pausedAt);
    broadcast(code, room);
  }

  function resume(code, room) {
    const run = room.run;
    if (!run || !run.paused) return;
    const shift = Date.now() - run.pausedAt;
    run.paused = false;
    run.endsAt = Date.now() + run.left;
    // зсуваємо час уже даних відповідей, щоб пауза не впливала на очки за швидкість
    Object.values(run.answers).forEach(a => { a.at += shift; });
    broadcast(code, room);
    if (run.phase === 'question') {
      scheduleBots(code, room, run.left);
      run.timer = setTimeout(() => endQuestion(code, room), run.left);
      maybeEarly(code, room);
    } else {
      run.timer = setTimeout(() => next(code, room), run.left);
    }
  }

  function stop(code, room, silent) {
    if (!room.run) return;
    clearTimers(room.run);
    room.run = null;
    if (!silent) io.to(code).emit('game:stopped');
  }

  // refresh: заново разослать текущее состояние (например, когда стример вернулся)
  const refresh = (code, room) => { if (room.run) broadcast(code, room); };

  return { start, answer, skip, pause, resume, stop, refresh, check: maybeEarly, publicState };
};
