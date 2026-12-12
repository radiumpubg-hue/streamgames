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
міст/bridge;палац/palace;маяк/lighthouse;вулкан/volcano;острів/island;пляж/beach;намет/tent;багаття/campfire;скарб/treasure;карта/map;
кавун/watermelon;груша/pear;морква/carrot;гриб/mushroom;ананас/pineapple;вишня/cherry;кукурудза/corn;сир/cheese;хліб/bread;
яйце/egg;шоколад/chocolate;цибуля/onion;полуниця/strawberry;лимон/lemon;попкорн/popcorn;пончик/donut;суші/sushi;гамбургер/hamburger;печиво/cookie;
кінь/horse;корова/cow;свиня/pig;вівця/sheep;курка/chicken;качка/duck;заєць/rabbit;лисиця/fox;вовк/wolf;
ведмідь/bear;лев/lion;тигр/tiger;мавпа/monkey;крокодил/crocodile;акула/shark;восьминіг/octopus;медуза/jellyfish;бджола/bee;равлик/snail;
сова/owl;орел/eagle;папуга/parrot;кажан/bat;єнот/raccoon;білка/squirrel;їжак/hedgehog;верблюд/camel;кенгуру/kangaroo;панда/panda;
молоток/hammer;ножиці/scissors;драбина/ladder;відро/bucket;свічка/candle;дзеркало/mirror;мило/soap;щітка/brush;гребінець/comb;подушка/pillow;
килим/carpet;диван/sofa;холодильник/fridge;пральна машина/washing machine;праска/iron;телевізор/television;мікрофон/microphone;джойстик/joystick;монітор/monitor;принтер/printer;
супутник/satellite;вертоліт/helicopter;підводний човен/submarine;трактор/tractor;мотоцикл/motorcycle;швидка допомога/ambulance;паровоз/steam train;повітряна куля/hot air balloon;літачок/paper plane;
вежа/tower;церква/church;млин/windmill;ферма/farm;зоопарк/zoo;цирк/circus;ліс/forest;водоспад/waterfall;пустеля/desert;
веселка/rainbow;блискавка/lightning;торнадо/tornado;сніжинка/snowflake;зоряне небо/starry sky;комета/comet;планета/planet;астронавт/astronaut;космічний корабель/spaceship;чорна діра/black hole;
серце/heart;око/eye;вухо/ear;рука/hand;нога/leg;зуб/tooth;мозок/brain;скелет/skeleton;кістка/bone;борода/beard;
стрімер/streamer;чат/chat;донат/donation;підписка/subscription;нагорода/trophy;хедшот/headshot;гранада/grenade;димова завіса/smoke screen;карта гри/game map;геймпад/gamepad`;
module.exports = raw.replace(/\n/g, '').split(';').map(s => s.trim()).filter(Boolean).map(s => {
  const [uk, en] = s.split('/');
  return { uk: uk.trim(), en: en.trim() };
});
