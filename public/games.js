// Список ігор. Щоб змінити опис, правила, час або додати гру — правимо тут.
const GAMES = [
  { id: 'quick', emoji: '⚡', colors: ['#ff9a1f', '#d4145a'], kind: 'short', min: '8–10',
    uk: { name: 'Хто швидше', desc: '10 питань, по 4 варіанти відповіді. Чим швидше відповіси правильно, тим більше очок.',
      rules: ['На екрані з’являється питання і 4 варіанти відповіді.', 'Обери відповідь на своєму телефоні якомога швидше.', 'Чим швидша правильна відповідь, тим більше очок.', 'Після 10 питань перемагає той, у кого найбільше очок.'] },
    en: { name: 'Who’s Faster', desc: '10 questions with 4 answers each. The faster you answer correctly, the more points you get.',
      rules: ['A question with 4 answers appears on screen.', 'Pick an answer on your phone as fast as you can.', 'The faster a correct answer, the more points.', 'After 10 questions the highest score wins.'] } },
  { id: 'cs', emoji: '🔫', colors: ['#f0a500', '#2f3347'], kind: 'short', min: '10',
    uk: { name: 'CS-вікторина', desc: 'Питання про Counter-Strike і кіберспорт: мажори, команди, гравці, карти, зброя та скіни. Чотири варіанти відповіді і різні рівні складності: від новачка до ветерана.',
      rules: ['На екрані з’являється питання про CS або кіберспорт.', 'Обери один із 4 варіантів на телефоні.', 'Швидка правильна відповідь дає більше очок.', 'Стрімер обирає рівень складності: новачок, фанат або ветеран.'] },
    en: { name: 'CS Quiz', desc: 'Questions about Counter-Strike and esports: majors, teams, players, maps, weapons and skins. Four answers per question and several difficulty levels, from newbie to veteran.',
      rules: ['A question about CS or esports appears on screen.', 'Pick one of 4 answers on your phone.', 'A fast correct answer gives more points.', 'The streamer picks the difficulty: newbie, fan or veteran.'] } },
  { id: 'sort', emoji: '📊', colors: ['#00c2a8', '#1b4fd8'], kind: 'short', min: '8–10',
    uk: { name: 'Сортування', desc: 'Тобі показують 5 предметів і критерій, наприклад дату виходу чи ціну. Розстав їх у правильному порядку перетягуванням. Очки залежать від точності та швидкості.',
      rules: ['На екрані 5 предметів і критерій, наприклад «від найдешевшого до найдорожчого».', 'Перетягни предмети на телефоні в потрібний порядок.', 'Натисни «Готово». Очки залежать від того, скільки предметів стоїть на своїх місцях.', 'Швидкість дає бонус до очок.'] },
    en: { name: 'Sorting', desc: 'You get 5 items and a criterion, such as release date or price. Drag them into the correct order. Points depend on accuracy and speed.',
      rules: ['5 items and a criterion appear, for example “cheapest to most expensive”.', 'Drag the items into the right order on your phone.', 'Press “Done”. Points depend on how many items are in the right place.', 'Speed gives a bonus.'] } },
  { id: 'story', emoji: '📖', colors: ['#b44cff', '#ff4f9a'], kind: 'medium', min: '12–15',
    uk: { name: 'Придумай історію', desc: 'Кожен отримує початок історії і дописує одне речення, бачачи лише попереднє. Історії передаються по колу. Наприкінці зачитують повні версії, і всі голосують за найсмішнішу.',
      rules: ['Кожен отримує початок історії.', 'Допиши одне речення за 40–60 секунд.', 'Історія йде далі: наступний гравець бачить лише твоє речення.', 'Коли історії повернулися до авторів, їх зачитують на екрані, і всі голосують за найсмішнішу.'] },
    en: { name: 'Make a Story', desc: 'Everyone gets a story opening and adds one sentence, seeing only the previous one. Stories are passed around. At the end the full versions are read out and everyone votes for the funniest.',
      rules: ['Everyone gets a story opening.', 'Add one sentence within 40–60 seconds.', 'The story moves on: the next player sees only your sentence.', 'When the stories return to their authors, they are read out and everyone votes for the funniest.'] } },
  { id: 'meme', emoji: '🖼️', colors: ['#ffcf33', '#ff6b2c'], kind: 'medium', min: '15–20', dev: true, // dev: true = «В розробці», кімнату створити не можна (щоб увімкнути, прибери цей рядок)
   
    uk: { name: 'Меми-підписи', desc: 'Показується картинка-мем без тексту. Кожен вигадує підпис, потім підписи з’являються анонімно, і всі голосують за найсмішніший. За свій голосувати не можна. Перемагає той, у кого найбільше голосів.',
      rules: ['На екрані з’являється картинка без підпису.', 'Протягом 45–60 секунд вигадай смішний підпис.', 'Підписи показуються анонімно. Голосуй за найсмішніший.', 'За свій підпис голосувати не можна. Більше голосів дає більше очок, а автора розкривають після голосування.'] },
    en: { name: 'Meme Captions', desc: 'A meme picture appears without text. Everyone writes a caption, captions are shown anonymously and everyone votes for the funniest. You can’t vote for your own. Most votes wins.',
      rules: ['A picture without a caption appears on screen.', 'You have 45–60 seconds to write a funny caption.', 'Captions are shown anonymously. Vote for the funniest.', 'You can’t vote for your own. More votes means more points, and the author is revealed after voting.'] } },
  { id: 'draw', emoji: '🎨', colors: ['#36d1dc', '#5b86e5'], kind: 'long', min: '20–25',
    uk: { name: 'Вгадай малюнок', desc: 'Гравці по черзі малюють загадане слово, решта вгадує. Чим швидше вгадав, тим більше очок. Малюючий теж отримує очки, якщо його малюнок вгадали.',
      rules: ['Гравці малюють по черзі. Художник бачить слово, решта його не бачить.', 'Малюй пальцем або мишкою за 60–90 секунд.', 'Решта вгадує слово, вводячи його у поле.', 'Чим швидше вгадав, тим більше очок. Художник теж отримує очки за вгаданий малюнок.'] },
    en: { name: 'Draw & Guess', desc: 'Players take turns drawing a secret word while the others guess. The faster you guess, the more points. The artist also earns points when their drawing is guessed.',
      rules: ['Players draw in turns. The artist sees the word, the others do not.', 'Draw with your finger or mouse within 60–90 seconds.', 'Everyone else guesses the word by typing it in.', 'The faster you guess, the more points. The artist also earns points for a guessed drawing.'] } },
  { id: 'night', emoji: '🏆', colors: ['#9146ff', '#00e5c3'], kind: 'long', min: '30',
    uk: { name: 'Вечір ігор', desc: 'Стрімер обирає 3 ігри, вони йдуть підряд, а очки за місця підсумовуються. Наприкінці з’являється загальний переможець вечора.',
      rules: ['Стрімер обирає 3 ігри.', 'Ігри йдуть одна за одною.', 'За кожну гру дають очки за місце: 1-ше місце 10 очок, 2-ге 7, 3-тє 5 і так далі.', 'Очки підсумовуються, і наприкінці називають переможця вечора.'] },
    en: { name: 'Game Night', desc: 'The streamer picks 3 games that run back to back, and points for placements add up. At the end the overall winner of the night is announced.',
      rules: ['The streamer picks 3 games.', 'The games run one after another.', 'Each game gives points for placement: 1st place 10 points, 2nd 7, 3rd 5 and so on.', 'Points add up, and the winner of the night is announced at the end.'] } }
];

function gameById(id) { return GAMES.find(g => g.id === id); }

// Картинка гри: спершу img/<id>.png (твоя), потім img/<id>.svg (готова), інакше емодзі на кольоровому фоні
function gameArt(g) {
  const art = document.createElement('div');
  art.className = 'art';
  art.style.background = 'linear-gradient(135deg,' + g.colors[0] + ',' + g.colors[1] + ')';
  const em = document.createElement('span'); em.className = 'emoji'; em.textContent = g.emoji; art.appendChild(em);
  const img = document.createElement('img'); img.alt = '';
  let triedSvg = false;
  img.onerror = () => { if (!triedSvg) { triedSvg = true; img.src = 'img/' + g.id + '.svg'; } else img.remove(); };
  img.src = 'img/' + g.id + '.png';
  art.appendChild(img);
  return art;
}

// Опис і правила гри в лобі та на екрані гравця
function fillGameInfo(g, descEl, rulesEl) {
  descEl.textContent = g[lang].desc;
  rulesEl.innerHTML = '';
  g[lang].rules.forEach(r => { const li = document.createElement('li'); li.textContent = r; rulesEl.appendChild(li); });
}

// Код кімнати, який можна ховати (вибір запам'ятовується)
function initCodeToggle(el, btn, onToggle, persist = true) {
  // Код спочатку прихований. Стример (persist=false) щоразу починає з прихованого коду.
  let code = '', hidden = persist ? localStorage.getItem('hideCode') !== '0' : true;
  function paint() {
    el.textContent = code ? (hidden ? '••••' : code) : '····';
    btn.textContent = (hidden ? '👁 ' : '🙈 ') + t(hidden ? 'showCode' : 'hideCode');
  }
  btn.addEventListener('click', () => { hidden = !hidden; if (persist) localStorage.setItem('hideCode', hidden ? '1' : '0'); paint(); if (onToggle) onToggle(hidden); });
  paint();
  return { set(c) { code = c; paint(); }, paint, isHidden: () => hidden };
}

// Смужка «Вечір ігор · 2 / 3 · гра» над екраном гри (для вікторин і режимів, які йдуть усередині вечора)
function updateNightStrip(el, st) {
  const g = st && st.night && st.kind !== 'night' ? gameById(st.night.game) : null;
  el.style.display = g ? 'block' : 'none';
  if (g) el.textContent = '🏆 ' + t('nightStrip') + ' · ' + st.night.step + ' / ' + st.night.of + ' · ' + g.emoji + ' ' + g[lang].name;
}
