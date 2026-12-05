// Jobs (vacancies, interviews, shifts, gigs) and Freebies (giveaways, dumpster diving).
import { G } from '../core/state.js';
import { T, L, dur } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { icon } from '../ui/icons.js';
import { go, rerender, toast, confirmBox, ago, choose, sheet, closeSheet } from '../ui/shell.js';
import { img, empty, bar, tags } from '../ui/comp.js';
import { JOBS, RANKS, jobById, reqOk, shiftPay, apply, interviewResult, acceptOffer, quitJob, canShift, finishShift, GIGS, finishGig, gigReady, shiftPlan, JOB_GAMES, jobColor, lootOffer, buyLoot, skipLoot, DOCS, jobDocs, docState, docReady, docReadyAt, orderDoc, vacancyWindow, salIdx } from '../game/jobs.js';
import { taskInfo } from '../mini/games_shift.js';
import { perkLabel, perksOf, perk } from '../game/perks.js';
import { freeFeed, claimFree, dumpsterLoot, freeAlreadyGone, payBait } from '../game/sources.js';
import { gallery } from '../ui/comp.js';
import { viewsOf } from '../data/views.js';
import { itemTitle, itemSub } from '../game/items.js';
import { addItem, canStore, stat, addXP } from '../game/player.js';
import { DISTRICTS } from '../game/market.js';
import { playMini } from '../mini/engine.js';
import { regName, regColors } from './common.js';
import { sfx } from '../ui/sfx.js';
import { useEnergy, hasEnergy, tiredMsg } from '../game/needs.js';
import { isAt } from '../game/city.js';
import { runExam } from './exam.js';

// ---------------------------------------------------------------- JOBS
// a task of the shift: icon, name and the gestures it takes
function taskChip(g) {
  const t = taskInfo(g);
  return `<div class="jb-task"><div class="ic">${t.ic}</div><b>${esc(L(t.n))}</b><div class="how">${t.how.map(([i, n]) => `<span>${i} ${esc(L(n))}</span>`).join('')}</div></div>`;
}
function perkChip(p, rank, nextRank) {
  const [ic, txt] = perkLabel(p, rank);
  const nx = nextRank != null && p.k !== 'ai' ? perkLabel(p, nextRank)[1] : '';
  return `<div class="jb-perk"><span class="ic">${ic}</span><div><b>${esc(txt)}</b>${nx && nx !== txt ? `<small>${T('после повышения', 'після підвищення', 'after promotion')}: ${esc(nx)}</small>` : ''}</div></div>`;
}
function lootCard() {
  const o = lootOffer();
  if (!o) return '';
  const off = Math.round((1 - o.price / Math.max(o.price, o.val)) * 100);
  return `<div class="jb-card jb-loot"><div class="jb-h">🎁 ${T('Только для сотрудников', 'Тільки для співробітників', 'Staff only')}</div><div class="row"><div class="th">${img(o.item)}</div><div class="grow"><b>${esc(itemTitle(o.item))}</b><div class="small m">${esc(L(o.why))}</div><div class="jb-lp"><s>${fmt(o.val)}</s><b>${fmt(o.price)}</b><span class="tag g">−${off}%</span></div><div class="small m">⏳ ${T('предложение действует', 'пропозиція діє', 'offer valid for')} <span data-cd="${o.until}"></span></div></div></div><div class="btns"><button class="btn dark sm" data-a="lskip">${T('Не надо', 'Не треба', 'No thanks')}</button><button class="btn sm" data-a="lbuy">${T('Выкупить', 'Викупити', 'Buy')} · ${fmt(o.price)}</button></div></div>`;
}
const starStr = (n) => `<i class="st">${'★'.repeat(n)}<u>${'★'.repeat(3 - n)}</u></i>`;
function lastCard(job) {
  const r = G.s.job.last;
  if (!r || r.job !== job.id || !r.games?.length) return '';
  return `<div class="jb-card jb-last"><div class="jb-h">${T('Прошлая смена', 'Минула зміна', 'Last shift')} · ${ago(r.at)}</div><div class="row between"><div class="jb-lt">${r.games.map((g, i) => `<span>${taskInfo(g).ic} ${starStr(r.stars[i] || 0)}</span>`).join('')}</div><b class="g">+${fmt(r.total)}</b></div></div>`;
}
// why bother: a few examples of what jobs give besides money
function whyWork() {
  const ex = [['courier', 0], ['loader', 0], ['cashier', 0], ['waiter', 0], ['legit', 0], ['appraiser', 0]];
  return `<div class="jb-card"><div class="jb-h">${T('Зачем работать', 'Навіщо працювати', 'Why work')}</div><div class="jb-why">${ex.map(([id]) => { const j = jobById(id); const [ic, txt] = perkLabel(perksOf(id)[0], 0); return `<div style="--jc:${jobColor(j)}"><span>${j.icon}</span><b>${esc(L(j.n))}</b><small>${ic} ${esc(txt)}</small></div>`; }).join('')}</div>
    <div class="jb-note">🎁 ${T('А ещё работодатель иногда продаёт своим вещи в 2–4 раза дешевле: невостребованные посылки, уценку со склада, невыкупленные залоги.', 'А ще роботодавець іноді продає своїм речі у 2–4 рази дешевше: незатребувані посилки, уцінку зі складу, невикуплені застави.', 'Employers also sell things to staff 2–4× cheaper: unclaimed parcels, warehouse markdowns, unredeemed pledges.')}</div></div>`;
}
function jobMain() {
  const s = G.s;
  if (!s.job.cur) return `<div class="jb"><div class="jb-hero idle"><div class="jb-badge"><span>🧑‍💼</span></div><div class="jb-ttl"><div class="jb-co">${T('Вы безработный', 'Ви безробітний', 'You’re unemployed')}</div><h2>${T('Найдите работу', 'Знайдіть роботу', 'Find a job')}</h2><div class="jb-pills"><span>📨 ${T('Отклики', 'Відгуки', 'Applications')}: ${s.job.apps.filter((a) => a.st === 'sent').length}</span><span>💼 ${JOBS.length} ${T('вакансий', 'вакансій', 'jobs')}</span></div></div></div>
    <p class="p">${T('Каждая смена — два живых задания: зажимать, перетаскивать, тереть, держать равновесие. Чем лучше — тем больше платят и быстрее повышают.', 'Кожна зміна — два живі завдання: затискати, перетягувати, терти, тримати рівновагу. Що краще — то більше платять і швидше підвищують.', 'Every shift is two hands-on tasks: hold, drag, scrub, balance. The better you do, the more you earn and the faster you rise.')}</p>
    ${whyWork()}
    <div class="btns"><button class="btn" data-a="tab" data-v="vac">${T('Смотреть вакансии', 'Дивитися вакансії', 'Browse jobs')}</button><button class="btn dark" data-a="tab" data-v="gigs">${T('Подработки', 'Підробітки', 'Gigs')}</button></div></div>`;
  const job = jobById(s.job.cur);
  const rank = RANKS[s.job.rank], next = RANKS[s.job.rank + 1];
  const plan = shiftPlan(job);
  const sick = s.sick && s.sick.until > s.t;
  const go = sick ? `<button class="jb-go dis">🤢 ${T('С расстройством желудка на смену не выйти', 'З розладом шлунка на зміну не вийти', 'Too sick for a shift')}</button>`
    : canShift() ? `<button class="jb-go" data-a="shift"><b>${T('Выйти на смену', 'Вийти на зміну', 'Start the shift')}</b><small>⚡−14 · ${T('2 задания', '2 завдання', '2 tasks')} · ≈ ${fmt(shiftPay(job))}</small></button>`
      : !hasEnergy(12) ? `<button class="jb-go dis">${tiredMsg(12)}</button>`
        : `<button class="jb-go wait dis"><b>${T('Следующая смена через', 'Наступна зміна через', 'Next shift in')}</b><small><span data-cd="${s.job.next}" data-fmt="long"></span></small></button>`;
  return `<div class="jb" style="--jc:${jobColor(job)}">
    <div class="jb-hero"><div class="jb-badge"><span>${job.icon}</span></div><div class="jb-ttl"><div class="jb-co">${esc(L(job.co))}</div><h2>${esc(L(job.n))}</h2><div class="jb-pills"><span>🎖 ${esc(L(rank.n))}</span><span>💵 ${fmt(shiftPay(job))}</span><span>🗓 ${esc(L(job.sched))}</span>${s.job.streak > 1 ? `<span class="hot">🔥 ${s.job.streak} ${T('подряд', 'поспіль', 'in a row')}</span>` : ''}</div></div></div>
    <div class="jb-card"><div class="jb-h">${T('Следующая смена', 'Наступна зміна', 'Next shift')}</div><div class="jb-tasks">${plan.map((g) => taskChip(g)).join('<i class="jb-plus">+</i>')}</div>${go}
      <div class="jb-note">🔥 ${T('Серия хороших смен — премия до +25%, смена без ошибок — ещё +10%.', 'Серія добрих змін — премія до +25%, зміна без помилок — ще +10%.', 'A streak of good shifts — up to +25%, a flawless shift — another +10%.')}</div></div>
    ${lootCard()}${lastCard(job)}
    <div class="jb-card"><div class="jb-h">${T('Бонусы работы', 'Бонуси роботи', 'Job perks')}</div><div class="jb-perks">${perksOf(job.id).map((p) => perkChip(p, s.job.rank, next ? s.job.rank + 1 : null)).join('')}<div class="jb-perk"><span class="ic">🎁</span><div><b>${T('Выкуп вещей у работодателя', 'Викуп речей у роботодавця', 'Staff deals')}</b><small>${T('шанс после смены', 'шанс після зміни', 'chance after a shift')}: ${Math.round((0.18 + s.job.rank * 0.05 + perk('loot')) * 100)}%</small></div></div></div><div class="jb-note">${T('Бонусы действуют, пока вы здесь работаете, и растут с должностью.', 'Бонуси діють, поки ви тут працюєте, і зростають із посадою.', 'Perks work while you hold the job and grow with rank.')}</div></div>
    <div class="jb-card"><div class="jb-h">${T('Карьера', 'Карʼєра', 'Career')}</div><div class="jb-ladder">${RANKS.map((r, i) => `<div class="${i < s.job.rank ? 'done' : i === s.job.rank ? 'cur' : ''}"><i>${i < s.job.rank ? '✓' : i + 1}</i><span>${esc(L(r.n))}</span><small>×${r.mult}</small></div>`).join('')}</div>
      ${next ? `<div class="d mt">${T('До повышения', 'До підвищення', 'To promotion')} «${esc(L(next.n))}»: <b>${s.job.good}/${next.need}</b> ${T('хороших смен', 'добрих змін', 'good shifts')}</div>${bar((s.job.good / next.need) * 100)}` : `<div class="d mt">${T('Максимальная должность', 'Максимальна посада', 'Top rank reached')}</div>`}
      <div class="jb-stats"><div><b>${s.job.shifts}</b><small>${T('смен', 'змін', 'shifts')}</small></div><div><b>${fmt(s.job.earned || 0, { short: true })}</b><small>${T('заработано', 'зароблено', 'earned')}</small></div><div class="${s.job.bad ? 'r' : ''}"><b>${s.job.bad}/3</b><small>${T('плохих подряд', 'поганих поспіль', 'bad in a row')}</small></div></div>
      <button class="btn dark sm mt" data-a="quit">${T('Уволиться', 'Звільнитися', 'Quit')}</button></div></div>`;
}
// the result sheet after a shift: stars per task, pay breakdown, perks, promotion and the staff deal
function shiftReport(rep) {
  const job = jobById(rep.job);
  const lines = [[T('Ставка за смену', 'Ставка за зміну', 'Shift rate'), fmt(rep.base), ''], [`${T('За качество', 'За якість', 'For quality')} · ${Math.round(rep.avg * 100)}%`, fmt(rep.perf), '']];
  if (rep.bonus) lines.push([`🔥 ${T('Серия', 'Серія', 'Streak')} ×${rep.streak}`, `+${fmt(rep.bonus)}`, 'g']);
  if (rep.perfect) lines.push([`💎 ${T('Без ошибок', 'Без помилок', 'Flawless')}`, `+${fmt(rep.perfect)}`, 'g']);
  if (rep.tips) lines.push([`💵 ${T('Чаевые', 'Чайові', 'Tips')}`, `+${fmt(rep.tips)}`, 'g']);
  const s = G.s;
  const ev = rep.event === 'promo' ? `<div class="jr-ev promo">🎉 ${T('Повышение', 'Підвищення', 'Promotion')}: «${esc(L(RANKS[s.job.rank].n))}» · ${T('ставка', 'ставка', 'pay')} ×${RANKS[s.job.rank].mult}</div>`
    : rep.event === 'fired' ? `<div class="jr-ev fired">📄 ${T('Три плохие смены подряд — вас уволили', 'Три погані зміни поспіль — вас звільнили', 'Three bad shifts in a row — you’re fired')}</div>`
      : rep.avg < 0.6 ? `<div class="jr-ev warn">⚠️ ${T('Слабая смена', 'Слабка зміна', 'Weak shift')}: ${s.job.bad}/3 ${T('до увольнения', 'до звільнення', 'until fired')}</div>` : '';
  return sheet(`<div class="jr" style="--jc:${jobColor(job)}"><div class="jr-top"><div class="jr-ic">${job.icon}</div><div class="jr-k">${esc(L(job.co))}</div><h2>${T('Смена закрыта', 'Зміну закрито', 'Shift complete')}</h2><div class="jr-sum">+${fmt(rep.total)}</div></div>
    <div class="jr-tasks">${rep.games.map((g, i) => `<div class="jr-task" style="animation-delay:${0.1 + i * 0.15}s"><span>${taskInfo(g).ic}</span><b>${esc(L(taskInfo(g).n))}</b>${starStr(rep.stars[i] || 0)}<small>${Math.round(rep.scores[i] * 100)}%</small></div>`).join('')}</div>
    <div class="jr-lines">${lines.map(([a, b, c]) => `<div class="kv"><span>${a}</span><b class="${c}">${b}</b></div>`).join('')}<div class="kv tot"><span>${T('Итого', 'Разом', 'Total')}</span><b>${fmt(rep.total)}</b></div></div>
    ${rep.fx.length ? `<div class="jr-fx">${rep.fx.map(([i, t]) => `<span>${i} ${esc(t)}</span>`).join('')}</div>` : ''}${ev}
    ${rep.event !== 'fired' ? lootCard() : ''}
    <button class="btn block mt" data-a="closeSheet">${T('Готово', 'Готово', 'Done')}</button></div>`, { cls: 'jr-sheet' });
}
function docsBlock(j) {
  const list = jobDocs(j);
  const w = vacancyWindow(j);
  const head = w.open ? `<div class="vwin open">✅ ${T('Можно подать заявку прямо сейчас', 'Можна подати заявку просто зараз', 'You can apply right now')}</div>` : `<div class="vwin">⏳ ${T('Следующую заявку можно подать через', 'Наступну заявку можна подати через', 'Next application in')} <b data-cd="${w.at}"></b></div>`;
  return head + `<div class="docs">${list.map((k) => { const d = DOCS[k]; const st = docState(k); return `<div class="doc ${st}"><span>${d.icon} ${esc(L(d.n))}</span>${st === 'ready' ? `<b class="g">✓</b>` : st === 'pending' ? `<b class="o">⏳ <span data-cd="${docReadyAt(k)}"></span></b>` : `<button class="btn xs dark" data-a="doc" data-v="${k}">${T('Оформить', 'Оформити', 'Get it')} · ${d.price ? fmt(d.price) : T('бесплатно', 'безкоштовно', 'free')} · ${dur(d.mins)}</button>`}</div>`; }).join('')}</div>`;
}
function applyBtn(j) {
  const w = vacancyWindow(j);
  const ready = jobDocs(j).every((k) => docReady(k));
  if (!w.open) return `<button class="btn sm dark" disabled>⏳ <span data-cd="${w.at}"></span></button>`;
  if (!ready) return `<button class="btn sm dark" disabled>${T('Сначала документы', 'Спочатку документи', 'Documents first')}</button>`;
  return `<button class="btn sm" data-a="apply" data-v="${j.id}">📨 ${T('Подать документы', 'Подати документи', 'Submit documents')}</button>`;
}
function vacView() {
  const s = G.s;
  return `<h2 class="sec">${T('Вакансии', 'Вакансії', 'Vacancies')} · ${JOBS.length}</h2>` + JOBS.map((j) => {
    const miss = reqOk(j);
    const app = s.job.apps.find((a) => a.job === j.id && !['closed', 'rejected', 'failed'].includes(a.st));
    const cur = s.job.cur === j.id;
    const games = JOB_GAMES[j.id] || [j.game];
    return `<div class="jv${cur ? ' cur' : ''}" style="--jc:${jobColor(j)}"><div class="jv-top"><div class="jv-ic">${j.icon}</div><div class="grow"><h3>${esc(L(j.n))}</h3><div class="small m">${esc(L(j.co))} · ${esc(L(j.sched))}</div></div><div class="jv-pay"><b>${fmt(shiftPay(j, 0))}</b><small>${T('за смену', 'за зміну', 'per shift')}</small></div></div>
      <div class="d">${esc(L(j.d))}</div>
      <div class="jv-row">${games.map((g) => { const t = taskInfo(g); return `<span class="jv-t">${t.ic} ${esc(L(t.n))}</span>`; }).join('')}</div>
      <div class="jv-row">${perksOf(j.id).map((p) => { const [ic, txt] = perkLabel(p, 0); return `<span class="jv-p">${ic} ${esc(txt)}</span>`; }).join('')}</div>
      ${miss.length ? `<div class="small r mt">${T('Требования', 'Вимоги', 'Requires')}: ${esc(miss.join(', '))}</div>` : ''}
      ${cur || app ? '' : docsBlock(j)}
      <div class="btns">${cur ? `<span class="tag g">${T('Вы здесь работаете', 'Ви тут працюєте', 'You work here')}</span>` : app ? `<span class="tag b">${T('Документы поданы', 'Документи подано', 'Documents submitted')}</span>` : applyBtn(j)}</div></div>`;
  }).join('');
}
function appsView() {
  const s = G.s;
  const list = s.job.apps.slice(0, 20);
  if (!list.length) return empty('briefcase', T('Нет откликов', 'Немає відгуків', 'No applications'), T('Откликнитесь на вакансии.', 'Відгукніться на вакансії.', 'Apply to some jobs.'));
  const ST = { sent: [T('Рассматривается', 'Розглядається', 'Under review'), 'b'], invite: [T('Приглашение на собеседование!', 'Запрошення на співбесіду!', 'Interview invite!'), 'g'], rejected: [T('Отказ', 'Відмова', 'Rejected'), 'r'], offer: [T('Оффер!', 'Офер!', 'Offer!'), 'g'], failed: [T('Не прошли собеседование', 'Не пройшли співбесіду', 'Interview failed'), 'r'], hired: [T('Приняты', 'Прийняті', 'Hired'), 'g'], closed: [T('Закрыто', 'Закрито', 'Closed'), 'm'] };
  return `<h2 class="sec">${T('Отклики', 'Відгуки', 'Applications')}</h2>` + list.map((a) => {
    const j = jobById(a.job);
    const [st, cls] = ST[a.st];
    return `<div class="card"><div class="row between"><b>${j.icon} ${esc(L(j.n))}</b><span class="tag ${cls}">${st}</span></div><div class="small m">${esc(L(j.co))} · HR: ${esc(a.hr)} · ${ago(a.at)}</div>
      ${a.st === 'invite' ? `<button class="btn block mt" data-a="interview" data-v="${a.id}">${T('Пройти собеседование', 'Пройти співбесіду', 'Take the interview')}</button>` : ''}
      ${a.st === 'offer' ? `<button class="btn green block mt" data-a="accept" data-v="${a.id}">${T('Принять оффер', 'Прийняти офер', 'Accept offer')} · ${fmt(shiftPay(j, 0))}/${T('смена', 'зміна', 'shift')}</button>` : ''}
      ${a.st === 'sent' ? `<div class="small m mt">${T('Ответ придёт в течение', 'Відповідь прийде протягом', 'Reply within')} ~<span data-cd="${a.respond}" data-fmt="long"></span></div>` : ''}</div>`;
  }).join('');
}
function gigsView() {
  return `<h2 class="sec">${T('Подработки', 'Підробітки', 'Gigs')}</h2><p class="p">${T('Разовые задания без трудоустройства. Мало платят, но доступны всегда.', 'Разові завдання без працевлаштування.', 'One‑off tasks, low pay, always available.')}</p><div class="jg-grid">` + GIGS.map((g) => { const t = taskInfo(g.game); return `<div class="jg${gigReady(g) ? '' : ' off'}"><div class="jg-ic">${t.ic}</div><b>${esc(L(g.n))}</b><div class="jg-how">${t.how.map(([i, n]) => `<span>${i} ${esc(L(n))}</span>`).join('')}</div><div class="jg-pay">≈ ${fmt(g.pay * salIdx())}</div>${gigReady(g) ? `<button class="btn sm block" data-a="gig" data-v="${g.id}">${T('Взяться', 'Взятися', 'Do it')} ⚡−10</button>` : `<button class="btn dark sm block dis"><span data-cd="${G.s.gigs[g.id]}" data-fmt="long"></span></button>`}</div>`; }).join('') + '</div>';
}

export const jobsApp = {
  id: 'jobs', glyph: 'briefcase', lvl: 1,
  name: () => regName('jobs'), colors: () => regColors('jobs'),
  tabs: [
    { v: 'main', label: ['Работа', 'Робота', 'Job'], icon: 'briefcase' },
    { v: 'vac', label: ['Вакансии', 'Вакансії', 'Jobs'], icon: 'search' },
    { v: 'apps', label: ['Отклики', 'Відгуки', 'Applied'], icon: 'mail', badge: () => G.s.job.apps.filter((a) => a.st === 'invite' || a.st === 'offer').length },
    { v: 'gigs', label: ['Подработки', 'Підробітки', 'Gigs'], icon: 'bolt' },
  ],
  views: { main: jobMain, vac: vacView, apps: appsView, gigs: gigsView },
  actions: {
    apply: (id) => { if (apply(id)) { sfx('ok'); toast(T('Документы поданы — ждите ответа HR. Следующая заявка через 3 минуты', 'Документи подано — чекайте відповіді HR. Наступна заявка через 3 хвилини', 'Submitted — wait for HR. Next application in 3 minutes'), 'g'); rerender(); } else toast(vacancyWindow().open ? T('Не хватает документов', 'Бракує документів', 'Documents missing') : T('Подождите перед следующей заявкой', 'Зачекайте перед наступною заявкою', 'Wait before the next application'), 'r'); },
    doc: (k) => { if (DOCS[k]?.exam) return isAt('gov') ? runExam(DOCS[k].exam) : toast(T('Права выдают только после экзамена в Правительстве (Карта → Правительство)', 'Права видають лише після іспиту в Уряді (Мапа → Уряд)', 'Licences are issued only after an exam at the Government building (Map → Government)'), 'r'); if (!isAt('gov')) return toast(T('Документы оформляют в Правительстве: Карта → Правительство', 'Документи оформлюють в Уряді: Мапа → Уряд', 'Papers are issued at the Government building: Map → Government'), 'r'); const r = orderDoc(k); if (r.ok) { sfx('ok'); toast(T(`Оформляется: ${L(DOCS[k].n)}`, `Оформлюється: ${L(DOCS[k].n)}`, `In progress: ${L(DOCS[k].n)}`), 'g'); } else if (r.msg) toast(r.msg, 'r'); rerender(); },
    interview: async (id) => { if (!isAt('work')) return toast(T('Собеседование — в Центре занятости: Карта → Центр занятости', 'Співбесіда — у Центрі зайнятості: Мапа → Центр зайнятості', 'The interview is at the Job centre: Map → Job centre'), 'r'); const r = await playMini('interview', { title: T('Собеседование', 'Співбесіда', 'Interview'), pass: 0.55 }); if (r.quit) return; const ok = interviewResult(id, r.score); toast(ok ? T('Вам сделали оффер!', 'Вам зробили офер!', 'You got an offer!') : T('Увы, отказ', 'На жаль, відмова', 'Sorry, rejected'), ok ? 'g' : 'r'); rerender(); },
    accept: async (id) => { if (G.s.job.cur && !(await confirmBox(T('Сменить работу?', 'Змінити роботу?', 'Switch jobs?'), T('Текущая должность будет потеряна.', 'Поточна посада буде втрачена.', 'You’ll lose your current rank.')))) return; acceptOffer(id); sfx('win'); go('main'); },
    quit: async () => { if (await confirmBox(T('Уволиться?', 'Звільнитися?', 'Quit?'), '', T('Уволиться', 'Звільнитися', 'Quit'), undefined, true)) { quitJob(); rerender(); } },
    // a shift = two tasks in a row, each with its own task card; leaving mid-shift fails the rest
    shift: async () => {
      if (!canShift()) return;
      const job = jobById(G.s.job.cur);
      const plan = shiftPlan(job).slice();
      const scores = [];
      for (let i = 0; i < plan.length; i++) {
        const t = taskInfo(plan[i]);
        const r = await playMini(plan[i], {
          title: `${job.icon} ${L(job.n)}`, step: `${i + 1}/${plan.length}`, accent: jobColor(job), item: G.s.inv[0], pass: 0.6,
          next: i < plan.length - 1 ? T('Следующее задание →', 'Наступне завдання →', 'Next task →') : T('К отчёту', 'До звіту', 'To the report'),
          intro: { ic: t.ic, kicker: `${T('Задание', 'Завдання', 'Task')} ${i + 1}/${plan.length} · ${L(job.co)}`, n: L(t.n), how: t.how.map(([ic, n]) => [ic, L(n)]) },
        });
        if (r.quit) { if (i === 0) return; break; }
        scores.push(r.score);
      }
      while (scores.length < plan.length) scores.push(0);
      const rep = finishShift(scores, plan);
      sfx('cash');
      rerender();
      await shiftReport(rep);
      rerender();
    },
    lbuy: () => { const r = buyLoot(); if (r.ok) { sfx('cash'); toast(T('Выкуплено — вещь на складе', 'Викуплено — річ на складі', 'Bought — it’s in your storage'), 'g'); closeSheet(true); } else toast(r.msg, 'r'); rerender(); },
    lskip: () => { skipLoot(); closeSheet(true); rerender(); },
    gig: async (id) => {
      const g = GIGS.find((x) => x.id === id);
      if (!hasEnergy(10)) return toast(tiredMsg(10), 'r');
      const t = taskInfo(g.game);
      const r = await playMini(g.game, { title: L(g.n), intro: { ic: t.ic, kicker: T('Подработка', 'Підробіток', 'Gig'), n: L(g.n), how: t.how.map(([ic, n]) => [ic, L(n)]) } });
      if (r.quit) return;
      const pay = finishGig(g, r.score);
      sfx('cash'); toast(`+${fmt(pay)}`, 'g'); rerender();
    },
  },
};

// ---------------------------------------------------------------- FREEBIES
const HYPE = { cheap: '', mid: '👀', good: '🔥 ' , jackpot: '🔥🔥 ' };
function freeCard(g) {
  const hot = g.tier === 'good' || g.tier === 'jackpot';
  return `<div class="card ${hot ? 'hot' : ''}" data-key="${g.id}"><div class="row" data-a="go" data-v="fitem" data-id="${g.id}"><div class="th" style="width:84px;height:84px;border-radius:14px;overflow:hidden;flex:none">${img(g.item)}</div><div class="grow"><b>${HYPE[g.tier] || ''}${esc(itemTitle(g.item))}</b><div class="small m">${esc(L(g.reason))}</div><div class="small m">📍 ${esc(L(DISTRICTS[g.dist]))} · 👥 ${g.claimers} ${T('желающих', 'охочих', 'want it')}</div><div class="small ${hot ? 'r' : 'm'}">⏳ ${T('разберут через', 'розберуть через', 'gone in')} ~<span data-cd="${g.until}"></span></div></div></div><button class="btn block mt" data-a="claim" data-v="${g.id}">${T('Забрать', 'Забрати', 'Grab it')} ⚡−6</button></div>`;
}
function freeItem(p) {
  const g = (G.s.free.items || []).find((x) => x.id === p.id);
  if (!g || g.taken) return empty('gift', T('Уже забрали', 'Вже забрали', 'Already taken'));
  return `${gallery(g.item, viewsOf(g.item).slice(0, 3), 0)}
    <div style="font-size:20px;font-weight:800;margin:6px 0 2px">${T('Даром', 'Даром', 'Free')}</div><div style="font-size:18px">${esc(itemTitle(g.item))}</div>
    <div class="small m">${esc(itemSub(g.item))} · 📍 ${esc(L(DISTRICTS[g.dist]))} · ${esc(g.who)}</div>
    <div class="card mt">${esc(L(g.reason))}</div>
    <div class="card"><div class="row between"><span>👥 ${T('Желающих', 'Охочих', 'Takers')}</span><b>${g.claimers}</b></div><div class="row between"><span>⏳ ${T('Разберут через', 'Розберуть через', 'Gone in')}</span><b><span data-cd="${g.until}"></span></b></div></div>${tags(g.item)}
    <button class="btn block mt" data-a="claim" data-v="${g.id}">${T('Забрать', 'Забрати', 'Grab it')} ⚡−6</button>`;
}
// dumpsters (on the city map): two dives, then the bins are picked clean for a while
const DIVES = 2, DUMP_PAUSE = 15;
const dumpState = () => { const s = G.s; s.dump ||= { n: 0, until: 0 }; if (s.dump.until && s.dump.until <= s.t) { s.dump.n = 0; s.dump.until = 0; } return s.dump; };
export function dumpCard() {
  const s = G.s, d = dumpState();
  const can = !d.until;
  return `<div class="card hl"><div class="row"><div style="font-size:34px">🗑️</div><div class="grow"><h3>${T('Порыться в мусорке', 'Покопатися в смітнику', 'Dumpster dive')}</h3><div class="d">${T(`Иногда люди выбрасывают ценное, но чаще — ничего. ${DIVES} захода, потом ${DUMP_PAUSE} минут ждать, пока подвезут новый мусор.`, `Іноді люди викидають цінне, але частіше — нічого. ${DIVES} заходи, потім ${DUMP_PAUSE} хвилин чекати, поки підвезуть нове сміття.`, `Sometimes people toss valuables, more often nothing. ${DIVES} dives, then wait ${DUMP_PAUSE} minutes for fresh trash.`)}</div><div class="small m">${T('Заходов осталось', 'Заходів лишилось', 'Dives left')}: <b>${can ? DIVES - d.n : 0}</b></div></div></div>${can ? `<button class="btn block mt" data-a="dig">${T('Искать', 'Шукати', 'Search')}</button>` : `<button class="btn dark block mt dis">${T('Снова через', 'Знову через', 'Again in')} <span data-cd="${d.until}" data-fmt="long"></span></button>`}</div>`;
}
function freeMain() {
  const s = G.s;
  const f = freeFeed();
  return dumpCard() + `
    <div class="row between"><h2 class="sec">${T('Отдам даром', 'Віддам безкоштовно', 'Free to take')}</h2><span class="small m">⟳ <span data-cd="${f.refreshAt}"></span></span></div>
    <p class="small m">${T('Почти всё здесь — дешёвый хлам. Ценное появляется редко, его разбирают за минуты, а часть «подарков» — развод.', 'Майже все тут — дешевий мотлох. Цінне зʼявляється рідко, його розбирають за хвилини, а частина «подарунків» — розвод.', 'Almost everything here is cheap junk. Valuables are rare, gone in minutes, and some “gifts” are scams.')}</p>
    ${f.items.filter((g) => !g.taken).map((g) => freeCard(g)).join('') || empty('gift', T('Всё разобрали', 'Усе розібрали', 'All taken'), T('Новые объявления скоро появятся.', 'Нові оголошення скоро зʼявляться.', 'New ones soon.'))}`;
}
export async function digDumpster() {
  const s = G.s;
  const d = dumpState(); if (d.until) return toast(T('Мусорки уже перерыли — подождите', 'Смітники вже перерили — зачекайте', 'The bins are picked clean — wait a bit'), 'r');
  if (!hasEnergy(8)) return toast(tiredMsg(8), 'r');
  useEnergy(8);
  d.n++; if (d.n >= DIVES) d.until = s.t + DUMP_PAUSE;
  const r = await playMini('dig', { title: T('Мусорка', 'Смітник', 'Dumpster'), pass: 0.4 });
  if (r.quit) return;
  let bonus = 0;
  if (Math.random() < 0.18) {
    // a locked toolbox / suitcase in the trash: pick the lock for a better find
    const lp = Math.random() < 0.5
      ? await playMini('codelock', { title: T('Кодовый ящик в мусорке', 'Кодова скриня у смітнику', 'A combination box in the trash'), digits: 3, tries: 6, pass: 1 })
      : await playMini('lockpick', { title: T('Запертый ящик в мусорке', 'Замкнена скриня у смітнику', 'A locked box in the trash'), pins: 3, pass: 1 });
    if (!lp.quit && lp.score >= 1) bonus = 0.35;
  }
  const loot = dumpsterLoot(Math.min(1, r.score + bonus));
  let got = 0;
  for (const it of loot) if (canStore(it)) { addItem(it, 0, 'dump'); got++; }
  stat('dumpster'); stat('freebies', got); addXP(4);
  toast(got ? T(`Нашли: ${loot.map((i) => itemTitle(i)).join(', ')}`, `Знайшли: ${loot.map((i) => itemTitle(i)).join(', ')}`, `Found: ${loot.map((i) => itemTitle(i)).join(', ')}`) : T('Ничего полезного', 'Нічого корисного', 'Nothing useful'), got ? 'g' : '');
  rerender();
}
export const freeApp = {
  id: 'free', glyph: 'gift', lvl: 1, hidden: true, // the app is gone: dumpsters are on the city map
  name: ['Даром', 'Даром', 'Freebies'], colors: ['#2ec27e', '#0f7a4a'],
  badge: () => 0,
  views: { main: freeMain, fitem: freeItem },
  tabOf: () => 'main',
  actions: {
    claim: async (id) => {
      const s = G.s;
      const g = s.free.items.find((x) => x.id === id);
      if (!g || g.taken) return;
      if (!hasEnergy(6)) return toast(tiredMsg(6), 'r');
      if (!canStore(g.item)) return toast(T('Нет места на складе', 'Немає місця на складі', 'No storage space'), 'r');
      // bait: "free, just pay delivery"
      if (g.bait) {
        const v = await choose(T('Сообщение от дарителя', 'Повідомлення від дарувальника', 'Message from the giver'), [{ v: 'pay', label: T('Оплатить «доставку» по ссылке', 'Оплатити «доставку» за посиланням', 'Pay the “delivery” via link'), cls: 'red' }, { v: 'no', label: T('Это развод, пропустить', 'Це розвод, пропустити', 'It’s a scam, skip'), cls: 'dark' }], T('«Вещь ваша! Я в другом городе, отправлю курьером — оплатите только доставку по ссылке 👇»', '«Річ ваша! Я в іншому місті, відправлю курʼєром — оплатіть лише доставку за посиланням 👇»', '“It’s yours! I’m in another city, I’ll send it by courier — just pay delivery via the link 👇”'));
        if (v === 'pay') { const loss = payBait(g); sfx('lose'); toast(T(`Развод: −${fmt(loss)}, вещи не будет`, `Розвод: −${fmt(loss)}, речі не буде`, `Scam: −${fmt(loss)}, no item`), 'r'); }
        else if (v === 'no') { g.taken = true; sfx('ok'); toast(T('Правильно — это была ловушка', 'Правильно — це була пастка', 'Right — it was a trap'), 'g'); }
        rerender(); return;
      }
      useEnergy(3);
      // while you were on the way someone else may already have taken it
      if (freeAlreadyGone(g)) { g.taken = true; sfx('lose'); toast(T('Пока вы ехали — уже забрали', 'Поки ви їхали — вже забрали', 'Gone before you got there'), 'r'); rerender(); return; }
      // the trip itself: message the giver, route, entrance, intercom, the right bag — while another taker races you
      const r = await playMini('pickup', { title: `${T('Даром', 'Даром', 'Free')} · ${itemTitle(g.item)}`, tier: g.tier, claimers: g.claimers, pass: 1 });
      if (r.quit) { rerender(); return; }
      const res = claimFree(g, !!r.won);
      if (res.ok) { sfx('win'); toast(T('Забрали!', 'Забрали!', 'Got it!'), 'g'); }
      else if (res.msg) toast(res.msg, 'r');
      else toast(T('Опередили…', 'Випередили…', 'Someone was faster…'), 'r');
      rerender();
    },
    dig: () => digDumpster(),
  },
};
