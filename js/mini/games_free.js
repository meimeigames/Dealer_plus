// Freelance mini-games (PC → Kworkz): design a layout from rotated tiles, cut a video on the timeline,
// balance a game through playtests. Programming orders use the existing "code" game (find the buggy line).
import { T } from '../core/i18n.js';
import { clamp, rint, pickR, shuffleR, rnd } from '../core/util.js';

// the task on a card; its live numbers as a chip under it
const hint = (t, sub = '') => `<div class="mhint">${t}</div>${sub ? `<div class="sg-hud"><span class="sg-chip">${sub}</span></div>` : ''}`;

// ---------------------------------------------------------------- LOGO: rotate the tiles until the layout matches the brief
const SHAPES = {
  arc: (c) => `<path d="M0 0H100A100 100 0 0 1 0 100Z" fill="${c}"/>`,
  tri: (c) => `<path d="M0 0H100L0 100Z" fill="${c}"/>`,
  bar: (c) => `<rect x="0" y="0" width="100" height="36" fill="${c}"/><rect x="0" y="0" width="36" height="100" fill="${c}" opacity=".45"/>`,
  ring: (c) => `<path d="M0 8A92 92 0 0 1 92 100" fill="none" stroke="${c}" stroke-width="16"/><circle cx="12" cy="12" r="12" fill="${c}"/>`,
  step: (c) => `<path d="M0 0H66V33H33V100H0Z" fill="${c}"/>`,
};
const PALETTES = [['#ff5468', '#ffc94d', '#2ef2a0'], ['#4da3ff', '#8b5cff', '#2ef2a0'], ['#ff8a3d', '#ffd34d', '#ff5468'], ['#2ef2a0', '#4da3ff', '#e9eef6'], ['#ff6ad5', '#8b5cff', '#4da3ff']];
const tileSvg = (t, rot, small) => `<svg viewBox="0 0 100 100" class="lg-t${small ? ' sm' : ''}" style="transform:rotate(${rot * 90}deg)">${SHAPES[t.s](t.c)}</svg>`;
function logo(api, { rounds = 1, time = 30 }) {
  let r = 0, total = 0;
  api.setTime(time, () => finish());
  let tiles = [];
  const show = () => {
    const pal = pickR(PALETTES);
    tiles = Array.from({ length: 9 }, () => ({ s: pickR(Object.keys(SHAPES)), c: pickR(pal), want: rint(0, 3), rot: 0 }));
    for (const t of tiles) t.rot = (t.want + rint(1, 3)) % 4; // every tile starts wrong
    // a couple already right so it reads as a picture
    for (const i of shuffleR([...tiles.keys()]).slice(0, 2)) tiles[i].rot = tiles[i].want;
    api.body.innerHTML = hint(T('Заказчик прислал эскиз. Поворачивайте плитки (тап), пока макет не совпадёт с эскизом.', 'Замовник надіслав ескіз. Повертайте плитки (тап), доки макет не збігатиметься з ескізом.', 'The client sent a sketch. Tap tiles to rotate them until the layout matches.'), rounds > 1 ? `${r + 1}/${rounds}` : '')
      + `<div class="lg-wrap"><div class="lg-brief"><small>${T('Эскиз', 'Ескіз', 'Sketch')}</small><div class="lg-grid sm">${tiles.map((t) => `<i>${tileSvg(t, t.want, true)}</i>`).join('')}</div></div>
         <div class="lg-grid big">${tiles.map((t, i) => `<button data-i="${i}">${tileSvg(t, t.rot)}</button>`).join('')}</div></div>
         <button class="btn block lg-done">${T('Сдать макет', 'Здати макет', 'Submit the layout')}</button>`;
    api.body.querySelectorAll('[data-i]').forEach((b) => b.addEventListener('click', () => {
      if (api.ended) return;
      const t = tiles[+b.dataset.i];
      t.vis = (t.vis ?? t.rot * 90) + 90; t.rot = (t.rot + 1) % 4; // keep turning forward, no spin back from 270° to 0°
      b.querySelector('svg').style.transform = `rotate(${t.vis}deg)`;
      api.sfx('tick');
      if (tiles.every((x) => x.rot === x.want)) { api.flash(true); api.sfx('ok'); next(); }
    }));
    api.body.querySelector('.lg-done').addEventListener('click', () => next());
  };
  const next = () => {
    if (api.ended) return;
    total += tiles.filter((x) => x.rot === x.want).length / 9;
    if (++r >= rounds) finish(true); else show();
  };
  const finish = (done) => {
    if (api.ended) return;
    if (!done) total += tiles.filter((x) => x.rot === x.want).length / 9 * 0.8;
    const score = clamp(total / rounds, 0, 1);
    api.end({ score, emoji: '🎨', text: T(`Совпадение с эскизом: ${Math.round(score * 100)}%`, `Збіг з ескізом: ${Math.round(score * 100)}%`, `Match with the sketch: ${Math.round(score * 100)}%`) });
  };
  show();
}

// ---------------------------------------------------------------- CUT: cut the video exactly on scene changes, skip the bloopers
function cut(api, { scenes = 10, traps = 4, speed = 20 }) {
  const PH = 30; // playhead position, % of the lane
  const marks = [];
  let at = 1.2;
  const kinds = shuffleR([...Array(scenes).fill('cut'), ...Array(traps).fill('trap')]);
  for (const k of kinds) { marks.push({ k, t: at, x: 110, done: false }); at += rnd(0.75, 1.6); }
  const endT = at + (110 - PH) / speed + 0.8;
  let t = 0, hits = 0, perfect = 0, wrong = 0, spam = 0;
  api.body.innerHTML = hint(T('Режьте (✂) ровно в момент смены сцены — синие метки на линии. Красные — неудачные дубли, их не трогать.', 'Ріжте (✂) рівно в момент зміни сцени — сині мітки на лінії. Червоні — невдалі дублі, їх не чіпати.', 'Cut (✂) exactly on scene changes — the blue marks at the line. Red ones are bad takes: leave them.'), `<span class="ct-st">0/${scenes}</span>`)
    + `<div class="ct-screen"><div class="ct-frame"></div><span class="ct-tc">00:00:00</span></div><div class="ct-lane"><div class="ct-ph"></div><div class="ct-marks"></div><div class="ct-wave"></div></div><button class="btn block ct-btn" style="min-height:76px;font-size:30px">✂</button>`;
  const lane = api.body.querySelector('.ct-marks'), st = api.body.querySelector('.ct-st'), fr = api.body.querySelector('.ct-frame'), tc = api.body.querySelector('.ct-tc');
  for (const m of marks) { m.el = document.createElement('i'); m.el.className = 'ct-m ' + m.k; lane.appendChild(m.el); }
  let hue = rint(0, 360);
  api.onTick((dt) => {
    t += dt;
    for (const m of marks) {
      if (t < m.t) { m.el.style.display = 'none'; continue; }
      m.x = 110 - (t - m.t) * speed;
      m.el.style.display = ''; m.el.style.left = m.x + '%';
      if (!m.done && m.x < PH - 6) { m.done = true; if (m.k === 'cut') m.el.classList.add('miss'); }
      if (m.k === 'cut' && !m.passed && m.x < PH) { m.passed = true; hue = (hue + rint(60, 160)) % 360; }
    }
    fr.style.background = `linear-gradient(135deg, hsl(${hue} 50% 30%), hsl(${(hue + 40) % 360} 60% 16%))`;
    const sec = Math.floor(t * 3);
    tc.textContent = `00:${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    if (t > endT) finish();
  });
  api.body.querySelector('.ct-btn').addEventListener('pointerdown', () => {
    if (api.ended) return;
    const near = marks.filter((m) => !m.done && t >= m.t).map((m) => ({ m, d: Math.abs(m.x - PH) })).sort((a, b) => a.d - b.d)[0];
    if (!near || near.d > 5) { spam++; api.sfx('err'); api.shake(api.body.querySelector('.ct-lane')); return; }
    near.m.done = true;
    if (near.m.k === 'trap') { wrong++; near.m.el.classList.add('bad'); api.flash(false); api.sfx('err'); return; }
    hits++; if (near.d < 2) perfect++;
    near.m.el.classList.add('hit'); api.flash(true); api.sfx(near.d < 2 ? 'cash' : 'ok');
    st.textContent = `${hits}/${scenes}`;
  });
  const finish = () => {
    if (api.ended) return;
    const score = clamp((hits + perfect * 0.25) / (scenes * 1.25) - wrong * 0.1 - spam * 0.04, 0, 1);
    api.end({ score, emoji: '🎬', text: T(`Склеек: ${hits}/${scenes}, точных: ${perfect}, лишних резов: ${wrong + spam}`, `Склейок: ${hits}/${scenes}, точних: ${perfect}, зайвих різів: ${wrong + spam}`, `Cuts: ${hits}/${scenes}, precise: ${perfect}, wrong cuts: ${wrong + spam}`) });
  };
}

// ---------------------------------------------------------------- BALANCE: tune a game through playtests
function balance(api, { tests = 5, tol = 9 }) {
  const P = [
    { k: 'spd', n: T('Скорость героя', 'Швидкість героя', 'Hero speed'), lo: T('🐢 медленно', '🐢 повільно', '🐢 too slow'), hi: T('🐇 слишком быстро', '🐇 надто швидко', '🐇 too fast') },
    { k: 'dmg', n: T('Урон оружия', 'Шкода зброї', 'Weapon damage'), lo: T('🪶 слабо', '🪶 слабко', '🪶 too weak'), hi: T('💥 имба', '💥 імба', '💥 overpowered') },
    { k: 'hp', n: T('Здоровье босса', 'Здоровʼя боса', 'Boss health'), lo: T('🥱 скучно', '🥱 нудно', '🥱 too easy'), hi: T('😡 невозможно', '😡 неможливо', '😡 impossible') },
  ];
  const want = Object.fromEntries(P.map((p) => [p.k, rint(15, 85)]));
  const val = Object.fromEntries(P.map((p) => [p.k, 50]));
  let left = tests, last = null, busy = false;
  api.setTime(60, () => finish());
  const okOf = (k) => Math.abs(val[k] - want[k]) <= tol;
  const render = () => {
    api.body.innerHTML = hint(T('Двигайте ползунки и запускайте плейтест — тестеры скажут, что не так. Плейтестов мало.', 'Рухайте повзунки й запускайте плейтест — тестери скажуть, що не так. Плейтестів мало.', 'Move the sliders and run a playtest — testers tell you what’s off. Playtests are limited.'), `${T('Плейтестов', 'Плейтестів', 'Playtests')}: <b>${left}</b>`)
      + `<div class="bl-box">${P.map((p) => `<div class="bl-row"><div class="bl-h"><b>${p.n}</b><span>${last ? (last[p.k] === 0 ? '✅ ок' : last[p.k] < 0 ? p.lo : p.hi) : '—'}</span></div><input type="range" min="0" max="100" value="${val[p.k]}" data-k="${p.k}" class="bl-r"><small class="m">${val[p.k]}</small></div>`).join('')}</div>
      <div class="bl-test"><i></i></div><div class="btns"><button class="btn bl-run" ${left ? '' : 'disabled'}>▶ ${T('Плейтест', 'Плейтест', 'Playtest')}</button><button class="btn dark bl-ship">📦 ${T('Сдать билд', 'Здати білд', 'Ship the build')}</button></div>`;
    api.body.querySelectorAll('.bl-r').forEach((inp) => inp.addEventListener('input', () => { val[inp.dataset.k] = +inp.value; inp.nextElementSibling.textContent = inp.value; }));
    api.body.querySelector('.bl-run').addEventListener('click', run);
    api.body.querySelector('.bl-ship').addEventListener('click', () => finish());
  };
  function run() {
    if (busy || !left || api.ended) return;
    busy = true; left--;
    const bar = api.body.querySelector('.bl-test i');
    bar.style.transition = 'width 1.1s linear'; bar.style.width = '100%';
    api.sfx('tick');
    setTimeout(() => {
      busy = false;
      last = Object.fromEntries(P.map((p) => [p.k, okOf(p.k) ? 0 : val[p.k] < want[p.k] ? -1 : 1]));
      const all = P.every((p) => okOf(p.k));
      api.sfx(all ? 'win' : 'tick');
      if (all) return finish(true);
      if (!api.ended) render();
    }, 1150);
  }
  const finish = () => {
    if (api.ended) return;
    const ok = P.filter((p) => okOf(p.k)).length;
    const close = P.reduce((a, p) => a + clamp(1 - Math.max(0, Math.abs(val[p.k] - want[p.k]) - tol) / 40, 0, 1), 0) / 3;
    const score = clamp((ok / 3) * 0.75 + close * 0.25 - (tests - left > 3 ? (tests - left - 3) * 0.04 : 0), 0, 1);
    api.end({ score, emoji: '🎮', text: T(`Сбалансировано параметров: ${ok}/3. Плейтестов потрачено: ${tests - left}.`, `Збалансовано параметрів: ${ok}/3. Плейтестів витрачено: ${tests - left}.`, `Balanced: ${ok}/3. Playtests used: ${tests - left}.`) });
  };
  render();
}

export const FREE_GAMES = { logo, cut, balance };
