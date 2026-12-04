// The licence exam screens (Government building): the study sheet, the theory test, the practical mini‑game.
import { G } from '../core/state.js';
import { T, L } from '../core/i18n.js';
import { esc } from '../core/util.js';
import { fmt } from '../core/money.js';
import { sheet, choose, toast, rerender } from '../ui/shell.js';
import { sfx } from '../ui/sfx.js';
import { playMini } from '../mini/engine.js';
import { isAt } from '../game/city.js';
import { LICENCES, startExam, examFailed, examPassed, examFee, licState, retakeIn, sheetTitle } from '../game/licence.js';

// the licences block on the Government building panel
export function licencesPanel() {
  return `<div class="card"><h3>🪪 ${T('Права и удостоверения', 'Права й посвідчення', 'Licences')}</h3><div class="small m mb">${T('Экзамен: прочитать бланк → тест по нему (3 из 4) → практика. Не сдали — пересдача через 10 минут.', 'Іспит: прочитати бланк → тест за ним (3 з 4) → практика. Не склали — перескладання через 10 хвилин.', 'Exam: read a sheet → a test on it (3 of 4) → practice. Failed — retake in 10 minutes.')}</div>${Object.entries(LICENCES).map(([k, x]) => {
    const st = licState(k), wait = retakeIn(k);
    const right = st === 'ready' ? `<span class="tag g">✓ ${T('есть', 'є', 'yes')}</span>` : st === 'pending' ? `<span class="tag">⏳ ${T('выдают', 'видають', 'issuing')}</span>` : wait ? `<span class="tag">↻ ${wait} ${T('мин', 'хв', 'min')}</span>` : `<button class="btn xs" data-a="exam" data-v="${k}">${T('Сдать', 'Скласти', 'Take')} · ${fmt(examFee(k))}</button>`;
    return `<div class="row between mt"><span>${x.ic} ${esc(L(x.n))}</span>${right}</div>`;
  }).join('')}</div>`;
}

// the whole exam
export async function runExam(k) {
  if (!isAt('gov')) return toast(T('Экзамены — в Правительстве: Карта → Правительство', 'Іспити — в Уряді: Мапа → Уряд', 'Exams are at the Government building: Map → Government'), 'r');
  const L0 = LICENCES[k];
  const ex = startExam(k);
  if (!ex.ok) return toast(ex.msg || '—', 'r');
  // 1) the study sheet
  const rules = ex.rules.map((r, i) => `<li><b>${i + 1}.</b> ${esc(r.q)} — <b>${esc(r.a)}</b></li>`).join('');
  const read = await sheet(`<h2>📄 ${T('Бланк', 'Бланк', 'Sheet')} №${ex.no}: ${esc(sheetTitle(ex.sheet))}</h2><p class="small m">${esc(L(L0.n))} · ${T('прочитайте внимательно — тест будет по этому бланку', 'прочитайте уважно — тест буде за цим бланком', 'read carefully — the test is on this sheet')}</p><ol class="exam-rules">${rules}</ol><button class="btn block mt" data-a="resolve" data-v="go">${T('Я прочитал — к тесту', 'Я прочитав — до тесту', 'I have read it — to the test')}</button>`, { modal: true });
  if (read !== 'go') { examFailed(k); return toast(T('Экзамен прерван', 'Іспит перервано', 'Exam abandoned'), 'r'); }
  // 2) the theory test from that sheet
  let right = 0;
  for (let i = 0; i < ex.questions.length; i++) {
    const q = ex.questions[i];
    const v = await choose(`🧠 ${T('Вопрос', 'Питання', 'Question')} ${i + 1}/${ex.questions.length}`, q.opts.map((o, j) => ({ v: String(j), label: o })), esc(q.q));
    if (v == null) { examFailed(k); return toast(T('Экзамен прерван', 'Іспит перервано', 'Exam abandoned'), 'r'); }
    if (q.opts[+v] === q.a) right++;
  }
  if (right < 3) { examFailed(k); sfx('lose'); rerender(); return toast(T(`Теория не сдана: ${right} из 4. Пересдача через 10 минут.`, `Теорію не складено: ${right} з 4. Перескладання через 10 хвилин.`, `Theory failed: ${right} of 4. Retake in 10 minutes.`), 'r'); }
  toast(T(`Теория: ${right} из 4 — переходим к практике`, `Теорія: ${right} з 4 — переходимо до практики`, `Theory: ${right} of 4 — on to practice`), 'g');
  // 3) the practical part
  const r = await playMini(L0.game, { ...L0.gameOpts, label: L(L0.prac), title: `${L0.ic} ${L(L0.prac)}`, pass: L0.pass });
  if (r.quit || r.score < L0.pass) { examFailed(k); sfx('lose'); rerender(); return toast(T('Практика не сдана. Пересдача через 10 минут.', 'Практику не складено. Перескладання через 10 хвилин.', 'Practical failed. Retake in 10 minutes.'), 'r'); }
  examPassed(k); sfx('win');
  toast(T('Экзамен сдан! Права выдадут через несколько минут', 'Іспит складено! Права видадуть за кілька хвилин', 'Passed! The licence is issued in a few minutes'), 'g');
  rerender();
  void G;
}
