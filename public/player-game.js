// Екран гравця (телефон) для вікторини
const PlayerGame = (() => {
  let root = null, st = null, offset = 0, myId = null, myChoice = -1, send = null, lastTick = null;
  const LETTERS = ['A', 'B', 'C', 'D'];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const tx = (o) => (o && (o[lang] || o.uk)) || '';
  const remaining = () => (st ? (st.paused ? st.left : Math.max(0, st.endsAt - (Date.now() + offset))) : 0);
  const part = (role) => root && root.querySelector('[data-role="' + role + '"]');

  function myRank() {
    const i = st.board.findIndex(p => p.id === myId);
    return { rank: i + 1, score: i >= 0 ? st.board[i].score : 0 };
  }

  function pic() {
    const q = st.q;
    if (q.img) {
      const im = el('img', 'q-pic'); im.alt = '';
      im.onerror = () => { im.replaceWith(...(q.ic ? [el('div', 'q-ic', q.ic)] : [])); };
      im.src = q.img;
      return im;
    }
    return q.ic ? el('div', 'q-ic', q.ic) : document.createDocumentFragment();
  }

  function render() {
    if (!root) return;
    root.innerHTML = '';
    if (!st) return;
    const w = el('div', 'pg');

    if (st.phase === 'countdown') {
      const n = el('div', 'gs-count'); n.dataset.role = 'count';
      w.append(introBox(st, false), el('div', 'gs-title', t('lookAtScreen')), n);
    } else if (st.phase === 'question') {
      const top = el('div', 'gs-top');
      top.append(el('div', 'gs-qn', (st.idx + 1) + ' / ' + st.total));
      const tm = el('div', 'gs-time'); tm.dataset.role = 'time'; top.append(tm);
      const bar = el('div', 'gs-bar'); const fl = el('div', 'gs-fill'); fl.dataset.role = 'fill'; bar.append(fl);
      w.append(top, bar, pic(), el('h2', 'pg-q', tx(st.q.text)));
      const grid = el('div', 'p-opts');
      st.q.options.forEach((o, i) => {
        const b = el('button', 'p-opt o' + i + (myChoice === i ? ' chosen' : ''));
        b.dataset.nosound = '';
        b.disabled = myChoice >= 0 || !!st.paused;
        b.append(el('span', 'gs-letter', LETTERS[i]), el('span', 'gs-otext', tx(o)));
        b.addEventListener('click', () => {
          if (myChoice >= 0 || st.paused || remaining() <= 0) return;
          myChoice = i; send(i); render();
        });
        grid.append(b);
      });
      w.append(grid);
      if (myChoice >= 0) w.append(el('p', 'muted center', t('answerSent')));
    } else if (st.phase === 'reveal') {
      const r = st.reveal.results.find(x => x.id === myId);
      const { rank, score } = myRank();
      let cls = 'bad', head = t('timeUp'), sub = '';
      if (r && r.choice >= 0 && r.correct) { cls = 'ok'; head = '✅ ' + t('correct'); sub = '+' + r.gain + (r.streak >= 2 ? '  🔥×' + r.streak : ''); }
      else if (r && r.choice >= 0) { head = '❌ ' + t('wrongAns'); }
      else { head = '⏱ ' + t('timeUp'); }
      const banner = el('div', 'p-banner ' + cls);
      banner.append(el('div', 'p-head', head));
      if (sub) banner.append(el('div', 'p-sub', sub));
      w.append(banner);
      const right = st.q.options[st.reveal.correct];
      w.append(el('p', 'center', t('correctWas') + ': ' + tx(right)));
      if (st.reveal.why) { const b = el('div', 'why-box'); b.append(el('span', 'why-l', t('whyLabel') + ': '), document.createTextNode(tx(st.reveal.why))); w.append(b); }
      if (rank) w.append(el('p', 'muted center', t('yourPlace') + ': ' + rank + ' · ' + score + ' ' + t('points')));
    } else if (st.phase === 'final') {
      const { rank, score } = myRank();
      w.append(el('div', 'gs-title center', '🏆 ' + t('gameOver')));
      if (rank) w.append(el('div', 'p-banner ' + (rank <= 3 ? 'ok' : 'bad'), '')), w.lastChild.append(el('div', 'p-head', t('yourPlace') + ': ' + rank), el('div', 'p-sub', score + ' ' + t('points')));
      const box = el('div', 'gs-board');
      st.board.slice(0, 3).forEach((p, i) => {
        const row = el('div', 'gs-row');
        row.append(el('span', 'gs-rank', String(i + 1)), makeAvatar(p), el('span', 'gs-name', p.name), el('span', 'gs-score', String(p.score)));
        box.append(row);
      });
      w.append(box);
    }
    if (st.paused) { const ov = el('div', 'pause-ov'); ov.append(el('div', 'pause-ic', '⏸'), el('div', 'pause-t', t('pausedTitle')), el('div', 'muted', t(st.hostAway ? 'hostAwayHint' : 'pausedHint'))); w.append(ov); }
    root.append(w);
    tick();
  }

  function tick() {
    if (!st || !root) return;
    const secs = Math.ceil(remaining() / 1000);
    if (st.phase === 'question') {
      const tm = part('time'), fl = part('fill');
      if (tm) tm.textContent = secs;
      if (fl) fl.style.width = (remaining() / (st.seconds * 1000) * 100) + '%';
    } else if (st.phase === 'countdown') {
      const c = part('count');
      if (c) c.textContent = secs > 0 ? secs : 'GO!';
    }
  }

  function sounds(prev, s) {
    const pp = prev && prev.phase;
    if (s.phase === 'reveal' && pp !== 'reveal') {
      const r = s.reveal.results.find(x => x.id === myId);
      if (r && r.choice >= 0) Sound.play(r.correct ? 'correct' : 'wrong');
    }
    if (s.phase === 'final' && pp !== 'final') {
      const i = s.board.findIndex(p => p.id === myId);
      Sound.play(i >= 0 && i < 3 ? 'win' : 'success');
    }
  }

  return {
    mount(e, o) { root = e; myId = o.myId; send = o.send; setInterval(tick, 200); },
    update(s) {
      const prev = st;
      if (s.phase === 'question' && (!prev || prev.phase !== 'question' || prev.idx !== s.idx)) myChoice = -1;
      st = s; offset = s.now - Date.now(); render(); sounds(prev, s);
    },
    setChoice(n) { if (n >= 0) { myChoice = n; render(); } },
    rerender: render,
    clear() { st = null; myChoice = -1; if (root) root.innerHTML = ''; }
  };
})();
