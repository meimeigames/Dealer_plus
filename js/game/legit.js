// Legit check by category. Every kind of thing has its own check points: sneakers — box label vs tongue tag,
// heel stitching, insole print, UV lamp, weight; cars — VIN plate vs papers, paint gauge, odometer vs the ECU,
// wear, engine sound; cards — light test, print rosette, centering, edges; phones — IMEI, parts history,
// battery… Checking it yourself means photographing every point and comparing it with the reference: blurry
// photos hide differences, a 1:1 replica differs in just one or two places, so your verdict can be wrong.
// Paid: LegitAI from your photos (cheap, usually right), an expert (exact, takes a few minutes, gives a
// certificate, needs clear photos) and, for vehicles, a VIN check in the databases.
import { G, emit } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { clamp, rnd, rint, uid } from '../core/util.js';
import { RNG } from '../core/rng.js';
import { VEHICLE_CATS, DEFECTS } from '../data/catalog.js';
import { itemValue, itemTitle, defectName } from './items.js';
import { spend, stat, addXP, upLevel, notify } from './player.js';
import { wt } from '../core/wait.js';
import { perk } from './perks.js';

const O = (ru, uk, en) => [ru, uk, en];
// [id, icon, name, kind of comparison, what a difference means ('fake' or defect codes), x%, y% on the photo, extra]
const P = (id, ic, n, k, rev, x, y, o = {}) => ({ id, ic, n, k, rev: [].concat(rev), x, y, ...o });
const LOGO = (n, x = 50, y = 40, o) => P('logo', '🔤', n, 'logo', 'fake', x, y, o);
const SERIAL = (n, x = 60, y = 70, rev = 'fake') => P('serial', '🔢', n, 'serial', rev, x, y);
const WEIGHT = P('weight', '⚖️', O('Вес на весах', 'Вага на вагах', 'Weight on a scale'), 'weight', 'fake', 50, 55);
const UV = (rev = 'fake', x = 42, y = 66) => P('uv', '🟣', O('УФ‑лампа: клей, метки, реставрация', 'УФ‑лампа: клей, мітки, реставрація', 'UV lamp: glue, marks, restoration'), 'uv', rev, x, y);
const COLOR = (n, rev = 'fake', x = 35, y = 45) => P('color', '🎨', n, 'color', rev, x, y);
const SEAL = P('seal', '🏷', O('Гарантийная пломба', 'Гарантійна пломба', 'Warranty seal'), 'seal', 'fake', 70, 72);

export const PROFILES = {
  sneakers: [
    P('sku', '📦', O('Этикетка коробки ↔ бирка на язычке', 'Етикетка коробки ↔ бирка на язичку', 'Box label ↔ tongue tag'), 'sku', 'fake', 50, 28),
    P('heel', '🧵', O('Строчка на пятке', 'Строчка на пʼятці', 'Heel stitching'), 'stitch', 'fake', 80, 56),
    LOGO(O('Печать на стельке', 'Друк на устілці', 'Insole print'), 44, 48),
    UV('fake', 40, 74), WEIGHT,
  ],
  clothing: [
    LOGO(O('Бирка на воротнике', 'Бирка на комірі', 'Neck label'), 50, 18),
    P('qr', '📱', O('QR‑код на бирке состава', 'QR‑код на бирці складу', 'QR code on the care tag'), 'qr', 'fake', 30, 70),
    P('stitch', '🧵', O('Строчка шва', 'Строчка шва', 'Seam stitching'), 'stitch', 'fake', 70, 60),
    LOGO(O('Гравировка на молнии', 'Гравіювання на блискавці', 'Zipper engraving'), 55, 50, { id: 'zip', text: 'YKK' }),
    COLOR(O('Цвет ткани при дневном свете', 'Колір тканини при денному світлі', 'Fabric colour in daylight'), 'w_fade'),
  ],
  bags: [
    SERIAL(O('Дата‑код внутри', 'Дата‑код усередині', 'Date code inside'), 60, 62),
    LOGO(O('Тиснение логотипа', 'Тиснення логотипа', 'Heat stamp'), 50, 40),
    P('stitch', '🧵', O('Стежки на ручке', 'Стібки на ручці', 'Handle stitching'), 'stitch', 'fake', 50, 12),
    P('pattern', '🧩', O('Рисунок канвы на шве', 'Малюнок канви на шві', 'Canvas pattern at the seam'), 'pattern', 'fake', 22, 60),
    COLOR(O('Фурнитура: оттенок металла', 'Фурнітура: відтінок металу', 'Hardware: metal tone'), 'fake', 70, 35),
  ],
  watches: [
    SERIAL(O('Номер на корпусе', 'Номер на корпусі', 'Case serial'), 50, 80),
    P('tick', '⏱', O('Ход секундной стрелки', 'Хід секундної стрілки', 'Seconds hand motion'), 'tick', 'fake', 50, 48),
    P('cyclops', '🔍', O('Линза над датой', 'Лінза над датою', 'Date magnifier'), 'cyclops', 'fake', 68, 50),
    P('dial', '🔬', O('Печать циферблата под лупой', 'Друк циферблата під лупою', 'Dial print under a loupe'), 'dial', ['fake', 't_dial'], 50, 36),
    WEIGHT,
  ],
  jewelry: [
    P('hallmark', '🔖', O('Клеймо пробы', 'Клеймо проби', 'Hallmark'), 'hallmark', 'fake', 62, 66),
    P('acid', '🧪', O('Капля кислоты', 'Крапля кислоти', 'Acid drop'), 'acid', ['fake', 'j_lowgold'], 40, 52),
    P('magnet', '🧲', O('Магнит', 'Магніт', 'Magnet'), 'magnet', 'fake', 50, 40),
    WEIGHT,
  ],
  perfume: [
    P('batch', '🔢', O('Код партии: флакон ↔ коробка', 'Код партії: флакон ↔ коробка', 'Batch code: bottle ↔ box'), 'sku', 'fake', 50, 86),
    LOGO(O('Печать на флаконе', 'Друк на флаконі', 'Print on the bottle'), 50, 50),
    P('cap', '⚖️', O('Вес крышки', 'Вага кришки', 'Cap weight'), 'weight', 'fake', 50, 14),
    COLOR(O('Цвет жидкости', 'Колір рідини', 'Juice colour'), ['fake', 'p_old'], 50, 62),
  ],
  cards: [
    P('light', '🔦', O('Тест фонариком на просвет', 'Тест ліхтариком на просвіт', 'Flashlight test'), 'light', 'fake', 50, 50),
    P('rosette', '🔬', O('Растр печати под лупой', 'Растр друку під лупою', 'Print rosette under a loupe'), 'rosette', 'fake', 36, 36),
    LOGO(O('Шрифт названия', 'Шрифт назви', 'Name font'), 50, 14),
    P('center', '📐', O('Центровка рамки', 'Центрування рамки', 'Border centering'), 'center', 'k_center', 15, 50),
    P('edges', '✂️', O('Края под лупой', 'Краї під лупою', 'Edges under a loupe'), 'edges', 'k_trim', 92, 80),
  ],
  comics: [
    LOGO(O('Логотип на обложке', 'Логотип на обкладинці', 'Cover logo'), 50, 14),
    P('pages', '📄', O('Число страниц', 'Кількість сторінок', 'Page count'), 'pages', 'm_missing', 78, 60),
    UV('m_restored', 40, 60),
    COLOR(O('Цвет обложки', 'Колір обкладинки', 'Cover colour'), 'm_fade', 30, 40),
  ],
  toys: [LOGO(O('Логотип на коробке', 'Логотип на коробці', 'Box logo')), SERIAL(O('Код партии на дне', 'Код партії на дні', 'Batch code underneath')), COLOR(O('Краска фигурки', 'Фарба фігурки', 'Figure paint'), 'y_fade'), UV('y_paint')],
  antiques: [P('sign', '✍️', O('Клеймо мастера', 'Клеймо майстра', 'Maker’s mark'), 'signature', 'fake', 60, 75), UV('q_repair'), COLOR(O('Патина', 'Патина', 'Patina'), 'q_patina'), WEIGHT],
  art: [P('sign', '✍️', O('Подпись автора', 'Підпис автора', 'Artist’s signature'), 'signature', 'fake', 78, 82), UV('fake'), COLOR(O('Краски при дневном свете', 'Фарби при денному світлі', 'Paint in daylight'), 'r_fade'), SERIAL(O('Номер в каталоге', 'Номер у каталозі', 'Catalogue number'), 20, 85)],
  collectibles: [LOGO(O('Логотип и шрифт', 'Логотип і шрифт', 'Logo and font')), SERIAL(O('Серийный номер', 'Серійний номер', 'Serial number')), UV('l_clean'), WEIGHT],
  instruments: [LOGO(O('Логотип на голове грифа', 'Логотип на голові грифа', 'Headstock logo'), 50, 12), SERIAL(O('Серийник на грифе', 'Серійник на грифі', 'Neck serial'), 50, 22), UV('i_crack'), WEIGHT],
  accessories: [LOGO(O('Логотип', 'Логотип', 'Logo')), SERIAL(O('Серийный номер', 'Серійний номер', 'Serial number')), COLOR(O('Цвет корпуса', 'Колір корпусу', 'Body colour')), WEIGHT],
  phones: [
    P('imei', '📲', O('IMEI в настройках ↔ лоток SIM', 'IMEI у налаштуваннях ↔ лоток SIM', 'IMEI in settings ↔ SIM tray'), 'imei', 'fake', 50, 40),
    P('parts', '🧩', O('История запчастей', 'Історія запчастин', 'Parts history'), 'parts', 'nonorig', 50, 55),
    P('health', '🔋', O('Ёмкость аккумулятора', 'Ємність акумулятора', 'Battery health'), 'health', 'battery', 50, 70),
    LOGO(O('Гравировка на корпусе', 'Гравіювання на корпусі', 'Back engraving'), 50, 80),
    WEIGHT,
  ],
  electronics: [SERIAL(O('Серийник: наклейка ↔ система', 'Серійник: наклейка ↔ система', 'Serial: sticker ↔ system')), P('health', '🔋', O('Ёмкость аккумулятора', 'Ємність акумулятора', 'Battery health'), 'health', 'e_battery', 50, 60), SEAL, LOGO(O('Логотип', 'Логотип', 'Logo')), WEIGHT],
  consoles: [SERIAL(O('Серийник: коробка ↔ корпус', 'Серійник: коробка ↔ корпус', 'Serial: box ↔ body')), SEAL, LOGO(O('Логотип', 'Логотип', 'Logo')), WEIGHT],
  pcparts: [SERIAL(O('Серийник: коробка ↔ плата', 'Серійник: коробка ↔ плата', 'Serial: box ↔ board')), SEAL, LOGO(O('Маркировка чипа', 'Маркування чипа', 'Chip marking'), 50, 50)],
  storage: [SERIAL(O('Серийник: наклейка ↔ контроллер', 'Серійник: наклейка ↔ контролер', 'Serial: label ↔ controller')), P('health', '💽', O('SMART‑отчёт', 'SMART‑звіт', 'SMART report'), 'health', 's_bad', 50, 50), SEAL],
  cars: [
    P('vin', '🆔', O('VIN на кузове ↔ техпаспорт', 'VIN на кузові ↔ техпаспорт', 'VIN on the body ↔ papers'), 'vin', 'v_docs', 30, 70, { part: 0.55 }),
    P('gauge', '📟', O('Толщиномер по панелям', 'Товщиномір по панелях', 'Paint gauge on every panel'), 'gauge', ['v_accident', 'v_paint'], 60, 40),
    P('odo', '🧭', O('Пробег: приборка ↔ блоки ЭБУ', 'Пробіг: панель ↔ блоки ЕБУ', 'Mileage: dash ↔ ECUs'), 'odo', 'v_mileage', 45, 50),
    P('wear', '🦶', O('Износ руля, педалей, сидений', 'Знос керма, педалей, сидінь', 'Wheel, pedal and seat wear'), 'wear', 'v_mileage', 40, 55),
    P('knock', '🔊', O('Звук двигателя на холостых', 'Звук двигуна на холостих', 'Engine sound at idle'), 'knock', 'v_engine', 25, 45),
  ],
  bikes: [SERIAL(O('Номер рамы', 'Номер рами', 'Frame number'), 45, 70, []), P('health', '🔋', O('Тест батареи', 'Тест батареї', 'Battery test'), 'health', 'bk_battery', 50, 50), COLOR(O('Ржавчина на цепи', 'Іржа на ланцюгу', 'Rust on the chain'), 'bk_rust', 55, 70)],
};
const DEFAULT = [LOGO(O('Логотип и шрифт', 'Логотип і шрифт', 'Logo and font')), SERIAL(O('Серийный номер', 'Серійний номер', 'Serial number')), COLOR(O('Цвет и материал', 'Колір і матеріал', 'Colour and material')), WEIGHT];
export const profileOf = (cat) => PROFILES[cat] || DEFAULT;
export const isVehicle = (it) => VEHICLE_CATS.includes(it.cat);
// does this kind of item have a "fake or not" question at all
export const canBeFake = (it) => profileOf(it.cat).some((p) => p.rev.includes('fake'));

// the points of a check and, hidden, where this item really differs from the reference
export function checkPoints(it) {
  const r = new RNG(`lg|${it.id}|${it.seed}`);
  const pts = profileOf(it.cat).map((p) => ({ ...p, rev: [...p.rev], diff: false, mag: null, code: null }));
  const fakePts = pts.filter((p) => p.rev.includes('fake'));
  if (it.fake && fakePts.length) {
    // a cheap fake gives itself away almost everywhere; a 1:1 replica only in one or two subtle places
    const n = it.fake === 1 ? Math.max(2, Math.round(fakePts.length * 0.7)) : r.chance(0.3) ? 2 : 1;
    for (const p of r.shuffle(fakePts).slice(0, n)) { p.diff = true; p.mag = it.fake === 1 ? 'big' : 'small'; }
  }
  for (const p of pts) {
    const hit = p.rev.find((c) => c !== 'fake' && it.defects.some((d) => d.c === c));
    if (!hit || (p.part && !r.chance(p.part))) continue;
    p.diff = true; p.mag ||= DEFECTS[hit]?.sev >= 0.2 ? 'big' : 'small'; p.code = hit;
  }
  return pts;
}

// your own verdict after photographing and comparing. answers[i] = you said "differs"
export function applySelf(it, pts, answers, quals) {
  const fakeQ = pts.some((p) => p.rev.includes('fake'));
  const found = [];
  let fakeFlags = 0, flags = 0, correct = 0;
  pts.forEach((p, i) => {
    const says = !!answers[i];
    if (says === p.diff) correct++;
    if (!says) return;
    flags++;
    if (p.rev.includes('fake')) fakeFlags++;
    if (p.diff && p.code) { const d = it.defects.find((x) => x.c === p.code); if (d && !d.known) { d.known = true; found.push(p.code); } }
  });
  const q = quals.length ? quals.reduce((a, b) => a + b, 0) / quals.length : 0;
  const v = fakeQ ? (fakeFlags ? 'fake' : 'orig') : flags ? 'issues' : 'clean';
  // you found real evidence: the fake is now known to you
  if (v === 'fake' && it.fake && pts.some((p, i) => answers[i] && p.diff && p.rev.includes('fake'))) it.fakeKnown = true;
  const conf = clamp(Math.round(46 + q * 32 + (fakeFlags !== 1 ? 8 : 0) + upLevel('expert') * 2), 40, 95);
  it.selfCheck = { v, conf, at: G.s.t };
  stat('legit'); addXP(5 + found.length * 3);
  emit('inv');
  return { v, conf, found, correct, total: pts.length, flags, q, right: fakeQ ? (v === 'fake') === !!it.fake : null };
}

// ---------------------------------------------------------------- paid checks
const val = (it) => itemValue(it, G.s.player.city, 'known');
export const aiCost = (it) => (perk('ai') ? 0 : Math.max(3, val(it) * 0.012)); // legit checkers get the boutique's subscription
// LegitAI: judges by your photos; clear photos and a cheap fake → almost always right, a replica fools it more often
export function aiCheck(it, q) {
  if (aiCost(it) && !spend(aiCost(it), 'service', 'LegitAI')) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const acc = clamp(0.66 + q * 0.27 - (it.fake === 2 ? 0.14 : 0), 0.5, 0.96);
  const truth = it.fake ? 'fake' : 'orig';
  const v = Math.random() < acc ? truth : truth === 'fake' ? 'orig' : 'fake';
  const conf = clamp(Math.round(acc * 100 + rnd(-9, 5)), 52, 99);
  it.aiCheck = { v, conf, at: G.s.t };
  if (v === 'fake' && it.fake) it.fakeKnown = true;
  stat('legit'); addXP(3); emit('inv');
  return { ok: true, v, conf };
}
export const expertCost = (it) => (isVehicle(it) ? Math.max(40, val(it) * 0.008) : Math.max(5, val(it) * 0.05));
export const expertBusy = (it) => (G.s.repairs || []).some((r) => r.itemId === it.id && r.kind === 'auth');
// an expert answers in a few minutes and is never wrong — but refuses blurry photos (no charge)
export function expertCheck(it, q) {
  if (expertBusy(it)) return { ok: false, msg: T('Уже у эксперта', 'Вже в експерта', 'Already with the expert') };
  if (q < 0.3) return { ok: false, retake: true, msg: T('Эксперт: «По таким фото ничего не видно, переснимите»', 'Експерт: «На таких фото нічого не видно, перезніміть»', 'Expert: “I can’t see a thing on these photos, retake them”') };
  if (!spend(expertCost(it), 'service', T('Экспертиза', 'Експертиза', 'Authentication'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  const mins = rint(3, 6);
  (G.s.repairs ||= []).push({ id: uid('r'), itemId: it.id, kind: 'auth', done: G.s.t + mins, start: G.s.t });
  stat('legit'); emit('inv');
  return { ok: true, mins };
}
export function expertDone(it) {
  it.fakeKnown = true;
  if (isVehicle(it)) { for (const d of it.defects) d.known = true; it.diag = true; }
  else if (!it.fake) it.authOk = true;
  it.expert = { v: it.fake ? 'fake' : isVehicle(it) ? (it.defects.length ? 'issues' : 'clean') : 'orig', at: G.s.t };
  addXP(4);
  notify('legit', T('Экспертиза готова', 'Експертиза готова', 'Authentication done'), `${itemTitle(it)}: ${verdictText(it.expert.v)}`);
}
// vehicles: a check in the databases (pledges, registered mileage, accidents)
export const vinCost = (it) => Math.max(12, val(it) * 0.002);
export function vinCheck(it) {
  if (it.vinChecked) return { ok: false, msg: T('Уже проверяли', 'Вже перевіряли', 'Already checked') };
  if (!spend(vinCost(it), 'service', T('Проверка VIN', 'Перевірка VIN', 'VIN check'))) return { ok: false, msg: T('Не хватает денег', 'Не вистачає грошей', 'Not enough money') };
  it.vinChecked = true;
  const found = [];
  for (const d of it.defects) if (['v_docs', 'v_mileage', 'v_accident'].includes(d.c) && !d.known) { d.known = true; found.push(d.c); }
  stat('legit'); addXP(3); emit('inv');
  return { ok: true, found };
}
export const verdictText = (v) => ({
  fake: T('подделка', 'підробка', 'fake'), orig: T('оригинал', 'оригінал', 'authentic'),
  issues: T('есть проблемы', 'є проблеми', 'has issues'), clean: T('чистая история', 'чиста історія', 'clean history'),
}[v] || '—');
export const foundText = (codes) => codes.map((c) => defectName(c)).join(', ');
export const pointName = (p) => `${p.ic} ${L(p.n)}`;

