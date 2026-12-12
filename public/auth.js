// Спільні функції: хто зараз увійшов, аватарки, кнопка виходу
async function loadConfig() {
  try { return await (await fetch('/api/config')).json(); } catch (e) { return { twitch: false, dev: false }; }
}
async function loadMe() {
  try { return (await (await fetch('/api/me')).json()).user; } catch (e) { return null; }
}

function makeAvatar(p, big) {
  let el;
  if (p.avatar) {
    el = document.createElement('img');
    el.src = p.avatar;
    el.alt = '';
  } else {
    el = document.createElement('span');
    el.textContent = (p.name || '?').trim().charAt(0).toUpperCase();
  }
  el.className = 'avatar' + (big ? ' lg' : '');
  return el;
}

function renderUserbox(user) {
  const box = document.getElementById('userbox');
  if (!box) return;
  box.innerHTML = '';
  if (!user) return;
  const box2 = document.createElement('div');
  box2.className = 'userbox';
  box2.appendChild(makeAvatar(user));
  const nm = document.createElement('span');
  nm.textContent = user.name;
  box2.appendChild(nm);
  const out = document.createElement('button');
  out.dataset.i18n = 'logout';
  out.textContent = t('logout');
  out.addEventListener('click', async () => {
    await fetch('/auth/logout', { method: 'POST' });
    location.href = 'index.html';
  });
  box2.appendChild(out);
  box.appendChild(box2);
}

function goLogin() {
  location.href = 'index.html?return=' + encodeURIComponent(location.pathname + location.search);
}
