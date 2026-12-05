// Shift minigames with real gestures: hold, drag, scrub and balance. All of them share the sg-* look.
// lift (loader) · brew (barista) · scan (cashier) · chute (sorting) · pizza · wash / mop (car wash, cleaner) ·
// tray (waiter) · photo (product photographer) · forks (forklift) · dock (boat skipper)
import { T, L } from '../core/i18n.js';
import { clamp, rint, rnd, pickR, chance, shuffleR } from '../core/util.js';
import { h } from './engine.js';

// ---------------------------------------------------------------- gesture helpers
// drag with pointer capture; move() gets the pointer speed in px/ms
function dragify(el, o) {
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => {
    if (o.can && !o.can()) return;
    e.preventDefault(); e.stopPropagation();
    try { el.setPointerCapture(e.pointerId); } catch {}
    let lx = e.clientX, ly = e.clientY, lt = performance.now(), moved = 0;
    o.start?.(e);
    const mv = (ev) => { const now = performance.now(); const d = Math.hypot(ev.clientX - lx, ev.clientY - ly); moved += d; const sp = d / Math.max(4, now - lt); lx = ev.clientX; ly = ev.clientY; lt = now; o.move?.(ev, sp, moved); };
    const up = (ev) => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); o.end?.(ev, moved); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  });
}
// press-and-hold button: on(true) when pressed, on(false) when released
function holdify(btn, on) {
  btn.style.touchAction = 'none';
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (btn.disabled) return; try { btn.setPointerCapture(e.pointerId); } catch {} btn.classList.add('on'); on(true); });
  const off = () => { if (!btn.classList.contains('on')) return; btn.classList.remove('on'); on(false); };
  btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
}
const inside = (e, el, pad = 8) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left - pad && e.clientX <= r.right + pad && e.clientY >= r.top - pad && e.clientY <= r.bottom + pad; };
const putAt = (el, stage, e) => { const r = (el.offsetParent || stage).getBoundingClientRect(); el.style.left = `${e.clientX - r.left}px`; el.style.top = `${e.clientY - r.top}px`; };
const hint = (t, small = '') => `<div class="mhint">${t}${small ? `<small>${small}</small>` : ''}</div>`;
const chip = (cls, html) => `<span class="sg-chip ${cls}">${html}</span>`;
const stars = (q) => '★'.repeat(q >= 0.9 ? 3 : q >= 0.65 ? 2 : q >= 0.35 ? 1 : 0).padEnd(3, '☆');
function hudSay(api, el) { return (t, c = '') => { el.textContent = t; el.className = `sg-chip say ${c}`; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; }; }

// ---------------------------------------------------------------- LIFT: hold to lift in the zone, drag onto the shelf
function lift(api, { n = 5, time = 55 }) {
  let k = 0, sum = 0, phase = 'wait', p = 0, held = false, z0 = 0.5, zw = 0.15, speed = 0.55, q = 0, target = null;
  const filled = new Set();
  api.setTime(time, () => api.end({ score: sum / n }));
  api.body.innerHTML = `${hint(T('Зажмите «Поднять» и отпустите в зелёной зоне. Потом перетащите груз на мигающую полку', 'Затисніть «Підняти» й відпустіть у зеленій зоні. Потім перетягніть вантаж на полицю, що блимає', 'Hold “Lift” and let go in the green zone. Then drag the load onto the blinking shelf'))}
    <div class="sg-hud">${chip('', '📦 <b class="cnt"></b>')}${chip('', '⭐ <b class="sc">0</b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-wh"><div class="sg-rack">${Array.from({ length: 9 }, (_, i) => `<i data-s="${i}"></i>`).join('')}</div><div class="sg-meter v"><div class="zone"></div><div class="fill"></div><span class="lbl">💪</span></div><div class="sg-crate"></div><div class="sg-floor"></div></div>
    <button class="sg-hold">✋ ${T('ЗАЖАТЬ — ПОДНЯТЬ', 'ЗАТИСНУТИ — ПІДНЯТИ', 'HOLD TO LIFT')}</button>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), crate = $('.sg-crate'), zone = $('.sg-meter .zone'), fill = $('.sg-meter .fill'), btn = $('.sg-hold');
  const say = hudSay(api, $('.say'));
  const slots = [...api.body.querySelectorAll('[data-s]')];
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    const heavy = chance(0.35);
    z0 = heavy ? rnd(0.62, 0.74) : rnd(0.42, 0.66); zw = heavy ? 0.12 : 0.17; speed = heavy ? 0.72 : 0.5;
    zone.style.bottom = `${z0 * 100}%`; zone.style.height = `${zw * 100}%`;
    p = 0; phase = 'hold'; target = pickR(slots.filter((s) => !filled.has(s.dataset.s)));
    slots.forEach((s) => s.classList.toggle('tg', s === target));
    crate.className = `sg-crate${heavy ? ' heavy' : ''}`; crate.textContent = heavy ? '🧰' : pickR(['📦', '📦', '🗃️']); crate.style.left = ''; crate.style.top = '';
    $('.cnt').textContent = `${k + 1}/${n}`; btn.disabled = false;
    say(heavy ? T('Тяжёлый груз!', 'Важкий вантаж!', 'Heavy load!') : T('Обычная коробка', 'Звичайна коробка', 'Regular box'), heavy ? 'warn' : '');
  }
  function fail(t) { api.sfx('err'); api.flash(false); api.shake(crate); say(t, 'bad'); k++; phase = 'wait'; btn.disabled = true; setTimeout(next, 650); }
  holdify(btn, (on) => {
    if (api.ended || phase !== 'hold') return;
    held = on;
    if (on) return;
    if (p < z0) { say(T('Не дотянули — ещё раз', 'Не дотягнули — ще раз', 'Not enough — again'), 'warn'); api.sfx('err'); p = 0; return; }
    if (p > z0 + zw) return fail(T('Рывок — груз выскользнул', 'Ривок — вантаж вислизнув', 'Jerked it — it slipped'));
    q = 1 - (Math.abs(p - (z0 + zw / 2)) / (zw / 2)) * 0.35;
    phase = 'drag'; crate.classList.add('up'); btn.disabled = true; api.sfx('ok'); say(T('Теперь на полку →', 'Тепер на полицю →', 'Now onto the shelf →'), 'ok');
  });
  api.onTick((dt) => {
    if (phase === 'hold' && held) { p += dt * speed; if (p >= 1) { held = false; btn.classList.remove('on'); p = 1; fail(T('Надорвались — уронили', 'Надірвалися — впустили', 'Overstrained — dropped')); } }
    if (phase === 'hold' && !held && p > 0) p = Math.max(0, p - dt * 0.25);
    fill.style.height = `${p * 100}%`; fill.classList.toggle('in', p >= z0 && p <= z0 + zw);
    if (phase === 'hold') crate.style.setProperty('--lift', p.toFixed(3));
  });
  dragify(crate, {
    can: () => phase === 'drag' && !api.ended,
    start: () => crate.classList.add('held'),
    move: (e) => putAt(crate, stage, e),
    end: (e) => {
      crate.classList.remove('held');
      const hit = slots.find((s) => inside(e, s, 4));
      if (!hit || filled.has(hit.dataset.s)) { crate.style.left = ''; crate.style.top = ''; if (hit) api.sfx('err'); return; }
      filled.add(hit.dataset.s); hit.classList.add('full'); hit.textContent = crate.textContent; hit.classList.remove('tg');
      const good = hit === target;
      sum += good ? 0.5 + 0.5 * q : 0.25 * q;
      api.sfx(good ? 'hit' : 'err'); api.flash(good); say(good ? `${stars(q)}` : T('Не та полка', 'Не та полиця', 'Wrong shelf'), good ? 'ok' : 'bad');
      $('.sc').textContent = Math.round(sum * 100);
      k++; phase = 'wait'; crate.className = 'sg-crate gone'; setTimeout(next, 380);
    },
  });
  next();
}

// ---------------------------------------------------------------- BREW: syrup by drag, steam by hold, pour to the line
const DRINKS = [['Латте', 'Латте', 'Latte'], ['Капучино', 'Капучино', 'Cappuccino'], ['Раф', 'Раф', 'Raf'], ['Флэт уайт', 'Флет вайт', 'Flat white'], ['Какао', 'Какао', 'Cocoa']];
const SYRUPS = [{ ic: '🍯', n: ['Карамель', 'Карамель', 'Caramel'], c: '#d58b2a' }, { ic: '🌼', n: ['Ваниль', 'Ваніль', 'Vanilla'], c: '#f1d98a' }, { ic: '🌰', n: ['Орех', 'Горіх', 'Hazelnut'], c: '#8a5a33' }];
function brew(api, { n = 3, time = 70 }) {
  let k = 0, sum = 0, step = 'wait', ord = null, temp = 20, lvl = 0, held = false, parts = [];
  api.setTime(time, () => api.end({ score: (sum + (parts.length ? parts.reduce((a, b) => a + b, 0) / 3 : 0)) / n }));
  api.body.innerHTML = `${hint(T('Сироп — перетащите бутылку в стакан. Пар и розлив — зажмите кнопку и отпустите вовремя', 'Сироп — перетягніть пляшку в склянку. Пару й розлив — затисніть кнопку та відпустіть вчасно', 'Syrup — drag a bottle into the cup. Steam and pour — hold the button and let go in time'))}
    <div class="sg-ticket"><b class="dn"></b><span class="dd"></span></div>
    <div class="sg-hud">${chip('', '☕ <b class="cnt"></b>')}${chip('steps', '<i data-st="syrup">1</i><i data-st="steam">2</i><i data-st="pour">3</i>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-bar"><div class="sg-bottles">${SYRUPS.map((x, i) => `<div class="sg-bottle" data-y="${i}" style="--bc:${x.c}"><span>${x.ic}</span><small>${esc3(L(x.n))}</small></div>`).join('')}<button class="sg-nosyr">🚫 ${T('Без сиропа', 'Без сиропу', 'No syrup')}</button></div>
      <div class="sg-cup"><div class="liq"></div><div class="line"></div><div class="foam"></div></div>
      <div class="sg-meter v therm"><div class="zone"></div><div class="fill"></div><span class="lbl">🌡</span><b class="tv">20°</b></div></div>
    <button class="sg-hold" disabled></button>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), cup = $('.sg-cup'), liq = $('.liq'), line = $('.line'), btn = $('.sg-hold'), zone = $('.therm .zone'), tf = $('.therm .fill');
  const say = hudSay(api, $('.say'));
  const setStep = (s) => {
    step = s;
    api.body.querySelectorAll('[data-st]').forEach((x) => { x.className = x.dataset.st === s ? 'on' : (['syrup', 'steam', 'pour'].indexOf(x.dataset.st) < ['syrup', 'steam', 'pour'].indexOf(s) ? 'done' : ''); });
    btn.disabled = s !== 'steam' && s !== 'pour';
    btn.innerHTML = s === 'pour' ? `🥛 ${T('ЗАЖАТЬ — НАЛИТЬ', 'ЗАТИСНУТИ — НАЛИТИ', 'HOLD TO POUR')}` : `🌫 ${T('ЗАЖАТЬ — ПАР', 'ЗАТИСНУТИ — ПАРА', 'HOLD FOR STEAM')}`;
    stage.classList.toggle('pick', s === 'syrup');
  };
  const done = (q, msg) => { parts.push(clamp(q, 0, 1)); api.sfx(q >= 0.6 ? 'ok' : 'err'); say(msg || stars(q), q >= 0.6 ? 'ok' : 'bad'); };
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    ord = { d: pickR(DRINKS), y: chance(0.25) ? -1 : rint(0, 2), t: rint(58, 72), l: rnd(0.72, 0.9) };
    parts = []; temp = 20; lvl = 0;
    $('.dn').textContent = `☕ ${L(ord.d)}`;
    $('.dd').innerHTML = `${ord.y < 0 ? `🚫 ${T('без сиропа', 'без сиропу', 'no syrup')}` : `${SYRUPS[ord.y].ic} ${esc3(L(SYRUPS[ord.y].n))}`} · 🌡 ${ord.t}°`;
    zone.style.bottom = `${((ord.t - 5 - 20) / 75) * 100}%`; zone.style.height = `${(10 / 75) * 100}%`;
    line.style.bottom = `${ord.l * 100}%`; liq.style.height = '0%'; liq.style.background = ''; cup.classList.remove('syr');
    $('.cnt').textContent = `${k + 1}/${n}`;
    setStep('syrup');
  }
  const finishDrink = () => { const q = parts.reduce((a, b) => a + b, 0) / 3; sum += q; k++; setStep('wait'); api.flash(q >= 0.6); setTimeout(next, 700); };
  api.body.querySelectorAll('.sg-bottle').forEach((b) => dragify(b, {
    can: () => step === 'syrup' && !api.ended,
    start: () => b.classList.add('held'),
    move: (e) => { b.classList.add('fly'); putAt(b, stage, e); cup.classList.toggle('over', inside(e, cup)); },
    end: (e) => {
      b.classList.remove('held', 'fly'); b.style.left = ''; b.style.top = ''; cup.classList.remove('over');
      if (!inside(e, cup, 14)) return;
      const y = +b.dataset.y; cup.classList.add('syr'); cup.style.setProperty('--sy', SYRUPS[y].c);
      done(ord.y === y ? 1 : ord.y < 0 ? 0.2 : 0.3, ord.y === y ? '' : T('Не тот сироп', 'Не той сироп', 'Wrong syrup'));
      setStep('steam');
    },
  }));
  $('.sg-nosyr').addEventListener('click', () => { if (step !== 'syrup' || api.ended) return; done(ord.y < 0 ? 1 : 0.3, ord.y < 0 ? '' : T('Забыли сироп', 'Забули сироп', 'Forgot the syrup')); setStep('steam'); });
  holdify(btn, (on) => {
    if (api.ended) return;
    held = on;
    if (on) return;
    if (step === 'steam') {
      if (temp <= 25) return;
      done(temp >= 88 ? 0 : 1 - Math.abs(temp - ord.t) / 14, temp >= 88 ? T('Молоко пригорело', 'Молоко пригоріло', 'Milk scorched') : '');
      setStep('pour');
    } else if (step === 'pour') {
      if (lvl <= 0.05) return;
      done(lvl >= 1 ? 0 : 1 - Math.abs(lvl - ord.l) / 0.18, lvl >= 1 ? T('Перелили!', 'Перелили!', 'Overflow!') : '');
      finishDrink();
    }
  });
  api.onTick((dt) => {
    if (held && step === 'steam') { temp = Math.min(95, temp + dt * 30); if (temp >= 95) { held = false; btn.classList.remove('on'); done(0, T('Молоко пригорело', 'Молоко пригоріло', 'Milk scorched')); setStep('pour'); } }
    if (held && step === 'pour') { lvl = Math.min(1.02, lvl + dt * 0.4); if (lvl >= 1.02) { held = false; btn.classList.remove('on'); done(0, T('Перелили!', 'Перелили!', 'Overflow!')); finishDrink(); } }
    tf.style.height = `${((temp - 20) / 75) * 100}%`; $('.tv').textContent = `${Math.round(temp)}°`; tf.classList.toggle('in', Math.abs(temp - (ord?.t || 0)) <= 5);
    liq.style.height = `${Math.min(1, lvl) * 100}%`; cup.classList.toggle('steam', held && step === 'steam');
  });
  next();
}
const esc3 = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------------------------------------------------------------- SCAN: drag goods through the scanner into the bag
const GOODS = ['🥛', '🍞', '🧃', '🥫', '🧀', '🍫', '🧴', '🧻', '🥚', '🍪', '🧼', '🍝', '🍯', '🥤'];
function scan(api, { n = 10, time = 45 }) {
  let spawned = 0, good = 0, resolved = 0, t = 0.6;
  const items = [];
  api.setTime(time, () => api.end({ score: good / n }));
  api.body.innerHTML = `${hint(T('Протащите товар через сканер и бросьте в пакет. Штрихкод снизу (↺) — сначала тапните, чтобы перевернуть', 'Протягніть товар через сканер і киньте в пакет. Штрихкод знизу (↺) — спершу тапніть, щоб перевернути', 'Drag goods across the scanner into the bag. Barcode underneath (↺) — tap first to flip'))}
    <div class="sg-hud">${chip('', '🛒 <b class="cnt">0/' + n + '</b>')}${chip('', '✓ <b class="sc">0</b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-till"><div class="sg-belt"></div><div class="sg-laser"><span>SCAN</span></div><div class="sg-bag">🛍️<b>0</b></div><div class="sg-screen">0.00</div></div>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), laser = $('.sg-laser'), bag = $('.sg-bag');
  const say = hudSay(api, $('.say'));
  let total = 0;
  const resolve = (o, ok, msg) => { o.done = true; resolved++; if (ok) { good++; api.sfx('hit'); } else { api.sfx('err'); api.flash(false); if (msg) say(msg, 'bad'); } o.el.classList.add(ok ? 'in' : 'lost'); setTimeout(() => o.el.remove(), 260); $('.cnt').textContent = `${resolved}/${n}`; $('.sc').textContent = good; bag.querySelector('b').textContent = good; if (resolved >= n) setTimeout(() => api.end({ score: good / n }), 300); };
  function spawn() {
    const o = { x: -6, flip: chance(0.3), scanned: false, drag: false, done: false, price: rint(19, 240) };
    o.el = h('div', `sg-good${o.flip ? ' flip' : ''}`, `<span>${pickR(GOODS)}</span>`);
    stage.appendChild(o.el); items.push(o); spawned++;
    dragify(o.el, {
      can: () => !o.done && !api.ended,
      start: () => { o.drag = true; o.el.classList.add('held'); },
      move: (e) => {
        putAt(o.el, stage, e);
        if (!o.scanned && inside(e, laser, 2)) {
          if (o.flip) { if (!o.warned) { o.warned = true; api.sfx('err'); say(T('Штрихкод не читается ↺', 'Штрихкод не зчитується ↺', 'Barcode unreadable ↺'), 'warn'); } }
          else { o.scanned = true; o.el.classList.add('ok'); api.sfx('tick'); total += o.price; $('.sg-screen').textContent = total.toFixed(2); laser.classList.remove('beep'); void laser.offsetWidth; laser.classList.add('beep'); }
        }
      },
      end: (e, moved) => {
        o.drag = false; o.el.classList.remove('held');
        if (moved < 8 && o.flip) { o.flip = false; o.warned = false; o.el.classList.remove('flip'); api.sfx('tap'); }
        else if (inside(e, bag, 6)) return resolve(o, o.scanned, o.scanned ? '' : T('Не пробили — недостача!', 'Не пробили — нестача!', 'Not scanned — shortage!'));
        const r = stage.getBoundingClientRect(); o.x = clamp(((e.clientX - r.left) / r.width) * 100, -4, 96);
        o.el.style.top = ''; o.el.style.left = `${o.x}%`;
      },
    });
  }
  api.onTick((dt) => {
    t += dt;
    if (spawned < n && t > 1.45) { t = 0; spawn(); }
    for (const o of items) {
      if (o.done || o.drag) continue;
      o.x += dt * 8.5; o.el.style.left = `${o.x}%`;
      if (o.x > 104) resolve(o, false, T('Товар уехал с ленты', 'Товар поїхав зі стрічки', 'Item fell off the belt'));
    }
  });
}

// ---------------------------------------------------------------- CHUTE: drag parcels into chutes; fragile ones slowly
const CH = [{ c: '#4da3ff', n: 'A' }, { c: '#ff8a3d', n: 'B' }, { c: '#2ef2a0', n: 'C' }, { c: '#b07cff', n: 'D' }];
function chute(api, { n = 12, time = 45, z = 3 }) {
  let k = 0, good = 0, cur = null, ema = 0;
  api.setTime(time, () => api.end({ score: good / n }));
  api.body.innerHTML = `${hint(T('Тащите посылку в лоток с её буквой. Наклейка «Переадресация» главнее. 🥚 Хрупкое — ведите медленно', 'Тягніть посилку в лоток з її літерою. Наліпка «Переадресація» головніша. 🥚 Крихке — ведіть повільно', 'Drag each parcel into its letter’s chute. A “Redirect” sticker wins. 🥚 Fragile — move slowly'))}
    <div class="sg-hud">${chip('', '📦 <b class="cnt"></b>')}${chip('', '✓ <b class="sc">0</b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-hub"><div class="sg-spawn"></div><div class="sg-chutes" style="grid-template-columns:repeat(${z},1fr)">${CH.slice(0, z).map((c, i) => `<div class="sg-chute" data-z="${i}" style="--zc:${c.c}"><b>${c.n}</b></div>`).join('')}</div></div>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), chutes = [...api.body.querySelectorAll('.sg-chute')];
  const say = hudSay(api, $('.say'));
  function next() {
    if (k >= n) return api.end({ score: good / n });
    const zi = rint(0, z - 1), redir = chance(0.22), fragile = chance(0.28);
    const shown = redir ? (zi + rint(1, z - 1)) % z : zi;
    cur = { zi, fragile, broken: false };
    const el = h('div', `sg-parcel${fragile ? ' fragile' : ''}`, `<span class="lab" style="--lc:${CH[shown].c}">${CH[shown].n}</span>${redir ? `<span class="redir">↪ ${CH[zi].n}</span>` : ''}${fragile ? `<span class="frg">🥚 ${T('ХРУПКОЕ', 'КРИХКЕ', 'FRAGILE')}</span>` : ''}`);
    stage.appendChild(el); cur.el = el;
    $('.cnt').textContent = `${k + 1}/${n}`;
    const me = cur;
    dragify(el, {
      can: () => !api.ended && cur === me && !me.broken,
      start: () => { ema = 0; el.classList.add('held'); },
      move: (e, sp) => {
        putAt(el, stage, e);
        ema = ema * 0.7 + sp * 0.3;
        if (me.fragile) { el.style.setProperty('--sp', clamp(ema / 1.25, 0, 1).toFixed(2)); if (ema > 1.25) { me.broken = true; el.classList.add('broken'); api.sfx('err'); api.shake(el); say(T('Разбили! Медленнее с хрупким', 'Розбили! Повільніше з крихким', 'Broken! Slower with fragile'), 'bad'); k++; setTimeout(() => { el.remove(); next(); }, 500); } }
        chutes.forEach((c) => c.classList.toggle('over', inside(e, c, 0)));
      },
      end: (e) => {
        if (me.broken) return;
        el.classList.remove('held'); chutes.forEach((c) => c.classList.remove('over'));
        const hit = chutes.find((c) => inside(e, c, 4));
        if (!hit) { el.style.left = ''; el.style.top = ''; return; }
        const ok = +hit.dataset.z === me.zi;
        if (ok) { good++; api.sfx('hit'); } else { api.sfx('err'); api.flash(false); say(T('Не тот лоток', 'Не той лоток', 'Wrong chute'), 'bad'); }
        hit.classList.add(ok ? 'ok' : 'bad'); setTimeout(() => hit.classList.remove('ok', 'bad'), 300);
        $('.sc').textContent = good; k++; el.classList.add('drop'); setTimeout(() => { el.remove(); next(); }, 200);
      },
    });
  }
  next();
}

// ---------------------------------------------------------------- PIZZA: drag toppings, hold the oven until golden
const TOPS = [{ ic: '🍅', k: 't' }, { ic: '🍄', k: 'm' }, { ic: '🫑', k: 'p' }, { ic: '🥓', k: 'b' }, { ic: '🫒', k: 'o' }, { ic: '🧅', k: 'n' }];
function pizza(api, { n = 2, time = 70 }) {
  let k = 0, sum = 0, ord, cnt, wrong, phase = 'wait', bake = 0, held = false;
  api.setTime(time, () => api.end({ score: sum / n }));
  api.body.innerHTML = `${hint(T('Перетащите начинку на пиццу по заказу, затем зажмите «Печь» и отпустите, когда корочка золотая', 'Перетягніть начинку на піцу за замовленням, потім затисніть «Пекти» й відпустіть, коли скоринка золота', 'Drag toppings as ordered, then hold “Bake” and let go when the crust is golden'))}
    <div class="sg-ticket pz"></div>
    <div class="sg-hud">${chip('', '🍕 <b class="cnt"></b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-kitchen"><div class="sg-pizza"><div class="sauce"></div></div><div class="sg-oven"><div class="glow"></div></div><div class="sg-meter h bake"><div class="zone"></div><div class="fill"></div></div></div>
    <div class="sg-bins">${TOPS.map((x) => `<div class="sg-bin" data-k="${x.k}">${x.ic}</div>`).join('')}</div>
    <button class="sg-hold">🔥 ${T('В ПЕЧЬ', 'У ПІЧ', 'INTO THE OVEN')}</button>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), pz = $('.sg-pizza'), btn = $('.sg-hold'), fill = $('.bake .fill');
  const say = hudSay(api, $('.say'));
  const zone = [0.6, 0.78];
  $('.bake .zone').style.left = `${zone[0] * 100}%`; $('.bake .zone').style.width = `${(zone[1] - zone[0]) * 100}%`;
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    ord = shuffleR(TOPS).slice(0, 3).map((x) => ({ ...x, need: rint(2, 4) }));
    cnt = {}; wrong = 0; bake = 0; phase = 'top';
    pz.querySelectorAll('.sg-tp').forEach((x) => x.remove()); pz.style.setProperty('--bk', 0); pz.classList.remove('in');
    $('.pz').innerHTML = `<b>🧾 ${T('Заказ', 'Замовлення', 'Order')} #${rint(100, 999)}</b>${ord.map((o) => `<span data-o="${o.k}">${o.ic}×${o.need}</span>`).join('')}`;
    $('.cnt').textContent = `${k + 1}/${n}`; btn.innerHTML = `🔥 ${T('В ПЕЧЬ', 'У ПІЧ', 'INTO THE OVEN')}`; btn.disabled = false;
  }
  const topScore = () => { let s = 0; for (const o of ord) s += Math.min(cnt[o.k] || 0, o.need) / o.need; s /= ord.length; const over = ord.reduce((a, o) => a + Math.max(0, (cnt[o.k] || 0) - o.need), 0); return clamp(s - (wrong + over) * 0.12, 0, 1); };
  api.body.querySelectorAll('.sg-bin').forEach((b) => {
    let pc = null;
    dragify(b, {
      can: () => phase === 'top' && !api.ended,
      start: (e) => { pc = h('div', 'sg-piece', TOPS.find((x) => x.k === b.dataset.k).ic); stage.appendChild(pc); putAt(pc, stage, e); },
      move: (e) => pc && putAt(pc, stage, e),
      end: (e) => {
        if (!pc) return;
        const r = pz.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const d = Math.hypot(e.clientX - cx, e.clientY - cy);
        pc.remove(); pc = null;
        if (d > r.width * 0.44) return;
        const kk = b.dataset.k; const p2 = h('div', 'sg-tp', TOPS.find((x) => x.k === kk).ic);
        p2.style.left = `${((e.clientX - r.left) / r.width) * 100}%`; p2.style.top = `${((e.clientY - r.top) / r.height) * 100}%`; p2.style.transform = `translate(-50%,-50%) rotate(${rint(-40, 40)}deg)`;
        pz.appendChild(p2);
        cnt[kk] = (cnt[kk] || 0) + 1;
        const o = ord.find((x) => x.k === kk);
        if (!o) { wrong++; api.sfx('err'); say(T('Этого нет в заказе', 'Цього немає в замовленні', 'Not in the order'), 'bad'); }
        else { api.sfx('tap'); const sp = $(`.pz [data-o="${kk}"]`); sp.classList.toggle('ok', cnt[kk] === o.need); sp.classList.toggle('over', cnt[kk] > o.need); }
      },
    });
  });
  holdify(btn, (on) => {
    if (api.ended) return;
    if (phase === 'top') { if (!on) return; phase = 'bake'; pz.classList.add('in'); btn.innerHTML = `✋ ${T('ЗАЖАТЬ — ПЕЧЬ', 'ЗАТИСНУТИ — ПЕКТИ', 'HOLD TO BAKE')}`; btn.classList.remove('on'); held = false; return; }
    if (phase !== 'bake') return;
    held = on;
    if (on || bake < 0.08) return;
    finish();
  });
  function finish() {
    const bq = bake >= 1 ? 0 : clamp(1 - Math.abs(bake - (zone[0] + zone[1]) / 2) / 0.22, 0, 1);
    const q = topScore() * 0.6 + bq * 0.4;
    sum += q; k++; phase = 'wait'; btn.disabled = true;
    say(bake >= 1 ? T('Сгорела 🔥', 'Згоріла 🔥', 'Burnt 🔥') : bake < zone[0] ? T('Сыровата', 'Сирувата', 'Underbaked') : stars(q), q >= 0.6 ? 'ok' : 'bad');
    api.sfx(q >= 0.6 ? 'ok' : 'err'); api.flash(q >= 0.6);
    setTimeout(next, 900);
  }
  api.onTick((dt) => {
    if (phase === 'bake' && held) { bake = Math.min(1, bake + dt * 0.3); if (bake >= 1) { held = false; btn.classList.remove('on'); finish(); } }
    fill.style.width = `${bake * 100}%`; fill.classList.toggle('in', bake >= zone[0] && bake <= zone[1]);
    pz.style.setProperty('--bk', bake.toFixed(3)); $('.sg-oven').classList.toggle('on', held && phase === 'bake');
  });
  next();
}

// ---------------------------------------------------------------- WASH / MOP: scrub the dirt off, then hold to rinse
const CAR_SVG = '<svg viewBox="0 0 300 130" class="car"><path d="M18 92 Q14 70 40 64 L84 58 Q110 30 150 26 L196 26 Q226 28 248 56 L272 62 Q292 68 290 92 Z" fill="var(--carc)"/><path d="M100 58 Q120 36 150 34 L176 34 L176 58 Z M184 34 L198 34 Q220 36 236 58 L184 58 Z" fill="#9fd3ff" opacity=".85"/><rect x="18" y="86" width="272" height="10" rx="5" fill="#0006"/><circle cx="78" cy="96" r="20" fill="#14161c"/><circle cx="78" cy="96" r="9" fill="#9aa3b2"/><circle cx="232" cy="96" r="20" fill="#14161c"/><circle cx="232" cy="96" r="9" fill="#9aa3b2"/><rect x="262" y="70" width="18" height="8" rx="3" fill="#ffe27a"/></svg>';
function wash(api, { time = 32, mode = 'car' }) {
  const floor = mode === 'floor';
  let phase = 'scrub', rinse = 0, held = false, lx = 0, ly = 0, foamN = 0;
  const spots = [], trash = [];
  api.setTime(time, () => { const c = progress(); api.end({ score: c * 0.75, text: T(`Отмыто ${Math.round(c * 100)}%`, `Відмито ${Math.round(c * 100)}%`, `${Math.round(c * 100)}% clean`) }); });
  api.body.innerHTML = `${hint(floor ? T('Трите пятна пальцем, мусор перетащите в ведро. Потом зажмите «Протереть насухо»', 'Тріть плями пальцем, сміття перетягніть у відро. Потім затисніть «Протерти насухо»', 'Scrub stains with your finger, drag trash into the bin. Then hold “Dry”') : T('Трите грязь пальцем, пока не исчезнет. Потом зажмите «Смыть пену»', 'Тріть бруд пальцем, поки не зникне. Потім затисніть «Змити піну»', 'Scrub the dirt until it’s gone. Then hold “Rinse”'))}
    <div class="sg-hud">${chip('', `🧽 <b class="sg-cl">0%</b>`)}${chip('say', '')}</div>
    <div class="mstage sg-stage ${floor ? 'sg-floorbay' : 'sg-washbay'}">${floor ? '<div class="sg-tiles"></div><div class="sg-bucket">🗑️</div>' : `<div class="sg-carwrap" style="--carc:${pickR(['#c0392b', '#2f6fd6', '#e5e5e5', '#1d1f24', '#d4a017'])}">${CAR_SVG}</div>`}<div class="sg-water"></div></div>
    <button class="sg-hold" disabled>💦 ${floor ? T('ЗАЖАТЬ — ПРОТЕРЕТЬ', 'ЗАТИСНУТИ — ПРОТЕРТИ', 'HOLD TO DRY') : T('ЗАЖАТЬ — СМЫТЬ ПЕНУ', 'ЗАТИСНУТИ — ЗМИТИ ПІНУ', 'HOLD TO RINSE')}</button>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), btn = $('.sg-hold'), water = $('.sg-water');
  const say = hudSay(api, $('.say'));
  const N = floor ? 6 : 9;
  for (let i = 0; i < N; i++) {
    const s = { x: floor ? rnd(12, 88) : rnd(14, 86), y: floor ? rnd(14, 80) : rnd(34, 70), r: rint(26, 40), hp: 1 };
    s.el = h('div', `sg-dirt${floor ? ' stain' : ''}`); s.el.style.cssText = `left:${s.x}%;top:${s.y}%;width:${s.r * 2}px;height:${s.r * 2}px`;
    stage.appendChild(s.el); spots.push(s);
  }
  if (floor) for (let i = 0; i < 4; i++) {
    const o = { done: false, el: h('div', 'sg-trash', pickR(['🥤', '🧻', '🍌', '🥡', '📰', '🧃'])) };
    o.el.style.left = `${rnd(10, 70)}%`; o.el.style.top = `${rnd(12, 78)}%`; stage.appendChild(o.el); trash.push(o);
    dragify(o.el, {
      can: () => !o.done && !api.ended,
      start: () => o.el.classList.add('held'),
      move: (e) => putAt(o.el, stage, e),
      end: (e) => { o.el.classList.remove('held'); if (inside(e, $('.sg-bucket'), 10)) { o.done = true; o.el.remove(); api.sfx('hit'); check(); } },
    });
  }
  function progress() { const c = spots.reduce((a, s) => a + (1 - s.hp), 0) / spots.length; const t = trash.length ? trash.filter((o) => o.done).length / trash.length : 1; return floor ? c * 0.7 + t * 0.3 : c; }
  function check() {
    $('.sg-cl').textContent = `${Math.round(progress() * 100)}%`;
    if (phase === 'scrub' && spots.every((s) => s.hp <= 0.04) && trash.every((o) => o.done)) { phase = 'rinse'; btn.disabled = false; api.sfx('ok'); say(T('Чисто! Теперь смыть', 'Чисто! Тепер змити', 'Clean! Now rinse'), 'ok'); btn.classList.add('pulse'); }
  }
  stage.style.touchAction = 'none';
  stage.addEventListener('pointerdown', (e) => { if (phase !== 'scrub' || api.ended) return; lx = e.clientX; ly = e.clientY; stage.classList.add('rub'); try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointermove', (e) => {
    if (!stage.classList.contains('rub') || phase !== 'scrub') return;
    const d = Math.hypot(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY;
    const r = stage.getBoundingClientRect();
    for (const s of spots) {
      if (s.hp <= 0) continue;
      const sx = r.left + (s.x / 100) * r.width, sy = r.top + (s.y / 100) * r.height;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) < s.r + 16) { s.hp = Math.max(0, s.hp - d * 0.0065); s.el.style.opacity = s.hp.toFixed(2); s.el.style.transform = `translate(-50%,-50%) scale(${0.6 + s.hp * 0.4})`; }
    }
    foamN += d;
    if (foamN > 26) { foamN = 0; const f = h('i', `sg-foam${floor ? ' w' : ''}`); f.style.left = `${e.clientX - r.left}px`; f.style.top = `${e.clientY - r.top}px`; stage.appendChild(f); f.addEventListener('animationend', () => f.remove()); if (Math.random() < 0.25) api.sfx('tick'); }
    check();
  });
  const stopRub = () => stage.classList.remove('rub');
  stage.addEventListener('pointerup', stopRub); stage.addEventListener('pointercancel', stopRub);
  holdify(btn, (on) => { held = on && phase === 'rinse'; });
  api.onTick((dt) => {
    if (phase === 'rinse' && held) { rinse = Math.min(1, rinse + dt * 0.75); water.style.width = `${rinse * 100}%`; stage.querySelectorAll('.sg-foam').forEach((f) => f.remove()); if (rinse >= 1) { phase = 'done'; api.end({ score: 0.55 + 0.45 * clamp((api.time ?? 0) / time, 0, 1) }); } }
  });
}

// ---------------------------------------------------------------- TRAY: hold ◀ ▶ to keep the tray level while you walk
function tray(api, { n = 2, time = 50 }) {
  let k = 0, sum = 0, a = 0, w = 0, p = 0, gust = 0.8, over = 0, L2 = false, R2 = false, glasses = [], phase = 'walk';
  api.setTime(time, () => api.end({ score: (sum + (glasses.length / 3) * p * 0.5) / n }));
  api.body.innerHTML = `${hint(T('Зажимайте ◀ и ▶, чтобы поднос был ровным. Пока ровно — идёте к столику. Дошли — «Подать»', 'Затискайте ◀ і ▶, щоб тацю тримати рівно. Поки рівно — йдете до столика. Дійшли — «Подати»', 'Hold ◀ and ▶ to keep the tray level. While level you walk. At the table — “Serve”'))}
    <div class="sg-hud">${chip('', '🍽 <b class="cnt"></b>')}${chip('', '🥂 <b class="gl">3</b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-hall"><div class="sg-path"><i class="walker">🧑‍🍳</i><b>🍽️</b><div class="pf"></div></div><div class="sg-level"><i></i></div><div class="sg-trayw"><div class="sg-tray"><div class="gls"></div></div><div class="arm"></div></div></div>
    <div class="sg-ctrl3"><button class="sg-hold sm" data-d="l">◀</button><button class="sg-btn serve" disabled>🍽 ${T('Подать', 'Подати', 'Serve')}</button><button class="sg-hold sm" data-d="r">▶</button></div>`;
  const $ = (s) => api.body.querySelector(s);
  const tr = $('.sg-tray'), gl = $('.gls'), serve = $('.serve'), lvl = $('.sg-level i');
  const say = hudSay(api, $('.say'));
  const draw = () => { gl.innerHTML = glasses.map((g) => `<span style="left:${g.x}%">${g.ic}</span>`).join(''); $('.gl').textContent = glasses.length; };
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    glasses = [{ ic: '🍷', x: 18 }, { ic: '🥂', x: 50 }, { ic: '🍸', x: 82 }]; a = rnd(-4, 4); w = 0; p = 0; over = 0; phase = 'walk';
    draw(); serve.disabled = true; serve.classList.remove('pulse'); $('.cnt').textContent = `${k + 1}/${n}`;
  }
  holdify($('[data-d="l"]'), (on) => { L2 = on; });
  holdify($('[data-d="r"]'), (on) => { R2 = on; });
  serve.addEventListener('click', () => {
    if (phase !== 'at' || api.ended) return;
    const q = glasses.length / 3; sum += q; k++; phase = 'wait'; api.sfx(q >= 0.6 ? 'cash' : 'err'); say(q === 1 ? T('Идеально!', 'Ідеально!', 'Perfect!') : stars(q), q >= 0.6 ? 'ok' : 'bad');
    serve.disabled = true; setTimeout(next, 700);
  });
  api.onTick((dt) => {
    if (phase === 'wait') return;
    gust -= dt;
    if (gust <= 0) { gust = rnd(0.5, 1.3); w += rnd(-22, 22) * (1 + k * 0.25); }
    w += a * 1.15 * dt; // the higher side keeps sliding down
    if (L2) w -= 75 * dt;
    if (R2) w += 75 * dt;
    w *= 1 - Math.min(0.9, 1.7 * dt);
    a = clamp(a + w * dt, -34, 34);
    if (phase === 'walk') { p = Math.min(1, p + dt * (Math.abs(a) < 10 ? 0.12 : 0.035)); if (p >= 1) { phase = 'at'; serve.disabled = false; serve.classList.add('pulse'); say(T('Столик! Подавайте', 'Столик! Подавайте', 'Table! Serve'), 'ok'); } }
    if (Math.abs(a) > 20) {
      over += dt;
      if (over > 0.35 && glasses.length) {
        const g = a > 0 ? glasses.pop() : glasses.shift();
        const f = h('i', 'sg-fall', g.ic); f.style.left = `${g.x}%`; f.style.setProperty('--dir', a > 0 ? 1 : -1); tr.appendChild(f); setTimeout(() => f.remove(), 700);
        api.sfx('err'); api.shake(tr); say(T('Уронили бокал!', 'Впустили келих!', 'Dropped a glass!'), 'bad');
        a *= 0.35; w = 0; over = 0; draw();
        if (!glasses.length) { k++; phase = 'wait'; setTimeout(next, 800); }
      }
    } else over = Math.max(0, over - dt);
    tr.style.transform = `rotate(${a.toFixed(1)}deg)`;
    lvl.style.left = `${50 + (a / 34) * 46}%`; lvl.parentElement.classList.toggle('bad', Math.abs(a) > 14);
    $('.walker').style.left = `${4 + p * 82}%`; $('.pf').style.width = `${p * 100}%`;
  });
  next();
}

// ---------------------------------------------------------------- PHOTO: drag to centre, set exposure, shoot when sharp
const SUBJ = ['👟', '👜', '⌚', '📱', '🎧', '🧸', '🕶️', '💍', '🎮', '📷'];
function studio(api, { n = 3, time = 60 }) {
  let k = 0, sum = 0, t = 0, om = 2.6, ex = 0.5, tgt = 0.5, blur = 0, busy = false;
  api.setTime(time, () => api.end({ score: sum / n }));
  api.body.innerHTML = `${hint(T('Перетащите товар в центр рамки, ползунком выставьте экспозицию на «0», жмите на затвор, когда фото резкое', 'Перетягніть товар у центр рамки, повзунком виставте експозицію на «0», тисніть затвор, коли фото різке', 'Drag the product to the centre, set exposure to “0” with the slider, press the shutter when it’s sharp'))}
    <div class="sg-hud">${chip('', '📸 <b class="cnt"></b>')}${chip('film', '')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-studio"><div class="sg-frame"><i></i><i></i></div><div class="sg-subj"></div><div class="sg-focus"></div><div class="sg-flash"></div></div>
    <div class="sg-expo"><span>☀️</span><div class="sg-slider"><div class="ticks"><i>−2</i><i>−1</i><i>0</i><i>+1</i><i>+2</i></div><div class="knob"></div></div><b class="ev">0.0</b></div>
    <button class="sg-shutter"><i></i></button>`;
  const $ = (s) => api.body.querySelector(s);
  const stage = $('.mstage'), subj = $('.sg-subj'), slider = $('.sg-slider'), knob = $('.knob');
  const say = hudSay(api, $('.say'));
  const setEx = (v) => { ex = clamp(v, 0, 1); knob.style.left = `${ex * 100}%`; };
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    subj.textContent = pickR(SUBJ); subj.style.left = `${pickR([rnd(14, 32), rnd(68, 86)])}%`; subj.style.top = `${pickR([rnd(18, 34), rnd(66, 82)])}%`;
    tgt = rnd(0.28, 0.72); om = rnd(2.2, 3.4); t = rnd(0, 6); setEx(rnd(0, 1) < 0.5 ? rnd(0, 0.2) : rnd(0.8, 1)); busy = false;
    stage.style.setProperty('--amb', (1.25 - tgt).toFixed(2));
    $('.cnt').textContent = `${k + 1}/${n}`;
  }
  dragify(subj, { can: () => !busy && !api.ended, start: () => subj.classList.add('held'), move: (e) => putAt(subj, stage, e), end: () => subj.classList.remove('held') });
  dragify(slider, { can: () => !api.ended, start: (e) => { const r = slider.getBoundingClientRect(); setEx((e.clientX - r.left) / r.width); }, move: (e) => { const r = slider.getBoundingClientRect(); setEx((e.clientX - r.left) / r.width); } });
  $('.sg-shutter').addEventListener('click', () => {
    if (busy || api.ended) return;
    busy = true;
    const sr = stage.getBoundingClientRect(), r = subj.getBoundingClientRect();
    const dist = Math.hypot(r.left + r.width / 2 - (sr.left + sr.width / 2), r.top + r.height / 2 - (sr.top + sr.height / 2));
    const qc = clamp(1 - dist / (Math.min(sr.width, sr.height) * 0.3), 0, 1), qe = clamp(1 - Math.abs(ex - tgt) / 0.2, 0, 1), qf = clamp(1 - blur / 3.2, 0, 1);
    const q = (qc + qe + qf) / 3; sum += q; k++;
    $('.sg-flash').classList.remove('go'); void stage.offsetWidth; $('.sg-flash').classList.add('go'); api.sfx('tap');
    $('.film').insertAdjacentHTML('beforeend', `<i class="${q >= 0.65 ? 'g' : q >= 0.35 ? 'o' : 'r'}">${subj.textContent}</i>`);
    say(qf < 0.5 ? T('Смазано', 'Змазано', 'Blurry') : qe < 0.5 ? T(ex > tgt ? 'Пересвет' : 'Темно', ex > tgt ? 'Пересвіт' : 'Темно', ex > tgt ? 'Overexposed' : 'Too dark') : qc < 0.5 ? T('Не по центру', 'Не по центру', 'Off-centre') : stars(q), q >= 0.65 ? 'ok' : 'bad');
    setTimeout(next, 650);
  });
  api.onTick((dt) => {
    t += dt; blur = 4.5 * (0.5 + 0.5 * Math.sin(t * om));
    subj.style.filter = `blur(${blur.toFixed(2)}px) brightness(${(0.45 + (ex - tgt) * 1.6 + 0.55).toFixed(2)})`;
    $('.sg-focus').style.setProperty('--f', (1 - blur / 4.5).toFixed(2));
    const ev = ((ex - tgt) / 0.25) * 1; $('.ev').textContent = `${ev >= 0 ? '+' : ''}${ev.toFixed(1)}`; $('.ev').className = `ev ${Math.abs(ev) < 0.6 ? 'g' : ''}`;
  });
  next();
}

// ---------------------------------------------------------------- FORKS: hold ▲▼ to match the shelf height, hold ▶ to drive in
function forks(api, { n = 3, time = 55 }) {
  const LV = [0.12, 0.42, 0.72];
  let k = 0, sum = 0, h0 = 0, vh = 0, x = 0, tgt = 0, up = false, dn = false, fw = false, bk = false, crashes = 0, phase = 'go';
  api.setTime(time, () => api.end({ score: sum / n }));
  api.body.innerHTML = `${hint(T('Зажимайте ▲▼, чтобы вилы были на уровне подсвеченной полки, и ▶, чтобы заехать. Криво — удар о стеллаж', 'Затискайте ▲▼, щоб вила були на рівні підсвіченої полиці, і ▶, щоб заїхати. Криво — удар об стелаж', 'Hold ▲▼ to match the lit shelf, ▶ to drive in. Off level — you hit the rack'))}
    <div class="sg-hud">${chip('', '🏗 <b class="cnt"></b>')}${chip('', '📏 <b class="dv">0</b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-yard"><div class="sg-yf"><div class="sg-rack2">${LV.map((l, i) => `<div class="lvl" data-l="${i}" style="bottom:${l * 100}%"></div>`).join('')}</div><div class="sg-laser2"></div><div class="sg-fork"><div class="mast"></div><div class="car">🚜</div><div class="carr"><div class="pal">📦</div></div></div></div></div>
    <div class="sg-ctrl4"><button class="sg-hold sm" data-c="up">▲</button><button class="sg-hold sm" data-c="dn">▼</button><button class="sg-hold sm" data-c="bk">◀</button><button class="sg-hold sm" data-c="fw">▶</button></div>`;
  const $ = (s) => api.body.querySelector(s);
  const fork = $('.sg-fork'), carr = $('.carr'), laser = $('.sg-laser2');
  const say = hudSay(api, $('.say'));
  holdify($('[data-c="up"]'), (on) => { up = on; });
  holdify($('[data-c="dn"]'), (on) => { dn = on; });
  holdify($('[data-c="fw"]'), (on) => { fw = on; });
  holdify($('[data-c="bk"]'), (on) => { bk = on; });
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    tgt = rint(0, 2); h0 = 0; vh = 0; x = 0; crashes = 0; phase = 'go';
    api.body.querySelectorAll('.lvl').forEach((l) => l.classList.toggle('tg', +l.dataset.l === tgt));
    carr.classList.remove('gone'); $('.cnt').textContent = `${k + 1}/${n}`;
  }
  api.onTick((dt) => {
    if (phase !== 'go') return;
    vh += ((up ? 0.9 : 0) - (dn ? 0.9 : 0)) * dt; vh *= 1 - Math.min(0.9, 5 * dt); h0 = clamp(h0 + vh * dt, 0, 0.86);
    if (h0 === 0 || h0 === 0.86) vh = 0;
    x = clamp(x + ((fw ? 0.3 : 0) - (bk ? 0.3 : 0)) * dt, 0, 1);
    const off = h0 - LV[tgt];
    if (x > 0.55 && Math.abs(off) > 0.035) { crashes++; x = 0.38; api.sfx('err'); api.shake(fork); api.flash(false); say(T('Удар о стеллаж!', 'Удар об стелаж!', 'Hit the rack!'), 'bad'); }
    if (x >= 0.9) {
      const q = clamp(1 - (Math.abs(off) / 0.035) * 0.4 - crashes * 0.3, 0, 1); sum += q; k++; phase = 'wait';
      api.sfx('hit'); api.flash(q >= 0.6); say(stars(q), q >= 0.6 ? 'ok' : 'bad'); carr.classList.add('gone');
      setTimeout(next, 700);
    }
    fork.style.left = `${4 + x * 30}%`; carr.style.bottom = `${h0 * 100}%`; laser.style.bottom = `${h0 * 100}%`;
    laser.classList.toggle('ok', Math.abs(off) <= 0.035);
    $('.dv').textContent = `${off >= 0 ? '+' : ''}${Math.round(off * 100)}`;
  });
  next();
}

// ---------------------------------------------------------------- DOCK: throttle and reverse by hold, rope at a crawl
function dock(api, { n = 2, time = 55 }) {
  let k = 0, sum = 0, x = 0.06, v = 0, gas = false, rev = false, cur = 0, phase = 'go';
  api.setTime(time, () => api.end({ score: sum / n }));
  api.body.innerHTML = `${hint(T('Зажмите «Газ», потом гасите скорость «Реверсом». У причала на малом ходу — «Швартов»', 'Затисніть «Газ», потім гасіть швидкість «Реверсом». Біля причалу на малому ходу — «Швартов»', 'Hold “Throttle”, slow down with “Reverse”. At the pier, crawling — “Moor”'))}
    <div class="sg-hud">${chip('', '🚤 <b class="cnt"></b>')}${chip('', '🌊 <b class="cr"></b>')}${chip('say', '')}</div>
    <div class="mstage sg-stage sg-river"><div class="sg-dzone"></div><div class="sg-pier"></div><div class="sg-boat"><div class="wake"></div><span>🚤</span></div><div class="sg-gauge"><div class="nd"></div><b class="kn">0</b><small>${T('узлов', 'вузлів', 'knots')}</small></div></div>
    <div class="sg-ctrl3"><button class="sg-hold sm" data-c="rev">◀ ${T('Реверс', 'Реверс', 'Reverse')}</button><button class="sg-btn rope" disabled>🪢 ${T('Швартов', 'Швартов', 'Moor')}</button><button class="sg-hold sm" data-c="gas">${T('Газ', 'Газ', 'Throttle')} ▶</button></div>`;
  const $ = (s) => api.body.querySelector(s);
  const boat = $('.sg-boat'), rope = $('.rope');
  const say = hudSay(api, $('.say'));
  const ZONE = [0.74, 0.84];
  holdify($('[data-c="gas"]'), (on) => { gas = on; });
  holdify($('[data-c="rev"]'), (on) => { rev = on; });
  function next() {
    if (k >= n) return api.end({ score: sum / n });
    x = 0.06; v = 0; cur = rnd(-0.03, 0.03); phase = 'go';
    $('.cnt').textContent = `${k + 1}/${n}`; $('.cr').textContent = cur > 0.01 ? T('попутное', 'попутна', 'with you') : cur < -0.01 ? T('встречное', 'зустрічна', 'against') : T('штиль', 'штиль', 'calm');
  }
  rope.addEventListener('click', () => {
    if (phase !== 'go' || api.ended) return;
    if (x < ZONE[0] || x > ZONE[1]) return say(T('Далеко от причала', 'Далеко від причалу', 'Too far from the pier'), 'warn');
    if (Math.abs(v) > 0.045) { api.sfx('err'); return say(T('Слишком быстро для швартовки', 'Занадто швидко для швартування', 'Too fast to moor'), 'bad'); }
    const q = clamp(1 - Math.abs(v) / 0.06, 0.4, 1); sum += q; k++; phase = 'wait'; api.sfx('ok'); api.flash(true); say(stars(q), 'ok');
    setTimeout(next, 800);
  });
  api.onTick((dt) => {
    if (phase !== 'go') return;
    v += ((gas ? 0.16 : 0) - (rev ? 0.24 : 0) + cur) * dt; v *= 1 - 0.12 * dt; v = clamp(v, -0.12, 0.32); x += v * dt;
    if (x < 0.02) { x = 0.02; v = 0; }
    if (x > 0.86) {
      const hit = Math.abs(v); sum += hit < 0.08 ? 0.35 : 0.1; k++; phase = 'wait'; x = 0.86;
      api.sfx('err'); api.shake(boat); api.flash(false); say(T('Удар о причал!', 'Удар об причал!', 'Hit the pier!'), 'bad'); setTimeout(next, 900);
    }
    boat.style.left = `${x * 100}%`; boat.classList.toggle('fast', v > 0.12);
    $('.wake').style.width = `${clamp(v / 0.32, 0, 1) * 60}px`;
    const kn = Math.round(v * 60); $('.kn').textContent = kn; $('.sg-gauge .nd').style.transform = `rotate(${-90 + clamp(v / 0.32, -0.4, 1) * 180}deg)`;
    const ready = x >= ZONE[0] && x <= ZONE[1] && Math.abs(v) <= 0.045; rope.disabled = !(x >= ZONE[0] - 0.05 && x <= ZONE[1]); rope.classList.toggle('pulse', ready);
  });
  next();
}

export const SHIFT_GAMES = { lift, brew, scan, chute, pizza, wash, mop: (api, o) => wash(api, { ...o, mode: 'floor' }), tray, studio, forks, dock }; // 'studio', not 'photo': that name is the listing-photo game

// what each task looks like on the job card and the intro screen: icon, name and the gestures it uses
const G_ = (ic, n, how) => ({ ic, n, how });
const HOLD = ['✋', ['Зажать', 'Затиснути', 'Hold']], DRAG = ['👆', ['Перетащить', 'Перетягнути', 'Drag']], TAP = ['👉', ['Тап', 'Тап', 'Tap']], RUB = ['🧽', ['Тереть', 'Терти', 'Scrub']], TIME = ['⏱', ['Тайминг', 'Таймінг', 'Timing']], MEM = ['🧠', ['Память', 'Памʼять', 'Memory']], EYE = ['👁', ['Внимание', 'Уважність', 'Focus']], CALC = ['🧮', ['Счёт', 'Рахунок', 'Math']], SWIPE = ['↔️', ['Свайп', 'Свайп', 'Swipe']];
export const TASK_INFO = {
  lift: G_('📦', ['Погрузка', 'Навантаження', 'Loading'], [HOLD, DRAG]),
  brew: G_('☕', ['Напитки', 'Напої', 'Drinks'], [DRAG, HOLD]),
  scan: G_('🛒', ['Касса', 'Каса', 'Checkout'], [DRAG, TAP]),
  chute: G_('📮', ['Сортировка', 'Сортування', 'Sorting'], [DRAG]),
  pizza: G_('🍕', ['Пицца', 'Піца', 'Pizza'], [DRAG, HOLD]),
  wash: G_('🚿', ['Мойка', 'Мийка', 'Wash'], [RUB, HOLD]),
  mop: G_('🧽', ['Уборка', 'Прибирання', 'Cleaning'], [RUB, DRAG, HOLD]),
  tray: G_('🍽', ['Подача', 'Подача', 'Serving'], [HOLD, TAP]),
  studio: G_('📸', ['Съёмка', 'Зйомка', 'Shooting'], [DRAG, TIME]),
  forks: G_('🏗', ['Стеллажи', 'Стелажі', 'Racking'], [HOLD]),
  dock: G_('⚓', ['Швартовка', 'Швартування', 'Mooring'], [HOLD, TAP]),
  flyers: G_('📄', ['Листовки', 'Листівки', 'Flyers'], [EYE, TAP]),
  whack: G_('🎯', ['Реакция', 'Реакція', 'Reaction'], [TAP]),
  courier: G_('🗺', ['Маршрут', 'Маршрут', 'Route'], [TAP]),
  route: G_('🧭', ['Навигация', 'Навігація', 'Navigation'], [TAP]),
  swipe: G_('📬', ['Разбор', 'Розбір', 'Triage'], [SWIPE]),
  rhythm: G_('🥁', ['Ритм', 'Ритм', 'Rhythm'], [TIME]),
  catch: G_('🧺', ['Ловля', 'Ловля', 'Catch'], [DRAG]),
  cashier: G_('💵', ['Сдача', 'Решта', 'Change'], [CALC]),
  change: G_('🪙', ['Размен', 'Розмін', 'Coins'], [CALC]),
  recipe: G_('📋', ['Рецепт', 'Рецепт', 'Recipe'], [MEM]),
  pancake: G_('🥞', ['Блины', 'Млинці', 'Pancakes'], [TIME]),
  sort: G_('🏷', ['Зоны', 'Зони', 'Zones'], [TAP]),
  guard: G_('📹', ['Камеры', 'Камери', 'CCTV'], [EYE]),
  screws: G_('🪛', ['Разборка', 'Розбирання', 'Teardown'], [TAP]),
  code: G_('🐞', ['Баги', 'Баги', 'Bugs'], [EYE]),
  simon: G_('🔁', ['Повтор', 'Повтор', 'Repeat'], [MEM]),
  appraise: G_('💍', ['Оценка', 'Оцінка', 'Appraisal'], [EYE]),
  scale: G_('⚖️', ['Весы', 'Ваги', 'Scales'], [CALC]),
  spot: G_('🔍', ['Отличия', 'Відмінності', 'Spot it'], [EYE]),
  align: G_('📐', ['Точность', 'Точність', 'Precision'], [TIME]),
  taxi: G_('🚕', ['Дорога', 'Дорога', 'Driving'], [SWIPE]),
  timing: G_('⏱', ['Тайминг', 'Таймінг', 'Timing'], [TIME]),
  compose: G_('✍️', ['Тексты', 'Тексти', 'Copy'], [TAP]),
  memory: G_('🧠', ['Учёт', 'Облік', 'Stock count'], [MEM]),
  tapRace: G_('🔨', ['Торги', 'Торги', 'Bidding'], [TAP]),
  legit: G_('🔍', ['Легит‑чек', 'Легіт‑чек', 'Legit check'], [EYE]),
};
export const taskInfo = (g) => TASK_INFO[g] || G_('🎮', ['Задание', 'Завдання', 'Task'], [TAP]);
