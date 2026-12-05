// Settings in the style of iPhone Settings: a profile cell, grouped lists with coloured icons, switches,
// "Do not disturb", and a page for every app with its notification switches and a mute for the app's own sounds.
import { G, emit, save, wipe, exportSave, importSave } from '../core/state.js';
import { DIFF, dv } from '../game/difficulty.js';
import { redeem, usedPromos } from '../game/promo.js';
import { noNeeds, restPts, restWait, REST_MS } from '../game/needs.js';
import { T, L, LANGS, setLang, lang } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { CURRENCIES, COUNTRIES, countryOf } from '../data/world.js';
import { MODELS } from '../data/catalog.js';
import { icon } from '../ui/icons.js';
import { go, rerender, toast, confirmBox, sheet, resolveSheet, refreshAll, UI, openApp, appColors, appName } from '../ui/shell.js';
import { homeActions } from '../ui/home.js';
import { notifPref, dndOn } from '../game/player.js';
import { wifiPicker, burnCard } from './shadow_apps.js';
import { currentNet } from '../game/shadow.js';
import { pAvatar, prof } from '../game/profile.js';
import { leaveOnline } from '../game/online.js';
import { sfx } from '../ui/sfx.js';
import { vpnActive, isInstalled } from '../game/phone.js';

// ---------------------------------------------------------------- building blocks
const sw = (on, a, v = '') => `<button class="ios-sw${on ? ' on' : ''}" data-a="${a}" data-v="${esc(v)}" role="switch" aria-checked="${on ? 'true' : 'false'}"><i></i></button>`;
const ic = (emoji, bg) => `<span class="ios-ic" style="background:${bg}">${emoji}</span>`;
const appIc = (a) => { const [c1, c2] = appColors(a); return `<span class="ios-ic app" style="--a:${c1};--b:${c2}">${icon(a.glyph)}</span>`; };
function row({ left = '', label, sub = '', val = '', a = '', v = '', right = '', chev = !!a, cls = '' }) {
  return `<div class="ios-row${a ? ' tap' : ''}${cls ? ' ' + cls : ''}"${a ? ` data-a="${a}" data-v="${esc(v)}"` : ''}>${left}<span class="ios-l">${label}${sub ? `<small>${sub}</small>` : ''}</span>${val ? `<span class="ios-v">${val}</span>` : ''}${right}${chev ? '<span class="ios-chev">›</span>' : ''}</div>`;
}
const group = (rows, head = '', foot = '') => `${head ? `<div class="ios-h">${head}</div>` : ''}<div class="ios-g">${rows.filter(Boolean).join('')}</div>${foot ? `<div class="ios-f">${foot}</div>` : ''}`;
const check = (on) => (on ? '<span class="ios-check">✓</span>' : '');
const wrap = (h) => `<div class="ios">${h}</div>`;

// apps the player has: everything installed with a screen of its own
const myApps = () => UI.list.filter((a) => isInstalled(a.id) && a.views).sort((a, b) => appName(a).localeCompare(appName(b)));
const notifLine = (id) => {
  const p = notifPref(id);
  if (!p.allow) return T('Выкл.', 'Вимк.', 'Off');
  const parts = [p.banner && T('Баннеры', 'Банери', 'Banners'), p.sound && T('Звуки', 'Звуки', 'Sounds'), p.badge && T('Наклейки', 'Наклейки', 'Badges')].filter(Boolean);
  return parts.length ? parts.join(', ') : T('Только Центр уведомлений', 'Лише Центр сповіщень', 'Notification Centre only');
};
const setPref = (id, k, val) => { const s = G.s; ((s.settings.notif ||= {})[id] ||= {})[k] = val; save(); };

// ---------------------------------------------------------------- screens
function mainView() {
  const s = G.s, p = prof(), DF = dv();
  const vpn = isInstalled('vpn') ? (vpnActive() ? T('Вкл.', 'Увімк.', 'On') : T('Выкл.', 'Вимк.', 'Off')) : T('Не установлен', 'Не встановлено', 'Not installed');
  const apps = myApps();
  return wrap(`<div class="ios-me tap" data-a="sgo" data-v="account">${pAvatar(p, s.player.name, 'md')}<div class="grow"><b>${esc(s.player.name)}</b><small>${T('Профиль, сохранение, сброс', 'Профіль, збереження, скидання', 'Profile, save data, reset')}</small></div><span class="ios-chev">›</span></div>
    ${burnCard()}
    ${group([
      row({ left: ic('📶', '#0a84ff'), label: 'Wi‑Fi', val: esc(currentNet().n), a: 'wifiPick' }),
      row({ left: ic('🛡', '#0a84ff'), label: 'VPN', val: vpn, a: 'sopen', v: 'vpn' }),
      row({ left: ic('🌙', '#5e5ce6'), label: T('Не беспокоить', 'Не турбувати', 'Do Not Disturb'), right: sw(dndOn(), 'dnd'), chev: false }),
    ])}
    ${group([
      row({ left: ic('🔔', '#ff3b30'), label: T('Уведомления', 'Сповіщення', 'Notifications'), a: 'sgo', v: 'notif' }),
      row({ left: ic('🔊', '#ff2d55'), label: T('Звуки', 'Звуки', 'Sounds'), val: s.settings.sound === false ? T('Выкл.', 'Вимк.', 'Off') : T('Вкл.', 'Увімк.', 'On'), a: 'sgo', v: 'sounds' }),
      row({ left: ic('🍔', '#34c759'), label: T('Еда и энергия', 'Їжа та енергія', 'Food & energy'), val: noNeeds() ? T('Выкл.', 'Вимк.', 'Off') : T('Вкл.', 'Увімк.', 'On'), a: 'sgo', v: 'needs' }),
    ])}
    ${group([
      row({ left: ic('⚙️', '#8e8e93'), label: T('Основные', 'Загальні', 'General'), a: 'sgo', v: 'general' }),
      row({ left: ic('🖼', '#32ade6'), label: T('Обои', 'Шпалери', 'Wallpaper'), a: 'wall' }),
      row({ left: ic('🧩', '#5856d6'), label: T('Виджеты', 'Віджети', 'Widgets'), sub: T('Посмотреть и добавить на экран', 'Переглянути й додати на екран', 'Preview and add to the screen'), a: 'widgets' }),
      row({ left: ic(DF.icon, '#ff9500'), label: T('Сложность', 'Складність', 'Difficulty'), val: esc(DF.n()), a: 'sgo', v: 'diff' }),
    ])}
    ${group([row({ left: ic('🎁', '#ffcc00'), label: T('Промокод', 'Промокод', 'Promo code'), val: usedPromos().length ? String(usedPromos().length) : '', a: 'sgo', v: 'promo' })])}
    ${group(apps.map((a) => row({ left: appIc(a), label: esc(appName(a)), val: !notifPref(a.id).allow ? T('Без уведомлений', 'Без сповіщень', 'No alerts') : !notifPref(a.id).appSound ? '🔇' : '', a: 'sapp', v: a.id })), T('Приложения', 'Застосунки', 'Apps'))}
    <p class="ios-ver">Global Reseller · build ${esc(window.GR_CONFIG?.build || 'dev')}</p>`);
}

function notifView() {
  return wrap(`${group([row({ left: ic('🌙', '#5e5ce6'), label: T('Не беспокоить', 'Не турбувати', 'Do Not Disturb'), right: sw(dndOn(), 'dnd'), chev: false })], '', T('Баннеры и звуки не появляются, но всё приходит в Центр уведомлений и на значки приложений.', 'Банери й звуки не зʼявляються, але все потрапляє в Центр сповіщень і на значки застосунків.', 'No banners or sounds; everything still goes to the Notification Centre and app badges.'))}
    ${group(myApps().map((a) => row({ left: appIc(a), label: esc(appName(a)), sub: notifLine(a.id), a: 'sapp', v: a.id })), T('Стиль уведомлений', 'Стиль сповіщень', 'Notification style'))}`);
}

function appView({ id }) {
  const a = UI.apps[id]; if (!a) return '';
  const p = notifPref(id), [c1, c2] = appColors(a);
  const prevBanner = `<div class="ios-prev"><div class="bi" style="--a:${c1};--b:${c2}">${icon(a.glyph)}</div><div class="grow"><b>${esc(appName(a))}</b><small>${T('Так выглядит уведомление', 'Так виглядає сповіщення', 'This is what an alert looks like')}</small></div><small>${T('сейчас', 'зараз', 'now')}</small></div>`;
  return wrap(`<div class="ios-apphead"><span class="ios-big" style="--a:${c1};--b:${c2}">${icon(a.glyph)}</span><b>${esc(appName(a))}</b></div>
    ${group([row({ label: T('Допуск уведомлений', 'Дозвіл сповіщень', 'Allow Notifications'), right: sw(p.allow, 'nsw', `${id}:allow`), chev: false })], T('Уведомления', 'Сповіщення', 'Notifications'), p.allow ? '' : T('Приложение молчит: ни баннеров, ни значков, ни записей в Центре уведомлений. События остаются только в журнале.', 'Застосунок мовчить: ні банерів, ні значків, ні записів у Центрі сповіщень. Події лишаються тільки в журналі.', 'The app stays silent: no banners, badges or Notification Centre entries. Events remain in the log only.'))}
    ${p.allow ? `${p.banner ? prevBanner : ''}${group([
      row({ label: T('Баннеры', 'Банери', 'Banners'), right: sw(p.banner, 'nsw', `${id}:banner`), chev: false }),
      row({ label: T('Звуки', 'Звуки', 'Sounds'), right: sw(p.sound, 'nsw', `${id}:sound`), chev: false }),
      row({ label: T('Наклейки', 'Наклейки', 'Badges'), sub: T('Красный кружок с числом на значке', 'Червоний кружечок із числом на значку', 'The red number on the icon'), right: sw(p.badge, 'nsw', `${id}:badge`), chev: false }),
    ], T('Оповещения', 'Сповіщення', 'Alerts'))}` : ''}
    ${group([row({ label: T('Звуки в приложении', 'Звуки в застосунку', 'Sounds in the app'), sub: T('Клики, монеты, ошибки, звуки мини‑игр', 'Кліки, монети, помилки, звуки міні‑ігор', 'Taps, coins, errors, mini‑game sounds'), right: sw(p.appSound, 'nsw', `${id}:appSound`), chev: false })], T('Приложение', 'Застосунок', 'App'), T('Выключите — и приложение станет беззвучным, не трогая остальные.', 'Вимкніть — і застосунок стане беззвучним, не чіпаючи інших.', 'Turn off to make just this app silent.'))}
    ${group([row({ label: T('Открыть', 'Відкрити', 'Open'), a: 'sopen', v: id, cls: 'blue' })])}`);
}

function soundsView() {
  const on = G.s.settings.sound !== false;
  return wrap(group([row({ left: ic('🔊', '#ff2d55'), label: T('Звуки', 'Звуки', 'Sounds'), right: sw(on, 'snd'), chev: false })], '', T('Общий выключатель всех звуков игры. Отдельные приложения можно заглушить в их настройках ниже на главной странице.', 'Загальний вимикач усіх звуків гри. Окремі застосунки можна заглушити в їхніх налаштуваннях.', 'Master switch for all game sounds. Single apps can be muted on their own pages.'))
    + group(myApps().filter((a) => !notifPref(a.id).appSound || !notifPref(a.id).sound).map((a) => row({ left: appIc(a), label: esc(appName(a)), val: !notifPref(a.id).appSound ? '🔇' : '🔕', a: 'sapp', v: a.id })), T('Заглушённые приложения', 'Заглушені застосунки', 'Muted apps'), myApps().some((a) => !notifPref(a.id).appSound || !notifPref(a.id).sound) ? '' : T('Нет заглушённых приложений.', 'Немає заглушених застосунків.', 'No muted apps.')));
}

function needsView() {
  const off = noNeeds();
  const pts = Math.round(restPts()), w = restWait(100);
  const full = Math.round((100 * REST_MS) / 60000);
  return wrap(`${group([
    row({ label: T('Еда и энергия', 'Їжа та енергія', 'Food & energy'), right: sw(!off, 'needs', off ? '1' : '0'), chev: false }),
  ], '', off
    ? T(`Голода и сна нет. Но всё делать подряд нельзя: смены, встречи, подработки и походы за покупками тратят силы, а они возвращаются сами — по 1 % каждые ${REST_MS / 1000} с (полностью за ~${full} мин). Силы видны на батарейке в статус‑баре; виджет «Состояние» показывает уровень.`, `Голоду й сну немає. Але все робити поспіль не можна: зміни, зустрічі, підробітки й походи по покупки витрачають сили, а вони повертаються самі — по 1 % кожні ${REST_MS / 1000} с (повністю за ~${full} хв). Сили видно на батарейці в статус‑барі; віджет «Стан» показує рівень.`, `No hunger or sleep. But you can’t do everything at once: shifts, meet‑ups, gigs and pick‑ups use strength that comes back by itself — 1 % every ${REST_MS / 1000} s (full in ~${full} min). The status‑bar battery shows it; the Status widget shows your level.`)
    : T('Нужно есть и спать, действия тратят энергию. Выключите — голода и сна не будет, но между делами придётся немного ждать, пока вернутся силы.', 'Треба їсти й спати, дії витрачають енергію. Вимкніть — голоду й сну не буде, але між справами доведеться трохи чекати, поки повернуться сили.', 'You eat and sleep, actions use energy. Switch off: no hunger or sleep, but you’ll wait a little between things while strength returns.'))}
    ${off ? group([row({ label: T('Силы', 'Сили', 'Strength'), val: `${pts}%` }), row({ label: T('До полных сил', 'До повних сил', 'Until full'), val: w ? `${Math.floor(w / 60)}:${String(w % 60).padStart(2, '0')}` : '✓' })], T('Сейчас', 'Зараз', 'Now')) : ''}`);
}

function diffView() {
  const DF = dv();
  return wrap(group(Object.values(DIFF).map((d) => row({ left: ic(d.icon, '#2c2c2e'), label: esc(d.n()), sub: esc(d.d()), right: check(DF.id === d.id), a: 'diff', v: d.id, chev: false }))));
}

function generalView() {
  const s = G.s;
  const cur = s.settings.cur === 'auto' ? T('Местная', 'Місцева', 'Local') : s.settings.cur;
  const lng = LANGS.find((l) => l.id === lang());
  return wrap(`${group([
    row({ label: T('Язык', 'Мова', 'Language'), val: `${lng?.flag || ''} ${esc(lng?.name || '')}`, a: 'sgo', v: 'lang' }),
    row({ label: T('Валюта', 'Валюта', 'Currency'), val: esc(cur), a: 'sgo', v: 'cur' }),
  ])}
    ${group([row({ label: T('Время в игре', 'Час у грі', 'Game time'), val: T('24 ч = сутки', '24 год = доба', '24 h = a day') })], '', T('Игровые сутки = 24 настоящих часа, у всех игроков одинаково. Ожидания (доставка, документы, ремонт, поездки) не тянутся часами: короткие — как есть, длинные — до 20 минут.', 'Ігрова доба = 24 справжні години, в усіх гравців однаково. Очікування (доставка, документи, ремонт, поїздки) не тягнуться годинами: короткі — як є, довгі — до 20 хвилин.', 'A game day = 24 real hours, the same for everyone. Waits (deliveries, papers, repairs, trips) never take hours: short ones as they are, long ones at most 20 minutes.'))}
    ${group([
      row({ label: T('Версия', 'Версія', 'Version'), val: esc(window.GR_CONFIG?.build || 'dev') }),
      row({ label: T('Товаров в игре', 'Товарів у грі', 'Goods in the game'), val: MODELS.length.toLocaleString('ru-RU') }),
      row({ label: T('Приложений', 'Застосунків', 'Apps'), val: `${myApps().length} / ${UI.list.length}` }),
    ], T('Об этом телефоне', 'Про цей телефон', 'About'), T('Как установить на iPhone: Safari → «Поделиться» → «На экран Домой». Игра откроется во весь экран и будет работать офлайн.', 'Як встановити на iPhone: Safari → «Поділитися» → «На екран Додому».', 'Install on iPhone: Safari → Share → “Add to Home Screen”. Runs fullscreen and offline.'))}`);
}

const langView = () => wrap(group(LANGS.map((l) => row({ label: `${l.flag} ${esc(l.name)}`, right: check(lang() === l.id), a: 'lang', v: l.id, chev: false }))));
function curView() {
  const s = G.s;
  return wrap(group([row({ label: T('Местная', 'Місцева', 'Local'), sub: T('Валюта страны, где вы сейчас', 'Валюта країни, де ви зараз', 'Follows the country you’re in'), right: check(s.settings.cur === 'auto'), a: 'cur', v: 'auto', chev: false }),
    ...Object.keys(CURRENCIES).map((c) => row({ label: `${c} <span class="m">${CURRENCIES[c].sym}</span>`, right: check(s.settings.cur === c), a: 'cur', v: c, chev: false }))]));
}

function promoView() {
  return wrap(`<div class="ios-g ios-pad"><div class="row" style="gap:8px"><input class="input grow" id="promo-in" placeholder="${T('Введите промокод', 'Введіть промокод', 'Enter a code')}" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="btn" data-a="promo">${T('Активировать', 'Активувати', 'Redeem')}</button></div></div>
    <div class="ios-f">${usedPromos().length ? `${T('Активировано', 'Активовано', 'Redeemed')}: ${usedPromos().length}` : T('Промокоды дают деньги и иногда VPN.', 'Промокоди дають гроші й іноді VPN.', 'Codes give money and sometimes a VPN.')}</div>`);
}

function accountView() {
  const s = G.s, p = prof();
  return wrap(`<div class="ios-apphead">${pAvatar(p, s.player.name, 'xl')}<b>${esc(s.player.name)}</b><small class="m">${countryOf(s.player.city).flag} ${esc(L(COUNTRIES.find((c) => c.id === s.player.country)?.name || ''))}</small></div>
    ${group([row({ label: T('Имя', 'Імʼя', 'Name'), val: esc(s.player.name), a: 'rename' }), row({ label: T('Оформление профиля', 'Оформлення профілю', 'Profile style'), a: 'sopen', v: 'profile' })])}
    ${group([row({ label: T('Экспорт сохранения', 'Експорт збереження', 'Export save'), a: 'export', cls: 'blue', chev: false }), row({ label: T('Импорт сохранения', 'Імпорт збереження', 'Import save'), a: 'import', cls: 'blue', chev: false })], T('Сохранение', 'Збереження', 'Save data'), T('Игра сохраняется автоматически в этом браузере. Сделайте резервную копию, чтобы перенести прогресс.', 'Гра зберігається автоматично в цьому браузері. Зробіть резервну копію, щоб перенести прогрес.', 'Auto‑saved in this browser. Back it up to move devices.'))}
    ${group([row({ label: T('Начать заново', 'Почати заново', 'Start over'), a: 'reset', cls: 'red', chev: false })])}`);
}

const TITLES = {
  notif: ['Уведомления', 'Сповіщення', 'Notifications'], sounds: ['Звуки', 'Звуки', 'Sounds'], needs: ['Еда и энергия', 'Їжа та енергія', 'Food & energy'],
  diff: ['Сложность', 'Складність', 'Difficulty'], general: ['Основные', 'Загальні', 'General'], lang: ['Язык', 'Мова', 'Language'], cur: ['Валюта', 'Валюта', 'Currency'],
  promo: ['Промокод', 'Промокод', 'Promo code'], account: ['Профиль', 'Профіль', 'Profile'],
};

export const settingsApp = {
  id: 'settings', glyph: 'gear', lvl: 1,
  name: ['Настройки', 'Налаштування', 'Settings'], colors: ['#8a94a6', '#5d6677'],
  title: (v, p) => (v === 'app' && UI.apps[p?.id] ? appName(UI.apps[p.id]) : TITLES[v] ? L(TITLES[v]) : L(['Настройки', 'Налаштування', 'Settings'])),
  right: () => '',
  views: { main: mainView, notif: notifView, app: appView, sounds: soundsView, needs: needsView, diff: diffView, general: generalView, lang: langView, cur: curView, promo: promoView, account: accountView },
  actions: {
    sgo: (v) => go(v),
    sapp: (id) => go('app', { id }),
    sopen: (id) => openApp(id),
    wifiPick: () => wifiPicker(),
    wall: () => homeActions.homeWall(),
    widgets: () => homeActions.homeAddW(),
    dnd: () => { const s = G.s; s.settings.dnd = !s.settings.dnd; save(); toast(s.settings.dnd ? T('🌙 Не беспокоить — включено', '🌙 Не турбувати — увімкнено', '🌙 Do Not Disturb on') : T('Не беспокоить — выключено', 'Не турбувати — вимкнено', 'Do Not Disturb off')); rerender(); },
    nsw: (v) => { const [id, k] = v.split(':'); const cur = notifPref(id)[k]; setPref(id, k, !cur); if (k === 'badge' && cur && G.s.unread[id]) { G.s.unread[id] = 0; emit('badges'); } rerender(); },
    lang: (v) => { G.s.player.lang = v; setLang(v); save(); refreshAll(); },
    cur: (v) => { G.s.settings.cur = v; save(); refreshAll(); },
    snd: () => { G.s.settings.sound = G.s.settings.sound === false; save(); if (G.s.settings.sound) sfx('ok'); rerender(); },
    needs: (v) => { G.s.settings.noNeeds = v === '0'; if (G.s.settings.noNeeds) { G.s.food = 100; G.s.energy = 100; G.s.rest = { pts: 100, at: Date.now() }; } save(); emit('needs'); toast(v === '0' ? T('Еда и энергия выключены — между делами нужен отдых', 'Їжа та енергія вимкнені — між справами потрібен відпочинок', 'Food & energy off — rest a little between things') : T('Еда и энергия включены', 'Їжа та енергія увімкнені', 'Food & energy on'), 'g'); rerender(); },
    promo: () => {
      const inp = document.querySelector('#promo-in');
      const r = redeem(inp?.value);
      if (r.ok) { sfx('win'); toast(T(`Промокод «${r.name}»: +${fmt(r.usd)}${r.vpn ? ` и VPN на ${r.vpn} дн.` : ''}`, `Промокод «${r.name}»: +${fmt(r.usd)}${r.vpn ? ` і VPN на ${r.vpn} дн.` : ''}`, `Code “${r.name}”: +${fmt(r.usd)}${r.vpn ? ` and VPN for ${r.vpn} days` : ''}`), 'g'); if (inp) inp.value = ''; } else { sfx('err'); toast(r.msg, 'r'); }
      rerender();
    },
    diff: (v) => { G.s.settings.diff = v; save(); toast(`${DIFF[v].icon} ${DIFF[v].n()}`, 'g'); rerender(); },
    rename: async () => { const v = await sheet(`<h2>${T('Имя', 'Імʼя', 'Name')}</h2><input class="input" id="nn" maxlength="20" value="${esc(G.s.player.name)}"><button class="btn block mt" id="nnok">OK</button>`, { after(el) { el.querySelector('#nnok').onclick = () => resolveSheet(el.querySelector('#nn').value.trim()); } }); if (v) { G.s.player.name = v; rerender(); } },
    export: async () => { const code = exportSave(); try { await navigator.clipboard.writeText(code); toast(T('Скопировано в буфер', 'Скопійовано в буфер', 'Copied to clipboard'), 'g'); } catch { await sheet(`<h2>${T('Код сохранения', 'Код збереження', 'Save code')}</h2><textarea class="input" style="height:200px">${esc(code)}</textarea>`); } },
    import: async () => { const v = await sheet(`<h2>${T('Вставьте код', 'Вставте код', 'Paste code')}</h2><textarea class="input" id="imp" style="height:180px"></textarea><button class="btn block mt" id="impok">${T('Загрузить', 'Завантажити', 'Load')}</button>`, { after(el) { el.querySelector('#impok').onclick = () => resolveSheet(el.querySelector('#imp').value); } }); if (!v) return; try { importSave(v); location.reload(); } catch { toast(T('Неверный код', 'Невірний код', 'Invalid code'), 'r'); } },
    reset: async () => { if (await confirmBox(T('Удалить прогресс?', 'Видалити прогрес?', 'Delete progress?'), T('Это нельзя отменить. Ваш ник уйдёт из онлайн‑рейтинга.', 'Це не можна скасувати. Ваш нік зникне з онлайн‑рейтингу.', 'This can’t be undone. Your nick leaves the online leaderboard.'), T('Удалить', 'Видалити', 'Delete'), undefined, true)) { await leaveOnline(); wipe(); location.reload(); } },
  },
};
