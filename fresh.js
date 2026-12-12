// Щоб питання, набори й слова не повторювалися, поки не закінчився весь банк.
// Памʼять «що вже показували» зберігається на стримера (не на кімнату), тому вона живе
// й після того, як кімнату закрили і створили нову (поки сервер не перезапустився).
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const byHost = new Map();                       // id стримера -> { seen: { ключ: Set }, at: час останнього використання }
const KEEP_MS = 12 * 3600 * 1000;               // забуваємо стримера, якщо він 12 годин нічого не грав

function seenFor(hostId) {
  const now = Date.now();
  for (const [k, v] of byHost) if (now - v.at > KEEP_MS) byHost.delete(k);
  let rec = byHost.get(hostId);
  if (!rec) { rec = { seen: {}, at: now }; byHost.set(hostId, rec); }
  rec.at = now;
  return rec.seen;
}

// Бере n елементів зі списку: спочатку ті, яких ще не було. Коли нових не вистачає,
// починає нове коло (памʼять очищується), але ті, що щойно взяті, у ньому не повторюються.
function pickFresh(room, key, list, n, idOf) {
  const seen = (room.seen[key] = room.seen[key] || new Set());
  n = Math.min(n, list.length);
  let out = shuffle(list.filter(x => !seen.has(idOf(x)))).slice(0, n);
  if (out.length < n) {
    seen.clear();
    const taken = new Set(out.map(idOf));
    out = out.concat(shuffle(list.filter(x => !taken.has(idOf(x)))).slice(0, n - out.length));
  }
  out.forEach(x => seen.add(idOf(x)));
  return out;
}

module.exports = { pickFresh, seenFor };
