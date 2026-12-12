// Список ігор. Щоб змінити опис, правила, час або додати гру — правимо тут.
const GAMES = [
  { id: 'quick', emoji: '⚡', colors: ['#ff9a1f', '#d4145a'], kind: 'short', min: '8–10',
    uk: { name: 'Хто швидше', desc: '10 питань, по 4 варіанти відповіді. Чим швидше відповіси правильно, тим більше очок.',
      rules: ['Дивись на великий екран стримера: там з’явиться питання і 4 варіанти відповіді (A, B, C, D).', 'На телефоні натисни кнопку з тією відповіддю, яку вважаєш правильною. Змінити відповідь після натискання не можна.', 'Відповідай швидко: за правильну відповідь дають 500–1000 очок, і чим менше секунд минуло, тим більше очок. Кілька правильних підряд дають бонус.', 'Після відповіді на екрані покажуть правильний варіант. Перемагає той, хто набрав найбільше очок за всі питання.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні, увійди через Twitch і дочекайся початку. Нічого вводити не треба, лише натискати відповіді.' },
    en: { name: 'Who’s Faster', desc: '10 questions with 4 answers each. The faster you answer correctly, the more points you get.',
      rules: ['Watch the streamer’s big screen: a question with 4 answers (A, B, C, D) appears.', 'On your phone tap the answer you think is correct. You cannot change it after tapping.', 'Be fast: a correct answer gives 500–1000 points, and the sooner you answer, the more you get. Several correct answers in a row give a bonus.', 'After each question the correct answer is shown. The highest total score wins.'], ready: 'Before the start: open the room link on your phone, sign in with Twitch and wait. You do not need to type anything, just tap answers.' } },
  { id: 'cs', emoji: '🔫', colors: ['#f0a500', '#2f3347'], kind: 'short', min: '10',
    uk: { name: 'CS-вікторина', desc: 'Питання про Counter-Strike і кіберспорт: мажори, команди, гравці, карти, зброя та скіни. Чотири варіанти відповіді і різні рівні складності: від новачка до ветерана.',
      rules: ['Дивись на великий екран: там з’явиться питання про Counter-Strike або кіберспорт і 4 варіанти відповіді.', 'На телефоні натисни одну відповідь. Змінити її після натискання не можна.', 'Чим швидше даєш правильну відповідь, тим більше очок (500–1000). Серія правильних відповідей дає бонус.', 'Рівень складності обирає стример у лобі: новачок, фанат або ветеран. Перемагає той, у кого найбільше очок.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch. Нічого вводити не треба, лише натискати відповіді.' },
    en: { name: 'CS Quiz', desc: 'Questions about Counter-Strike and esports: majors, teams, players, maps, weapons and skins. Four answers per question and several difficulty levels, from newbie to veteran.',
      rules: ['Watch the big screen: a question about Counter-Strike or esports appears with 4 answers.', 'On your phone tap one answer. You cannot change it after tapping.', 'The faster you answer correctly, the more points (500–1000). A streak of correct answers gives a bonus.', 'The streamer picks the difficulty in the lobby: newbie, fan or veteran. The highest score wins.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch. You do not need to type anything, just tap answers.' } },
  { id: 'odd', emoji: '🕵️', colors: ['#ff5f6d', '#7b2ff7'], kind: 'short', min: '8–10',
    uk: { name: 'Хто зайвий', desc: 'Чотири ніки кіберспортсменів: троє з них чимось об’єднані, а один зайвий. Знайди зайвого швидше за інших.',
      rules: ['На екрані з’являться ніки чотирьох кіберспортсменів.', 'Троє з них мають щось спільне: країну, команду, роль у грі чи навіть цифру в нікнеймі. Один — зайвий.', 'На телефоні натисни нікнейм зайвого. Змінити відповідь після натискання не можна.', 'Правильна відповідь дає 500–1000 очок (чим швидше, тим більше), а після раунду показують, що об’єднувало трьох інших.'] },
    en: { name: 'Odd One Out', desc: 'Four esports nicknames: three of them have something in common and one does not. Spot the odd one faster than everyone else.',
      rules: ['Nicknames of four esports players appear on screen.', 'Three of them share something: a country, a team, a role in the game or even a digit in the nickname. One is the odd one out.', 'On your phone tap the nickname of the odd one. You cannot change the answer after tapping.', 'A correct answer gives 500–1000 points (faster is better), and after each round the game shows what united the other three.'] } },
  { id: 'blank', emoji: '🧩', colors: ['#43cea2', '#185a9d'], kind: 'short', min: '8–10',
    uk: { name: 'Пропущене слово', desc: 'У фразі пропущено слово. Обери правильне з чотирьох варіантів: прислів’я, цитати з ігор і фільмів.',
      rules: ['На екрані з’явиться фраза, у якій пропущено одне слово (___).', 'Це може бути прислів’я, цитата з відеогри або з фільму.', 'На телефоні натисни слово, яке підходить. Змінити відповідь після натискання не можна.', 'Правильна відповідь дає 500–1000 очок, а швидкість і серія правильних відповідей дають бонус.'] },
    en: { name: 'Missing Word', desc: 'A word is missing from a phrase. Pick the right one out of four: proverbs and quotes from games and movies.',
      rules: ['A phrase with one missing word (___) appears on screen.', 'It can be a proverb or a quote from a video game or a movie.', 'On your phone tap the word that fits. You cannot change the answer after tapping.', 'A correct answer gives 500–1000 points, and speed and a streak of correct answers add a bonus.'] } },
  { id: 'film', emoji: '🎬', colors: ['#f7971e', '#c33764'], kind: 'short', min: '10–12',
    uk: { name: 'Вгадай фільм за описом', desc: 'Короткий переказ сюжету без назви та імен героїв. Обери правильну назву фільму чи мультфільму з чотирьох.',
      rules: ['На екрані з’явиться короткий опис сюжету без назви фільму та імен героїв.', 'Прочитай його і вгадай, про який фільм чи мультфільм ідеться.', 'На телефоні натисни правильну назву з чотирьох. Змінити відповідь після натискання не можна.', 'Правильна відповідь дає 500–1000 очок: чим швидше, тим більше.'] },
    en: { name: 'Guess the Movie', desc: 'A short retelling of the plot without the title or character names. Pick the right movie or cartoon out of four.',
      rules: ['A short plot description without the title or character names appears on screen.', 'Read it and work out which movie or cartoon it is.', 'On your phone tap the right title out of four. You cannot change the answer after tapping.', 'A correct answer gives 500–1000 points: the faster, the more.'] } },
  { id: 'sort', emoji: '📊', colors: ['#00c2a8', '#1b4fd8'], kind: 'short', min: '8–10',
    uk: { name: 'Сортування', desc: 'Тобі показують 5 предметів і критерій, наприклад дату виходу чи ціну. Розстав їх у правильному порядку кнопками ▲ і ▼. Очки залежать від точності та швидкості.',
      rules: ['На екрані з’являться 5 предметів і правило, за яким їх треба розставити, наприклад «від меншого до більшого» або «від першого кроку до останнього».', 'На телефоні пересувай предмети кнопками ▲ і ▼, поки порядок не стане таким, як ти вважаєш правильним.', 'Коли порядок готовий, натисни «Готово». Якщо не встигнеш, порахується той порядок, який стоїть на момент кінця часу, але без бонусу за швидкість.', 'За кожен предмет на своєму місці дають 100 очок. Якщо натиснути «Готово» раніше, додається бонус за швидкість.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch. Грати можна й самому: достатньо одного гравця.' },
    en: { name: 'Sorting', desc: 'You get 5 items and a criterion, such as release date or price. Put them in the correct order with the ▲ and ▼ buttons. Points depend on accuracy and speed.',
      rules: ['5 items and a rule for ordering them appear, for example “smallest to largest” or “first step to last”.', 'On your phone move the items with the ▲ and ▼ buttons until the order looks right to you.', 'When the order is ready, press “Done”. If time runs out, your current order is counted, but without the speed bonus.', 'Every item in the right place gives 100 points. Pressing “Done” earlier adds a speed bonus.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch. You can even play alone: one player is enough.' } },
  { id: 'story', emoji: '📖', colors: ['#b44cff', '#ff4f9a'], kind: 'medium', min: '12–15',
    uk: { name: 'Придумай історію', desc: 'Кожен отримує початок історії і дописує одне речення, бачачи лише попереднє. Історії передаються по колу. Наприкінці зачитують повні версії, і всі голосують за найсмішнішу.',
      rules: ['Кожен гравець отримує початок своєї історії, яка обривається на півслові.', 'За відведений час допиши на телефоні одне речення. Пиши смішно: за це потім голосуватимуть.', 'Далі історії передаються по колу: наступний гравець бачить лише твоє речення і дописує своє. Весь початок він не бачить.', 'Коли історії повернуться до авторів, їх прочитають на екрані, а всі проголосують за найсмішнішу. Для гри потрібно щонайменше двоє.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch. Тримай телефон під рукою: писати доведеться багато.' },
    en: { name: 'Make a Story', desc: 'Everyone gets a story opening and adds one sentence, seeing only the previous one. Stories are passed around. At the end the full versions are read out and everyone votes for the funniest.',
      rules: ['Every player gets the beginning of a story that stops mid-sentence.', 'Within the time limit, write one sentence on your phone. Make it funny: people will vote for it later.', 'The stories are then passed around: the next player sees only your sentence and adds theirs. They do not see the full beginning.', 'When the stories return to their authors, they are read out on screen and everyone votes for the funniest. At least two players are needed.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch. Keep your phone at hand: there will be a lot of typing.' } },
  { id: 'draw', emoji: '🎨', colors: ['#36d1dc', '#5b86e5'], kind: 'long', min: '20–25',
    uk: { name: 'Вгадай малюнок', desc: 'Гравці по черзі малюють загадане слово, решта вгадує. Чим швидше вгадав, тим більше очок. Малюючий теж отримує очки, якщо його малюнок вгадали.',
      rules: ['Гравці малюють по черзі. Той, чия черга, отримує на телефоні секретне слово.', 'Якщо малюєш ти: малюй пальцем або мишкою те, що загадане. Літерами й цифрами писати слово не можна.', 'Якщо вгадуєш ти: дивись на малюнок на екрані й вводь слово в поле на телефоні. Можна українською або англійською, регістр не важливий.', 'Чим швидше вгадав, тим більше очок. Художник теж отримує очки за кожного, хто вгадав. Для гри потрібно щонайменше двоє.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch. Малюватимеш на телефоні, тож варто мати зручний екран і чисті пальці.' },
    en: { name: 'Draw & Guess', desc: 'Players take turns drawing a secret word while the others guess. The faster you guess, the more points. The artist also earns points when their drawing is guessed.',
      rules: ['Players draw in turns. Whoever’s turn it is gets a secret word on their phone.', 'If you are drawing: draw the word with your finger or mouse. You must not write letters or numbers.', 'If you are guessing: watch the drawing on screen and type the word into the field on your phone. Ukrainian or English, case does not matter.', 'The faster you guess, the more points. The artist also earns points for every player who guessed. At least two players are needed.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch. You will draw on your phone, so use a comfortable screen.' } },
  { id: 'night', emoji: '🏆', colors: ['#9146ff', '#00e5c3'], kind: 'long', min: '30',
    uk: { name: 'Вечір ігор', desc: 'Стрімер обирає 3 ігри, вони йдуть підряд, а очки за місця підсумовуються. Наприкінці з’являється загальний переможець вечора.',
      rules: ['Стример обирає до трьох ігор (або їх підберуть випадково).', 'Ігри йдуть одна за одною. Перед кожною ти побачиш її правила.', 'Після кожної гри дають очки за місце: 1-ше місце 10, 2-ге 7, 3-тє 5, потім 3, 2 і 1.', 'Очки всіх ігор підсумовуються. Наприкінці називають переможця вечора.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch. Грати доведеться довго, тож тримай телефон зарядженим.' },
    en: { name: 'Game Night', desc: 'The streamer picks 3 games that run back to back, and points for placements add up. At the end the overall winner of the night is announced.',
      rules: ['The streamer picks up to three games (or they are chosen at random).', 'The games run one after another. You will see each game’s rules before it starts.', 'After every game you get points for your place: 1st place 10, 2nd 7, 3rd 5, then 3, 2 and 1.', 'Points from all games add up. At the end the winner of the night is announced.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch. The night is long, so keep your phone charged.' } }
];

// Приховані ігри (не показуються на сайті). Щоб повернути гру, перенеси її об'єкт з HIDDEN_GAMES у масив GAMES.
// Меми-підписи: код готовий, див. README (розділ «РЕЖИМИ»).
const HIDDEN_GAMES = [
  { id: 'meme', emoji: '🖼️', colors: ['#ffcf33', '#ff6b2c'], kind: 'medium', min: '15–20', dev: true, // dev: true = «В розробці», кімнату створити не можна (щоб увімкнути, прибери цей рядок)
   
    uk: { name: 'Меми-підписи', desc: 'Показується картинка-мем без тексту. Кожен вигадує підпис, потім підписи з’являються анонімно, і всі голосують за найсмішніший. За свій голосувати не можна. Перемагає той, у кого найбільше голосів.',
      rules: ['На екрані з’явиться картинка-мем без підпису.', 'Протягом відведеного часу напиши на телефоні смішний підпис до неї.', 'Підписи покажуть анонімно, і ти голосуєш за найсмішніший. За свій підпис голосувати не можна.', 'Чим більше голосів, тим більше очок. Після голосування розкривають, хто що написав. Для гри потрібно щонайменше троє.'], ready: 'Перед стартом: відкрий посилання на кімнату на телефоні й увійди через Twitch.' },
    en: { name: 'Meme Captions', desc: 'A meme picture appears without text. Everyone writes a caption, captions are shown anonymously and everyone votes for the funniest. You can’t vote for your own. Most votes wins.',
      rules: ['A meme picture without a caption appears on screen.', 'Within the time limit, write a funny caption for it on your phone.', 'Captions are shown anonymously and you vote for the funniest. You cannot vote for your own.', 'More votes means more points. After voting, the authors are revealed. At least three players are needed.'], ready: 'Before the start: open the room link on your phone and sign in with Twitch.' } }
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
  if (g[lang].ready) { const li = document.createElement('li'); li.className = 'ready'; li.textContent = g[lang].ready; rulesEl.appendChild(li); }
}

// Екран «Як грати» перед стартом гри (показується замість голого відліку). big = великий екран стримера
function introBox(st, big) {
  const g = gameById((st.night && st.night.game) || st.game);
  const box = document.createElement('div');
  box.className = 'intro' + (big ? ' big' : '');
  if (!g) return box;
  const h = document.createElement('div'); h.className = 'intro-h'; h.textContent = g.emoji + ' ' + g[lang].name;
  const sub = document.createElement('div'); sub.className = 'intro-s'; sub.textContent = t('howToPlay');
  const ol = document.createElement('ol'); ol.className = 'intro-l';
  g[lang].rules.forEach(r => { const li = document.createElement('li'); li.textContent = r; ol.appendChild(li); });
  box.append(h, sub, ol);
  return box;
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
