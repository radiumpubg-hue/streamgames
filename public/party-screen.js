// Екрани режимів «Сортування», «Придумай історію», «Меми-підписи».
// Один модуль для двох ролей: role 'host' = великий екран стримера, role 'player' = телефон гравця.
const PartyScreen = (() => {
  let root = null, st = null, offset = 0, role = 'host', myId = null, send = null, sendDraw = null, lastBeep = null, withSound = false;
  let cv = null, ctx = null, feed = [], feedIdx = -2, pen = { color: '#000000', w: 6, eraser: false }, stroke = null;   // «Вгадай малюнок»
  let loc = { key: '', order: [], done: false, text: '', voted: -1 };   // локальний стан гравця в поточній фазі
  let lastSort = { idx: -1, order: [] };                                // свій порядок з минулого раунду (для показу результату)

  const L = {
    uk: {
      round: 'Раунд', circle: 'Коло', done: 'Готово', accepted: 'Відповідь прийнято. Чекаємо на інших…', correctOrder: 'Правильний порядок',
      outOf5: 'з 5 на місці', sortHint: 'Розстав предмети у правильному порядку: ▲ ▼',
      writeTitle: 'Допиши історію', writeStart: 'Напишіть початок історії', writeHost: 'Дивіться в телефон і допишіть історію', prevSentence: 'Попереднє речення', yourSentence: 'Напиши своє речення…',
      send: 'Надіслати', sent: 'Надіслано. Чекаємо на інших…', notInCircle: 'У цьому колі ти не пишеш. Дивись на екран',
      readTitle: 'Читаємо історії', story: 'Історія', startedBy: 'почав(ла)', voteStory: 'Голосуй за найсмішнішу історію', voteSent: 'Голос прийнято',
      yours: 'твоя', winnerStory: 'Переможна історія', votes: 'голосів',
      memeTitle: 'Придумай підпис до картинки', yourCaption: 'Твій підпис…', voteCaption: 'Голосуй за найкращий підпис', yourCap: 'твій', noCaps: 'Цього разу ніхто нічого не написав',
      template: 'Шаблон', noImage: 'Картинки ще немає', place: 'Твоє місце', finalTitle: 'Фінал', gain: 'Очки за раунд',
      yourWord: 'Твоє слово', drawIt: 'Малюй! Літерами писати не можна', artistIs: 'Малює', guessPh: 'Твоя здогадка…', youGuessed: 'Вгадав!', guessedWait: 'Чекаємо, поки вгадають інші…',
      guessedList: 'Вгадали', nobodyYet: 'Поки ніхто не вгадав', wordWas: 'Слово було', artistGot: 'Художник', noGuess: 'Ніхто не вгадав', chatTitle: 'Здогадки', clearCv: 'Очистити', eraser: 'Гумка', youDraw: 'Ти малюєш!',
      nightScore: 'Очки вечора', nightNext: 'Далі', nightDone: 'Гра завершена', nightFinal: 'Підсумки вечора', nightWinner: 'Переможець вечора', nightGains: 'Очки вечора за місце', nightLast: 'Це була остання гра'
    },
    en: {
      round: 'Round', circle: 'Circle', done: 'Done', accepted: 'Answer accepted. Waiting for the others…', correctOrder: 'Correct order',
      outOf5: 'of 5 in place', sortHint: 'Put the items in the right order: ▲ ▼',
      writeTitle: 'Continue the story', writeStart: 'Write the beginning of the story', writeHost: 'Look at your phone and continue the story', prevSentence: 'Previous sentence', yourSentence: 'Write your sentence…',
      send: 'Send', sent: 'Sent. Waiting for the others…', notInCircle: 'You are not writing in this circle. Watch the screen',
      readTitle: 'Reading the stories', story: 'Story', startedBy: 'started by', voteStory: 'Vote for the funniest story', voteSent: 'Vote accepted',
      yours: 'yours', winnerStory: 'Winning story', votes: 'votes',
      memeTitle: 'Write a caption for the picture', yourCaption: 'Your caption…', voteCaption: 'Vote for the best caption', yourCap: 'yours', noCaps: 'Nobody wrote anything this time',
      template: 'Template', noImage: 'No image yet', place: 'Your place', finalTitle: 'Final', gain: 'Round points',
      yourWord: 'Your word', drawIt: 'Draw it! No writing letters', artistIs: 'Drawing', guessPh: 'Your guess…', youGuessed: 'You got it!', guessedWait: 'Waiting for the others to guess…',
      guessedList: 'Guessed', nobodyYet: 'Nobody has guessed yet', wordWas: 'The word was', artistGot: 'Artist', noGuess: 'Nobody guessed it', chatTitle: 'Guesses', clearCv: 'Clear', eraser: 'Eraser', youDraw: 'You are drawing!',
      nightScore: 'Night points', nightNext: 'Next', nightDone: 'Game over', nightFinal: 'Night results', nightWinner: 'Winner of the night', nightGains: 'Night points for placement', nightLast: 'That was the last game'
    }
  };
  const T = (k) => (L[lang] && L[lang][k]) || L.uk[k] || k;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const tx = (o) => (o && (o[lang] || o.uk)) || '';
  const S = (v) => (typeof v === 'string' ? v : tx(v));
  const isHost = () => role === 'host';
  const remaining = () => (st ? (st.paused ? st.left : Math.max(0, st.endsAt - (Date.now() + offset))) : 0);
  const part = (r) => root && root.querySelector('[data-role="' + r + '"]');
  const myRank = () => { const i = st.board.findIndex(p => p.id === myId); return { rank: i + 1, score: i >= 0 ? st.board[i].score : 0 }; };

  // ---------- спільні шматки ----------
  function head(label) {
    const top = el('div', 'gs-top');
    top.append(el('div', 'gs-qn', label));
    const tm = el('div', 'gs-time'); tm.dataset.role = 'time'; top.append(tm);
    const bar = el('div', 'gs-bar'), fl = el('div', 'gs-fill'); fl.dataset.role = 'fill'; bar.append(fl);
    return [top, bar];
  }
  const foot = () => { const f = el('div', 'gs-foot'); f.dataset.role = 'answered'; return f; };
  function rows(list, startRank, gains) {
    const box = el('div', 'gs-board');
    list.forEach((p, i) => {
      const row = el('div', 'gs-row');
      row.append(el('span', 'gs-rank', String(startRank + i)), makeAvatar(p), el('span', 'gs-name', p.name));
      if (gains && gains[p.id] > 0) row.append(el('span', 'gs-gain', '+' + gains[p.id]));
      row.append(el('span', 'gs-score', String(p.score)));
      box.append(row);
    });
    return box;
  }
  function podium() {
    const wrap = el('div', 'podium');
    [1, 0, 2].forEach(pos => {
      const p = st.board[pos];
      if (!p) return;
      const col = el('div', 'pd pd' + (pos + 1));
      col.append(makeAvatar(p, true), el('div', 'pd-name', p.name), el('div', 'pd-score', String(p.score)), el('div', 'pd-block', String(pos + 1)));
      wrap.append(col);
    });
    return wrap;
  }
  function renderFinal(w) {
    if (isHost()) {
      const c = el('div', 'gs-center'); c.append(el('div', 'gs-title', '🏆 ' + (st.kind === 'night' ? T('nightFinal') : t('finalTitle'))));
      w.append(c, podium());
      if (st.board.length > 3) w.append(rows(st.board.slice(3, 10), 4));
      nightGains(w);
    } else {
      const { rank, score } = myRank();
      w.append(el('div', 'gs-title center', '🏆 ' + (st.kind === 'night' ? T('nightFinal') : t('gameOver'))));
      if (rank) { const b = el('div', 'p-banner ' + (rank <= 3 ? 'ok' : 'bad')); b.append(el('div', 'p-head', T('place') + ': ' + rank), el('div', 'p-sub', score + ' ' + t('points'))); w.append(b); }
      w.append(rows(st.board.slice(0, 3), 1));
      nightGains(w);
    }
  }
  function nightGains(w) {                                                      // «+10» за місце після гри у вечорі
    if (!st.night || st.kind === 'night' || !st.gains) return;
    const list = st.board.filter(p => st.gains[p.id] > 0);
    if (!list.length) return;
    const box = el('div', 'night-gains'); box.append(el('div', 'muted center', T('nightGains')));
    const chips = el('div', 'night-chips');
    list.forEach(p => chips.append(el('span', 'night-chip' + (p.id === myId ? ' me' : ''), p.name + ' +' + st.gains[p.id])));
    box.append(chips); w.append(box);
  }
  function banner(cls, headText, sub) {
    const b = el('div', 'p-banner ' + cls);
    b.append(el('div', 'p-head', headText));
    if (sub) b.append(el('div', 'p-sub', sub));
    return b;
  }
  const wait = (txt) => el('p', 'muted center', txt);

  // ---------- СОРТУВАННЯ ----------
  function renderSort(w) {
    const label = T('round') + ' ' + (st.idx + 1) + ' / ' + st.total;
    if (st.phase === 'round') {
      w.append(...head(label), el('h2', 'gs-q', tx(st.crit)));
      if (isHost()) {
        const g = el('div', 'sort-grid');
        st.items.forEach(it => { const c = el('div', 'sort-card'); c.append(el('div', 'sort-big', it.ic || ''), el('div', 'sort-name', tx(it))); g.append(c); });
        w.append(g, foot());
      } else {
        const list = el('div', 'sort-list');
        const move = (pos, d) => {
          const o = loc.order, j = pos + d;
          if (j < 0 || j > 4 || loc.done || st.paused) return;
          [o[pos], o[j]] = [o[j], o[pos]];
          lastSort = { idx: st.idx, order: o.slice() };
          send({ order: o.slice(), done: false });
          render();
        };
        loc.order.forEach((disp, pos) => {
          const it = st.items[disp], row = el('div', 'sort-row');
          row.append(el('span', 'sort-n', String(pos + 1)), el('span', 'sort-ic', it.ic || ''), el('span', 'sort-t', tx(it)));
          const ctl = el('div', 'sort-ctl'), up = el('button', 'sort-b', '▲'), dn = el('button', 'sort-b', '▼');
          up.disabled = loc.done || !!st.paused || pos === 0; dn.disabled = loc.done || !!st.paused || pos === 4;
          up.onclick = () => move(pos, -1); dn.onclick = () => move(pos, 1);
          ctl.append(up, dn); row.append(ctl); list.append(row);
        });
        w.append(list);
        const b = el('button', 'btn', T('done'));
        b.disabled = loc.done || !!st.paused;
        b.onclick = () => { loc.done = true; lastSort = { idx: st.idx, order: loc.order.slice() }; send({ order: loc.order.slice(), done: true }); render(); };
        w.append(b);
        if (loc.done) w.append(wait(T('accepted')));
      }
    } else if (st.phase === 'reveal') {
      const gains = {}; st.reveal.results.forEach(r => { gains[r.id] = r.gain; });
      w.append(el('div', 'gs-top', label), el('h2', 'gs-q', tx(st.crit)));
      const mine = lastSort.idx === st.idx ? lastSort.order : [];
      const list = el('div', isHost() ? 'sort-grid reveal' : 'sort-list');
      st.reveal.correct.forEach((disp, j) => {
        const it = st.items[disp];
        const ok = !isHost() && mine[j] === disp;
        const c = el('div', isHost() ? 'sort-card' : 'sort-row' + (ok ? ' good' : ''));
        if (isHost()) c.append(el('div', 'sort-n', String(j + 1)), el('div', 'sort-big', it.ic || ''), el('div', 'sort-name', tx(it)));
        else c.append(el('span', 'sort-n', String(j + 1)), el('span', 'sort-ic', it.ic || ''), el('span', 'sort-t', tx(it)), el('span', 'sort-mark', ok ? '✅' : ''));
        list.append(c);
      });
      if (!isHost()) {
        const r = st.reveal.results.find(x => x.id === myId) || { k: 0, gain: 0 };
        w.append(banner(r.k >= 3 ? 'ok' : 'bad', r.k + ' ' + T('outOf5'), r.gain ? '+' + r.gain : ''));
      }
      w.append(el('div', 'muted center', T('correctOrder')), list);
      if (isHost()) w.append(rows(st.board.slice(0, 5), 1, gains));
      else { const { rank, score } = myRank(); if (rank) w.append(wait(T('place') + ': ' + rank + ' · ' + score + ' ' + t('points'))); }
    }
  }

  // ---------- ПРИДУМАЙ ІСТОРІЮ ----------
  function storyCard(s, slow) {
    const c = el('div', 'story-card');
    const op = el('div', 'story-open fade', S(s.opening)); c.append(op);
    s.parts.forEach((p, i) => {
      const line = el('div', 'story-part fade');
      line.append(el('span', 'story-text', p.text + ' '), el('span', 'story-by', '— ' + p.name));
      if (slow) line.style.animationDelay = (2 + i * 3.5) + 's';
      c.append(line);
    });
    if (slow) op.style.animationDelay = '0s';
    return c;
  }
  function renderStory(w) {
    if (st.phase === 'write') {
      w.append(...head(T('circle') + ' ' + st.round.r + ' / ' + st.round.R));
      if (isHost()) w.append(el('h2', 'gs-q', T('writeHost')), foot());
      else if (!st.mine) w.append(wait(T('notInCircle')));
      else {
        const pc = el('div', 'story-prompt'); pc.append(el('div', 'muted', st.round.r === 1 ? T('writeStart') : T('prevSentence')), el('div', 'story-prev', S(st.prompt))); w.append(pc);
        const ta = el('textarea', 'txt'); ta.maxLength = 200; ta.placeholder = T('yourSentence'); ta.value = loc.text; ta.disabled = !!loc.done || !!st.paused; ta.rows = 3;
        ta.oninput = () => { loc.text = ta.value; b.disabled = !ta.value.trim() || loc.done || !!st.paused; };
        const b = el('button', 'btn', T('send')); b.disabled = !loc.text.trim() || loc.done || !!st.paused;
        b.onclick = () => { if (!loc.text.trim()) return; loc.done = true; send({ text: loc.text }); render(); };
        w.append(ta, b);
        if (loc.done) w.append(wait(T('sent')));
      }
    } else if (st.phase === 'read') {
      w.append(...head(T('readTitle') + ' · ' + (st.readIdx + 1) + ' / ' + st.nStories));
      w.append(el('div', 'muted center', T('story') + ' ' + (st.readIdx + 1) + ' · ' + T('startedBy') + ' ' + st.story.starter), storyCard(st.story, isHost()));
    } else if (st.phase === 'vote') {
      w.append(...head(T('voteStory')));
      const list = el('div', isHost() ? 'vote-grid' : 'vote-list');
      st.list.forEach(s => {
        const own = s.i === st.own, chosen = loc.voted === s.i;
        const b = el(isHost() ? 'div' : 'button', 'vote-card' + (chosen ? ' chosen' : '') + (own ? ' own' : ''));
        b.append(el('div', 'vote-n', String(s.i + 1)), el('div', 'vote-t', S(s.text)), el('div', 'vote-by', T('startedBy') + ' ' + s.by + (own && !isHost() ? ' (' + T('yours') + ')' : '')));
        if (!isHost()) { b.disabled = own || loc.voted >= 0 || !!st.paused; b.onclick = () => { loc.voted = s.i; send({ vote: s.i }); render(); }; }
        list.append(b);
      });
      w.append(list);
      if (isHost()) w.append(foot()); else if (loc.voted >= 0) w.append(wait(T('voteSent')));
    } else if (st.phase === 'reveal') {
      const rv = st.reveal;
      w.append(el('div', 'gs-title center', '🏆 ' + T('winnerStory') + ' · ' + rv.counts[rv.winner] + ' ' + T('votes')), storyCard(rv.story, false));
      if (isHost()) w.append(rows(st.board.slice(0, 5), 1, rv.gains));
      else { const g = rv.gains[myId], { rank, score } = myRank(); if (g) w.append(banner('ok', '+' + g, '')); w.append(wait(T('place') + ': ' + rank + ' · ' + score + ' ' + t('points'))); }
    }
  }

  // ---------- МЕМИ-ПІДПИСИ ----------
  function memePic() {
    const m = st.meme, box = el('div', 'meme-pic');
    const ph = () => { box.innerHTML = ''; box.append(el('div', 'meme-ph', '🖼️'), el('div', 'meme-ph-t', tx(m.name)), el('div', 'muted', T('noImage'))); };
    const im = el('img'); im.alt = '';
    let triedPng = false;
    im.onerror = () => { if (!triedPng) { triedPng = true; im.src = m.img.replace(/\.jpg$/, '.png'); } else ph(); };
    im.src = m.img;
    box.append(im);
    return box;
  }
  function renderMeme(w) {
    const label = T('round') + ' ' + (st.idx + 1) + ' / ' + st.total;
    if (st.phase === 'caption') {
      w.append(...head(label), el('h2', 'gs-q', T('memeTitle')), memePic(), el('div', 'muted center', T('template') + ': ' + tx(st.meme.name)));
      if (isHost()) w.append(foot());
      else {
        const inp = el('input', 'txt'); inp.maxLength = 120; inp.placeholder = T('yourCaption'); inp.value = loc.text; inp.disabled = !!loc.done || !!st.paused;
        inp.oninput = () => { loc.text = inp.value; b.disabled = !inp.value.trim() || loc.done || !!st.paused; };
        const b = el('button', 'btn', T('send')); b.disabled = !loc.text.trim() || loc.done || !!st.paused;
        b.onclick = () => { if (!loc.text.trim()) return; loc.done = true; send({ text: loc.text }); render(); };
        inp.onkeydown = (e) => { if (e.key === 'Enter' && !b.disabled) b.click(); };
        w.append(inp, b);
        if (loc.done) w.append(wait(T('sent')));
      }
    } else if (st.phase === 'vote') {
      w.append(...head(T('voteCaption')));
      if (isHost()) w.append(memePic());
      const list = el('div', isHost() ? 'vote-grid' : 'vote-list');
      st.caps.forEach(c => {
        const own = c.i === st.own, chosen = loc.voted === c.i;
        const b = el(isHost() ? 'div' : 'button', 'vote-card' + (chosen ? ' chosen' : '') + (own ? ' own' : ''));
        b.append(el('div', 'vote-n', String(c.i + 1)), el('div', 'vote-t', c.text + (own && !isHost() ? ' (' + T('yourCap') + ')' : '')));
        if (!isHost()) { b.disabled = own || loc.voted >= 0 || !!st.paused; b.onclick = () => { loc.voted = c.i; send({ vote: c.i }); render(); }; }
        list.append(b);
      });
      w.append(list);
      if (isHost()) w.append(foot()); else if (loc.voted >= 0) w.append(wait(T('voteSent')));
    } else if (st.phase === 'reveal') {
      const rv = st.reveal;
      w.append(el('div', 'gs-top', label));
      if (!rv.items.length) w.append(wait(T('noCaps')));
      const list = el('div', 'reveal-list');
      rv.items.slice().sort((a, b) => b.votes - a.votes).forEach(it => {
        const r = el('div', 'reveal-row' + (it.votes === rv.top && it.votes > 0 ? ' top' : ''));
        r.append(el('div', 'reveal-t', it.text), el('div', 'reveal-by', it.name), el('div', 'reveal-v', it.votes + ' ' + T('votes') + (it.gain ? ' · +' + it.gain : '')));
        list.append(r);
      });
      w.append(list);
      if (isHost()) w.append(rows(st.board.slice(0, 5), 1));
      else { const { rank, score } = myRank(); if (rank) w.append(wait(T('place') + ': ' + rank + ' · ' + score + ' ' + t('points'))); }
    }
  }


  // ---------- ВГАДАЙ МАЛЮНОК ----------
  const CW = 800, CH = 600;
  const COLORS = ['#000000', '#e63946', '#f77f00', '#ffd166', '#06d6a0', '#118ab2', '#7b2cbf', '#8d5524'];
  const SIZES = [4, 10, 22];
  function paintOp(o) {
    if (!ctx || !o) return;
    if (o.clear) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CW, CH); return; }
    ctx.strokeStyle = o.c; ctx.fillStyle = o.c; ctx.lineWidth = o.w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const p = o.p;
    if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0][0] * CW, p[0][1] * CH, o.w / 2, 0, Math.PI * 2); ctx.fill(); return; }
    ctx.beginPath(); ctx.moveTo(p[0][0] * CW, p[0][1] * CH);
    for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0] * CW, p[i][1] * CH);
    ctx.stroke();
  }
  const iAmArtist = () => !!(st.artist && st.artist.id === myId);
  const canDraw = () => role === 'player' && st.phase === 'draw' && iAmArtist() && !st.paused;
  function makeCanvas() {
    cv = el('canvas', 'draw-cv'); cv.width = CW; cv.height = CH; ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, CW, CH);
    (st.ops || []).forEach(paintOp);
    if (canDraw()) {
      const pt = (e) => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
      const flush = (force) => {
        if (!stroke) return;
        if (stroke.buf.length < 2 && !(force && !stroke.sent)) return;
        const op = { c: stroke.c, w: stroke.w, p: stroke.buf.map(q => [+q[0].toFixed(4), +q[1].toFixed(4)]) };
        stroke.sent = true; sendDraw(op); st.ops = st.ops || []; st.ops.push(op);
        stroke.buf = [stroke.buf[stroke.buf.length - 1]];
      };
      cv.onpointerdown = (e) => {
        if (!canDraw()) return;
        e.preventDefault(); cv.setPointerCapture(e.pointerId);
        const c = pen.eraser ? '#ffffff' : pen.color, w = pen.eraser ? Math.max(pen.w * 2, 18) : pen.w, a = pt(e);
        stroke = { c, w, buf: [a], sent: false, last: Date.now() };
        paintOp({ c, w, p: [a] });
      };
      cv.onpointermove = (e) => {
        if (!stroke) return;
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        (evs.length ? evs : [e]).forEach(ev => {
          const a = pt(ev), b = stroke.buf[stroke.buf.length - 1];
          if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 0.002) return;
          paintOp({ c: stroke.c, w: stroke.w, p: [b, a] }); stroke.buf.push(a);
        });
        if (stroke.buf.length >= 40 || Date.now() - stroke.last > 70) { stroke.last = Date.now(); flush(false); }
      };
      const end = () => { if (!stroke) return; flush(true); stroke = null; };
      cv.onpointerup = end; cv.onpointercancel = end;
    }
    return cv;
  }
  function toolbar() {
    const bar = el('div', 'draw-tools');
    const mark = () => bar.querySelectorAll('[data-tool]').forEach(b => {
      const k = b.dataset.tool;
      b.classList.toggle('on', k === 'eraser' ? pen.eraser : k.startsWith('c') ? (!pen.eraser && k === 'c' + pen.color) : k === 's' + pen.w);
    });
    COLORS.forEach(c => { const b = el('button', 'swatch'); b.style.background = c; b.dataset.tool = 'c' + c; b.onclick = () => { pen.color = c; pen.eraser = false; mark(); }; bar.append(b); });
    SIZES.forEach(n => { const b = el('button', 'size-b'); b.dataset.tool = 's' + n; const d = el('span', 'size-dot'); d.style.width = d.style.height = (6 + n * 0.7) + 'px'; b.append(d); b.onclick = () => { pen.w = n; mark(); }; bar.append(b); });
    const er = el('button', 'tool-b', '🧽'); er.dataset.tool = 'eraser'; er.title = T('eraser'); er.onclick = () => { pen.eraser = true; mark(); }; bar.append(er);
    const cl = el('button', 'tool-b', '🗑'); cl.title = T('clearCv'); cl.onclick = () => { if (!canDraw()) return; const op = { clear: 1 }; sendDraw(op); st.ops = st.ops || []; st.ops.push(op); paintOp(op); }; bar.append(cl);
    mark();
    return bar;
  }
  function feedRow(m) { const r = el('div', 'feed-row' + (m.ok ? ' ok' : '')); r.append(el('b', '', m.name), el('span', '', m.ok ? ' ✅ ' + T('youGuessed') : ': ' + m.text)); return r; }
  function feedBox(max) {
    const box = el('div', 'feed'); box.dataset.role = 'feed'; box.dataset.max = max;
    feed.slice(-max).forEach(m => box.append(feedRow(m)));
    box.scrollTop = box.scrollHeight;
    return box;
  }
  function guessedText() {
    const names = (st.guessedIds || []).map(id => { const p = st.board.find(x => x.id === id); return p ? p.name : '…'; });
    return names.length ? T('guessedList') + ': ' + names.join(', ') : T('nobodyYet');
  }
  function guessedLine() { const g = el('div', 'muted center'); g.dataset.role = 'guessed'; g.textContent = guessedText(); return g; }
  function renderDraw(w) {
    const label = T('round') + ' ' + (st.idx + 1) + ' / ' + st.total;
    if (st.phase === 'draw') {
      w.append(...head(label));
      const me = iAmArtist(), name = st.artist ? st.artist.name : '…';
      if (me) {
        const wb = el('div', 'word-box'); wb.append(el('div', 'muted', T('youDraw') + ' ' + T('yourWord')), el('div', 'word-big', tx(st.word)), el('div', 'muted', T('drawIt')));
        w.append(wb, makeCanvas(), toolbar(), guessedLine());
        if (role === 'player') w.append(feedBox(5));
      } else if (isHost()) {
        const side = el('div', 'draw-main'), left = el('div', 'draw-left'), right = el('div', 'draw-side');
        left.append(el('div', 'artist-badge', '🎨 ' + T('artistIs') + ': ' + name), el('div', 'hint-word', tx(st.hint)), makeCanvas(), guessedLine());
        right.append(el('div', 'muted', T('chatTitle')), feedBox(14));
        side.append(left, right); w.append(side, foot());
      } else {
        const mine = (st.guessedIds || []).includes(myId);
        w.append(el('div', 'artist-badge', '🎨 ' + T('artistIs') + ': ' + name), el('div', 'hint-word', tx(st.hint)), makeCanvas());
        if (mine) { w.append(banner('ok', '✅ ' + T('youGuessed')), wait(T('guessedWait'))); }
        else {
          const inp = el('input', 'txt'); inp.maxLength = 30; inp.placeholder = T('guessPh'); inp.value = loc.text; inp.disabled = !!st.paused; inp.autocomplete = 'off';
          const b = el('button', 'btn', T('send')); b.disabled = !loc.text.trim() || !!st.paused;
          const go = () => { const v = inp.value.trim(); if (!v || st.paused) return; send({ text: v }); loc.text = ''; inp.value = ''; b.disabled = true; inp.focus(); };
          inp.oninput = () => { loc.text = inp.value; b.disabled = !inp.value.trim() || !!st.paused; };
          inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
          b.onclick = go; w.append(inp, b);
        }
        w.append(guessedLine(), feedBox(5));
      }
    } else if (st.phase === 'reveal') {
      const rv = st.reveal;
      w.append(el('div', 'gs-top', label), el('div', 'gs-title center', T('wordWas') + ': ' + tx(rv.word)));
      const cvBox = makeCanvas(); w.append(cvBox);
      const mine = rv.guessed.find(x => x.id === myId);
      if (isHost()) {
        const list = el('div', 'reveal-list');
        if (!rv.guessed.length) list.append(wait(T('noGuess')));
        rv.guessed.forEach(x => { const r = el('div', 'reveal-row top'); r.append(el('div', 'reveal-t', x.name), el('div', 'reveal-v', '+' + x.gain)); list.append(r); });
        if (rv.artistGain) { const r = el('div', 'reveal-row'); r.append(el('div', 'reveal-t', '🎨 ' + T('artistGot') + ': ' + (st.artist ? st.artist.name : '')), el('div', 'reveal-v', '+' + rv.artistGain)); list.append(r); }
        w.append(list, rows(st.board.slice(0, 5), 1));
      } else {
        if (iAmArtist()) w.append(banner(rv.artistGain ? 'ok' : 'bad', '🎨 +' + rv.artistGain));
        else if (mine) w.append(banner('ok', '✅ +' + mine.gain));
        else w.append(banner('bad', '❌ ' + T('noGuess')));
        const { rank, score } = myRank(); if (rank) w.append(wait(T('place') + ': ' + rank + ' · ' + score + ' ' + t('points')));
      }
    }
  }

  // ---------- ВЕЧІР ІГОР: екран між іграми ----------
  function renderNight(w) {
    if (st.phase !== 'between') return;
    const done = gameById(st.night.game), next = gameById(st.night.next);
    w.append(...head(T('nightScore') + ' · ' + st.night.step + ' / ' + st.night.of));
    if (done) w.append(el('div', 'muted center', T('nightDone') + ': ' + done.emoji + ' ' + done[lang].name));
    if (next) {
      const card = el('div', 'night-next');
      card.append(el('div', 'muted', T('nightNext')), el('div', 'night-next-n', next.emoji + ' ' + next[lang].name));
      if (isHost()) card.append(el('div', 'night-next-d', next[lang].desc));
      w.append(card);
    } else w.append(wait(T('nightLast')));
    if (isHost()) w.append(rows(st.board.slice(0, 8), 1, st.gains));
    else {
      const g = st.gains && st.gains[myId], { rank, score } = myRank();
      if (g) w.append(banner('ok', '+' + g, T('nightScore')));
      if (rank) w.append(wait(T('place') + ': ' + rank + ' · ' + score + ' ' + t('points')));
    }
  }

  // ---------- головний рендер ----------
  function render() {
    if (!root) return;
    root.innerHTML = '';
    if (!st) return;
    const w = el('div', isHost() ? 'gs' : 'pg');
    if (st.phase === 'countdown') {
      if (isHost()) { const c = el('div', 'gs-center'), n = el('div', 'gs-count'); n.dataset.role = 'count'; c.append(introBox(st, true), el('div', 'gs-title', t('getReady')), n); w.append(c); }
      else { const n = el('div', 'gs-count'); n.dataset.role = 'count'; w.append(introBox(st, false), el('div', 'gs-title', t('lookAtScreen')), n); }
    } else if (st.phase === 'final') renderFinal(w);
    else if (st.kind === 'sort') renderSort(w);
    else if (st.kind === 'story') renderStory(w);
    else if (st.kind === 'meme') renderMeme(w);
    else if (st.kind === 'draw') renderDraw(w);
    else if (st.kind === 'night') renderNight(w);
    if (st.paused) { const ov = el('div', 'pause-ov'); ov.append(el('div', 'pause-ic', '⏸'), el('div', 'pause-t', t('pausedTitle'))); if (!isHost()) ov.append(el('div', 'muted', t(st.hostAway ? 'hostAwayHint' : 'pausedHint'))); w.append(ov); }
    root.append(w);
    setFoot(); tick();
  }
  function setFoot() { const f = part('answered'); if (f && st) f.textContent = t('answered') + ': ' + st.answered + ' / ' + st.of; }
  function tick() {
    if (!st || !root) return;
    const secs = Math.ceil(remaining() / 1000);
    const tm = part('time'), fl = part('fill'), c = part('count');
    if (tm) tm.textContent = secs;
    if (fl && st.dur) fl.style.width = (remaining() / st.dur * 100) + '%';
    if (c) c.textContent = secs > 0 ? secs : 'GO!';
    if (withSound && secs !== lastBeep && secs > 0 && !st.paused) {
      if (c) { if (secs <= 3) Sound.play('beep'); } else if (tm && secs <= 5) Sound.play('tick');
    }
    lastBeep = secs;
  }
  function sounds(prev, s) {
    const pp = prev && prev.phase, same = prev && prev.kind === s.kind && prev.idx === s.idx;
    if (withSound) {
      if (s.phase === 'countdown') Sound.music('game');
      if (['round', 'write', 'caption', 'draw'].includes(s.phase) && (pp !== s.phase || !same)) Sound.play('whoosh');
      if (['reveal', 'vote', 'read'].includes(s.phase) && pp !== s.phase) Sound.play('vote');
      if (s.phase === 'between' && pp !== 'between') Sound.play('win');
      if (s.phase === 'final' && pp !== 'final') { Sound.music(null); Sound.play('win'); }
    } else {
      if (s.phase === 'reveal' && pp !== 'reveal' && s.kind === 'draw') { const g = s.reveal.guessed.some(x => x.id === myId) || (s.artist && s.artist.id === myId && s.reveal.artistGain); Sound.play(g ? 'correct' : 'wrong'); }
      if (s.phase === 'reveal' && pp !== 'reveal' && s.kind === 'sort') { const r = s.reveal.results.find(x => x.id === myId); if (r) Sound.play(r.k >= 3 ? 'correct' : 'wrong'); }
      if (s.phase === 'final' && pp !== 'final') { const i = s.board.findIndex(p => p.id === myId); Sound.play(i >= 0 && i < 3 ? 'win' : 'success'); }
    }
  }
  function resetLocal() {
    if (st.kind === 'draw' && feedIdx !== st.idx) { feedIdx = st.idx; feed = []; }
    const key = st.kind + ':' + st.idx + ':' + st.phase;
    if (loc.key === key) return;
    loc = { key, order: st.kind === 'sort' && st.phase === 'round' ? [0, 1, 2, 3, 4] : [], done: false, text: '', voted: -1 };
  }

  return {
    mount(e, o) { root = e; role = o.role; myId = o.myId || null; send = o.send || (() => {}); sendDraw = o.sendDraw || (() => {}); withSound = !!o.sound; setInterval(tick, 200); },
    update(s) { const prev = st; st = s; offset = s.now - Date.now(); lastBeep = null; resetLocal(); render(); sounds(prev, s); },
    progress(p) {
      if (!st || st.phase === 'final') return;
      st.answered = p.answered; st.of = p.of; setFoot();
      if (p.guessed && st.kind === 'draw') {
        const old = st.guessedIds || [], fresh = p.guessed.filter(id => !old.includes(id));
        st.guessedIds = p.guessed;
        const g = part('guessed'); if (g) g.textContent = guessedText();
        if (fresh.length) {
          if (withSound) Sound.play('correct'); else if (fresh.includes(myId)) { Sound.play('correct'); render(); }
        }
      }
    },
    drawOps(ops) {                                                          // штрихи художника, що прийшли наживо
      if (!st || st.kind !== 'draw') return;
      st.ops = st.ops || [];
      (ops || []).forEach(o => { st.ops.push(o); paintOp(o); });
    },
    chat(m) {                                                               // рядок у стрічку здогадок
      if (!st || st.kind !== 'draw' || st.phase !== 'draw') return;
      feed.push(m); if (feed.length > 40) feed.shift();
      if (root) root.querySelectorAll('[data-role="feed"]').forEach(box => {
        box.append(feedRow(m));
        while (box.children.length > (+box.dataset.max || 8)) box.removeChild(box.firstChild);
        box.scrollTop = box.scrollHeight;
      });
    },
    rerender: render,
    clear() { st = null; loc = { key: '', order: [], done: false, text: '', voted: -1 }; if (root) root.innerHTML = ''; }
  };
})();
