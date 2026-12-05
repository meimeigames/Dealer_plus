// Minigame engine: fullscreen overlay, timer, result screen. Games are registered as functions(api, opts).
import { T } from '../core/i18n.js';
import { dv } from '../game/difficulty.js';
import { esc, clamp } from '../core/util.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../ui/sfx.js';
import { setPaused } from '../game/sim.js';
import { skinOf } from './skins.js';

const GAMES = {};
export function registerGames(map) { Object.assign(GAMES, map); }
export const hasGame = (n) => !!GAMES[n];
export const gameNames = () => Object.keys(GAMES);

export function playMini(name, opts = {}) {
  return new Promise((resolve) => {
    const layer = document.getElementById('mini-layer');
    const root = document.createElement('div');
    root.className = 'mini';
    root.dataset.g = name;
    // every game has its own colours and backdrop family; a job's company colour wins
    const sk = skinOf(name);
    root.dataset.fam = opts.accent ? 'job' : sk.fam;
    root.style.setProperty('--sg', opts.accent || sk.a);
    root.style.setProperty('--sg2', sk.b);
    // one look for every minigame: glass header, step chip, ring timer
    root.innerHTML = `<div class="mbg"><i></i><i></i></div><div class="mhead"><button class="x">${icon('x')}</button><div class="mtl"><h2>${esc(opts.title || '')}</h2>${opts.step ? `<span class="mstep">${esc(opts.step)}</span>` : ''}</div><span class="tm hidden"><svg viewBox="0 0 40 40"><circle class="tr" cx="20" cy="20" r="17"/><circle class="tp" cx="20" cy="20" r="17"/></svg><b></b></span></div><div class="mbody"></div>`;
    layer.innerHTML = '';
    layer.appendChild(root);
    document.body.classList.add('in-mini');
    setPaused(true);
    const body = root.querySelector('.mbody');
    const tmEl = root.querySelector('.tm'), tmTxt = tmEl.querySelector('b');
    let ended = false, timeLeft = null, timeTotal = 1, last = performance.now(), raf = 0;
    const tickFns = [];
    let onTimeout = null;
    const api = {
      root, body, opts,
      setTitle(t) { root.querySelector('h2').textContent = t; },
      setTime(sec, cb, o = {}) {
        const d = dv();
        if (d.id === 'relaxed') { if (o.optional) { this.clearTime(); return; } sec *= d.timer; timeLeft = sec; timeTotal = sec; onTimeout = cb || null; tmEl.classList.add('hidden'); return; }
        timeLeft = sec * d.timer; timeTotal = timeLeft; onTimeout = cb || null; tmEl.classList.remove('hidden');
      },
      clearTime() { timeLeft = null; onTimeout = null; tmEl.classList.add('hidden'); tmEl.classList.remove('low'); },
      addTime(sec) { if (timeLeft != null) { timeLeft = Math.max(0, timeLeft + sec); if (sec < 0) { tmEl.classList.remove('hit'); void tmEl.offsetWidth; tmEl.classList.add('hit'); } } },
      get time() { return timeLeft; },
      onTick(fn) { tickFns.push(fn); },
      sfx,
      flash(ok) { body.classList.remove('flash-g', 'flash-r'); void body.offsetWidth; body.classList.add(ok ? 'flash-g' : 'flash-r'); },
      shake(el = body) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); },
      end(res) { if (ended) return; ended = true; finish(res); },
      get ended() { return ended; },
    };
    function loop(now) {
      if (ended) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (timeLeft != null) {
        timeLeft -= dt;
        tmTxt.textContent = Math.max(0, Math.ceil(timeLeft));
        tmEl.style.setProperty('--tp', clamp(timeLeft / timeTotal, 0, 1).toFixed(3));
        tmEl.classList.toggle('low', timeLeft < 5);
        if (timeLeft <= 0) { timeLeft = 0; const cb = onTimeout; if (cb) { timeLeft = null; onTimeout = null; tmEl.classList.add('hidden'); cb(); } else api.end({ score: 0, timeout: true }); }
      }
      for (const f of tickFns) f(dt, now);
      raf = requestAnimationFrame(loop);
    }
    root.querySelector('.x').addEventListener('click', () => api.end({ score: 0, quit: true }));
    function finish(res) {
      cancelAnimationFrame(raf);
      res = { score: 0, ...res };
      res.score = clamp(res.score || 0, 0, 1);
      if ((res.quit && !opts.showQuit) || opts.noResult) return close(res);
      const pass = opts.pass ?? 0.6;
      const good = res.score >= pass;
      res.stars = starsOf(res.score, pass);
      sfx(good ? 'win' : 'lose');
      const panel = document.createElement('div');
      panel.className = `mres ${good ? 'win' : 'fail'}`;
      const pct = Math.round(res.score * 100);
      panel.innerHTML = `<div class="mres-card"><div class="big">${res.emoji || (good ? '🏆' : res.score > 0.3 ? '😐' : '💥')}</div><div class="mstars">${[0, 1, 2].map((i) => `<i class="${i < res.stars ? 'on' : ''}" style="animation-delay:${0.15 + i * 0.18}s">★</i>`).join('')}</div><h2>${esc(res.title || (good ? T('Отлично!', 'Чудово!', 'Great!') : res.score > 0.3 ? T('Неплохо', 'Непогано', 'Not bad') : T('Не вышло', 'Не вийшло', 'Failed')))}</h2><div class="mpct"><b>0</b>%</div>${res.text ? `<p>${res.text}</p>` : ''}<button class="btn block">${esc(opts.next || T('Продолжить', 'Продовжити', 'Continue'))}</button></div>`;
      body.appendChild(panel);
      // count the score up
      const pb = panel.querySelector('.mpct b'), t0 = performance.now();
      const up = (now) => { const k = Math.min(1, (now - t0) / 700); pb.textContent = Math.round(pct * (1 - (1 - k) ** 3)); if (k < 1 && panel.isConnected) requestAnimationFrame(up); };
      requestAnimationFrame(up);
      panel.querySelector('button').addEventListener('click', () => close(res));
    }
    function close(res) {
      setPaused(false);
      document.body.classList.remove('in-mini');
      root.remove();
      resolve(res);
    }
    const g = GAMES[name];
    if (!g) { api.end({ score: 1 }); return; }
    const start = () => { last = performance.now(); raf = requestAnimationFrame(loop); try { g(api, opts); } catch (e) { console.error(e); api.end({ score: 0.5, text: String(e.message) }); } };
    // optional task card before the game: icon, name, what to do and which gestures it takes
    if (opts.intro) {
      const it = opts.intro;
      body.innerHTML = `<div class="mintro"><div class="mi-ic">${it.ic || '🎮'}</div>${it.kicker ? `<div class="mi-k">${esc(it.kicker)}</div>` : ''}<h2>${esc(it.n || '')}</h2>${it.d ? `<p>${esc(it.d)}</p>` : ''}${it.how?.length ? `<div class="mi-how">${it.how.map(([i, t]) => `<span><b>${i}</b>${esc(t)}</span>`).join('')}</div>` : ''}<button class="btn block mi-go">${T('Начать', 'Почати', 'Start')}</button></div>`;
      body.querySelector('.mi-go').addEventListener('click', () => { if (ended) return; body.innerHTML = ''; start(); });
    } else start();
  });
}

// 0–3 stars: 3 for a near-perfect run, 2 for a pass, 1 for trying
export const starsOf = (score, pass = 0.6) => (score >= 0.9 ? 3 : score >= Math.max(0.5, pass) ? 2 : score >= 0.3 ? 1 : 0);

// helpers for games
export function svgPoint(svg, ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
export function h(tag, cls, html = '') { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
