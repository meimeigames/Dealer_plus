// Workshop (repairs), Legit Check, Phone Lab and Delivery apps.
import { G, emit } from '../core/state.js';
import { T, L, dur } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { DEFECTS, LOCKS, LUXURY_CATS, MODEL } from '../data/catalog.js';
import { CITY } from '../data/world.js';
import { icon } from '../ui/icons.js';
import { go, rerender, toast, confirmBox, ago, openApp, UI } from '../ui/shell.js';
import { img, empty, bar, row, defectList, tags } from '../ui/comp.js';
import { itemTitle, itemSub, itemValue, defectName, lockName } from '../game/items.js';
import { getItem, upLevel } from '../game/player.js';
import { repairQuote, diyRepair, masterRepair, cleanItem, diagCost, diagnose, authCost, paidAuth, gradeCost, sendToGrading, busy, reflash, jailbreak, needs, buyPart, buyCons, buyTool, hasTool, consLeft, consPackPrice, PACK, diyWithParts, toolBonus, dismantle, dismantleYield, sellPart, partSellPrice, homeOdds, rRank, rNext, rxp, baseTool } from '../game/workshop.js';
import { TOOLS, CONS, PART_NAMES, QUALITY, MODEL_PART_CATS, partPrice, RECIPES } from '../data/parts.js';
import { choose } from '../ui/shell.js';
import { playMini } from '../mini/engine.js';
import { legitFlow, regName, regColors } from './common.js';
import { sfx } from '../ui/sfx.js';
import { atHome, isAt } from '../game/city.js';
import { verdictText, canBeFake, profileOf, aiCost, expertCost, vinCost, vinCheck, foundText, isVehicle } from '../game/legit.js';

const GAME_LABEL = {
  screen: ['Установите новый дисплей ровно в рамку', 'Встановіть новий дисплей рівно в рамку', 'Fit the new screen precisely'],
  screws: ['Открутите винты по порядку', 'Відкрутіть гвинти по порядку', 'Remove the screws in order'],
  solder: ['Пайка: жмите, когда жало над контактом', 'Пайка: тисніть, коли жало над контактом', 'Solder: tap when the tip is over the pad'],
  wires: ['Соедините шлейфы по цветам', 'Зʼєднайте шлейфи за кольорами', 'Reconnect the ribbon cables'],
  scrub: ['Очистите и отполируйте', 'Очистіть і відполіруйте', 'Clean and polish'],
  align: ['Выставьте деталь точно на место', 'Виставте деталь точно на місце', 'Set the part exactly in place'],
  color: ['Подберите краску в тон', 'Підберіть фарбу в тон', 'Match the paint'],
  dent: ['Выправляйте вмятину точными ударами', 'Виправляйте вмʼятину точними ударами', 'Tap out the dent with precise hits'],
};

// what each step of a repair is called (shown before you start)
const STEP_NAME = {
  ph_heat: ['прогрев клея', 'прогрів клею', 'heat the glue'], ph_open: ['вскрытие по порядку', 'розкриття по порядку', 'open in order'], ph_battery: ['клеевые ленты', 'клейові стрічки', 'adhesive strips'], ph_bend: ['пресс', 'прес', 'press'], ph_ultra: ['ультразвук', 'ультразвук', 'ultrasonic'], ph_speaker: ['тест звука', 'тест звуку', 'sound test'],
  lt_screws: ['винты по длине', 'гвинти за довжиною', 'screws by length'], lt_keys: ['клавиши', 'клавіші', 'keys'], lt_paste: ['термопаста', 'термопаста', 'thermal paste'], lt_short: ['поиск КЗ', 'пошук КЗ', 'find the short'], lt_hinge: ['момент затяжки', 'момент затягування', 'torque'], lt_dent: ['вмятина', 'вмʼятина', 'dent'],
  cn_open: ['разборка', 'розбирання', 'teardown'], cn_laser: ['ток лазера', 'струм лазера', 'laser current'], cn_stick: ['калибровка стика', 'калібрування стіка', 'stick calibration'], cn_retro: ['УФ‑отбеливание', 'УФ‑відбілювання', 'UV bleach'],
  sh_glue: ['клей по контуру', 'клей по контуру', 'glue line'], sh_press: ['пресс', 'прес', 'press'], sh_steam: ['пар', 'пара', 'steam'], cl_stitch: ['шов', 'шов', 'seam'], cl_zip: ['строчка молнии', 'рядок блискавки', 'zip seam'], bg_edge: ['покраска уреза', 'фарбування зрізу', 'edge paint'], bg_steam: ['форма паром', 'форма парою', 'steam shaping'],
  wt_back: ['крышка ключом', 'кришка ключем', 'caseback'], wt_reg: ['таймграфер', 'таймграфер', 'timegrapher'], jw_prongs: ['лапки крест‑накрест', 'лапки навхрест', 'prongs'], jw_size: ['шперак', 'шперак', 'mandrel'], jw_solder: ['пайка горелкой', 'паяння пальником', 'torch solder'],
  car_lug: ['гайки звёздочкой', 'гайки зірочкою', 'star pattern'], car_pump: ['давление', 'тиск', 'pressure'], car_obd: ['сканер OBD', 'сканер OBD', 'OBD scan'], car_bolts: ['болты по схеме', 'болти за схемою', 'bolt sequence'], car_idle: ['холостые', 'холості', 'idle'], car_fluid: ['уровень ATF', 'рівень ATF', 'ATF level'], car_fuse: ['предохранители', 'запобіжники', 'fuses'], car_pdr: ['PDR', 'PDR', 'PDR'], car_seal: ['герметик', 'герметик', 'sealant'], car_lights: ['снятие фары', 'зняття фари', 'lamp removal'], car_aim: ['регулировка света', 'регулювання світла', 'beam aim'],
  bk_true: ['восьмёрка', 'вісімка', 'wheel truing'], bk_brake: ['калипер', 'каліпер', 'caliper'], bk_cells: ['банки батареи', 'банки батареї', 'battery cells'], in_tune: ['настройка', 'налаштування', 'tuning'], in_truss: ['анкер', 'анкер', 'truss rod'], in_glue: ['клей в трещину', 'клей у тріщину', 'crack glue'], dentfix: ['вмятина', 'вмʼятина', 'dent'],
  screws: ['винты', 'гвинти', 'screws'], screen: ['дисплей', 'дисплей', 'screen'], solder: ['пайка', 'паяння', 'soldering'], wires: ['шлейфы', 'шлейфи', 'cables'], scrub: ['чистка и полировка', 'чистка й полірування', 'clean & polish'], align: ['установка детали', 'встановлення деталі', 'fit the part'], color: ['подбор краски', 'підбір фарби', 'paint match'], dent: ['вмятина', 'вмʼятина', 'dent'],
};
Object.assign(STEP_NAME, {
  ph_backglass: ['клей по контуру крышки', 'клей по контуру кришки', 'glue the back cover'], ph_lens: ['осколки и новое стекло', 'уламки й нове скло', 'shards & new glass'], ph_spk: ['замена динамика', 'заміна динаміка', 'speaker swap'],
  cam_lens: ['фокус объектива', 'фокус обʼєктива', 'lens focus'], cpu_pins: ['выпрямить ножки', 'випрямити ніжки', 'straighten pins'], hdd_glue: ['склеить корпус', 'склеїти корпус', 'glue the casing'],
  sh_insole: ['вырезать стельку', 'вирізати устілку', 'cut the insole'], wt_crystal: ['запрессовка стекла', 'запресування скла', 'press the crystal'], wt_clean: ['разборка механизма', 'розбирання механізму', 'strip the movement'],
  wt_bezel: ['установка безеля', 'встановлення безеля', 'fit the bezel'], pf_cap: ['подбор крышки', 'підбір кришки', 'find the cap'], fix_part: ['замена детали', 'заміна деталі', 'swap the part'],
  cm_press: ['пресс корешка', 'прес корінця', 'spine press'], cm_tear: ['подклейка надрыва', 'підклеювання надриву', 'mend the tear'], toy_find: ['поиск деталей', 'пошук деталей', 'find the pieces'],
  toy_glue: ['склейка', 'склеювання', 'glue'], ant_resin: ['смола в трещину', 'смола в тріщину', 'resin fill'], ant_mech: ['переборка механизма', 'перебирання механізму', 'overhaul'],
  art_stitch: ['шов холста', 'шов полотна', 'canvas stitch'], art_frame: ['струбцины крест‑накрест', 'струбцини навхрест', 'clamp crosswise'], car_glass: ['установка стекла', 'встановлення скла', 'set the glass'],
  fw_flash: ['выбор прошивки', 'вибір прошивки', 'pick the firmware'],
});
const stepNames = (steps) => steps.map((k) => L(STEP_NAME[k] || [k, k, k])).join(' → ');
// ---------------------------------------------------------------- REPAIR
function repairMain() {
  const s = G.s;
  const active = s.repairs.map((r) => ({ r, it: getItem(r.itemId) })).filter((x) => x.it);
  const fixable = s.inv.filter((i) => !i.shop && (i.defects.some((d) => d.known && (DEFECTS[d.c]?.fix || RECIPES[d.c])) || !i.cleaned || (['cards', 'comics'].includes(i.cat) && !i.grade && !i.sealed)));
  return `${active.length ? `<h3 class="sub">${T('В работе', 'У роботі', 'In progress')}</h3>` + active.map(({ r, it }) => `<div class="card"><div class="row"><div class="th" style="width:54px;height:54px;border-radius:10px;overflow:hidden">${img(it)}</div><div class="grow"><b>${esc(itemTitle(it))}</b><div class="small m">${r.kind === 'grade' ? T('Грейдинг', 'Грейдинг', 'Grading') : r.kind === 'auth' ? T('Экспертиза подлинности', 'Експертиза справжності', 'Authentication') : esc(defectName(r.code))} · <span data-cd="${r.done}" data-fmt="long"></span></div><div class="bar mt"><i data-bar-from="${r.start}" data-bar-to="${r.done}"></i></div></div></div></div>`).join('') : ''}
    <h3 class="sub">${T('Можно улучшить', 'Можна покращити', 'Can be improved')}</h3>
    ${fixable.length ? fixable.map((it) => row(it, `<span class="small b">${icon('wrench', 'style="width:18px"')}</span>`, `${esc(itemSub(it))}`, 'go', 'item')).join('') : empty('wrench', T('Нечего чинить', 'Нічого лагодити', 'Nothing to fix'), T('Осмотрите вещи на складе — найдутся скрытые дефекты.', 'Огляньте речі на складі — знайдуться приховані дефекти.', 'Inspect items to reveal hidden issues.'))}`;
}
function repairItem(p) {
  const it = getItem(p.id);
  if (!it) return empty('box', T('Вещь не найдена', 'Річ не знайдено', 'Item not found'));
  const b = busy(it.id);
  const known = it.defects.filter((d) => d.known);
  const unknown = it.defects.length - known.length;
  const v = itemValue(it, G.s.player.city, 'known');
  let h = `<div class="card row"><div class="th" style="width:90px;height:90px;border-radius:14px;overflow:hidden;flex:none">${img(it)}</div><div class="grow"><b>${esc(itemTitle(it))}</b><div class="small m">${esc(itemSub(it))}</div><div class="small">${T('Оценка', 'Оцінка', 'Value')}: <b>${fmt(v)}</b></div>${tags(it)}</div></div>`;
  if (b) h += `<div class="card warn">${T('Вещь у мастера', 'Річ у майстра', 'Item is at the workshop')}</div>`;
  if (known.some((d) => repairQuote(it, d.c) || needs(it, d.c))) {
    const o = homeOdds(), nx = rNext(), bt = baseTool(it);
    h += `<div class="card rp-skill"><div class="row between"><b>🧰 ${T('Ремонт дома', 'Ремонт удома', 'Home repair')}: ${esc(L(rRank().n))}</b><span class="small m">${nx ? `${Math.floor(rxp())}/${nx.min}` : 'MAX'}</span></div><div class="bar mt"><i style="width:${nx ? Math.min(100, rxp() / nx.min * 100) : 100}%"></i></div>
      <div class="small mt">${T(`Если сделать аккуратно — выйдет примерно в ${o.show}% случаев. При неудаче ${o.dmgShow}% — сорвётся рука и вещь пострадает.`, `Якщо зробити акуратно — вийде приблизно в ${o.show}% випадків. При невдачі ${o.dmgShow}% — зірветься рука й річ постраждає.`, `Done carefully it works about ${o.show}% of the time. On a failure there’s a ${o.dmgShow}% chance your hand slips and the item gets damaged.`)}</div>
      <div class="small m">${hasTool(bt) ? '✓' : '✕'} ${TOOLS[bt].icon} ${esc(L(TOOLS[bt].n))} · ${atHome() ? '✓' : '✕'} 🏠 ${T('чинить можно только дома', 'лагодити можна лише вдома', 'repairs are done at home')}</div></div>`;
  }
  for (const d of known) {
    const q = repairQuote(it, d.c);
    const n = needs(it, d.c);
    h += `<div class="card"><div class="row between"><b>⚠ ${esc(defectName(d.c))}</b><span class="small r">−${Math.round(DEFECTS[d.c].sev * 100)}%</span></div>`;
    if (!q && !n) { h += `<div class="small m mt">${T('Не ремонтируется', 'Не ремонтується', 'Can’t be repaired')}</div></div>`; continue; }
    if (n) {
      const lines = [];
      if (n.key) {
        const st = n.st;
        lines.push(`<div class="row between mt"><span>🔩 ${esc(L(PART_NAMES[n.r.part]))}</span><span class="small m">${T('ориг', 'ориг', 'orig')} ${st.orig} · ${T('копия', 'копія', 'copy')} ${st.copy} · ${T('б/у', 'вжив', 'used')} ${st.used}</span></div>
          <div class="btns"><button class="btn xs dark" data-a="bpart" data-v="${it.id}" data-w="${n.r.part}" data-q="orig">${T('Оригинал', 'Оригінал', 'Original')} ${fmt(partPrice(it.m, n.r.part, 'orig'))}</button><button class="btn xs dark" data-a="bpart" data-v="${it.id}" data-w="${n.r.part}" data-q="copy">${T('Копия', 'Копія', 'Copy')} ${fmt(partPrice(it.m, n.r.part, 'copy'))}</button></div>`);
      }
      for (const c of n.r.cons) lines.push(`<div class="row between mt"><span>🧴 ${esc(L(CONS[c].n))}</span>${consLeft(c) ? `<span class="small g">${T('есть', 'є', 'have')} ${consLeft(c)}</span>` : `<button class="btn xs dark" data-a="bcons" data-v="${c}">${T('Купить', 'Купити', 'Buy')} ×${PACK} · ${fmt(consPackPrice(c))}</button>`}</div>`);
      if (n.r.tool) lines.push(`<div class="row between mt"><span>${TOOLS[n.r.tool].icon} ${esc(L(TOOLS[n.r.tool].n))}</span>${n.toolOk ? `<span class="small g">✓ ${T('есть', 'є', 'owned')}</span>` : `<button class="btn xs dark" data-a="btool" data-v="${n.r.tool}">${T('Купить', 'Купити', 'Buy')} ${fmt(TOOLS[n.r.tool].price)}</button>`}</div>`);
      h += `<div class="small m mt">${T('Этапы', 'Етапи', 'Steps')}: ${esc(stepNames(n.r.steps))}${lines.length ? '' : ' · ' + T('материалы не нужны', 'матеріали не потрібні', 'no supplies needed')}</div>${lines.join('')}`;
    }
    h += `<div class="btns">${n ? `<button class="btn sm" data-a="diyp" data-v="${it.id}" data-w="${d.c}" ${b || !n.ok ? 'disabled' : ''}>🛠 ${T('Починить самому', 'Полагодити самому', 'Fix it myself')} · ~${homeOdds(n.r.steps).show}%</button>` : `<button class="btn sm" data-a="diy" data-v="${it.id}" data-w="${d.c}" ${b ? 'disabled' : ''}>🛠 ${T('Сам', 'Сам', 'DIY')} · ${fmt(q.parts)} · ~${homeOdds([q.game]).show}%</button>`}${q ? `<button class="btn sm dark" data-a="master" data-v="${it.id}" data-w="${d.c}" ${b ? 'disabled' : ''}>👨‍🔧 ${fmt(q.master)} · ${dur(q.time)}</button>` : ''}</div></div>`;
  }
  if (MODEL_PART_CATS[it.cat] && !it.listed && !b) {
    const y = dismantleYield(it);
    h += `<div class="card"><b>🔩 ${T('Разобрать на запчасти', 'Розібрати на запчастини', 'Dismantle for parts')}</b><div class="d">${T(`Донор: до ${y.length} рабочих деталей этой модели (${y.map((k) => L(PART_NAMES[k])).join(', ') || '—'}). Скрытые поломки найдутся при разборке. Вещь исчезнет.`, `Донор: до ${y.length} робочих деталей цієї моделі. Приховані поломки знайдуться під час розбирання. Річ зникне.`, `Donor: up to ${y.length} working parts of this model. Hidden faults show up during teardown. The item is gone.`)}</div><button class="btn sm dark mt" data-a="dismantle" data-v="${it.id}">${T('Разобрать', 'Розібрати', 'Dismantle')}</button></div>`;
  }
  if (!it.cleaned && !it.sealed) h += `<div class="card"><b>✨ ${T('Чистка и полировка', 'Чистка і полірування', 'Clean & polish')}</b><div class="d">${T('Поднимает состояние на 3–12 пунктов. Один раз.', 'Піднімає стан на 3–12 пунктів. Один раз.', 'Raises condition by 3–12 points. Once.')}</div><button class="btn sm mt" data-a="clean" data-v="${it.id}">${T('Почистить', 'Почистити', 'Clean')}</button></div>`;
  if (unknown && !it.diag) h += `<div class="card"><b>🧪 ${T('Полная диагностика', 'Повна діагностика', 'Full diagnostics')}</b><div class="d">${T('Покажет все скрытые дефекты.', 'Покаже всі приховані дефекти.', 'Reveals all hidden defects.')}</div><button class="btn sm dark mt" data-a="diag" data-v="${it.id}">${fmt(diagCost(it))}</button></div>`;
  if (['cards', 'comics'].includes(it.cat) && !it.grade && !it.sealed) h += `<div class="card"><b>🏅 ${it.cat === 'cards' ? 'PZA' : 'CGS'} ${T('грейдинг', 'грейдинг', 'grading')}</b><div class="d">${T('Профессиональная оценка в слабе. 10 баллов умножает цену в разы. ~10 мин.', 'Професійна оцінка в слабі. 10 балів множить ціну в рази.', 'Slabbed grade; a 10 multiplies the price. ~10 min.')}</div><button class="btn sm mt" data-a="grade" data-v="${it.id}" ${b ? 'disabled' : ''}>${fmt(gradeCost(it))}</button></div>`;
  return h;
}

function partsView() {
  const p = G.s.parts || {};
  const keys = Object.keys(p);
  const model = keys.filter((k) => !k.startsWith('c:'));
  const cons = Object.keys(CONS);
  return `<h2 class="sec">${T('Запчасти', 'Запчастини', 'Spare parts')}</h2><p class="p">${T('Оригинал — как с завода. Копия дешевле, но покупатель может заметить «неоригинальную запчасть». Б/у снимаются с доноров: купите сломанный телефон той же модели и разберите его.', 'Оригінал — як із заводу. Копія дешевша, але покупець може помітити «неоригінальну запчастину». Вживані знімаються з донорів: купіть зламаний телефон тієї ж моделі й розберіть.', 'Original is factory spec. A copy is cheaper but a buyer may spot it. Used parts come from donors: buy a broken one of the same model and dismantle it.')}</p>
    ${model.length ? model.map((k) => { const [m, kind] = k.split(':'); const mm = MODEL[m]; return `<div class="card"><div class="row between"><b>${esc(L(PART_NAMES[kind] || [kind, kind, kind]))}</b><span class="small m">${esc(mm ? `${mm.brand} ${mm.name}` : m)}</span></div><div class="btns">${['orig', 'copy', 'used'].filter((q) => p[k][q]).map((q) => `<button class="btn xs dark" data-a="spart" data-v="${k}" data-q="${q}">${esc(L(QUALITY[q].n))} ×${p[k][q]} · ${T('продать', 'продати', 'sell')} ${fmt(partSellPrice(m, kind, q === 'used' ? 'orig' : q) * (q === 'used' ? 0.55 : 1))}</button>`).join('')}</div></div>`; }).join('') : empty('wrench', T('Деталей пока нет', 'Деталей поки немає', 'No parts yet'), T('Купите в карточке ремонта или разберите донора.', 'Купіть у картці ремонту або розберіть донора.', 'Buy them in a repair card or dismantle a donor.'))}
    <h3 class="sub">${T('Расходники', 'Витратні матеріали', 'Consumables')}</h3>
    <div class="opt-grid">${cons.map((c) => `<button data-a="bcons" data-v="${c}">${esc(L(CONS[c].n))}<small>${T('есть', 'є', 'have')} ${consLeft(c)} · +${PACK} ${T('за', 'за', 'for')} ${fmt(consPackPrice(c))}</small></button>`).join('')}</div>`;
}
function toolsView() {
  return `<h2 class="sec">${T('Инструменты', 'Інструменти', 'Tools')}</h2><p class="p">${T('Без нужного инструмента вещь можно только отдать мастеру. Микроскоп и полировальный станок ещё и повышают качество работы.', 'Без потрібного інструменту річ можна лише віддати майстрові. Мікроскоп і полірувальний верстат ще й підвищують якість роботи.', 'Without the right tool you can only pay a technician. The microscope and polisher also raise your work quality.')}</p>
    ${Object.entries(TOOLS).map(([k, t]) => `<div class="card row"><div style="font-size:28px;width:40px;text-align:center">${t.icon}</div><div class="grow"><b>${esc(L(t.n))}</b>${t.bonus ? `<div class="small g">${T('бонус к качеству', 'бонус до якості', 'quality bonus')}</div>` : ''}</div>${hasTool(k) ? `<span class="tag g">✓ ${T('есть', 'є', 'owned')}</span>` : `<button class="btn xs" data-a="btool" data-v="${k}">${fmt(t.price)}</button>`}</div>`).join('')}`;
}
export const repairApp = {
  id: 'repair', glyph: 'wrench', lvl: 2,
  name: ['Ремонт', 'Ремонт', 'Repair'], colors: ['#20b89a', '#0d7a64'],
  badge: () => 0,
  views: { main: repairMain, item: repairItem, parts: partsView, tools: toolsView },
  tabs: [
    { v: 'main', label: ['Ремонт', 'Ремонт', 'Repair'], icon: 'wrench' },
    { v: 'parts', label: ['Запчасти', 'Запчастини', 'Parts'], icon: 'box' },
    { v: 'tools', label: ['Инструменты', 'Інструменти', 'Tools'], icon: 'gear' },
  ],
  tabOf: (v) => (v === 'item' ? 'main' : v),
  title: (v) => (v === 'item' ? T('Мастерская', 'Майстерня', 'Workshop') : v === 'parts' ? T('Запчасти', 'Запчастини', 'Parts') : v === 'tools' ? T('Инструменты', 'Інструменти', 'Tools') : T('Ремонт', 'Ремонт', 'Repair')),
  actions: {
    diy: async (id, el) => {
      const it = getItem(id); const code = el.dataset.w; const q = repairQuote(it, code);
      if (!q) return;
      if (!atHome()) return toast(T('Чинить самому можно только дома: Карта → Дом', 'Лагодити самому можна лише вдома: Мапа → Дім', 'DIY repairs are done at home: Map → Home'), 'r');
      if (!hasTool(baseTool(it))) return toast(T(`Нужен инструмент: ${L(TOOLS[baseTool(it)].n)} — вкладка «Инструменты»`, `Потрібен інструмент: ${L(TOOLS[baseTool(it)].n)} — вкладка «Інструменти»`, `You need: ${L(TOOLS[baseTool(it)].n)} — see Tools`), 'r');
      if (G.s.money < q.parts) return toast(T('Не хватает на запчасти', 'Не вистачає на запчастини', 'Can’t afford parts'), 'r');
      const r = await playMini(q.game, { title: `🛠 ${defectName(code)}`, label: GAME_LABEL[q.game] ? L(GAME_LABEL[q.game]) : undefined, item: it, rounds: 3 });
      if (r.quit) return;
      const res = diyRepair(it, code, r.score);
      sfx(res.ok ? 'win' : 'err');
      toast(res.ok ? T('Отремонтировано!', 'Відремонтовано!', 'Repaired!') : res.msg, res.ok ? 'g' : 'r');
      rerender();
    },
    diyp: async (id, el) => {
      const it = getItem(id); const code = el.dataset.w; const n = needs(it, code);
      if (!atHome()) return toast(T('Чинить самому можно только дома: Карта → Дом', 'Лагодити самому можна лише вдома: Мапа → Дім', 'DIY repairs are done at home: Map → Home'), 'r');
      if (!hasTool(baseTool(it))) return toast(T(`Нужен инструмент: ${L(TOOLS[baseTool(it)].n)} — вкладка «Инструменты»`, `Потрібен інструмент: ${L(TOOLS[baseTool(it)].n)} — вкладка «Інструменти»`, `You need: ${L(TOOLS[baseTool(it)].n)} — see Tools`), 'r');
      if (!n?.ok) return toast(T('Не хватает запчастей или инструмента', 'Не вистачає запчастин чи інструменту', 'Missing parts or tools'), 'r');
      let partQ = null;
      if (n.key) {
        partQ = n.partQs.length === 1 ? n.partQs[0] : await choose(T('Какую запчасть ставим?', 'Яку запчастину ставимо?', 'Which part goes in?'), n.partQs.map((q) => ({ v: q, label: `${L(QUALITY[q].n)} (${n.st[q]})`, cls: q === 'orig' ? '' : 'dark' })));
        if (!partQ) return;
      }
      const steps = n.r.steps;
      let total = 0;
      for (let i = 0; i < steps.length; i++) {
        const r = await playMini(steps[i], { title: `🛠 ${defectName(code)} · ${i + 1}/${steps.length} · ${L(STEP_NAME[steps[i]] || [steps[i], steps[i], steps[i]])}`, label: GAME_LABEL[steps[i]] ? L(GAME_LABEL[steps[i]]) : undefined, item: it, rounds: 2 });
        if (r.quit) return toast(T('Ремонт отменён, запчасти целы', 'Ремонт скасовано, запчастини цілі', 'Repair cancelled, parts kept'));
        total += r.score;
      }
      const quality = Math.min(1, total / steps.length + toolBonus(steps));
      const res = diyWithParts(it, code, quality, partQ);
      sfx(res.ok ? 'win' : 'err');
      toast(res.ok ? (res.copy ? T('Готово! Стоит копия — честно укажите в объявлении', 'Готово! Стоїть копія — чесно вкажіть в оголошенні', 'Done! It’s a copy part — disclose it') : T('Отремонтировано!', 'Відремонтовано!', 'Repaired!')) : res.msg, res.ok ? 'g' : 'r');
      rerender();
    },
    bpart: (id, el) => { const it = getItem(id); if (buyPart(it, el.dataset.w, el.dataset.q)) { sfx('cash'); toast(T('Запчасть куплена', 'Запчастину куплено', 'Part bought'), 'g'); } else toast(T('Не хватает денег', 'Не вистачає грошей', 'Not enough money'), 'r'); rerender(); },
    bcons: (k) => { if (buyCons(k)) { sfx('cash'); toast(`+${PACK} ${L(CONS[k].n)}`, 'g'); } else toast(T('Не хватает денег', 'Не вистачає грошей', 'Not enough money'), 'r'); rerender(); },
    btool: (k) => { if (buyTool(k)) { sfx('win'); toast(`${TOOLS[k].icon} ${L(TOOLS[k].n)}`, 'g'); } else toast(T('Не хватает денег', 'Не вистачає грошей', 'Not enough money'), 'r'); rerender(); },
    spart: (k, el) => { const v = sellPart(k, el.dataset.q); if (v) { sfx('cash'); toast(`+${fmt(v)}`, 'g'); } rerender(); },
    dismantle: async (id) => {
      const it = getItem(id);
      if (!(await confirmBox(T('Разобрать на запчасти?', 'Розібрати на запчастини?', 'Dismantle for parts?'), T('Вещь исчезнет, рабочие детали попадут в «Запчасти».', 'Річ зникне, робочі деталі потраплять у «Запчастини».', 'The item is gone; working parts go to Parts.'), T('Разобрать', 'Розібрати', 'Dismantle'), undefined, true))) return;
      const r = await playMini('screws', { title: T('Разборка', 'Розбирання', 'Teardown'), label: L(GAME_LABEL.screws), item: it, rounds: 2 });
      if (r.quit) return;
      const kinds = dismantle(it);
      sfx('ok'); toast(T(`Снято деталей: ${kinds.length}`, `Знято деталей: ${kinds.length}`, `Parts recovered: ${kinds.length}`), 'g');
      go('parts');
    },
    master: async (id, el) => { if (!isAt('mall')) return toast(T('Мастеру вещь нужно отнести: Карта → ТЦ → Мастерская', 'Майстру річ треба віднести: Мапа → ТЦ → Майстерня', 'Bring it to the technician: Map → Mall → Repair shop'), 'r'); const it = getItem(id); const r = masterRepair(it, el.dataset.w); if (r.ok) { sfx('ok'); toast(T('Отдали мастеру', 'Віддали майстру', 'Sent to the technician'), 'g'); } else if (r.msg) toast(r.msg, 'r'); rerender(); },
    clean: async (id) => { const it = getItem(id); const r = await playMini('scrub', { title: T('Чистка', 'Чистка', 'Cleaning'), item: it, pass: 0.5 }); if (r.quit) return; cleanItem(it, r.score); toast(T('Как новенькое!', 'Як новеньке!', 'Good as new!'), 'g'); rerender(); },
    diag: (id) => { const it = getItem(id); if (diagnose(it)) { sfx('ok'); toast(T('Диагностика готова', 'Діагностика готова', 'Diagnostics done'), 'g'); } else toast(T('Не хватает денег', 'Не вистачає грошей', 'Not enough money'), 'r'); rerender(); },
    grade: (id) => { const r = sendToGrading(getItem(id)); toast(r.ok ? T('Отправлено на грейдинг', 'Відправлено на грейдинг', 'Sent for grading') : r.msg || '', r.ok ? 'g' : 'r'); rerender(); },
  },
};

// ---------------------------------------------------------------- LEGIT CHECK
const LG_F = { v: 'todo' };
function legitMain() {
  const s = G.s;
  const all = s.inv.filter((i) => !i.shop);
  const done = (it) => it.expert || (it.fakeKnown && it.fake);
  const items = (LG_F.v === 'todo' ? all.filter((it) => !done(it)) : all).sort((a, b) => (a.selfCheck || a.aiCheck ? 1 : 0) - (b.selfCheck || b.aiCheck ? 1 : 0));
  const vt = (v) => verdictText(v);
  const card = (it) => {
    const veh = isVehicle(it), fq = canBeFake(it), pend = (s.repairs || []).find((r) => r.itemId === it.id && r.kind === 'auth');
    const st = [];
    if (it.expert) st.push(`<span class="tag ${it.expert.v === 'fake' || it.expert.v === 'issues' ? 'r' : 'g'}">🏛 ${T('Эксперт', 'Експерт', 'Expert')}: ${esc(vt(it.expert.v))}</span>`);
    else if (it.fakeKnown && it.fake) st.push(`<span class="tag r">✕ ${T('Подделка', 'Підробка', 'Fake')}</span>`);
    if (pend) st.push(`<span class="tag">⏳ ${T('У эксперта', 'В експерта', 'With the expert')} · <span data-cd="${pend.done}"></span></span>`);
    if (it.aiCheck && !it.expert) st.push(`<span class="tag ${it.aiCheck.v === 'fake' ? 'r' : 'g'}">🤖 ${esc(vt(it.aiCheck.v))} · ${it.aiCheck.conf}%</span>`);
    if (it.selfCheck && !it.expert) st.push(`<span class="tag ${['fake', 'issues'].includes(it.selfCheck.v) ? 'r' : ''}">🔎 ${T('по‑вашему', 'на вашу думку', 'you think')}: ${esc(vt(it.selfCheck.v))} ~${it.selfCheck.conf}%</span>`);
    if (it.vinChecked) st.push(`<span class="tag g">🆔 ${T('базы проверены', 'бази перевірено', 'databases checked')}</span>`);
    if (!st.length) st.push(`<span class="tag">❓ ${T('Не проверено', 'Не перевірено', 'Unchecked')}</span>`);
    const pts = profileOf(it.cat);
    const btns = it.expert ? '' : `<div class="btns wrap">${`<button class="btn sm" data-a="self" data-v="${it.id}">📸 ${T('Самому', 'Самому', 'Myself')}</button>`}${fq && !veh ? `<button class="btn sm dark" data-a="ai" data-v="${it.id}">🤖 LegitAI · ${fmt(aiCost(it))}</button>` : ''}${veh && !it.vinChecked ? `<button class="btn sm dark" data-a="vin" data-v="${it.id}">🆔 ${T('По базам', 'За базами', 'Databases')} · ${fmt(vinCost(it))}</button>` : ''}${pend ? '' : `<button class="btn sm dark" data-a="paid" data-v="${it.id}">🏛 ${veh ? T('Автоэксперт', 'Автоексперт', 'Car expert') : T('Эксперт', 'Експерт', 'Expert')} · ${fmt(expertCost(it))}</button>`}</div>`;
    return `<div class="card lg-card" data-key="${it.id}"><div class="row"><div class="th" style="width:64px;height:64px;border-radius:12px;overflow:hidden;flex:none">${img(it)}</div><div class="grow"><b>${esc(itemTitle(it))}</b><div class="small m">${esc(itemSub(it))}</div><div class="lg-st">${st.join('')}</div></div></div><div class="lg-pts">${pts.map((p) => `<span title="${esc(L(p.n))}">${p.ic}</span>`).join('')}<small>${pts.length} ${T('точек проверки', 'точок перевірки', 'check points')}</small></div>${btns}</div>`;
  };
  return `<div class="termbox mb"><span class="hl">&gt; LEGIT LAB</span><br>${T('У каждой категории свои точки проверки: кроссовки — коробка и бирка, строчка, стелька, УФ; часы — ход стрелки, линза, циферблат; карточки — фонарик, растр, центровка, края; телефоны — IMEI и запчасти; машины — VIN, толщиномер, пробег по ЭБУ, износ, звук мотора. Чтобы проверить самому, вещь нужно профоткать — мутные кадры прячут отличия.', 'У кожної категорії свої точки перевірки: кросівки — коробка й бирка, строчка, устілка, УФ; годинник — хід стрілки, лінза, циферблат; картки — ліхтарик, растр, центрування, краї; телефони — IMEI і запчастини; машини — VIN, товщиномір, пробіг за ЕБУ, знос, звук мотора. Щоб перевірити самому, річ треба сфотографувати — каламутні кадри ховають відмінності.', 'Every category has its own check points: sneakers — box and tag, stitching, insole, UV; watches — hand motion, lens, dial; cards — flashlight, print rosette, centering, edges; phones — IMEI and parts; cars — VIN, paint gauge, ECU mileage, wear, engine sound. To check it yourself you photograph it — blurry shots hide differences.')}<br><span class="dim">${T('Навык эксперта', 'Навичка експерта', 'Expert skill')}: ${upLevel('expert')}/5 · 🤖 ${T('нейросеть по вашим фото — дёшево, обычно права', 'нейромережа за вашими фото — дешево, зазвичай права', 'AI from your photos — cheap, usually right')} · 🏛 ${T('эксперт — точно, с сертификатом, но не по мутным фото', 'експерт — точно, із сертифікатом, але не за каламутними фото', 'expert — certain, with a certificate, but not from blurry photos')}</span></div>
    <div class="seg">${[['todo', T('Непроверенные', 'Неперевірені', 'To check')], ['all', T('Все вещи', 'Усі речі', 'Everything')]].map(([k, n]) => `<button class="${LG_F.v === k ? 'on' : ''}" data-a="lgf" data-v="${k}">${n}</button>`).join('')}</div>
    ${items.length ? items.map(card).join('') : empty('shield', T('Нечего проверять', 'Нічого перевіряти', 'Nothing to check'), T('Купленные вещи появятся здесь.', 'Куплені речі зʼявляться тут.', 'Items you buy will show here.'))}`;
}
export const legitApp = {
  id: 'legit', glyph: 'shield', lvl: 2,
  name: ['Легит‑чек', 'Легіт‑чек', 'Legit Check'], colors: ['#7b4dff', '#4a1fc0'],
  views: { main: legitMain },
  actions: {
    lgf: (v) => { LG_F.v = v; rerender(); },
    self: async (id) => { const it = getItem(id); if (it) await legitFlow(it, itemTitle(it)); },
    ai: async (id) => { const it = getItem(id); if (it) await legitFlow(it, itemTitle(it), 'ai'); },
    paid: async (id) => { const it = getItem(id); if (it) await legitFlow(it, itemTitle(it), 'expert'); },
    vin: (id) => { const it = getItem(id); if (!it) return; const r = vinCheck(it); if (!r.ok) return toast(r.msg, 'r'); sfx(r.found.length ? 'err' : 'win'); toast(r.found.length ? T(`По базам: ${foundText(r.found)}`, `За базами: ${foundText(r.found)}`, `Databases: ${foundText(r.found)}`) : T('По базам чисто: залогов, скруток и ДТП не числится', 'За базами чисто: застав, скруток і ДТП не значиться', 'Databases clean: no pledges, rollbacks or crashes on record'), r.found.length ? 'r' : 'g'); rerender(); },
  },
};

// ---------------------------------------------------------------- PHONE LAB (jailbreak)
function labMain(p) {
  const phones = G.s.inv.filter((i) => i.cat === 'phones' && !i.shop);
  return `<div class="termbox mb"><span class="hl">&gt; Phone Lab · iPhone + Android</span><br>${T('Подключи телефон по кабелю.', 'Підключи телефон кабелем.', 'Plug the phone in.')}<br>⚡ <span class="hl">${T('Перепрошивка', 'Перепрошивка', 'Reflash')}</span> ${T('снимает код‑пароль айфона и Gugle FRP андроида, лечит бутлуп. Pear ID и чёрный список IMEI не снимает ничто.', 'знімає код‑пароль і Gugle FRP, лікує бутлуп. Pear ID і чорний список IMEI не знімає ніщо.', 'removes passcodes and Gugle FRP, fixes bootloops. Nothing removes Pear ID or blacklisted IMEI.')}<br>🔓 <span class="hl">${T('Джейлбрейк', 'Джейлбрейк', 'Jailbreak')}</span> (iFone) ${T('и', 'і', 'and')} 🤖 <span class="hl">${T('Рут', 'Рут', 'Root')}</span> (Android) ${T('дают +6% к цене. Ошибёшься — будет бутлуп.', 'дають +6% до ціни. Помилишся — буде бутлуп.', 'add +6% value. Fail and you get a bootloop.')}<br><span class="dim">${T('Заблокированные телефоны ищи в объявлениях с пометкой 🔒: они дешевле, но часть окажется безнадёжной.', 'Заблоковані телефони шукай в оголошеннях з позначкою 🔒.', 'Find 🔒 locked phones in listings: cheaper, but some are hopeless.')}</span></div>
    ${phones.length ? phones.map((it) => {
      const m = MODEL[it.m];
      const pear = m.os === 'pear';
      const fixable = it.lock && LOCKS[it.lock].fixable;
      return `<div class="card" style="border-color:#1d3a2e"><div class="row"><div class="th" style="width:64px;height:64px;border-radius:12px;overflow:hidden;flex:none">${img(it)}</div><div class="grow"><b>${esc(itemTitle(it))}</b><div class="small m">${it.lock ? `🔒 ${esc(lockName(it.lock))}` : it.jb ? (pear ? 'Jailbreak ✓' : 'Root ✓') : T('Стоковая прошивка', 'Стокова прошивка', 'Stock firmware')}</div></div></div><div class="btns">${it.lock ? `<button class="btn sm ${fixable ? '' : 'dark'}" data-a="flash" data-v="${it.id}" style="background:${fixable ? '#1a7a4a' : ''}">⚡ ${T('Перепрошить', 'Перепрошити', 'Reflash')}</button>` : ''}${!it.lock && !it.jb && m.os ? `<button class="btn sm dark" data-a="jb" data-v="${it.id}">${pear ? '🔓 Jailbreak' : '🤖 Root'} +6%</button>` : ''}</div></div>`;
    }).join('') : `<div class="empty">${T('Телефонов на складе нет.', 'Телефонів на складі немає.', 'No phones in storage.')}<br>${T('Купи телефон в объявлениях, лучше с пометкой 🔒 «Заблокирован».', 'Купи телефон в оголошеннях, краще з позначкою 🔒.', 'Buy a phone, ideally a 🔒 locked one.')}</div>`}`;
}
export const labApp = {
  id: 'lab', glyph: 'lockphone', lvl: 2, glyphColor: '#2ef2a0',
  name: ['Джейлбрейк', 'Джейлбрейк', 'Jailbreak'], colors: ['#0d1a14', '#030806'], accent: '#2ef2a0', dark: true,
  title: () => '>_ ' + T('Джейлбрейк', 'Джейлбрейк', 'Jailbreak'),
  right: () => '<span class="pill" style="background:#0f2a1e;color:#2ef2a0">Phone Lab</span>',
  views: { main: labMain },
  actions: {
    flash: async (id) => {
      const it = getItem(id);
      if (!LOCKS[it.lock]?.fixable) { toast(T('Безнадёжно: такую блокировку не снять. Продайте на запчасти.', 'Безнадійно: таке блокування не зняти.', 'Hopeless: sell it for parts.'), 'r'); sfx('err'); return; }
      const r = await playMini('flash', { title: `${T('Перепрошивка', 'Перепрошивка', 'Reflash')} · ${itemTitle(it)}`, item: it, pass: 1 });
      if (r.quit) return;
      const res = reflash(it, r.score >= 1);
      toast(res === 'fail' ? T('Не удалось. Попробуйте ещё раз.', 'Не вдалося. Спробуйте ще.', 'Failed. Try again.') : T(`Снято: ${lockName(res)}`, `Знято: ${lockName(res)}`, `Removed: ${lockName(res)}`), res === 'fail' ? 'r' : 'g');
      rerender();
    },
    jb: async (id) => {
      const it = getItem(id);
      if (!(await confirmBox(T('Рискнуть?', 'Ризикнути?', 'Take the risk?'), T('Успех: +6% к цене. Ошибка: бутлуп (потом можно перепрошить).', 'Успіх: +6% до ціни. Помилка: бутлуп.', 'Success: +6% value. Failure: bootloop (reflash later).')))) return;
      const r = await playMini('jb', { title: `${MODEL[it.m]?.os === 'pear' ? T('Джейлбрейк', 'Джейлбрейк', 'Jailbreak') : T('Рут', 'Рут', 'Root')} · ${itemTitle(it)}`, item: it, pass: 1 });
      if (r.quit) return;
      const res = jailbreak(it, r.score >= 1);
      toast(res === 'ok' ? T('Готово! +6% к цене', 'Готово! +6% до ціни', 'Done! +6% value') : T('Бутлуп! Нужна перепрошивка', 'Бутлуп! Потрібна перепрошивка', 'Bootloop! Needs a reflash'), res === 'ok' ? 'g' : 'r');
      rerender();
    },
  },
};

// ---------------------------------------------------------------- DELIVERY
function delMain() {
  const s = G.s;
  const act = s.deliveries;
  const done = s.delivered || [];
  return `${act.length ? `<h3 class="sub">${T('В пути', 'В дорозі', 'In transit')}</h3>` + act.map((d) => {
    const it = d.item;
    return `<div class="card"><div class="row"><div class="th" style="width:64px;height:64px;border-radius:12px;overflow:hidden;flex:none">${it ? img(it) : ''}</div><div class="grow"><b>${esc(d.title || (it ? itemTitle(it) : ''))}</b><div class="small m">${d.kind === 'out' ? `${T('Покупатель', 'Покупець', 'Buyer')}: ${esc(d.who)} · ${fmt(d.sale.payout)}` : `${T('От', 'Від', 'From')}: ${esc(d.who || '')}${d.ret ? ' · ' + T('возврат', 'повернення', 'return') : ''}`}</div><div class="small">${d.kind === 'out' ? '📤' : '📥'} <span data-cd="${d.eta}" data-fmt="long"></span></div><div class="bar mt"><i data-bar-from="${d.start}" data-bar-to="${d.eta}"></i></div></div></div></div>`;
  }).join('') : ''}
    <h3 class="sub">${T('Доставлено', 'Доставлено', 'Delivered')}</h3>
    ${done.length ? done.map((d) => `<div class="list-item"><div class="th">${d.img ? img(d.img) : ''}</div><div class="grow"><div class="t">${esc(d.title || (d.img ? itemTitle(d.img) : ''))}</div><div class="s">${d.kind === 'out' ? T('Получил', 'Отримав', 'Received by') : T('От', 'Від', 'From')}: ${esc(d.who || '')}, ${ago(d.doneAt)}</div>${d.kind === 'out' ? `<div class="small g bold">${fmt(d.sale.payout)} · ${T('прибыль', 'прибуток', 'profit')} ${fmt(d.sale.payout - d.sale.paid)}</div>` : ''}</div></div>`).join('') : empty('box', T('Пока ничего', 'Поки нічого', 'Nothing yet'))}
    <div class="small m mt">${T('Ускорить доставку можно в «Улучшениях».', 'Прискорити доставку можна в «Покращеннях».', 'Speed up deliveries in Upgrades.')}</div>`;
}
export const deliveryApp = {
  id: 'delivery', glyph: 'box', lvl: 1,
  name: () => regName('delivery'), colors: () => regColors('delivery'),
  badge: () => G.s.deliveries.length,
  views: { main: delMain },
  actions: {},
};
