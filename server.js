const express = require('express');
const http = require('http');
const session = require('express-session');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Server } = require('socket.io');
const quizFactory = require('./quiz');
const partyFactory = require('./party');
const { seenFor } = require('./fresh');

// ---------- Налаштування (config.json, або змінні середовища на хостингу) ----------
const cfg = { twitchClientId: '', twitchClientSecret: '', baseUrl: 'http://localhost:3000', devMode: false, sessionSecret: 'change-me', reportUrl: '', reportSecret: '' };
try {
  Object.assign(cfg, JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8')));
} catch (e) {
  console.log('Не вдалося прочитати config.json, беру налаштування за замовчуванням');
}
if (process.env.TWITCH_CLIENT_ID) cfg.twitchClientId = process.env.TWITCH_CLIENT_ID;
if (process.env.TWITCH_CLIENT_SECRET) cfg.twitchClientSecret = process.env.TWITCH_CLIENT_SECRET;
if (process.env.BASE_URL) cfg.baseUrl = process.env.BASE_URL;
if (process.env.DEV_MODE) cfg.devMode = process.env.DEV_MODE === '1';
if (process.env.SESSION_SECRET) cfg.sessionSecret = process.env.SESSION_SECRET;
if (process.env.REPORT_URL) cfg.reportUrl = process.env.REPORT_URL;
if (process.env.REPORT_SECRET) cfg.reportSecret = process.env.REPORT_SECRET;
cfg.baseUrl = cfg.baseUrl.replace(/\/+$/, '');
const twitchOn = !!(cfg.twitchClientId && cfg.twitchClientSecret);
if (twitchOn && cfg.twitchClientId === cfg.twitchClientSecret) {
  console.log('!!! УВАГА: twitchClientId і twitchClientSecret однакові. Це помилка: Client Secret треба створити кнопкою «New Secret» у dev.twitch.tv/console.');
}

const GAME_IDS = ['quick', 'cs', 'odd', 'blank', 'film', 'sort', 'story', 'meme', 'draw', 'night'];

// Сколько ждать стримера после обрыва связи / обновления страницы, прежде чем закрыть комнату.
// Пока ждём, игра стоит на паузе, а игроки остаются в комнате.
const HOST_GRACE_MS = parseInt(process.env.HOST_GRACE_MS) || 5 * 60 * 1000; // по умолчанию 5 минут

// ---------- Express + сесії ----------
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const quiz = quizFactory(io);
const DEV_GAMES = ['meme']; // «В розробці»: сервер не дає запустити (прибери назву зі списку, щоб увімкнути)
const party = partyFactory(io, quiz, DEV_GAMES);
// Яка «машина» керує поточною грою: вікторина (quick, cs) чи режими з party.js
const QUIZ_GAMES = ['quick', 'cs', 'odd', 'blank', 'film'];
const E = (room) => (room.run && room.run.kind === 'quiz' ? quiz : party);
const stateFor = (room, pid) => (room.run.kind === 'quiz' ? quiz.publicState(room) : party.view(room, pid));

app.set('trust proxy', 1);
app.use(express.json());
const sessionMw = session({
  secret: cfg.sessionSecret,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600 * 1000, secure: cfg.baseUrl.startsWith('https') }
});
app.use(sessionMw);
io.engine.use(sessionMw); // ті самі сесії доступні і в сокетах

function safeReturn(p) {
  return typeof p === 'string' && p.startsWith('/') && !p.startsWith('//') && !p.includes('\\') ? p : '/';
}

app.get('/api/config', (req, res) => res.json({ twitch: twitchOn, dev: cfg.devMode }));
app.get('/api/me', (req, res) => res.json({ user: req.session.user || null }));

// ---------- Вхід через Twitch ----------
app.get('/auth/twitch', (req, res) => {
  if (!twitchOn) return res.status(400).send('Twitch не налаштовано. Див. README.txt');
  const state = crypto.randomBytes(16).toString('hex');
  req.session.oauthState = state;
  req.session.returnTo = safeReturn(req.query.return);
  const url = 'https://id.twitch.tv/oauth2/authorize?' + new URLSearchParams({
    client_id: cfg.twitchClientId,
    redirect_uri: cfg.baseUrl + '/auth/twitch/callback',
    response_type: 'code',
    scope: '',
    state
  });
  req.session.save(() => res.redirect(url));
});

app.get('/auth/twitch/callback', async (req, res) => {
  const { code, state, error } = req.query;
  if (error || !code || !state || state !== req.session.oauthState) return res.redirect('/?error=login');
  try {
    const tokenRes = await fetch('https://id.twitch.tv/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: cfg.twitchClientId,
        client_secret: cfg.twitchClientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: cfg.baseUrl + '/auth/twitch/callback'
      })
    });
    const token = await tokenRes.json();
    if (!token.access_token) {
      const msg = String(token.message || '');
      let hint = '';
      if (/client secret/i.test(msg)) hint = ' → Неправильний Client Secret. Створи новий кнопкою «New Secret» у dev.twitch.tv/console.';
      else if (/redirect/i.test(msg)) hint = ' → Redirect URL не збігається. У консолі Twitch має бути точно: ' + cfg.baseUrl + '/auth/twitch/callback';
      else if (/invalid client/i.test(msg)) hint = ' → Неправильний Client ID.';
      throw new Error('Twitch не дав токен: ' + JSON.stringify(token) + hint);
    }
    const userRes = await fetch('https://api.twitch.tv/helix/users', {
      headers: { Authorization: 'Bearer ' + token.access_token, 'Client-Id': cfg.twitchClientId }
    });
    const u = (await userRes.json()).data[0];
    req.session.user = { id: 'twitch:' + u.id, name: u.display_name, avatar: u.profile_image_url || '', dev: false };
    const back = safeReturn(req.session.returnTo);
    delete req.session.oauthState;
    delete req.session.returnTo;
    req.session.save(() => res.redirect(back));
  } catch (e) {
    console.error('Помилка входу через Twitch:', e.message);
    res.redirect('/?error=login');
  }
});

// ---------- Тестовий вхід (тільки якщо devMode: true) ----------
app.post('/auth/dev', (req, res) => {
  if (!cfg.devMode) return res.status(403).json({ error: 'dev_off' });
  const name = String((req.body && req.body.name) || '').trim().slice(0, 16);
  if (!name) return res.status(400).json({ error: 'no_name' });
  req.session.user = { id: 'dev:' + name.toLowerCase(), name, avatar: '', dev: true };
  req.session.save(() => res.json({ ok: true }));
});

app.post('/auth/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

// ---------- «Повідомити про проблему» ----------
// Жалоба всегда пишется в data/reports.log (резерв), а если в config.json указан reportUrl,
// ещё и отправляется в Google Apps Script, который дописывает её в Google Документ.
const reportHits = new Map(); // ip -> времена последних жалоб (простая защита от спама)
const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

app.post('/api/report', async (req, res) => {
  const b = req.body || {};
  const text = clean(b.text, 2000);
  if (text.length < 5) return res.status(400).json({ error: 'too_short' });

  const now = Date.now();
  const hits = (reportHits.get(req.ip) || []).filter(t => now - t < 10 * 60 * 1000);
  if (hits.length >= 5) return res.status(429).json({ error: 'too_many' });
  hits.push(now);
  reportHits.set(req.ip, hits);

  const u = req.session.user;
  const report = {
    time: new Date().toISOString(),
    text,
    user: u ? u.name : '',
    role: ['streamer', 'player', 'visitor'].includes(b.role) ? b.role : 'visitor',
    page: clean(b.page, 100),
    game: clean(b.game, 20),
    room: clean(b.room, 8),
    lang: clean(b.lang, 5),
    agent: clean(req.get('user-agent'), 200)
  };

  // 1) локальный резерв
  fs.appendFile(path.join(__dirname, 'data', 'reports.log'), JSON.stringify(report) + '\n', (e) => {
    if (e) console.error('Не удалось записать data/reports.log:', e.message);
  });

  // 2) отправка в Google (если настроено)
  let sent = false;
  if (cfg.reportUrl) {
    try {
      const r = await fetch(cfg.reportUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(Object.assign({ secret: cfg.reportSecret }, report)),
        redirect: 'follow',
        signal: AbortSignal.timeout(10000)
      });
      const answer = (await r.text()).trim();
      sent = r.ok && answer === 'ok';
      if (!sent) console.error('Google не принял жалобу:', r.status, answer.slice(0, 200));
    } catch (e) {
      console.error('Не удалось отправить жалобу в Google:', e.message);
    }
  }
  res.json({ ok: true, sent });
});

app.use(express.static('public'));

// ---------- Кімнати ----------
const rooms = {};
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const BOT_NAMES = ['Олег', 'Марічка', 'Тарас', 'Соломія', 'Дмитро', 'Оксана', 'Богдан', 'Влад', 'Іра', 'Макс', 'Наталка', 'Юрко'];

function makeCode() {
  let code;
  do {
    code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
  } while (rooms[code]);
  return code;
}

function metaOf(room, code) {
  return { code, game: room.game, hideCode: !!room.hideCode, playing: !!room.run, hostAway: !!room.hostAway, hostPlays: !!room.hostPlays };
}
function sendMeta(code) {
  const room = rooms[code];
  if (room) io.to(code).emit('room:meta', metaOf(room, code));
}

function sendPlayers(code) {
  const room = rooms[code];
  if (!room) return;
  io.to(code).emit('room:players', room.players.map(p => ({ id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, host: p.id === room.hostUserId })));
}

function closeRoom(code) {
  const room = rooms[code];
  if (!room) return;
  clearTimeout(room.closeTimer);
  party.stop(code, room, true);
  io.to(code).emit('room:closed');
  delete rooms[code];
}

io.on('connection', (socket) => {
  const user = socket.request.session && socket.request.session.user;

  socket.on('host:create', (data, cb) => {
    if (typeof cb !== 'function') return;
    if (!user) return cb({ error: 'auth' });
    const game = data && data.game;
    if (!GAME_IDS.includes(game)) return cb({ error: 'bad_game' });

    // Стример вернулся (обновил страницу или пропала связь): отдаём ему его же комнату
    const oldCode = String((data && data.resume) || '').toUpperCase();
    const prev = rooms[oldCode];
    if (prev && prev.hostUserId === user.id && prev.game === game) {
      clearTimeout(prev.closeTimer);
      prev.closeTimer = null;
      const oldSock = io.sockets.sockets.get(prev.host);
      if (oldSock && oldSock.id !== socket.id) oldSock.data.isHost = false; // старая вкладка больше не управляет
      prev.host = socket.id;
      prev.hostAway = false;
      socket.data.room = oldCode;
      socket.data.isHost = true;
      socket.join(oldCode);
      cb({ code: oldCode, game, resumed: true });
      sendMeta(oldCode);
      sendPlayers(oldCode);
      if (prev.run) E(prev).refresh(oldCode, prev); // игра остаётся на паузе, стример сам нажмёт «Продолжить»
      return;
    }

    const code = makeCode();
    rooms[code] = { host: socket.id, hostUserId: user.id, hostAway: false, hostPlays: false, closeTimer: null, game, players: [], botCount: 0, hideCode: true, run: null, seen: seenFor(user.id) };
    socket.data.room = code;
    socket.data.isHost = true;
    socket.join(code);
    cb({ code, game });
    sendMeta(code);
  });

  socket.on('player:join', (data, cb) => {
    if (typeof cb !== 'function') return;
    if (!user) return cb({ error: 'auth' });
    const code = String((data && data.code) || '').toUpperCase().trim();
    const room = rooms[code];
    if (!room) return cb({ error: 'no_room' });
    // Стример обрав «Тільки дивлюсь»: зі свого акаунта в свою кімнату як гравець він не заходить
    if (user.id === room.hostUserId && !room.hostPlays) return cb({ error: 'host_watch' });
    // Той самий акаунт зайшов вдруге (оновив сторінку): замінюємо старе з'єднання
    room.players = room.players.filter(p => p.id !== user.id);
    if (room.players.length >= 50) return cb({ error: 'room_full' });
    room.players.push({ sid: socket.id, id: user.id, name: user.name, avatar: user.avatar });
    socket.data.room = code;
    socket.join(code);
    sendPlayers(code);
    socket.emit('room:meta', metaOf(room, code));
    if (room.run) socket.emit('game:state', stateFor(room, user.id));
    const mine = room.run && room.run.kind === 'quiz' && room.run.phase === 'question' ? room.run.answers[user.id] : null;
    cb({ ok: true, game: room.game, myChoice: mine ? mine.choice : -1 });
  });

  // Керування грою (тільки стример)
  const hostRoom = () => (socket.data.isHost ? rooms[socket.data.room] : null);
  // Стример сам нажал «выйти»: закрываем комнату сразу, без ожидания
  socket.on('host:close', (cb) => {
    if (!socket.data.isHost) return;
    closeRoom(socket.data.room);
    if (typeof cb === 'function') cb();
  });
  // Стример обирає: грає сам чи лише дивиться (міняти можна тільки в лобі, поки гра не почалась)
  socket.on('host:setPlay', (v) => {
    const r = hostRoom();
    if (!r || r.run) return;
    r.hostPlays = !!v;
    if (!r.hostPlays) {
      const me = r.players.find(p => p.id === r.hostUserId);
      if (me) {
        r.players = r.players.filter(p => p.id !== r.hostUserId);
        if (me.sid) io.to(me.sid).emit('room:hostwatch');
        sendPlayers(socket.data.room);
      }
    }
    sendMeta(socket.data.room);
  });
  socket.on('host:setCodeHidden', (v) => { const r = hostRoom(); if (r) { r.hideCode = !!v; sendMeta(socket.data.room); } });
  socket.on('host:start', (data, cb) => {
    if (typeof cb !== 'function') cb = () => {};
    const r = hostRoom();
    if (!r) return cb({ error: 'auth' });
    if (DEV_GAMES.includes(r.game)) return cb({ error: 'in_dev' });
    const res = (QUIZ_GAMES.includes(r.game) ? quiz : party).start(socket.data.room, r, data || {});
    if (!res.error) sendMeta(socket.data.room);
    cb(res);
  });
  socket.on('host:skip', () => {
    const r = hostRoom();
    if (!r || !r.run) return;
    if (r.night && r.run.phase === 'final') return party.nightAdvance(socket.data.room, r); // «Вечір ігор»: до наступної гри
    E(r).skip(socket.data.room, r);
  });
  socket.on('host:pause', () => { const r = hostRoom(); if (r && r.run) E(r).pause(socket.data.room, r); });
  socket.on('host:resume', () => { const r = hostRoom(); if (r && r.run) E(r).resume(socket.data.room, r); });
  socket.on('host:stop', () => { const r = hostRoom(); if (r) { party.stop(socket.data.room, r); sendMeta(socket.data.room); } });

  // Відповідь гравця
  socket.on('player:answer', (data) => {
    const code = socket.data.room, room = rooms[code];
    if (!room || socket.data.isHost) return;
    const p = room.players.find(x => x.sid === socket.id);
    if (p && room.run && room.run.kind === 'quiz') quiz.answer(code, room, p.id, data && data.choice);
  });
  // Відповіді гравців у режимах party.js: сортування, текст, голос, здогадка
  socket.on('player:input', (data) => {
    const code = socket.data.room, room = rooms[code];
    if (!room || socket.data.isHost || !room.run) return;
    const p = room.players.find(x => x.sid === socket.id);
    if (p) party.input(code, room, p.id, data);
  });
  // Штрихи малюнка від того, хто малює
  socket.on('player:draw', (op) => {
    const code = socket.data.room, room = rooms[code];
    if (!room || socket.data.isHost || !room.run) return;
    const p = room.players.find(x => x.sid === socket.id);
    if (p) party.drawOp(code, room, p.id, op, socket);
  });

  // Інструменти для тестування: тільки стример і тільки в devMode
  socket.on('host:addBot', (data) => {
    if (!cfg.devMode || !socket.data.isHost) return;
    const room = rooms[socket.data.room];
    if (!room) return;
    const count = Math.min(Math.max(parseInt(data && data.count) || 1, 1), 10);
    for (let i = 0; i < count && room.players.length < 50; i++) {
      const n = ++room.botCount;
      const base = BOT_NAMES[(n - 1) % BOT_NAMES.length];
      const suffix = n > BOT_NAMES.length ? ' ' + Math.ceil(n / BOT_NAMES.length) : '';
      room.players.push({ sid: null, id: 'bot:' + socket.data.room + ':' + n, name: base + suffix, avatar: '', bot: true });
    }
    sendPlayers(socket.data.room);
  });

  socket.on('host:clearBots', () => {
    if (!cfg.devMode || !socket.data.isHost) return;
    const room = rooms[socket.data.room];
    if (!room) return;
    room.players = room.players.filter(p => !p.bot);
    sendPlayers(socket.data.room);
  });

  socket.on('disconnect', () => {
    const code = socket.data.room;
    const room = rooms[code];
    if (!room) return;
    if (socket.data.isHost) {
      if (room.host !== socket.id) return; // это уже заменённое соединение, комната у новой вкладки
      // Не выгоняем игроков: ставим игру на паузу и ждём возвращения стримера
      room.hostAway = true;
      if (room.run) E(room).pause(code, room);
      sendMeta(code);
      clearTimeout(room.closeTimer);
      room.closeTimer = setTimeout(() => closeRoom(code), HOST_GRACE_MS);
    } else {
      room.players = room.players.filter(p => p.sid !== socket.id);
      sendPlayers(code);
      if (room.run) E(room).check(code, room);
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log('Сервер запущено: http://localhost:' + PORT);
  console.log('Вхід через Twitch: ' + (twitchOn ? 'увімкнено' : 'НЕ налаштовано (див. README.txt)'));
  if (twitchOn) console.log('Адреса для Twitch (OAuth Redirect URL у консолі розробника має бути точно такою): ' + cfg.baseUrl + '/auth/twitch/callback');
  console.log('Жалоби в Google Таблицю: ' + (cfg.reportUrl ? 'увімкнено' : 'вимкнено, пишуться лише в data/reports.log'));
  console.log('Тестовий режим: ' + (cfg.devMode ? 'увімкнено' : 'вимкнено'));
});
