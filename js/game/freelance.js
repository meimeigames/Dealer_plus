// Freelancing on your PC: four skills (programming, design, video editing, game dev), orders on the
// "Kworkz" exchange, free guides on "TrubaTube" (help only up to Middle) and paid courses in the Shadow
// (teach a lot more, but some sellers are scammers). Everything runs on real time: an order is a mini-game
// and then real minutes of work (renders and builds go faster on a stronger PC), a guide is watched in real time.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { clamp, pickR } from '../core/util.js';
import { RNG } from '../core/rng.js';
import { earn, spend, notify, stat, addXP } from './player.js';
import { pcSpeed } from './pc.js';
import { useEnergy, hasEnergy, tiredMsg } from './needs.js';
import { fmt } from '../core/money.js';

export const SKILLS = {
  code: { ic: '💻', n: ['Программирование', 'Програмування', 'Programming'], game: 'code', heavy: false },
  design: { ic: '🎨', n: ['Дизайн', 'Дизайн', 'Design'], game: 'logo', heavy: false },
  video: { ic: '🎬', n: ['Монтаж видео', 'Монтаж відео', 'Video editing'], game: 'cut', heavy: true },
  game: { ic: '🎮', n: ['Создание игр', 'Створення ігор', 'Game dev'], game: 'balance', heavy: true },
};
export const RANKS = [
  { min: 0, n: ['Новичок', 'Новачок', 'Newbie'] }, { min: 15, n: ['Джун', 'Джун', 'Junior'] }, { min: 35, n: ['Мидл', 'Мідл', 'Middle'] },
  { min: 60, n: ['Сеньор', 'Сеньйор', 'Senior'] }, { min: 85, n: ['Гуру', 'Гуру', 'Guru'] },
];
export const rankOf = (v) => RANKS.filter((r) => v >= r.min).pop();
export const GUIDE_CAP = 40; // free guides stop teaching at about Middle
const now = () => Date.now();

export function fl() {
  const s = G.s;
  s.fl ||= { sk: { code: 0, design: 0, video: 0, game: 0 }, stars: [], taken: {}, job: null, guide: null, course: null, guides: {}, orders: 0, earned: 0, scammed: 0 };
  return s.fl;
}
export const skill = (k) => Math.round(fl().sk[k] || 0);
export const rating = () => { const st = fl().stars; return st.length ? st.reduce((a, b) => a + b, 0) / st.length : 0; };
export const reviews = () => fl().stars.length;
function addSkill(k, v, cap = 100) {
  const f = fl(); const cur = f.sk[k] || 0;
  if (cur >= cap) return 0;
  const gain = Math.min(v, cap - cur);
  f.sk[k] = +(cur + gain).toFixed(1);
  return gain;
}

// ---------------------------------------------------------------- orders
// tier: needed skill, budget in $, real minutes of work after the mini-game, reviews the client wants to see
const TIERS = [
  { req: 0, lo: 4, hi: 15, mins: 2, revs: 0 },
  { req: 15, lo: 15, hi: 50, mins: 3, revs: 0 },
  { req: 35, lo: 50, hi: 180, mins: 4, revs: 3 },
  { req: 60, lo: 180, hi: 600, mins: 6, revs: 8 },
  { req: 85, lo: 500, hi: 1600, mins: 8, revs: 15 },
];
const O = (ru, uk, en) => [ru, uk, en];
const JOBS = {
  code: [
    [O('Поправить вёрстку кнопки на сайте', 'Виправити верстку кнопки на сайті', 'Fix a button layout on a site'), O('Скрипт: переименовать 500 файлов', 'Скрипт: перейменувати 500 файлів', 'Script: rename 500 files'), O('Починить форму обратной связи', 'Полагодити форму зворотного звʼязку', 'Fix a contact form')],
    [O('Телеграм‑бот для заказа пиццы', 'Телеграм‑бот для замовлення піци', 'Telegram bot for pizza orders'), O('Парсер цен с маркетплейса', 'Парсер цін з маркетплейсу', 'Marketplace price scraper'), O('Лендинг под ключ', 'Лендинг під ключ', 'Turnkey landing page')],
    [O('Интернет‑магазин на CMS', 'Інтернет‑магазин на CMS', 'Online shop on a CMS'), O('API для мобильного приложения', 'API для мобільного застосунку', 'API for a mobile app'), O('Интеграция онлайн‑оплаты', 'Інтеграція онлайн‑оплати', 'Online payment integration')],
    [O('CRM для сети кофеен', 'CRM для мережі кавʼярень', 'CRM for a coffee chain'), O('Бэкенд для стартапа под нагрузку', 'Бекенд для стартапу під навантаження', 'High‑load startup backend')],
    [O('Архитектура банковского ядра', 'Архітектура банківського ядра', 'Core banking architecture'), O('Аудит безопасности криптобиржи', 'Аудит безпеки криптобіржі', 'Crypto exchange security audit')],
  ],
  design: [
    [O('Аватарка для канала', 'Аватарка для каналу', 'Channel avatar'), O('Обложка для поста', 'Обкладинка для поста', 'Post cover'), O('Визитка для мастера маникюра', 'Візитка для майстра манікюру', 'Business card for a nail artist')],
    [O('Логотип для шаурмичной', 'Логотип для шаурмичної', 'Logo for a shawarma stand'), O('Баннеры для рекламы ×5', 'Банери для реклами ×5', '5 ad banners'), O('Меню для кофейни', 'Меню для кавʼярні', 'Coffee shop menu')],
    [O('Фирменный стиль пекарни', 'Фірмовий стиль пекарні', 'Bakery brand identity'), O('Дизайн мобильного приложения', 'Дизайн мобільного застосунку', 'Mobile app UI'), O('Упаковка для чая', 'Упаковка для чаю', 'Tea packaging')],
    [O('Ребрендинг сети магазинов', 'Ребрендинг мережі магазинів', 'Retail chain rebrand'), O('Дизайн‑система для SaaS', 'Дизайн‑система для SaaS', 'Design system for a SaaS')],
    [O('Айдентика футбольного клуба', 'Айдентика футбольного клубу', 'Football club identity'), O('Интерфейс автомобиля', 'Інтерфейс автомобіля', 'Car dashboard UI')],
  ],
  video: [
    [O('Нарезать сторис из видео', 'Нарізати сторіс із відео', 'Cut stories from a video'), O('Субтитры к ролику', 'Субтитри до ролика', 'Subtitles for a clip'), O('Склеить видео с выпускного', 'Склеїти відео з випускного', 'Stitch a graduation video')],
    [O('Монтаж влога на 10 минут', 'Монтаж влогу на 10 хвилин', 'Edit a 10‑min vlog'), O('Свадебный клип', 'Весільний кліп', 'Wedding clip'), O('Обзор товара для магазина', 'Огляд товару для магазину', 'Product review video')],
    [O('Рекламный ролик для магазина', 'Рекламний ролик для магазину', 'Ad spot for a shop'), O('Монтаж подкаста ×4', 'Монтаж подкасту ×4', 'Edit 4 podcast episodes'), O('Ролик для Kickstarter', 'Ролик для Kickstarter', 'Kickstarter video')],
    [O('Музыкальный клип', 'Музичний кліп', 'Music video'), O('Документалка на 40 минут', 'Документалка на 40 хвилин', '40‑min documentary')],
    [O('Трейлер полнометражного фильма', 'Трейлер повнометражного фільму', 'Feature film trailer'), O('Реклама для автобренда', 'Реклама для автобренду', 'Car brand commercial')],
  ],
  game: [
    [O('Поправить баг в мини‑игре', 'Виправити баг у міні‑грі', 'Fix a bug in a mini‑game'), O('Нарисовать 10 иконок предметов', 'Намалювати 10 іконок предметів', 'Draw 10 item icons'), O('Собрать уровень в редакторе', 'Зібрати рівень у редакторі', 'Build a level in an editor')],
    [O('Игра «три в ряд» для рекламы', 'Гра «три в ряд» для реклами', 'Match‑3 ad game'), O('Уровень для платформера', 'Рівень для платформера', 'A platformer level'), O('Прототип кликера', 'Прототип клікера', 'Clicker prototype')],
    [O('Мобильная гиперказуалка', 'Мобільна гіперказуалка', 'Mobile hyper‑casual game'), O('Мультиплеер для прототипа', 'Мультиплеєр для прототипу', 'Multiplayer for a prototype'), O('Баланс экономики фермы', 'Баланс економіки ферми', 'Farm game economy balance')],
    [O('Порт игры на консоль', 'Порт гри на консоль', 'Console port'), O('Баланс экономики MMO', 'Баланс економіки MMO', 'MMO economy balance')],
    [O('Движок для инди‑студии', 'Рушій для інді‑студії', 'Engine for an indie studio'), O('Ведущий геймдизайнер на проект', 'Провідний геймдизайнер на проєкт', 'Lead game designer for a project')],
  ],
};
const CLIENTS = ['Олег_shop', 'ArtStudio', 'Марина К.', 'TechNova', 'pizza_bro', 'Игорь (стартап)', 'BlogerVlad', 'Coffee&Co', 'indie_dev', 'Анна Б.', 'NordMedia', 'Tanya.ua', 'GameBox', 'Студия «Кадр»', 'Mr. Smith', 'Денис Опт'];
const WINDOW = 10; // a new batch of orders every 10 minutes
// the batch depends on the 10‑minute window, your skills and reviews: better freelancers see better orders
export function orders() {
  const s = G.s, f = fl(), w = Math.floor(s.t / WINDOW);
  const r = new RNG(`kw|${w}|${s.player.city}`);
  const out = [];
  const n = r.int(5, 8);
  for (let i = 0; i < n; i++) {
    const k = r.pick(Object.keys(SKILLS));
    const best = Math.max(0, TIERS.findLastIndex((t) => t.req <= skill(k) + 8));
    // mostly orders around your level, sometimes a bit higher or lower
    const ti = clamp(best + r.pick([-1, 0, 0, 0, 1, 1]), 0, TIERS.length - 1);
    const t = TIERS[ti];
    const id = `kw${w}_${i}`;
    if (f.taken[id]) continue;
    const rush = r.chance(0.2), scam = r.chance(0.16);
    // a scammer usually has a fresh account with no history — a hint, not a guarantee
    out.push({ id, k, ti, title: r.pick(JOBS[k][ti]), client: r.pick(CLIENTS), budget: Math.round(r.float(t.lo, t.hi) * (rush ? 1.3 : 1)), req: t.req, mins: Math.max(1, t.mins + (rush ? -1 : r.int(0, 2))), revs: t.revs, rush, scam, picky: r.chance(0.25), fresh: scam ? r.chance(0.7) : r.chance(0.12) });
  }
  return out;
}
export const nextBatchAt = () => (Math.floor(G.s.t / WINDOW) + 1) * WINDOW;
// can you take it: skill a bit below is ok (risky), reviews for big clients
export function canTake(o) {
  const f = fl();
  if (f.job) return { ok: false, msg: T('Сначала закончите текущий заказ', 'Спочатку завершіть поточне замовлення', 'Finish the current order first') };
  if (skill(o.k) < o.req - 5) return { ok: false, msg: T(`Нужен навык ${o.req}+`, `Потрібна навичка ${o.req}+`, `Needs skill ${o.req}+`) };
  if (reviews() < o.revs) return { ok: false, msg: T(`Заказчик берёт исполнителей с ${o.revs}+ отзывами`, `Замовник бере виконавців з ${o.revs}+ відгуками`, `The client wants ${o.revs}+ reviews`) };
  if (o.revs && rating() < 4.2) return { ok: false, msg: T('Нужен рейтинг 4.2+', 'Потрібен рейтинг 4.2+', 'Needs a 4.2+ rating') };
  if (!hasEnergy(6)) return { ok: false, msg: tiredMsg(6) };
  return { ok: true };
}
// heavy work (video, games) renders/compiles faster on a strong PC
export const workMins = (o) => Math.max(1, Math.round(o.mins / (SKILLS[o.k].heavy ? clamp(pcSpeed(), 0.6, 3) : 1)));
// after the mini-game: quality from the game and from how far your skill is above the order's level
export function startJob(o, score, safe) {
  const f = fl();
  const q = clamp(score * 0.7 + clamp((skill(o.k) - o.req + 15) / 50, 0, 1) * 0.3, 0, 1);
  f.taken[o.id] = 1;
  useEnergy(6);
  f.job = { ...o, q: +q.toFixed(2), safe: !!safe, end: G.s.t + workMins(o), start: G.s.t };
  emit('fl');
  return f.job;
}
const pay = (usd, why) => { earn(usd, 'job', why); fl().earned += usd; };
// work finished → the client answers
function finishJob() {
  const f = fl(), j = f.job; if (!j) return;
  f.job = null;
  const r = new RNG(`kwdone|${j.id}`);
  const fee = j.safe ? 0.1 : 0;
  const title = `«${L(j.title)}»`;
  f.orders++; stat('freelance');
  // learning by doing: more when the order was above your level
  const g = addSkill(j.k, (j.req > skill(j.k) ? 3 : 1.5) * (0.5 + j.q));
  if (!j.safe && j.scam) {
    f.scammed++;
    notify('computer', T('Заказчик пропал', 'Замовник зник', 'The client vanished'), T(`${j.client} забрал работу ${title} и исчез, не заплатив. Без «Безопасной сделки» вернуть ничего нельзя.`, `${j.client} забрав роботу ${title} і зник, не заплативши. Без «Безпечної угоди» нічого не повернути.`, `${j.client} took ${title} and disappeared without paying. Without Safe Deal there’s nothing to get back.`));
    emit('fl'); return;
  }
  let stars, part, msg;
  if (j.q >= 0.8) { stars = 5; part = 1 + (r.chance(0.25) ? 0.1 : 0); msg = T('Супер, всё как хотели!', 'Супер, усе як хотіли!', 'Great, exactly what we wanted!'); }
  else if (j.q >= 0.6) { stars = j.picky ? 4 : r.pick([4, 5]); part = 1; msg = T('Нормально, принято.', 'Нормально, прийнято.', 'Fine, accepted.'); }
  else if (j.q >= 0.4) { stars = 3; part = j.picky ? 0.5 : 0.8; msg = T('Слабовато, пришлось доделывать — заплачу не всё.', 'Слабенько, довелося доробляти — заплачу не все.', 'Weak, had to fix it myself — partial payment.'); }
  else { stars = r.pick([1, 2]); part = j.picky ? 0 : 0.3; msg = T('Это не то, что я заказывал.', 'Це не те, що я замовляв.', 'This is not what I ordered.'); }
  const usd = Math.round(j.budget * part * (1 - fee) * 100) / 100;
  if (usd > 0) pay(usd, T(`Фриланс: ${L(j.title)}`, `Фриланс: ${L(j.title)}`, `Freelance: ${L(j.title)}`));
  f.stars.push(stars); if (f.stars.length > 30) f.stars.shift();
  addXP(Math.round(6 + j.ti * 6 + stars));
  notify('computer', `${'★'.repeat(stars)}${'☆'.repeat(5 - stars)} ${j.client}`, `${msg} ${usd > 0 ? '+' + fmtUsd(usd) : T('Без оплаты', 'Без оплати', 'No payment')}${g >= 0.5 ? ` · ${SKILLS[j.k].ic} +${g.toFixed(1)}` : ''}`);
  emit('fl');
}
const fmtUsd = (v) => fmt(v);

// ---------------------------------------------------------------- guides (TrubaTube): free, real‑time, up to Middle
const Q = (q, right, w1, w2) => ({ q, a: [right, w1, w2] });
export const GUIDES = {
  code: [
    { id: 'c1', n: O('Python за 10 минут', 'Python за 10 хвилин', 'Python in 10 minutes'), sec: 70, qz: Q(O('Что выведет print(2 + 3)?', 'Що виведе print(2 + 3)?', 'What does print(2 + 3) show?'), '5', '23', 'ошибку') },
    { id: 'c2', n: O('HTML и CSS для начинающих', 'HTML і CSS для початківців', 'HTML & CSS for beginners'), sec: 80, qz: Q(O('Какой тег делает ссылку?', 'Який тег робить посилання?', 'Which tag makes a link?'), '<a>', '<link>', '<href>') },
    { id: 'c3', n: O('Циклы и условия на пальцах', 'Цикли й умови на пальцях', 'Loops and ifs explained'), sec: 90, qz: Q(O('Сколько раз выполнится for (i = 0; i < 3; i++)?', 'Скільки разів виконається for (i = 0; i < 3; i++)?', 'How many times does for (i = 0; i < 3; i++) run?'), '3', '2', '4') },
    { id: 'c4', n: O('Git: коммит, пуш, ветка', 'Git: коміт, пуш, гілка', 'Git: commit, push, branch'), sec: 90, qz: Q(O('Что отправляет коммиты на сервер?', 'Що надсилає коміти на сервер?', 'What sends commits to the server?'), 'git push', 'git save', 'git send') },
    { id: 'c5', n: O('Пишем Telegram‑бота', 'Пишемо Telegram‑бота', 'Building a Telegram bot'), sec: 110, qz: Q(O('Что нужно боту от BotFather?', 'Що потрібно боту від BotFather?', 'What does a bot need from BotFather?'), O('токен', 'токен', 'a token'), O('пароль от почты', 'пароль від пошти', 'an email password'), O('IP‑адрес', 'IP‑адресу', 'an IP address')) },
    { id: 'c6', n: O('SQL: SELECT, JOIN, WHERE', 'SQL: SELECT, JOIN, WHERE', 'SQL: SELECT, JOIN, WHERE'), sec: 110, qz: Q(O('Что отбирает строки по условию?', 'Що відбирає рядки за умовою?', 'What filters rows by a condition?'), 'WHERE', 'ORDER BY', 'GROUP') },
  ],
  design: [
    { id: 'd1', n: O('Figma для чайников', 'Figma для чайників', 'Figma for dummies'), sec: 70, qz: Q(O('Где рисуют макеты в Figma?', 'Де малюють макети у Figma?', 'Where do you draw layouts in Figma?'), O('на фреймах', 'на фреймах', 'on frames'), O('в консоли', 'у консолі', 'in a console'), O('в таблице', 'у таблиці', 'in a spreadsheet')) },
    { id: 'd2', n: O('Теория цвета за 15 минут', 'Теорія кольору за 15 хвилин', 'Colour theory in 15 minutes'), sec: 80, qz: Q(O('Какие цвета дополнительные?', 'Які кольори додаткові?', 'Which colours are complementary?'), O('синий и оранжевый', 'синій і помаранчевий', 'blue and orange'), O('синий и голубой', 'синій і блакитний', 'blue and light blue'), O('красный и розовый', 'червоний і рожевий', 'red and pink')) },
    { id: 'd3', n: O('Шрифтовые пары', 'Шрифтові пари', 'Font pairing'), sec: 90, qz: Q(O('Сколько шрифтов обычно хватает в макете?', 'Скільки шрифтів зазвичай вистачає в макеті?', 'How many fonts does a layout usually need?'), '2', '7', '12') },
    { id: 'd4', n: O('Сетки и отступы', 'Сітки й відступи', 'Grids and spacing'), sec: 90, qz: Q(O('Зачем нужна сетка?', 'Навіщо потрібна сітка?', 'Why use a grid?'), O('чтобы всё было ровно', 'щоб усе було рівно', 'to keep things aligned'), O('для красоты фона', 'для краси фону', 'to decorate the background'), O('чтобы файл весил меньше', 'щоб файл важив менше', 'to shrink the file')) },
    { id: 'd5', n: O('Логотип с нуля', 'Логотип з нуля', 'A logo from scratch'), sec: 110, qz: Q(O('Логотип лучше делать в…', 'Логотип краще робити у…', 'Logos are best made as…'), O('векторе', 'векторі', 'vectors'), 'JPEG', O('скриншоте', 'скриншоті', 'a screenshot')) },
    { id: 'd6', n: O('UX: путь пользователя', 'UX: шлях користувача', 'UX: the user journey'), sec: 110, qz: Q(O('Главная кнопка экрана должна быть…', 'Головна кнопка екрана має бути…', 'The main button on a screen should be…'), O('заметной', 'помітною', 'prominent'), O('серой и мелкой', 'сірою й дрібною', 'grey and tiny'), O('спрятанной в меню', 'схованою в меню', 'hidden in a menu')) },
  ],
  video: [
    { id: 'v1', n: O('Монтаж в DaVinci с нуля', 'Монтаж у DaVinci з нуля', 'DaVinci editing from zero'), sec: 70, qz: Q(O('Где лежат клипы при монтаже?', 'Де лежать кліпи під час монтажу?', 'Where do clips live while editing?'), O('на таймлайне', 'на таймлайні', 'on the timeline'), O('в корзине', 'у кошику', 'in the bin'), O('в браузере', 'у браузері', 'in the browser')) },
    { id: 'v2', n: O('Склейки, которые не видно', 'Склейки, яких не видно', 'Invisible cuts'), sec: 80, qz: Q(O('Резать лучше…', 'Різати краще…', 'Cut best…'), O('на движении', 'на русі', 'on motion'), O('посреди слова', 'посеред слова', 'mid‑word'), O('наугад', 'навмання', 'at random')) },
    { id: 'v3', n: O('Звук в видео', 'Звук у відео', 'Sound in video'), sec: 90, qz: Q(O('Что делают с фоновой музыкой под голос?', 'Що роблять із фоновою музикою під голос?', 'What do you do with music under a voice?'), O('приглушают', 'приглушують', 'duck it'), O('делают громче', 'роблять гучніше', 'make it louder'), O('удаляют голос', 'видаляють голос', 'delete the voice')) },
    { id: 'v4', n: O('Цветокоррекция', 'Кольорокорекція', 'Colour grading'), sec: 90, qz: Q(O('Сначала делают…', 'Спочатку роблять…', 'First you do…'), O('баланс белого', 'баланс білого', 'white balance'), O('эффекты', 'ефекти', 'effects'), O('титры', 'титри', 'titles')) },
    { id: 'v5', n: O('Рендер без потери качества', 'Рендер без втрати якості', 'Rendering without quality loss'), sec: 110, qz: Q(O('Для YouTube обычно рендерят в…', 'Для YouTube зазвичай рендерять у…', 'For YouTube you usually render to…'), 'H.264', 'GIF', 'BMP') },
    { id: 'v6', n: O('Динамичный монтаж для рилс', 'Динамічний монтаж для рілс', 'Snappy edits for reels'), sec: 110, qz: Q(O('Главное в первые 2 секунды рилса…', 'Головне в перші 2 секунди рілса…', 'The first 2 seconds of a reel need…'), O('зацепить зрителя', 'зачепити глядача', 'a hook'), O('логотип на чёрном', 'логотип на чорному', 'a logo on black'), O('тишина', 'тиша', 'silence')) },
  ],
  game: [
    { id: 'g1', n: O('Unity: первая игра', 'Unity: перша гра', 'Unity: your first game'), sec: 70, qz: Q(O('Объект в сцене Unity называется…', 'Обʼєкт у сцені Unity називається…', 'An object in a Unity scene is a…'), 'GameObject', 'Frame', 'Layer') },
    { id: 'g2', n: O('Геймдизайн: кор‑луп', 'Геймдизайн: кор‑луп', 'Game design: the core loop'), sec: 80, qz: Q(O('Кор‑луп — это…', 'Кор‑луп — це…', 'A core loop is…'), O('главный повторяющийся цикл игры', 'головний цикл гри, що повторюється', 'the main repeating cycle'), O('финальный босс', 'фінальний бос', 'the final boss'), O('меню настроек', 'меню налаштувань', 'the settings menu')) },
    { id: 'g3', n: O('Физика и коллизии', 'Фізика й колізії', 'Physics and collisions'), sec: 90, qz: Q(O('Чтобы объект падал, ему нужен…', 'Щоб обʼєкт падав, йому потрібен…', 'For an object to fall it needs a…'), 'Rigidbody', 'Sprite', 'Canvas') },
    { id: 'g4', n: O('Баланс сложности', 'Баланс складності', 'Difficulty balance'), sec: 90, qz: Q(O('Сложность лучше поднимать…', 'Складність краще піднімати…', 'Difficulty should rise…'), O('плавно', 'плавно', 'gradually'), O('резко в начале', 'різко на початку', 'sharply at the start'), O('никогда', 'ніколи', 'never')) },
    { id: 'g5', n: O('Пиксель‑арт для игр', 'Піксель‑арт для ігор', 'Pixel art for games'), sec: 110, qz: Q(O('Пиксель‑арт масштабируют…', 'Піксель‑арт масштабують…', 'Pixel art is scaled…'), O('без сглаживания', 'без згладжування', 'without smoothing'), O('с размытием', 'з розмиттям', 'with blur'), O('в JPEG', 'у JPEG', 'as JPEG')) },
    { id: 'g6', n: O('Плейтесты: как слушать игроков', 'Плейтести: як слухати гравців', 'Playtests: listening to players'), sec: 110, qz: Q(O('На плейтесте лучше…', 'На плейтесті краще…', 'At a playtest you should…'), O('молча смотреть', 'мовчки дивитися', 'watch quietly'), O('подсказывать', 'підказувати', 'give hints'), O('спорить', 'сперечатися', 'argue')) },
  ],
};
export function startGuide(k, id) {
  const f = fl();
  if (f.guide) return { ok: false, msg: T('Сначала досмотрите текущий гайд', 'Спочатку додивіться поточний гайд', 'Finish the current guide first') };
  const g = GUIDES[k]?.find((x) => x.id === id); if (!g) return { ok: false };
  if (f.guides[id]) return { ok: false, msg: T('Уже смотрели', 'Вже дивилися', 'Already watched') };
  if ((f.sk[k] || 0) >= GUIDE_CAP) return { ok: false, msg: T('Гайды уже ничему не учат — нужны курсы', 'Гайди вже нічого не вчать — потрібні курси', 'Guides teach you nothing new — you need courses') };
  f.guide = { k, id, start: now(), end: now() + g.sec * 1000 };
  emit('fl');
  return { ok: true };
}
export const guideLeft = () => { const g = fl().guide; return g ? Math.max(0, Math.ceil((g.end - now()) / 1000)) : 0; };
export const guideDef = (gd = fl().guide) => gd && GUIDES[gd.k].find((x) => x.id === gd.id);
// after watching: one question; right = full lesson, wrong = half
export function guideQuiz(right) {
  const f = fl(), gd = f.guide; if (!gd || guideLeft()) return null;
  f.guide = null; f.guides[gd.id] = 1;
  const base = clamp(7 - (f.sk[gd.k] || 0) / 8, 2.5, 7);
  const g = addSkill(gd.k, right ? base : base / 2, GUIDE_CAP);
  addXP(4);
  emit('fl');
  return { k: gd.k, gain: g };
}

// ---------------------------------------------------------------- courses in the Shadow: teach more, some are scams
export const COURSES = [
  { tier: 0, n: O('Базовый', 'Базовий', 'Basic'), usd: 80, gain: 12, req: 0, lessons: 3 },
  { tier: 1, n: O('Профи', 'Профі', 'Pro'), usd: 320, gain: 20, req: 20, lessons: 3 },
  { tier: 2, n: O('Мастер‑класс', 'Майстер‑клас', 'Masterclass'), usd: 1100, gain: 28, req: 45, lessons: 4 },
];
const SELLERS_OK = ['@kursy_pro', '@skillbox_leak', '@it_mentor', '@design_school', '@montage_hub', '@gamedev_ru'];
const SELLERS_BAD = ['@super_kurs_99', '@luxury_skill', '@easy_money_it', '@top1_mentor', '@kurs_za_1den'];
// offers change every 30 minutes: honest sellers (many reviews, small discount) and shady ones (5.0, few reviews, −80 %)
export function courseOffers() {
  const s = G.s, w = Math.floor(s.t / 30);
  const r = new RNG(`crs|${w}`);
  const out = [];
  for (const k of Object.keys(SKILLS)) {
    for (const c of COURSES) {
      if (!r.chance(c.tier === 2 ? 0.55 : 0.8)) continue;
      const shady = r.chance(0.4);
      const disc = shady ? r.int(55, 85) : r.pick([0, 0, 10, 15, 20, 25]);
      out.push({ id: `cr${w}_${k}_${c.tier}`, k, tier: c.tier, seller: shady ? r.pick(SELLERS_BAD) : r.pick(SELLERS_OK), shady, rating: shady ? 5 : +r.float(4.4, 4.9).toFixed(1), revs: shady ? r.int(2, 19) : r.int(80, 900), disc, usd: Math.round(c.usd * (1 - disc / 100)), old: c.usd, urgent: shady && r.chance(0.7), scamP: shady ? 0.55 : 0.08 });
    }
  }
  return out;
}
export const offersRefreshAt = () => (Math.floor(G.s.t / 30) + 1) * 30;
export function buyCourse(o) {
  const f = fl(), c = COURSES[o.tier];
  if (f.course) return { ok: false, msg: T('Сначала пройдите текущий курс', 'Спочатку пройдіть поточний курс', 'Finish your current course first') };
  if (skill(o.k) < c.req) return { ok: false, msg: T(`Для этого курса нужен навык ${c.req}+`, `Для цього курсу потрібна навичка ${c.req}+`, `This course needs skill ${c.req}+`) };
  if (f.taken[o.id]) return { ok: false, msg: T('Уже куплено', 'Вже куплено', 'Already bought') };
  if (!spend(o.usd, 'other', T(`Курс «${L(SKILLS[o.k].n)}» у ${o.seller}`, `Курс «${L(SKILLS[o.k].n)}» у ${o.seller}`, `Course “${L(SKILLS[o.k].n)}” from ${o.seller}`))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  f.taken[o.id] = 1;
  const r = new RNG(`crsbuy|${o.id}|${G.s.t}`);
  // the scam is decided now, revealed later
  const scam = r.chance(o.scamP) ? r.pick(['vanish', 'leak', 'old']) : null;
  if (scam === 'vanish') {
    f.scammed++;
    notify('dark', T('Продавец курса исчез', 'Продавець курсу зник', 'The course seller vanished'), T(`${o.seller} заблокировал вас сразу после оплаты. ${fmtUsd(o.usd)} не вернуть.`, `${o.seller} заблокував вас одразу після оплати. ${fmtUsd(o.usd)} не повернути.`, `${o.seller} blocked you right after paying. ${fmtUsd(o.usd)} is gone.`));
    emit('fl');
    return { ok: true, scam };
  }
  f.course = { k: o.k, tier: o.tier, seller: o.seller, lesson: 0, lessons: c.lessons, scam, gain: c.gain, start: now(), end: now() + lessonSec(o.tier) * 1000 };
  emit('fl');
  return { ok: true };
}
const lessonSec = (tier) => [90, 120, 150][tier];
export const lessonLeft = () => { const c = fl().course; return c ? Math.max(0, Math.ceil((c.end - now()) / 1000)) : 0; };
// a lesson is watched in real time; then the next one starts; the gain comes at the end
export function nextLesson() {
  const f = fl(), c = f.course; if (!c || lessonLeft()) return null;
  c.lesson++;
  if (c.lesson < c.lessons) { c.start = now(); c.end = now() + lessonSec(c.tier) * 1000; c.told = 0; emit('fl'); return { done: false }; }
  f.course = null;
  const gain = c.scam === 'leak' ? 2 : c.scam === 'old' ? Math.round(c.gain * 0.4) : c.gain;
  const g = addSkill(c.k, gain, 100);
  addXP(15 + c.tier * 10);
  if (c.scam === 'leak') notify('dark', T('Курс оказался сливом', 'Курс виявився зливом', 'The course was a leak'), T('Это были те же бесплатные гайды с TrubaTube, только с водяным знаком.', 'Це були ті самі безкоштовні гайди з TrubaTube, лише з водяним знаком.', 'It was the same free TrubaTube guides with a watermark.'));
  else if (c.scam === 'old') notify('dark', T('Курс устарел', 'Курс застарів', 'The course was outdated'), T('Половина уроков про программы пятилетней давности. Чему‑то научились, но немного.', 'Половина уроків про програми п’ятирічної давності. Чогось навчилися, але небагато.', 'Half the lessons cover five‑year‑old software. You learned a bit.'));
  emit('fl');
  return { done: true, k: c.k, gain: g, scam: c.scam };
}

// ---------------------------------------------------------------- tick (every real second from the sim)
export function flTick() {
  const s = G.s; if (!s?.fl) return;
  const f = s.fl;
  if (f.job && s.t >= f.job.end) finishJob();
  if (f.guide && !f.guide.told && guideLeft() === 0) { f.guide.told = 1; notify('computer', T('Гайд досмотрен', 'Гайд переглянуто', 'Guide finished'), T('Ответьте на вопрос в TrubaTube, чтобы закрепить урок.', 'Дайте відповідь на питання в TrubaTube, щоб закріпити урок.', 'Answer the question on TrubaTube to lock in the lesson.'), { noBadge: true }); emit('fl'); }
  if (f.course && !f.course.told && lessonLeft() === 0) { f.course.told = 1; notify('computer', T('Урок курса досмотрен', 'Урок курсу переглянуто', 'Course lesson finished'), T('Откройте TrubaTube на ПК, чтобы перейти к следующему.', 'Відкрийте TrubaTube на ПК, щоб перейти до наступного.', 'Open TrubaTube on your PC for the next one.'), { noBadge: true }); emit('fl'); }
}
export const pickClient = () => pickR(CLIENTS);
