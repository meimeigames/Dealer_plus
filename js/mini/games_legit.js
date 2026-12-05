// Legit-check mini-games. LSHOOT: photograph every check point — hold the button to steady your hands and let
// the camera focus, release when the reticle sits on the point (holding too long makes the hands shake).
// LCOMP: compare each photo with the reference; every category has its own kind of comparison. A blurry photo
// is blurry here too and may hide the difference completely.
import { T, L } from '../core/i18n.js';
import { clamp, rnd, esc } from '../core/util.js';
import { RNG } from '../core/rng.js';
import { MODEL } from '../data/catalog.js';
import { renderItem } from '../ui/art.js';

// the task on a card; its live numbers as a chip under it
const hint = (t, sub = '') => `<div class="mhint">${t}</div>${sub ? `<div class="sg-hud"><span class="sg-chip">${sub}</span></div>` : ''}`;

// ---------------------------------------------------------------- LSHOOT
function lshoot(api, { item, pts }) {
  const n = pts.length, quals = [];
  let i = 0, t = 0, hold = 0, holding = false, focus = 0, wait = 0, ph1 = rnd(0, 6), ph2 = rnd(0, 6), dx = 0, dy = 0;
  const pic = item ? renderItem(item, { tilt: false }).svg : '<div style="font-size:120px;text-align:center">📦</div>';
  api.body.innerHTML = hint(T('Зажмите кнопку — руки успокоятся, камера наведёт резкость. Отпустите, когда прицел на точке. Держать слишком долго — руки задрожат.', 'Затисніть кнопку — руки заспокояться, камера наведе різкість. Відпустіть, коли приціл на точці. Тримати надто довго — руки затремтять.', 'Hold the button — your hands steady and the camera focuses. Release when the reticle is on the point. Hold too long and your hands shake.'), `<span class="ls-n">1/${n}</span>`)
    + `<div class="ls-vf"><div class="ls-pic">${pic}</div><i class="ls-tg"></i><i class="ls-ret"></i><div class="ls-lbl"></div><div class="ls-focus"><i></i></div><div class="ls-saved hidden">✓</div></div>
       <div class="ls-dots">${pts.map(() => '<i></i>').join('')}</div><button class="btn block ls-btn">📸 ${T('Зажать и отпустить', 'Затиснути й відпустити', 'Hold, then release')}</button>`;
  const $ = (s) => api.body.querySelector(s);
  const picEl = $('.ls-pic'), tg = $('.ls-tg'), ret = $('.ls-ret'), lbl = $('.ls-lbl'), fb = $('.ls-focus i'), sv = $('.ls-saved'), nEl = $('.ls-n'), dots = api.body.querySelectorAll('.ls-dots i'), btn = $('.ls-btn');
  const place = () => {
    const p = pts[i];
    tg.style.left = ret.style.left = p.x + '%'; tg.style.top = ret.style.top = p.y + '%';
    picEl.style.transformOrigin = `${p.x}% ${p.y}%`;
    lbl.textContent = `${p.ic} ${L(p.n)}`; nEl.textContent = `${i + 1}/${n}`;
    ph1 = rnd(0, 6); ph2 = rnd(0, 6);
  };
  api.setTime(8 + n * 7, () => { while (quals.length < n) quals.push(0); finish(); });
  api.onTick((dt) => {
    t += dt;
    if (wait > 0) { wait -= dt; if (wait <= 0) { sv.classList.add('hidden'); place(); } return; }
    if (holding) hold += dt;
    // amplitude of the shake: calms down while you hold, then grows again
    const amp = holding ? (hold < 0.9 ? 16 - hold * 15 : hold < 2.3 ? 2.5 : 2.5 + (hold - 2.3) * 9) : 16;
    focus = holding ? Math.min(1, hold * 1.25) * (0.86 + 0.14 * Math.sin(t * 6.5 + ph2)) : Math.max(0.15, focus - dt * 2);
    dx = amp * (Math.sin(t * 1.9 + ph1) * 0.7 + Math.sin(t * 4.7 + ph2) * 0.3);
    dy = amp * (Math.cos(t * 1.6 + ph2) * 0.7 + Math.sin(t * 3.9 + ph1) * 0.3);
    const p = pts[i];
    ret.style.left = `calc(${p.x}% + ${dx.toFixed(1)}%)`; ret.style.top = `calc(${p.y}% + ${dy.toFixed(1)}%)`;
    picEl.style.filter = `blur(${((1 - focus) * 6).toFixed(1)}px)`;
    fb.style.width = Math.round(focus * 100) + '%';
    fb.style.background = focus > 0.8 ? 'var(--acc)' : focus > 0.5 ? 'var(--yel)' : 'var(--red)';
  });
  const press = (e) => { e.preventDefault(); if (api.ended || wait > 0) return; holding = true; hold = 0; btn.classList.add('on'); };
  const release = () => {
    if (!holding || api.ended) return;
    holding = false; btn.classList.remove('on');
    const dist = Math.hypot(dx, dy);
    const close = clamp(1 - (dist - 2) / 13, 0, 1);
    const q = clamp(Math.min(focus, close) * 0.6 + (focus + close) / 2 * 0.4, 0, 1);
    quals.push(+q.toFixed(2));
    dots[i]?.classList.add(q >= 0.75 ? 'ok' : q >= 0.45 ? 'mid' : 'bad');
    api.sfx(q >= 0.75 ? 'ok' : q >= 0.45 ? 'tick' : 'err'); api.flash(q >= 0.6);
    i++;
    if (i >= n) return finish();
    wait = 0.55; sv.classList.remove('hidden'); focus = 0.15;
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release); btn.addEventListener('pointerleave', release); btn.addEventListener('pointercancel', release);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  function finish() {
    if (api.ended) return;
    const sharp = quals.filter((q) => q >= 0.75).length;
    const score = quals.reduce((a, b) => a + b, 0) / n;
    api.end({ score, quals, emoji: '📸', title: sharp >= n - 1 ? T('Фото готовы', 'Фото готові', 'Photos ready') : T('Часть кадров мутные', 'Частина кадрів каламутні', 'Some shots are blurry'), text: T(`Чётких кадров: ${sharp} из ${n}. Мутные фото хуже видно при сравнении.`, `Чітких кадрів: ${sharp} з ${n}. Каламутні фото гірше видно під час порівняння.`, `Sharp shots: ${sharp} of ${n}. Blurry ones are harder to compare.`) });
  }
  place();
}

// ---------------------------------------------------------------- LCOMP: comparison renderers per kind
const brandOf = (it) => (MODEL[it.m]?.brand || 'BRAND').toUpperCase().replace(/[^A-ZА-ЯІЇЄ0-9 &]/g, '').trim().slice(0, 13) || 'BRAND';
const FONTS = { bags: '700 28px/1.1 Georgia,serif', watches: '600 25px/1.1 "Times New Roman",serif', perfume: 'italic 600 28px/1.1 Georgia,serif', cards: '900 26px/1.1 Impact,"Arial Black",sans-serif', sneakers: '900 25px/1.1 "Arial Black",Arial,sans-serif', clothing: '800 24px/1.1 Arial,sans-serif' };
const SUB = { O: '0', I: 'l', S: '5', E: 'F', C: 'G', R: 'P', B: '8', M: 'N', U: 'V', K: 'X', A: 'Λ', 0: 'O', 1: 'I', 5: 'S', 8: 'B', 6: 'G' };
function typo(s, small, r) {
  const idx = [...s].map((c, i) => i).filter((i) => /[A-ZА-Я0-9]/.test(s[i]));
  for (let tries = 0; tries < 6; tries++) {
    const a = [...s], i = idx.length > 1 ? r.pick(idx.slice(1)) : idx[0] ?? 0;
    if (small) a[i] = SUB[a[i]] || (a[i] === a[i].toUpperCase() ? a[i].toLowerCase() : a[i].toUpperCase());
    else { const k = r.int(0, 2); if (k === 0 && a[i + 1] && a[i + 1] !== a[i]) [a[i], a[i + 1]] = [a[i + 1], a[i]]; else if (k === 1) a.splice(i, 0, a[i]); else a.splice(i, 1); }
    const out = a.join('');
    if (out !== s) return out;
  }
  return s + '.';
}
const ABC = 'ABCDEFGHJKLMNPRSTUVWXYZ', DIG = '0123456789';
const code = (r, pat) => [...pat].map((c) => (c === 'L' ? r.pick([...ABC]) : c === 'D' ? r.pick([...DIG]) : c === 'X' ? r.pick([...ABC, ...DIG]) : c)).join('');
function mutate(s, r, k) {
  const a = [...s];
  const pos = [...a.keys()].filter((i) => /[A-Z0-9]/.test(a[i]));
  for (const i of r.shuffle(pos).slice(0, k)) { const c = a[i]; a[i] = /\d/.test(c) ? String((+c + r.int(1, 8)) % 10) : SUB[c] && k === 1 ? SUB[c] : r.pick([...ABC].filter((x) => x !== c)); }
  return a.join('');
}
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let rr = n >> 16, gg = (n >> 8) & 255, bb = n & 255;
  const f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k));
  rr = f(rr); gg = f(gg); bb = f(bb);
  return '#' + [rr, gg, bb].map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('');
}
const cap = (t) => `<div class="lc-cap">${t}</div>`;
const pair = (a, b, va, vb, cls = 'lc-code') => [cap(a) + `<div class="${cls}">${esc(va)}</div>`, cap(b) + `<div class="${cls}">${esc(vb)}</div>`];
const bars = (vals, lab) => `<div class="lc-bars">${vals.map((v, i) => `<div><span>${lab[i]}</span><i><b style="width:${v}%"></b></i></div>`).join('')}</div>`;

const KINDS = {
  logo(it, d, mag, r, p) {
    const txt = p.text || brandOf(it), font = FONTS[it.cat] || '800 26px/1.1 Arial,sans-serif';
    const out = d ? typo(txt, mag === 'small', r) : txt;
    const box = (s, ls) => `<div class="lc-logo" style="font:${font};letter-spacing:${ls}px">${esc(s)}</div>`;
    return [box(txt, 3), box(out, d && mag === 'small' ? 3.6 : 3)];
  },
  sku(it, d, mag, r, p) {
    const batch = p.id === 'batch';
    const c = batch ? code(r, 'DLDD') : code(r, 'LLDDDD‑DDD');
    const c2 = d ? mutate(c, r, mag === 'small' ? 1 : 2) : c;
    return batch ? pair(T('Дно флакона', 'Дно флакона', 'Bottle base'), T('Коробка', 'Коробка', 'Box'), c, c2) : pair(T('Этикетка коробки', 'Етикетка коробки', 'Box label'), T('Бирка на язычке', 'Бирка на язичку', 'Tongue tag'), c, c2);
  },
  imei(it, d, mag, r) {
    const c = code(r, 'DD DDDDDD DDDDDD D'), c2 = d ? mutate(c, r, mag === 'small' ? 1 : 3) : c;
    return pair(T('Настройки → Об устройстве', 'Налаштування → Про пристрій', 'Settings → About'), T('Лоток SIM', 'Лоток SIM', 'SIM tray'), c, c2);
  },
  vin(it, d, mag, r) {
    const c = code(r, 'XXXXXXXXXXXXXXXXX'.replace(/X/g, 'X')).replace(/[IOQ]/g, '7'), c2 = d ? mutate(c, r, 1) : c;
    return pair(T('Табличка на кузове', 'Табличка на кузові', 'Body plate'), T('Техпаспорт', 'Техпаспорт', 'Registration'), c, c2, 'lc-code sm');
  },
  serial(it, d, mag, r) {
    const pat = r.pick(['LLDDDD‑DD', 'LDDDDDDL', 'DDLLDDDD', 'LLLDDDDD']);
    const mask = pat.replace(/L/g, 'A').replace(/D/g, '0');
    let s = code(r, pat);
    if (d) s = mag === 'small' ? (() => { const a = [...s]; const di = a.map((c, i) => i).filter((i) => /\d/.test(a[i])); const i = r.pick(di); a[i] = a[i] === '0' ? 'O' : a[i] === '1' ? 'I' : a[i] === '5' ? 'S' : 'B'; return a.join(''); })() : code(r, pat.replace('LD', 'LL').replace('DL', 'DD') + 'D');
    return [cap(T('Формат производителя', 'Формат виробника', 'Maker’s format')) + `<div class="lc-code">${mask}</div><div class="tiny m c">A — ${T('буква', 'літера', 'letter')}, 0 — ${T('цифра', 'цифра', 'digit')}</div>`, cap(T('На вещи', 'На речі', 'On the item')) + `<div class="lc-code">${esc(s)}</div>`];
  },
  stitch(it, d, mag) {
    const n = 12, k = d ? n - (mag === 'small' ? 1 : 3) : n;
    const row = (c) => `<svg viewBox="0 0 240 36" class="lc-svg"><rect x="0" y="6" width="240" height="24" rx="6" fill="#6b4a2f"/><line x1="10" y1="18" x2="230" y2="18" stroke="#f1e6cf" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="${((220 / c) * 0.62).toFixed(1)} ${((220 / c) * 0.38).toFixed(1)}"/></svg>`;
    return [row(n) + `<div class="tiny m c">${n} ${T('стежков на 3 см', 'стібків на 3 см', 'stitches / 3 cm')}</div>`, row(k)];
  },
  color(it, d, mag, r) {
    const base = r.pick(['#c8102e', '#1e3f9a', '#2fa36b', '#c9a227', '#6b4428', '#1a1a1a', '#e9e2d0', '#7a4bc2']);
    const c2 = d ? shade(base, (mag === 'small' ? 0.11 : 0.26) * (r.chance(0.5) ? 1 : -1)) : base;
    const sw = (c) => `<div class="lc-sw" style="background:linear-gradient(135deg, ${shade(c, 0.12)}, ${c} 60%, ${shade(c, -0.18)})"></div>`;
    return [sw(base), sw(c2)];
  },
  weight(it, d, mag, r, p) {
    const rng = p.id === 'cap' ? [28, 60] : { phones: [165, 240], watches: [110, 190], sneakers: [720, 1050], jewelry: [3, 28], perfume: [220, 420], electronics: [900, 2200], consoles: [2100, 4400] }[it.cat] || [90, 900];
    const w = r.int(rng[0], rng[1]), w2 = d ? Math.max(1, Math.round(w * (mag === 'small' ? 0.94 : 0.78))) : w;
    const sc = (v) => `<div class="lc-scale"><b>${v}</b><small>${T('г', 'г', 'g')}</small></div>`;
    return [sc(w), sc(w2)];
  },
  uv(it, d, mag, r) {
    const glow = d ? (mag === 'small' ? `<circle cx="${r.int(60, 180)}" cy="${r.int(20, 60)}" r="5" fill="#d8ff4a" filter="url(#lg-g)"/>` : `<path d="M30 ${r.int(20, 30)} Q 80 ${r.int(50, 70)} 130 ${r.int(20, 30)} T 220 ${r.int(30, 50)}" stroke="#d8ff4a" stroke-width="3" fill="none" filter="url(#lg-g)"/><rect x="${r.int(150, 190)}" y="46" width="26" height="12" rx="2" fill="#9effff" opacity=".85" filter="url(#lg-g)"/>`) : '';
    const box = (g) => `<svg viewBox="0 0 240 80" class="lc-svg uv"><defs><filter id="lg-g"><feGaussianBlur stdDeviation="2.2"/></filter></defs><rect width="240" height="80" rx="10" fill="#1a0b35"/><rect x="24" y="14" width="192" height="52" rx="14" fill="#2b1556"/>${g}</svg>`;
    return [box('') + `<div class="tiny m c">${T('оригинал под УФ — ничего не светится', 'оригінал під УФ — нічого не світиться', 'genuine under UV — nothing glows')}</div>`, box(glow)];
  },
  light(it, d, mag) {
    const spot = (a) => `<div class="lc-light"><i style="opacity:${a}"></i></div>`;
    return [spot(0.16) + `<div class="tiny m c">${T('настоящая карта почти не пропускает свет', 'справжня карта майже не пропускає світло', 'a real card barely lets light through')}</div>`, spot(d ? (mag === 'small' ? 0.45 : 0.9) : 0.16)];
  },
  rosette(it, d, mag, r) {
    const dots = (jit, blur) => {
      let s = '';
      for (let y = 0; y < 6; y++) for (let x = 0; x < 12; x++) for (const [c, ox, oy] of [['#00aeef', 0, 0], ['#ec008c', 5, 3], ['#ffd400', 2.5, 6]]) s += `<circle cx="${(10 + x * 19 + ox + (jit ? r.float(-jit, jit) : 0)).toFixed(1)}" cy="${(8 + y * 12 + oy + (jit ? r.float(-jit, jit) : 0)).toFixed(1)}" r="${(3 + (jit ? r.float(-1, 1) : 0)).toFixed(1)}" fill="${c}" opacity=".85"/>`;
      return `<svg viewBox="0 0 240 80" class="lc-svg"><rect width="240" height="80" fill="#fff"/>${blur ? '<filter id="lg-b"><feGaussianBlur stdDeviation="2.6"/></filter><g filter="url(#lg-b)">' : '<g>'}${s}</g></svg>`;
    };
    return [dots(0, false), d ? dots(mag === 'small' ? 3.2 : 1.5, mag !== 'small') : dots(0, false)];
  },
  center(it, d, mag) {
    const card = (l) => `<div class="lc-card"><i style="left:${(l * 0.3).toFixed(1)}%;right:${((100 - l) * 0.3).toFixed(1)}%"></i></div>`;
    return [card(50), card(d ? (mag === 'small' ? 63 : 76) : 51)];
  },
  edges(it, d, mag, r) {
    const edge = (amp) => { let pth = 'M0 20'; for (let x = 6; x <= 240; x += 6) pth += ` L${x} ${(20 + (amp ? r.float(-amp, amp) : (x / 6) % 2 ? 0.6 : -0.6)).toFixed(1)}`; return `<svg viewBox="0 0 240 40" class="lc-svg"><rect width="240" height="40" fill="#0e1420"/><path d="${pth} L240 40 L0 40Z" fill="#f3f0e6"/></svg>`; };
    return [edge(0) + `<div class="tiny m c">${T('заводской рез — ровный', 'заводський різ — рівний', 'factory cut — straight')}</div>`, edge(d ? (mag === 'small' ? 1.8 : 4) : 0)];
  },
  qr(it, d, mag, r) {
    const qrSvg = () => { let s = ''; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (r.chance(0.48) || (x < 2 && y < 2) || (x > 6 && y < 2) || (x < 2 && y > 6)) s += `<rect x="${x * 8}" y="${y * 8}" width="8" height="8"/>`; return `<svg viewBox="0 0 72 72" class="lc-qr"><rect width="72" height="72" fill="#fff"/><g fill="#111">${s}</g></svg>`; };
    const dom = `verify.${brandOf(it).toLowerCase().replace(/[^a-z]/g, '') || 'brand'}.com`;
    const res = d ? (mag === 'small' ? `✓ ${typo(dom.toUpperCase(), false, r).toLowerCase()} — ${T('оригинал', 'оригінал', 'genuine')}` : `✕ ${T('Код не найден', 'Код не знайдено', 'Code not found')}`) : `✓ ${dom} — ${T('оригинал', 'оригінал', 'genuine')}`;
    return [`<div class="lc-row">${qrSvg()}<span>✓ ${dom} — ${T('оригинал', 'оригінал', 'genuine')}</span></div>`, `<div class="lc-row">${qrSvg()}<span>${esc(res)}</span></div>`];
  },
  pattern(it, d, mag) {
    const ini = brandOf(it).replace(/\s/g, '').slice(0, 2);
    const half = (off) => `<div class="lc-pat"><div style="transform:translateY(${off}px)">${Array(12).fill(`<span>◆ ${esc(ini)}</span>`).join('')}</div></div>`;
    const both = (off) => `<div class="lc-pat2">${half(0)}<i></i>${half(off)}</div>`;
    return [both(0), both(d ? (mag === 'small' ? 5 : 12) : 0)];
  },
  tick(it, d, mag) {
    const face = (anim) => `<div class="lc-watch"><i style="animation:lcsweep 6s ${anim} infinite"></i><b></b></div>`;
    return [face('linear') + `<div class="tiny m c">${T('автоподзавод: стрелка плывёт плавно', 'автопідзавод: стрілка пливе плавно', 'automatic: the hand glides')}</div>`, face(d ? (mag === 'small' ? 'steps(30)' : 'steps(6)') : 'linear')];
  },
  cyclops(it, d, mag, r) {
    const day = r.int(1, 31);
    const win = (px) => `<div class="lc-date"><span style="font-size:${px}px">${day}</span></div>`;
    return [win(30) + `<div class="tiny m c">${T('линза увеличивает дату в 2,5 раза', 'лінза збільшує дату в 2,5 раза', 'the lens magnifies the date ×2.5')}</div>`, win(d ? (mag === 'small' ? 23 : 16) : 30)];
  },
  dial(it, d, mag, r) {
    const txt = 'SUPERLATIVE CHRONOMETER';
    const line = (bad) => `<div class="lc-dial">${[...txt].map((c, i) => `<span style="${bad && (bad === 'big' ? i % 4 === 1 : i === 7) ? `display:inline-block;transform:translateY(${bad === 'big' ? r.int(1, 3) : 1}px);font-weight:${bad === 'big' ? 400 : 700}` : ''}">${c === ' ' ? '&nbsp;' : c}</span>`).join('')}</div>`;
    return [line(null), line(d ? mag : null)];
  },
  hallmark(it, d, mag, r) {
    const pr = r.pick(['585', '750', '925']);
    const st = (txt, dbl) => `<div class="lc-hall"><span${dbl ? ' class="dbl"' : ''}>${txt}</span></div>`;
    return [st(pr), d ? (mag === 'small' ? st(pr, true) : st(pr.replace('5', 'S').replace('9', 'g'), true)) : st(pr)];
  },
  acid(it, d, mag) {
    const drop = (c) => `<div class="lc-acid"><i style="background:${c}"></i></div>`;
    return [drop('#d9a93a') + `<div class="tiny m c">${T('золото: капля не меняет цвет', 'золото: крапля не змінює колір', 'gold: the drop keeps its colour')}</div>`, drop(d ? (mag === 'small' ? '#8a5a2b' : '#3fae5a') : '#d9a93a')];
  },
  magnet(it, d, mag) {
    const m = (deg) => `<div class="lc-mag"><i style="transform:rotate(${deg}deg)"><b>🧲</b></i><span></span></div>`;
    return [m(0) + `<div class="tiny m c">${T('драгметалл к магниту не тянется', 'дорогоцінний метал до магніту не тягнеться', 'precious metal ignores a magnet')}</div>`, m(d ? (mag === 'small' ? -12 : -32) : 0)];
  },
  pages(it, d, mag, r) {
    const n = r.pick([24, 32, 36, 48]);
    const st = (k) => `<div class="lc-pages">${Array(10).fill('<i></i>').join('')}<b>${k} ${T('стр.', 'стор.', 'pp.')}</b></div>`;
    return [cap(T('По каталогу', 'За каталогом', 'Per catalogue')) + st(n), cap(T('Пересчитали', 'Перерахували', 'Counted')) + st(d ? n - (mag === 'small' ? 2 : 4) : n)];
  },
  health(it, d, mag, r) {
    if (it.cat === 'storage') {
      const ok = `SMART: OK · ${T('переназначено', 'перепризначено', 'reallocated')} 0`;
      return pair(T('Заявлено продавцом', 'Заявлено продавцем', 'Seller says'), T('Ваша проверка', 'Ваша перевірка', 'Your check'), ok, d ? `SMART: ${mag === 'small' ? 'OK' : '⚠'} · ${T('переназначено', 'перепризначено', 'reallocated')} ${mag === 'small' ? r.int(3, 9) : r.int(40, 220)}` : ok, 'lc-code sm');
    }
    const claim = r.int(88, 100), real = d ? (mag === 'small' ? claim - r.int(8, 12) : r.int(62, 76)) : claim - r.int(0, 2);
    return pair(T('Заявлено продавцом', 'Заявлено продавцем', 'Seller says'), T('Ваша проверка', 'Ваша перевірка', 'Your check'), `🔋 ${claim}%`, `🔋 ${real}%`);
  },
  parts(it, d) {
    const rows = (bad) => `<div class="lc-parts">${[T('Дисплей', 'Дисплей', 'Display'), T('Аккумулятор', 'Акумулятор', 'Battery'), T('Камера', 'Камера', 'Camera')].map((n, i) => `<div><span>${n}</span><b class="${bad && i === 0 ? 'r' : ''}">${bad && i === 0 ? T('Неизвестная деталь', 'Невідома деталь', 'Unknown part') : T('Подлинная деталь', 'Справжня деталь', 'Genuine part')}</b></div>`).join('')}</div>`;
    return [rows(false), rows(d)];
  },
  seal(it, d, mag) {
    const s = (st) => `<div class="lc-seal ${st}"><span>WARRANTY VOID IF REMOVED</span></div>`;
    return [s(''), s(d ? (mag === 'small' ? 'lift' : 'void') : '')];
  },
  gauge(it, d, mag, r) {
    const parts = [T('Капот', 'Капот', 'Bonnet'), T('Крыша', 'Дах', 'Roof'), T('Л. дверь', 'Л. двері', 'L door'), T('П. дверь', 'П. двері', 'R door'), T('Л. крыло', 'Л. крило', 'L wing'), T('Багажник', 'Багажник', 'Boot')];
    const vals = parts.map(() => r.int(96, 152));
    if (d) vals[r.int(0, parts.length - 1)] = mag === 'small' ? r.int(205, 245) : r.int(330, 560);
    return [cap(T('Заводская краска', 'Заводська фарба', 'Factory paint')) + `<div class="lc-code">90–160 ${T('мкм', 'мкм', 'µm')}</div>`, `<div class="lc-gauge">${parts.map((n, i) => `<div><small>${n}</small><b>${vals[i]}</b></div>`).join('')}</div>`];
  },
  odo(it, d, mag, r) {
    const km = r.int(38, 160) * 1000 + r.int(0, 9) * 100;
    const ecu = d ? km + (mag === 'small' ? r.int(30, 60) : r.int(90, 180)) * 1000 : km + r.int(0, 3) * 10;
    const f = (v) => `${v.toLocaleString('ru-RU')} ${T('км', 'км', 'km')}`;
    return pair(T('Приборная панель', 'Приладова панель', 'Dashboard'), T('Блоки ЭБУ (OBD)', 'Блоки ЕБУ (OBD)', 'ECUs (OBD)'), f(km), f(ecu));
  },
  wear(it, d, mag, r) {
    const lab = [T('Руль', 'Кермо', 'Wheel'), T('Педали', 'Педалі', 'Pedals'), T('Сиденье', 'Сидіння', 'Seat')];
    const base = [r.int(12, 22), r.int(14, 26), r.int(10, 20)];
    const v = d ? base.map((x) => x + (mag === 'small' ? r.int(16, 24) : r.int(45, 60))) : base.map((x) => x + r.int(-3, 3));
    return [cap(T('Нормально для такого пробега', 'Нормально для такого пробігу', 'Normal for this mileage')) + bars(base, lab), cap(T('На этой машине', 'На цій машині', 'On this car')) + bars(v, lab)];
  },
  knock(it, d, mag, r) {
    const wave = (spk) => { let pth = 'M0 30'; for (let x = 0; x <= 240; x += 4) { let y = 30 + Math.sin(x / 7) * 9 + Math.sin(x / 2.3) * 2; if (spk && x % 44 === 20) y -= spk; pth += ` L${x} ${y.toFixed(1)}`; } return `<svg viewBox="0 0 240 60" class="lc-svg"><rect width="240" height="60" rx="8" fill="#0e1420"/><path d="${pth}" stroke="#4cc2ff" stroke-width="2" fill="none"/></svg>`; };
    return [wave(0) + `<div class="tiny m c">${T('ровный звук исправного мотора', 'рівний звук справного мотора', 'a healthy engine’s even sound')}</div>`, wave(d ? (mag === 'small' ? 12 : 24) : 0)];
  },
  signature(it, d, mag, r) {
    const name = (MODEL[it.m]?.brand || 'Maestro').replace(/[^A-Za-zА-Яа-яІіЇїЄє ]/g, '').trim() || 'Maestro';
    const sg = (s, sk) => `<div class="lc-sign" style="transform:skewX(${sk}deg)">${esc(s)}</div>`;
    return [sg(name, -12), d ? sg(mag === 'small' ? name : typo(name, false, r), mag === 'small' ? 4 : -22) : sg(name, -12)];
  },
};

function lcomp(api, { item, pts, quals }) {
  let i = 0;
  const ans = [];
  api.setTime(12 + 12 * pts.length, () => { while (ans.length < pts.length) ans.push(false); api.end({ score: 1, answers: ans }); });
  const stars = (q) => (q >= 0.75 ? '★★★' : q >= 0.45 ? '★★☆' : q > 0.15 ? '★☆☆' : '☆☆☆');
  function show() {
    const p = pts[i], q = quals[i] ?? 0.5;
    const r = new RNG(`lgk|${item.id}|${p.id}`);
    // a blurry photo may hide the difference completely
    const visible = p.diff && !(q < 0.45 && Math.random() < (p.mag === 'small' ? 0.65 : 0.3)) && !(q < 0.2 && Math.random() < 0.5);
    const [ref, mine] = (KINDS[p.k] || KINDS.logo)(item, visible, p.mag, r, p);
    api.body.innerHTML = hint(`${p.ic} ${esc(L(p.n))}`, `${i + 1}/${pts.length} · ${T('фото', 'фото', 'photo')} ${stars(q)}`)
      + `<div class="lc-pan"><small>${T('Эталон', 'Еталон', 'Reference')}</small>${ref}</div><div class="lc-pan mine"><small>${T('Ваше фото', 'Ваше фото', 'Your photo')}</small><div style="filter:blur(${((1 - q) * 3.2).toFixed(1)}px)">${mine}</div></div>
      <div class="btns lc-btns"><button class="btn red" data-ans="1">✕ ${T('Отличается', 'Відрізняється', 'Different')}</button><button class="btn green" data-ans="0">✓ ${T('Совпадает', 'Збігається', 'Matches')}</button></div>`;
    api.body.querySelectorAll('[data-ans]').forEach((b) => b.addEventListener('click', () => {
      if (api.ended) return;
      ans.push(b.dataset.ans === '1');
      api.sfx('tick');
      if (++i >= pts.length) api.end({ score: 1, answers: ans }); else show();
    }));
  }
  show();
}

export const LEGIT_GAMES = { lshoot, lcomp };
export const LEGIT_KINDS = Object.keys(KINDS);
