// Контент для режимів «Сортування», «Придумай історію» і «Меми-підписи».
// УВАГА: самих цих ігор у рушії ще немає (host.html: SUPPORTED = ['quick','cs']),
// тому дані лише підготовлені: підключаються, коли режими будуть написані.
//
// Сортування: S(критерій_uk, критерій_en, [елементи у ПРАВИЛЬНОМУ порядку: 'uk~en~емодзі'])
function S(cu, ce, items) {
  return {
    c: { uk: cu, en: ce },
    items: items.map(s => { const [uk, en, ic] = s.split('~'); return { uk, en: en || uk, ic: ic || '' }; })
  };
}
const sort = [
  S('Кількість гравців однієї команди на майданчику (від меншого до більшого)', 'Players per team on the field at once (fewest to most)',
    ['Настільний теніс (одиночний)~Table tennis (singles)~🏓', 'Пляжний волейбол~Beach volleyball~🏖️', 'Баскетбол~Basketball~🏀', 'Волейбол~Volleyball~🏐', 'Футбол~Football~⚽']),
  S('Одиниці часу (від найкоротшого до найдовшого)', 'Units of time (shortest to longest)',
    ['Секунда~Second~⏱️', 'Хвилина~Minute~🕐', 'Година~Hour~🕰️', 'Доба~Day~🌗', 'Рік~Year~📅']),
  S('Одиниці інформації (від меншого до більшого)', 'Data size units (smallest to largest)',
    ['Біт~Bit~0️⃣', 'Байт~Byte~🔢', 'Кілобайт~Kilobyte~📝', 'Мегабайт~Megabyte~🖼️', 'Гігабайт~Gigabyte~🎮']),
  S('Температура плавлення (від найнижчої до найвищої)', 'Melting point (lowest to highest)',
    ['Ртуть (−38,8 °C)~Mercury (−38.8 °C)~🌡️', 'Лід (0 °C)~Ice (0 °C)~🧊', 'Галій (≈30 °C)~Gallium (≈30 °C)~🖐️', 'Алюміній (≈660 °C)~Aluminium (≈660 °C)~🥫', 'Залізо (≈1538 °C)~Iron (≈1538 °C)~🔩']),
  // Замінено: дати релізів карт/скінів не перевірені, лишив лише відомі віхи серії
  S('Історія Counter-Strike (від старішого до новішого)', 'Counter-Strike history (oldest to newest)',
    ['Counter-Strike beta (1999)~Counter-Strike beta (1999)~🧪', 'Counter-Strike 1.6 (2003)~Counter-Strike 1.6 (2003)~💽', 'Counter-Strike: Source (2004)~Counter-Strike: Source (2004)~🧱', 'Counter-Strike: Global Offensive (2012)~Counter-Strike: Global Offensive (2012)~🔫', 'Counter-Strike 2 (2023)~Counter-Strike 2 (2023)~🚀']),
  S('Кількість сторін багатокутника (від меншої до більшої)', 'Number of sides of a polygon (fewest to most)',
    ['Трикутник~Triangle~🔺', 'Квадрат~Square~🟦', 'П’ятикутник~Pentagon~⬟', 'Шестикутник~Hexagon~⬡', 'Восьмикутник~Octagon~🛑']),
  S('Етапи створення гри (від початку до запуску)', 'Game development stages (start to launch)',
    ['Ідея та концепт~Concept~💡', 'Прототип~Prototype~🧱', 'Арт і звук~Art & audio~🎨', 'Тестування~QA & playtest~🐞', 'Реліз~Release~🚀']),
  S('Приготування чаю (від першого кроку до останнього)', 'Making tea (first step to last)',
    ['Налити воду в чайник~Pour water into the kettle~🚰', 'Закип’ятити воду~Boil the water~♨️', 'Покласти заварку або пакетик~Add tea leaves or a tea bag~🍃', 'Залити окропом і настояти~Pour hot water and steep~⏳', 'Вийняти пакетик і подати~Remove the bag and serve~🍵']),
  S('Розмір команди (від меншого до більшого)', 'Team size (smallest to largest)',
    ['Дует~Duo~👥', 'Тріо~Trio~🎶', 'Склад CS~CS roster~🔫', 'Волейбольна шістка~Volleyball team~🏐', 'Футбольна одинадцятка~Football team~⚽']),
  S('Твердість за шкалою Мооса (від м’якшого до твердішого)', 'Mohs hardness (softest to hardest)',
    ['Тальк (1)~Talc (1)~🤍', 'Гіпс (2)~Gypsum (2)~🪨', 'Кальцит (3)~Calcite (3)~🔷', 'Кварц (7)~Quartz (7)~🔮', 'Алмаз (10)~Diamond (10)~💎']),
  S('Віхи інтернету (від ранішого до пізнішого)', 'Internet milestones (earlier to later)',
    ['ARPANET~ARPANET~🔗', 'Всесвітня павутина (WWW)~World Wide Web~🌐', 'Широкосмуговий інтернет~Broadband~📶', 'Мобільний інтернет і смартфони~Mobile web & smartphones~📱', 'Хмарні сервіси та вебзастосунки~Cloud & web apps~☁️']),
  S('Кількість ніг або характерних елементів (від меншого до більшого)', 'Count of legs / features (smallest to largest)',
    ['Циклоп (одне око)~Cyclops (one eye)~👁️', 'Людина (дві руки)~Human (two hands)~🙌', 'Штатив (три ніжки)~Tripod (three legs)~📷', 'Стілець (чотири ніжки)~Chair (four legs)~🪑', 'Павук (вісім ніг)~Spider (eight legs)~🕷️']),
  S('Обробка фото (від першого кроку до останнього)', 'Photo editing workflow (first step to last)',
    ['Імпорт фото~Import~📥', 'Кадрування~Crop~✂️', 'Корекція кольору~Color grading~🎚️', 'Ретуш деталей~Retouch~🪄', 'Експорт~Export~💾']),
  S('Планети від найближчої до Сонця до найдальшої', 'Planets from nearest to farthest from the Sun',
    ['Меркурій~Mercury~☿', 'Венера~Venus~🟡', 'Земля~Earth~🌍', 'Марс~Mars~🔴', 'Сатурн~Saturn~🪐']),
  S('Тривалість (від найкоротшої до найдовшої)', 'Duration (shortest to longest)',
    ['Швидкий раунд у грі~A quick game round~⏱️', 'Серія BO3~A BO3 match~🏆', 'Робочий день~A workday~🖥️', 'Тижнева відпустка~A one-week trip~🧳', 'Календарний місяць~A calendar month~🗓️']),
  S('Кількість кутів багатокутника (від меншої до більшої)', 'Number of angles of a polygon (fewest to most)',
    ['Трикутник (3)~Triangle (3)~🔺', 'Прямокутник (4)~Rectangle (4)~▭', 'П’ятикутник (5)~Pentagon (5)~⬟', 'Шестикутник (6)~Hexagon (6)~⬡', 'Десятикутник (10)~Decagon (10)~🔟']),
  S('Написання простої функції (від початку до завершення)', 'Writing a simple function (start to finish)',
    ['Визначити вхідні дані~Define inputs~📥', 'Написати логіку~Write the logic~🧠', 'Повернути результат~Return the result~📤', 'Написати модульний тест~Write a unit test~✅', 'Рефакторинг і коміт~Refactor and commit~🧹']),
  S('Розмір екрана пристрою (від найменшого до найбільшого)', 'Device screen size (smallest to largest)',
    ['Смарт-годинник~Smartwatch~⌚', 'Смартфон~Smartphone~📱', 'Планшет~Tablet~📲', 'Ноутбук~Laptop~💻', 'Телевізор~TV~📺']),
  S('Кількість нулів у числі (від найменшої до найбільшої)', 'Number of zeros in the number (fewest to most)',
    ['10 (1 нуль)~10 (1 zero)~1️⃣', '100 (2 нулі)~100 (2 zeros)~💯', '1 000 (3 нулі)~1,000 (3 zeros)~🔢', '1 000 000 (6 нулів)~1,000,000 (6 zeros)~💰', '1 000 000 000 (9 нулів)~1,000,000,000 (9 zeros)~🏦']),
  S('Кава в пуровері (від першого кроку до останнього)', 'Pour-over coffee (first step to last)',
    ['Змолоти зерна~Grind the beans~⚙️', 'Промити фільтр~Rinse the filter~📄', 'Зробити блумінг~Bloom the coffee~🫧', 'Долити воду колами~Pour water in circles~🫖', 'Розлити та подати~Serve~☕'])
];

// Придумай історію: початок [uk, en], тема
const story = [
  ['CS2', 'Останні 10 секунд раунду, бомба закладена, у нас один дим, флешка і план, який звучить як авантюра...', 'Ten seconds left, bomb planted, one smoke, one flash, and a plan that sounds like a dare...'],
  ['CS2', 'На сцені мейджору раптом зникло світло, а коментатор пошепки сказав, що за комп’ютером сидить...', 'During the Major, the arena lights went out as the caster whispered that at the PC sat...'],
  ['CS2', 'Ми вирішили зробити раш через мід лише з пістолетами і трьома флешками — і першим, кого зустріли, був...', 'We called a mid rush with pistols and three flashes, and the first person we ran into was...'],
  ['CS2', 'Хтось скинув бомбу в найнесподіванішому місці карти, і вся команда почала шукати її так, ніби це...', 'Someone dropped the bomb in the strangest spot on the map, and the whole team searched for it like...'],
  ['CS2', 'У вирішальному раунді замість звичних колів капітан увімкнув голосове повідомлення від...', 'In the decider round, instead of normal calls, the captain played a voice note from...'],
  ['Життя', 'У понеділок зранку кавомашина видала чек із порадою: «Сьогодні краще не сперечатися з...»', 'On Monday morning, the coffee machine printed a receipt: “Today do not argue with...”'],
  ['Життя', 'Сусід постукав у двері о сьомій ранку з тарілкою млинців і дивним проханням...', 'The neighbor knocked at 7 AM holding a plate of pancakes and a strange request...'],
  ['Життя', 'У ліфті між поверхами двері відчинилися зовсім не на тому поверсі, а перед нами був...', 'When the elevator stopped between floors, the doors opened onto a place that looked like...'],
  ['Життя', 'Ми запізнювалися на потяг, але дорогою знайшли загублений рюкзак, у якому лежав...', 'We were running late for the train when we found a lost backpack containing...'],
  ['Життя', 'На звичайній прогулянці собака зупинився біля старого дерева і почав гавкати на...', 'On a normal walk, the dog stopped by an old tree and barked at...'],
  ['Ігри', 'Патч мав полагодити дрібний баг із тінню, але після оновлення всі предмети почали...', 'The patch was meant to fix a tiny shadow bug, yet after updating every object started...'],
  ['Ігри', 'У новій грі головний герой відмовився йти в підземелля і сказав гравцю...', 'In the new game, the main character refused to enter the dungeon and told the player...'],
  ['Ігри', 'Під час фінального боса гра раптом поставилася на паузу й показала вікно вибору...', 'During the final boss fight, the game suddenly paused and popped up a choice...'],
  ['Ігри', 'На нашій приватній карті з’явився NPC, якого ніхто не додавав, і він запропонував обмін...', 'An NPC nobody added appeared on our custom map and offered a trade...'],
  ['Ігри', 'Замість «Game Over» екран показав напис: «Спробуй ще раз, але тепер у тебе є...»', 'Instead of “Game Over”, the screen read: “Try again, except now you have...”'],
  ['Технології', 'Розумний пилосос перестав прибирати й почав викладати з пилу...', 'The robot vacuum stopped cleaning and began arranging dust into...'],
  ['Технології', 'Новий роутер блимнув синім світлом і видав повідомлення в мережі...', 'The new router blinked blue and broadcast a message across the network...'],
  ['Технології', 'Автоперекладач у навушниках раптом почав перекладати котів і птахів як...', 'The translation earbuds suddenly started translating cats and birds as...'],
  ['Технології', 'Телефон надіслав сповіщення: «Батарея заряджена на 100%, але сьогодні я відпочину від...»', 'The phone sent an alert: “Battery at 100%, but today I’m taking a break from...”'],
  ['Технології', 'На екрані розумного годинника замість пульсу з’явився лічильник...', 'Instead of heart rate, the smartwatch screen showed a counter for...'],
  ['Кухня', 'Вирішивши готувати без рецепта, я змішав три випадкові інгредієнти — і раптом...', 'Cooking without a recipe, I mixed three random ingredients, and suddenly...'],
  ['Кухня', 'У духовці замість пирога з’явився дивний аромат...', 'Instead of a pie, the oven filled the kitchen with the scent of...'],
  ['Кухня', 'Ми хотіли зробити звичайний лимонад, але загубили цукор і знайшли...', 'We wanted plain lemonade, lost the sugar, and found...'],
  ['Кухня', 'Кіт подивився на тарілку з вечерею так, ніби ми подали йому...', 'The cat stared at the dinner plate as if we had served him...'],
  ['Кухня', 'Останній шматок піци на столі охоронявся...', 'The last slice of pizza on the table was guarded by...'],
  ['Подорожі', 'Ми сіли не в той автобус на кінцевій зупинці і приїхали туди, де...', 'We got on the wrong bus at the terminal and arrived where...'],
  ['Подорожі', 'У готельному номері замість ключа від балкона висів старий мідний ключ від...', 'In the hotel room, instead of a balcony key hung an old brass key to...'],
  ['Подорожі', 'Навігатор сказав: «Через 200 метрів поверніть туди, де немає дороги»...', 'The GPS said: “In 200 meters, turn where there is no road”...'],
  ['Подорожі', 'У наплічнику мандрівника знайшлася карта, на якій головним скарбом була...', 'Inside the traveler’s pack was a map marking the greatest treasure as...'],
  ['Подорожі', 'На вокзалі замість оголошення потягів гучномовець зачитав...', 'At the station, instead of train departures, the speaker read...'],
  ['Навчання/Робота', 'На мітингу о 9 ранку всі увімкнули камери, але замість офісу позаду кожного був...', 'In the 9 AM standup, everyone turned on cameras, and behind each person was...'],
  ['Навчання/Робота', 'Викладач сказав: «Можете взяти будь-яку шпаргалку, але вона працює лише за умови...»', 'The professor said: “Bring any cheat sheet, provided that...”'],
  ['Навчання/Робота', 'У принтері застряг аркуш, але коли його витягли, там було надруковано...', 'A sheet jammed in the printer, and when pulled out it showed...'],
  ['Навчання/Робота', 'Замість звичайного звіту команда здала план порятунку від...', 'Instead of a normal report, the team submitted a plan to survive...'],
  ['Навчання/Робота', 'Колега приніс на роботу коробку з написом «Не відкривати до обіду», а всередині виявилося...', 'A coworker brought a box labeled “Do not open before lunch,” and inside was...'],
  ['Фантастика', 'Перший сигнал із космосу виявився не кодом, а записаним звуком...', 'The first signal from space wasn’t code, but the sound of...'],
  ['Фантастика', 'На іншій планеті замість хмар над головою повільно пливли...', 'On the alien planet, instead of clouds overhead drifted...'],
  ['Фантастика', 'Машина часу запустилася з першого разу, але перенесла нас лише на...', 'The time machine worked on the first try, yet sent us only...'],
  ['Фантастика', 'Портал у кімнаті відчинився на п’ять секунд, і звідти випало...', 'The portal in the room opened for five seconds and out fell...'],
  ['Фантастика', 'Робот-помічник отримав оновлення емоцій і першим ділом сказав...', 'The helper robot got an emotion update and immediately said...']
].map(([topic, uk, en]) => ({ topic, text: { uk, en } }));

// Меми-підписи: шаблони. Картинки без тексту ти кладеш у public/img/memes/<n>.jpg (n = номер у списку)
const meme = [
  ['Хлопець озирається на іншу дівчину', 'Distracted Boyfriend'],
  ['Двопанельний вибір схвалення / відмови', 'Two-Panel Choice'],
  ['Великий накачаний пес поруч із маленьким', 'Swole Doge vs Cheems'],
  ['Розчулений білий кіт зі сльозами', 'Crying Cat'],
  ['Класичний сіба-іну з виразним поглядом', 'Classic Doge'],
  ['Кіт за столом у задумі', 'Thinking Cat'],
  ['Людина перед двома червоними кнопками', 'Two Buttons'],
  ['Людина за столом під час пожежі навколо', 'This Is Fine'],
  ['Здивований пікачу / реакція шоку', 'Surprised Reaction'],
  ['Кіт у темних окулярах', 'Cool Cat'],
  ['Двоє за столом сперечаються', 'Debate Table'],
  ['Людина прикладає руку до обличчя', 'Facepalm'],
  ['Кіт, що кричить, і жінка за столом', 'Woman Yelling at Cat'],
  ['Кіт, що зіщулився під ковдрою', 'Cozy Cat'],
  ['Людина тримає велику табличку', 'Blank Sign'],
  ['Собака в сонцезахисних окулярах', 'Cool Dog'],
  ['Кіт із широко відкритими очима', 'Wide-Eyed Cat'],
  ['Натовп вказує пальцем у різні боки', 'Pointing Crowd'],
  ['Маленька дитина з хитрим поглядом', 'Scheming Kid'],
  ['Кіт спить у незручній позі', 'Sleepy Cat'],
  ['Реакція «нічого не зрозумів, але киваю»', 'Nodding Confusion'],
  ['Собака з кошиком чи капелюхом', 'Hat Dog'],
  ['Кіт дивиться у вікно під дощ', 'Window Cat'],
  ['Двоє дивляться на один екран з різними емоціями', 'Screen Reaction'],
  ['Пінгвін або птах із серйозним виглядом', 'Serious Bird']
].map(([uk, en], i) => ({ n: i + 1, name: { uk, en }, img: 'img/memes/' + (i + 1) + '.jpg' }));

module.exports = { sort, story, meme };
