// Кнопка и окно «Повідомити про проблему». Подключается на всех страницах:
// сама добавляет ссылку в подвал и отправляет жалобу на /api/report.
(function () {
  const path = location.pathname;
  const params = new URLSearchParams(location.search);
  const role = path.endsWith('/host.html') ? 'streamer' : path.endsWith('/play.html') ? 'player' : 'visitor';
  let overlay = null;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Откуда пришла жалоба: страница, игра, код комнаты (если виден)
  function context() {
    let room = (params.get('room') || '').toUpperCase();
    if (!room) {
      const c = document.getElementById('roomCode');
      if (c && /^[A-Z]{4}$/.test(c.textContent.trim())) room = c.textContent.trim();
    }
    return { role, page: path, game: params.get('game') || '', room, lang: (typeof lang !== 'undefined' ? lang : '') };
  }

  function close() { if (overlay) { overlay.remove(); overlay = null; } }

  function open() {
    if (overlay) return;
    overlay = el('div', 'rep-ov');
    overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });

    const box = el('div', 'rep-box');
    const title = el('h2', '', t('reportTitle'));
    const hint = el('p', 'muted', t('reportHint'));
    const ta = el('textarea', 'rep-text');
    ta.maxLength = 2000;
    ta.rows = 6;
    ta.placeholder = t('reportPlaceholder');
    const msg = el('p', 'error', '');
    const row = el('div', 'row');
    const send = el('button', 'btn small', t('reportSend'));
    const cancel = el('button', 'btn ghost small', t('reportCancel'));
    row.append(send, cancel);
    box.append(title, hint, ta, msg, row);
    overlay.append(box);
    document.body.append(overlay);
    ta.focus();

    cancel.addEventListener('click', close);
    send.addEventListener('click', async () => {
      const text = ta.value.trim();
      if (text.length < 5) { msg.className = 'error'; msg.textContent = t('reportTooShort'); return; }
      send.disabled = true;
      msg.className = 'muted center';
      msg.textContent = t('reportSending');
      try {
        const r = await fetch('/api/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Object.assign({ text }, context()))
        });
        if (r.ok) {
          ta.disabled = true;
          msg.className = 'ok-msg';
          msg.textContent = t('reportThanks');
          cancel.textContent = 'OK';
          send.style.display = 'none';
          return;
        }
        msg.className = 'error';
        msg.textContent = t(r.status === 429 ? 'reportTooMany' : r.status === 400 ? 'reportTooShort' : 'reportFail');
      } catch (e) {
        msg.className = 'error';
        msg.textContent = t('reportFail');
      }
      send.disabled = false;
    });
  }

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });

  // Ссылка в подвале страницы
  const footer = document.querySelector('.footer');
  if (footer) {
    const btn = el('button', 'report-link');
    btn.type = 'button';
    btn.dataset.i18n = 'reportProblem';
    btn.textContent = t('reportProblem');
    btn.addEventListener('click', open);
    footer.append(el('br'), btn);
  }
})();
