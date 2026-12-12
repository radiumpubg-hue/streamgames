// «Великий екран» вікторини на сторінці стримера
const GameScreen = (() => {
  let root = null, st = null, offset = 0, lastBeep = null, opts = { sound: true };
  const LETTERS = ['A', 'B', 'C', 'D'];
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
  const tx = (o) => (o && (o[lang] || o.uk)) || '';
  const now = () => Date.now() + offset;
  const remaining = () => (st ? (st.paused ? st.left : Math.max(0, st.endsAt - now())) : 0);
  const part = (role) => root && root.querySelector('[data-role="' + role + '"]');

  function rows(list, startRank, withGain) {
    const gains = {};
    if (withGain && st.reveal) st.reveal.results.forEach(r => { gains[r.id] = r.gain; });
    const box = el('div', 'gs-board');
    list.forEach((p, i) => {
      const row = el('div', 'gs-row');
      row.append(el('span', 'gs-rank', String(startRank + i)), makeAvatar(p), el('span', 'gs-name', p.name));
      if (withGain && gains[p.id] > 0) row.append(el('span', 'gs-gain', '+' + gains[p.id]));
      row.append(el('span', 'gs-score', String(p.score)));
      box.append(row);
    });
    return box;
  }

  // Пояснення після відповіді (є у режимів «Хто зайвий» тощо)
  function whyBox() {
    const why = st.reveal && st.reveal.why;
    if (!why) return [];
    const b = el('div', 'why-box');
    b.append(el('span', 'why-l', t('whyLabel') + ': '), document.createTextNode(tx(why)));
    return [b];
  }

  function optionsGrid(reveal) {
    const grid = el('div', 'gs-opts');
    st.q.options.forEach((o, i) => {
      const d = el('div', 'gs-opt o' + i + (reveal ? (i === st.reveal.correct ? ' correct' : ' wrong') : ''));
      d.append(el('span', 'gs-letter', LETTERS[i]), el('span', 'gs-otext', tx(o)));
      if (reveal) d.append(el('span', 'gs-badge', String(st.reveal.counts[i])));
      grid.append(d);
    });
    return grid;
  }

  // Картинка питання: файл із public/img/q/ або, якщо його немає, емодзі-іконка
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

  function header() {
    const top = el('div', 'gs-top');
    top.append(el('div', 'gs-qn', t('question') + ' ' + (st.idx + 1) + ' / ' + st.total));
    const tm = el('div', 'gs-time'); tm.dataset.role = 'time'; top.append(tm);
    const bar = el('div', 'gs-bar'); const fill = el('div', 'gs-fill'); fill.dataset.role = 'fill'; bar.append(fill);
    return [top, bar];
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

  function render() {
    if (!root) return;
    root.innerHTML = '';
    if (!st) return;
    const w = el('div', 'gs');
    if (st.phase === 'countdown') {
      const c = el('div', 'gs-center');
      const n = el('div', 'gs-count'); n.dataset.role = 'count';
      c.append(introBox(st, true), el('div', 'gs-title', t('getReady')), n);
      w.append(c);
    } else if (st.phase === 'question') {
      w.append(...header(), pic(), el('h2', 'gs-q', tx(st.q.text)), optionsGrid(false));
      const f = el('div', 'gs-foot'); f.dataset.role = 'answered'; w.append(f);
    } else if (st.phase === 'reveal') {
      w.append(el('div', 'gs-top', t('question') + ' ' + (st.idx + 1) + ' / ' + st.total), pic(), el('h2', 'gs-q', tx(st.q.text)), optionsGrid(true), ...whyBox(), rows(st.board.slice(0, 5), 1, true));
    } else if (st.phase === 'final') {
      const c = el('div', 'gs-center');
      c.append(el('div', 'gs-title', '🏆 ' + t('finalTitle')));
      w.append(c, podium());
      if (st.board.length > 3) w.append(rows(st.board.slice(3, 10), 4, false));
    }
    if (st.paused) { const ov = el('div', 'pause-ov'); ov.append(el('div', 'pause-ic', '⏸'), el('div', 'pause-t', t('pausedTitle'))); w.append(ov); }
    root.append(w);
    setFoot();
    tick();
  }

  function setFoot() { const f = part('answered'); if (f && st) f.textContent = t('answered') + ': ' + st.answered + ' / ' + st.of; }

  function tick() {
    if (!st || !root) return;
    const secs = Math.ceil(remaining() / 1000);
    if (st.phase === 'question') {
      const tm = part('time'), fl = part('fill');
      if (tm) tm.textContent = secs;
      if (fl) fl.style.width = (remaining() / (st.seconds * 1000) * 100) + '%';
      if (secs !== lastBeep && secs > 0 && secs <= 5 && opts.sound) Sound.play('tick');
      lastBeep = secs;
    } else if (st.phase === 'countdown') {
      const c = part('count');
      if (c) c.textContent = secs > 0 ? secs : 'GO!';
      if (secs !== lastBeep && secs > 0 && secs <= 3 && opts.sound) Sound.play('beep');   // пищимо лише останні 3 секунди
      lastBeep = secs;
    }
  }

  function sounds(prev, s) {
    const pp = prev && prev.phase;
    if (s.phase === 'countdown') Sound.music('game');
    if (s.phase === 'question' && pp !== 'question') Sound.play('whoosh');
    if (s.phase === 'reveal' && pp !== 'reveal') Sound.play('vote');
    if (s.phase === 'final' && pp !== 'final') { Sound.music(null); Sound.play('win'); }
  }

  return {
    mount(e, o) { root = e; opts = Object.assign({ sound: true }, o || {}); setInterval(tick, 100); },
    update(s) { const prev = st; st = s; offset = s.now - Date.now(); lastBeep = null; render(); if (opts.sound) sounds(prev, s); },
    progress(p) { if (st && st.phase === 'question') { st.answered = p.answered; st.of = p.of; setFoot(); } },
    rerender: render,
    clear() { st = null; if (root) root.innerHTML = ''; }
  };
})();
