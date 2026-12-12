// Банки питань. Щоб додати своє питання — скопіюй будь-який рядок Q(...) і зміни.
// Q(текст_укр, текст_англ, [4 варіанти], номер_правильного (0-3), складність 'e'|'m'|'h')
// Варіанти: або однакові для обох мов ['A','B','C','D'], або [[укр...],[англ...]].
// Порядок варіантів у грі перемішується автоматично.
function Q(uk, en, opts, a, d, ic) {
  const bi = Array.isArray(opts[0]);
  const o = (i) => (bi ? { uk: opts[0][i], en: opts[1][i] } : { uk: opts[i], en: opts[i] });
  return { q: { uk, en }, o: [0, 1, 2, 3].map(o), a, d: d || 'm', ic: ic || '' };
}

// Завантаження великих банків з текстових файлів (data/*_extra.txt).
// Рядок: іконка^питання UK^питання EN^правильна~EN;неправильна~EN;неправильна~EN;неправильна~EN
// Правильна відповідь у файлі ЗАВЖДИ перша; у грі варіанти все одно перемішуються.
// Рядки '## e' / '## m' / '## h' задають складність для рядків нижче.
const fs = require('fs');
const path = require('path');
function loadFile(file) {
  const out = [];
  let diff = 'm', defQ = null;   // defQ — питання «за замовчуванням» (рядок '## q укр~англ'), якщо у рядку питання порожнє
  fs.readFileSync(path.join(__dirname, file), 'utf8').split(/\r?\n/).forEach((line, n) => {
    line = line.trim();
    if (!line) return;
    if (line.startsWith('## q ')) { const [u, e] = line.slice(5).split('~'); defQ = { uk: u.trim(), en: (e || u).trim() }; return; }
    if (line.startsWith('## ')) { diff = line.slice(3).trim(); return; }
    if (line.startsWith('#')) return;
    const f = line.split('^');
    const opts = (f[3] || '').split(';').map(x => x.trim()).filter(Boolean).slice(0, 4);
    const qu = (f[1] || '').trim() || (defQ && defQ.uk), qe = (f[2] || '').trim() || (defQ && defQ.en);
    if (f.length < 4 || opts.length !== 4 || !qu || !qe) { console.warn('[questions] пропущено рядок ' + (n + 1) + ' у ' + file); return; }
    const uk = opts.map(x => x.split('~')[0]);
    const en = opts.map(x => (x.split('~')[1] || x.split('~')[0]));
    const item = Q(qu, qe, [uk, en], 0, diff, f[0].trim());
    // необов'язкове пояснення після відповіді (5-те поле): 'текст UK~text EN'
    if (f[4] && f[4].trim()) { const w = f[4].split('~'); item.why = { uk: w[0].trim(), en: (w[1] || w[0]).trim() }; }
    out.push(item);
  });
  return out;
}

const quick = [
  Q('Яка планета Сонячної системи найбільша?', 'Which planet in the Solar System is the biggest?', [['Юпітер', 'Сатурн', 'Нептун', 'Земля'], ['Jupiter', 'Saturn', 'Neptune', 'Earth']], 0),
  Q('Скільки гравців однієї команди одночасно на футбольному полі (з воротарем)?', 'How many players per team are on a football pitch at once (including the goalkeeper)?', ['9', '10', '11', '12'], 2),
  Q('Яка країна є батьківщиною піци?', 'Which country is the birthplace of pizza?', [['Греція', 'Італія', 'Франція', 'США'], ['Greece', 'Italy', 'France', 'USA']], 1),
  Q('Скільки кольорів у веселці?', 'How many colors are in a rainbow?', ['5', '6', '7', '8'], 2),
  Q('Який хімічний символ у золота?', 'What is the chemical symbol for gold?', ['Ag', 'Au', 'Gd', 'Go'], 1),
  Q('Яка річка протікає через Київ?', 'Which river flows through Kyiv?', [['Дніпро', 'Дністер', 'Південний Буг', 'Десна'], ['Dnipro', 'Dniester', 'Southern Buh', 'Desna']], 0),
  Q('Хто намалював «Мону Лізу»?', 'Who painted the “Mona Lisa”?', [['Леонардо да Вінчі', 'Мікеланджело', 'Рафаель', 'Вінсент ван Гог'], ['Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Vincent van Gogh']], 0),
  Q('Яка найвища гора у світі?', 'What is the highest mountain in the world?', [['Еверест', 'К2', 'Монблан', 'Говерла'], ['Everest', 'K2', 'Mont Blanc', 'Hoverla']], 0),
  Q('Яка тварина найшвидша на суші?', 'Which animal is the fastest on land?', [['Гепард', 'Лев', 'Антилопа', 'Кінь'], ['Cheetah', 'Lion', 'Antelope', 'Horse']], 0),
  Q('Яку принцесу рятує Маріо у більшості ігор серії?', 'Which princess does Mario rescue in most games of the series?', [['Піч', 'Зельда', 'Дейзі', 'Розаліна'], ['Peach', 'Zelda', 'Daisy', 'Rosalina']], 0),
  Q('Скільки кісток у дорослої людини?', 'How many bones does an adult human have?', ['106', '206', '256', '306'], 1),
  Q('Який океан найбільший?', 'Which ocean is the largest?', [['Тихий', 'Атлантичний', 'Індійський', 'Північний Льодовитий'], ['Pacific', 'Atlantic', 'Indian', 'Arctic']], 0),
  Q('Яка мова програмування названа на честь сорту кави?', 'Which programming language is named after a type of coffee?', ['Python', 'Java', 'Ruby', 'Swift'], 1),
  Q('Скільки днів у високосному році?', 'How many days are in a leap year?', ['364', '365', '366', '367'], 2),
  Q('Хто написав «Кобзар»?', 'Who wrote “Kobzar”?', [['Тарас Шевченко', 'Іван Франко', 'Леся Українка', 'Пантелеймон Куліш'], ['Taras Shevchenko', 'Ivan Franko', 'Lesya Ukrainka', 'Panteleimon Kulish']], 0),
  Q('Яку планету називають Червоною?', 'Which planet is called the Red Planet?', [['Марс', 'Венера', 'Меркурій', 'Юпітер'], ['Mars', 'Venus', 'Mercury', 'Jupiter']], 0),
  Q('Який метал рідкий за кімнатної температури?', 'Which metal is liquid at room temperature?', [['Ртуть', 'Залізо', 'Свинець', 'Алюміній'], ['Mercury', 'Iron', 'Lead', 'Aluminium']], 0),
  Q('Яка столиця Японії?', 'What is the capital of Japan?', [['Токіо', 'Кіото', 'Осака', 'Нагоя'], ['Tokyo', 'Kyoto', 'Osaka', 'Nagoya']], 0),
  Q('Скільки клавіш має класичне піаніно?', 'How many keys does a standard piano have?', ['66', '76', '88', '98'], 2),
  Q('Хто створив теорію відносності?', 'Who developed the theory of relativity?', [['Альберт Ейнштейн', 'Ісаак Ньютон', 'Нікола Тесла', 'Стівен Гокінг'], ['Albert Einstein', 'Isaac Newton', 'Nikola Tesla', 'Stephen Hawking']], 0),
  Q('Скільки струн має стандартна гітара?', 'How many strings does a standard guitar have?', ['4', '5', '6', '7'], 2),
  Q('Який з цих птахів не вміє літати?', 'Which of these birds cannot fly?', [['Пінгвін', 'Орел', 'Сова', 'Голуб'], ['Penguin', 'Eagle', 'Owl', 'Pigeon']], 0),
  Q('Який основний колір логотипу Twitch?', 'What is the main color of the Twitch logo?', [['Фіолетовий', 'Червоний', 'Зелений', 'Синій'], ['Purple', 'Red', 'Green', 'Blue']], 0),
  Q('Якій компанії належить Twitch?', 'Which company owns Twitch?', ['Google', 'Amazon', 'Microsoft', 'Meta'], 1)
];

const cs = [
  // Новачок
  Q('Яка компанія розробляє і випускає Counter-Strike 2?', 'Which company develops and publishes Counter-Strike 2?', ['Valve', 'Blizzard', 'EA', 'Ubisoft'], 0, 'e'),
  Q('Для якої гри спочатку створили Counter-Strike як модифікацію?', 'Which game was Counter-Strike originally created as a mod for?', ['Half-Life', 'Quake', 'Unreal Tournament', 'Doom'], 0, 'e'),
  Q('Скільки гравців в одній команді в офіційному матчі CS?', 'How many players are on one team in an official CS match?', ['3', '4', '5', '6'], 2, 'e'),
  Q('Який пістолет є стартовим у команди терористів (T)?', 'Which pistol do Terrorists (T) start with?', ['Glock-18', 'USP-S', 'P250', 'Desert Eagle'], 0, 'e'),
  Q('З якої країни команда Natus Vincere (NAVI)?', 'Which country is the team Natus Vincere (NAVI) from?', [['Україна', 'Польща', 'Данія', 'Швеція'], ['Ukraine', 'Poland', 'Denmark', 'Sweden']], 0, 'e'),
  Q('З якої країни команда Astralis?', 'Which country is the team Astralis from?', [['Данія', 'Швеція', 'Франція', 'Бразилія'], ['Denmark', 'Sweden', 'France', 'Brazil']], 0, 'e'),
  Q('Яка граната осліплює гравців?', 'Which grenade blinds players?', ['Flashbang', 'Smoke', 'HE Grenade', 'Decoy'], 0, 'e'),
  Q('На якій карті знаходиться знаменита локація «Banana»?', 'Which map has the famous “Banana” location?', ['Inferno', 'Mirage', 'Nuke', 'Overpass'], 0, 'e'),
  // Фанат
  Q('Скільки коштує AK-47 у магазині?', 'How much does the AK-47 cost in the buy menu?', ['$2000', '$2500', '$2700', '$3100'], 2, 'm'),
  Q('Як справжнє ім’я гравця s1mple?', 'What is the real name of the player s1mple?', [['Олександр Костильов', 'Денис Шарипов', 'Ілля Залуцький', 'Валерій Вахівський'], ['Oleksandr Kostyliev', 'Denis Sharipov', 'Ilya Zalutskiy', 'Valerii Vakhovskyi']], 0, 'm'),
  Q('Скільки секунд горить таймер закладеної бомби?', 'How many seconds does the planted bomb timer last?', ['30', '35', '40', '45'], 2, 'm'),
  Q('Для якої зброї існує знаменитий скін «Dragon Lore»?', 'Which weapon has the famous “Dragon Lore” skin?', ['AK-47', 'AWP', 'M4A4', 'Desert Eagle'], 1, 'm'),
  Q('У якому році вийшла Counter-Strike 2?', 'In which year was Counter-Strike 2 released?', ['2021', '2022', '2023', '2024'], 2, 'm'),
  Q('Яка команда виграла перший Major (DreamHack Winter 2013)?', 'Which team won the first Major (DreamHack Winter 2013)?', ['Fnatic', 'Natus Vincere', 'Virtus.pro', 'Ninjas in Pyjamas'], 0, 'm'),
  Q('Скільки раундів треба виграти для перемоги на карті в CS2 (формат MR12)?', 'How many rounds must you win to take a map in CS2 (MR12 format)?', ['12', '13', '15', '16'], 1, 'm'),
  Q('Скільки коштує бронежилет із шоломом?', 'How much does body armor with a helmet cost?', ['$650', '$800', '$1000', '$1250'], 2, 'm'),
  // Ветеран
  Q('У якому місті пройшов перший Major (DreamHack Winter 2013)?', 'In which city was the first Major (DreamHack Winter 2013) held?', [['Йончепінг', 'Катовіце', 'Кельн', 'Київ'], ['Jönköping', 'Katowice', 'Cologne', 'Kyiv']], 0, 'h'),
  Q('Скільки триває раунд у змаганнях (до закладки бомби)?', 'How long is a round in competitive play (before the bomb is planted)?', ['1:30', '1:55', '2:00', '2:30'], 1, 'h'),
  Q('Скільки коштує M4A1-S?', 'How much does the M4A1-S cost?', ['$2700', '$2900', '$3100', '$3300'], 1, 'h'),
  Q('Кого NAVI перемогла у фіналі PGL Major Stockholm 2021?', 'Who did NAVI beat in the final of PGL Major Stockholm 2021?', ['G2 Esports', 'Vitality', 'FaZe Clan', 'Gambit'], 0, 'h'),
  Q('Як справжнє ім’я гравця GeT_RiGhT?', 'What is the real name of the player GeT_RiGhT?', [['Крістофер Алесунд', 'Патрік Ліндберг', 'Аділ Бенрлітом', 'Нікола Ковач'], ['Christopher Alesund', 'Patrik Lindberg', 'Adil Benrlitom', 'Nikola Kovač']], 0, 'h'),
  Q('Скільки коштує димова граната (Smoke)?', 'How much does a smoke grenade cost?', ['$200', '$300', '$400', '$500'], 1, 'h'),
  Q('Яка зброя є найдорожчою в магазині?', 'Which weapon is the most expensive in the buy menu?', ['AWP', 'SCAR-20', 'M249', 'Negev'], 2, 'h'),
  Q('Яка команда виграла Major ELEAGUE Boston 2018?', 'Which team won the ELEAGUE Boston 2018 Major?', ['Cloud9', 'FaZe Clan', 'Astralis', 'Natus Vincere'], 0, 'h')
];

// іконки для найперших (ручних) питань
['🪐','⚽','🍕','🌈','🏅','🏞️','🖼️','🏔️','🐆','🍄','🦴','🌊','☕','📅','📖','🔴','🌡️','🗼','🎹','🧠','🎸','🐧','💜','📦'].forEach((e, i) => { if (quick[i]) quick[i].ic = e; });
['🏢','🎮','👥','🔫','💛','🔴','💥','🍌','💲','👤','💣','🐉','🗓️','🏆','🔢','🛡️','🏙️','⏱️','💲','🏆','👤','💨','💥','🏆'].forEach((e, i) => { if (cs[i]) cs[i].ic = e; });

quick.push(...loadFile('quick_extra.txt'));
cs.push(...loadFile('cs_extra.txt'));

// Картинки до питань: поклади файл public/img/q/<банк>-<номер>.png (або jpg/webp/svg/gif),
// де номер = позиція питання в банку (1-based; див. public/img/q/_СПИСОК_quick.txt і _СПИСОК_cs.txt).
// Якщо файлу немає, показується емодзі-іконка питання.
const IMG_DIR = path.join(__dirname, '..', 'public', 'img', 'q');
const EXT = ['png', 'jpg', 'jpeg', 'webp', 'svg', 'gif'];
function attachImages(name, bank) {
  bank.forEach((q, i) => {
    for (const e of EXT) {
      if (fs.existsSync(path.join(IMG_DIR, name + '-' + (i + 1) + '.' + e))) { q.img = 'img/q/' + name + '-' + (i + 1) + '.' + e; break; }
    }
  });
}
attachImages('quick', quick);
attachImages('cs', cs);

// Нові режими: «Хто зайвий» (odd.txt), «Пропущене слово» (blank.txt), «Вгадай фільм» (film.txt)
const odd = loadFile('odd.txt');
const blank = loadFile('blank.txt');
const film = loadFile('film.txt');

module.exports = { quick, cs, odd, blank, film };
