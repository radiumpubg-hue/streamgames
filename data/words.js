// Слова для «Вгадай малюнок»: 'укр/eng'. Гравець може вгадувати будь-якою з двох мов.
// Щоб додати своє слово, допиши рядок у список.
const raw = `кіт/cat;собака/dog;будинок/house;сонце/sun;місяць/moon;зірка/star;дерево/tree;квітка/flower;гора/mountain;річка/river;
море/sea;хмара/cloud;дощ/rain;сніг/snow;вогонь/fire;яблуко/apple;банан/banana;піца/pizza;бургер/burger;морозиво/ice cream;
торт/cake;кава/coffee;чайник/kettle;ложка/spoon;виделка/fork;ніж/knife;склянка/glass;стілець/chair;стіл/table;ліжко/bed;
двері/door;вікно/window;ключ/key;замок/lock;годинник/clock;окуляри/glasses;капелюх/hat;черевик/shoe;сорочка/shirt;парасолька/umbrella;
рюкзак/backpack;телефон/phone;комп’ютер/computer;миша/mouse;клавіатура/keyboard;навушники/headphones;камера/camera;лампа/lamp;батарейка/battery;ракета/rocket;
літак/airplane;потяг/train;автобус/bus;велосипед/bicycle;корабель/ship;човен/boat;гітара/guitar;піаніно/piano;барабан/drum;м’яч/ball;
футбол/football;шахи/chess;кубик/dice;карти/cards;корона/crown;меч/sword;щит/shield;лук/bow;бомба/bomb;приціл/scope;
дракон/dragon;привид/ghost;робот/robot;пришелець/alien;пірат/pirate;ковбой/cowboy;лицар/knight;відьма/witch;клоун/clown;сніговик/snowman;
риба/fish;птах/bird;слон/elephant;жираф/giraffe;змія/snake;павук/spider;метелик/butterfly;краб/crab;черепаха/turtle;пінгвін/penguin;
міст/bridge;палац/palace;маяк/lighthouse;вулкан/volcano;острів/island;пляж/beach;намет/tent;багаття/campfire;скарб/treasure;карта/map`;
module.exports = raw.replace(/\n/g, '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const [uk, en] = s.split('/');
  return { uk: uk.trim(), en: en.trim() };
});
