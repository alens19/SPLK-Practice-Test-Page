/* splk>practice: app logic.
   Question banks live in questions-2002.js and questions-3003.js.
   All question text is written to the page with textContent, never innerHTML,
   so characters such as < and > in SPL or config snippets are shown as typed. */

'use strict';

const TARGET = 70;          // practice target, in percent
const DRILL_SIZE = 10;

const EXAMS = [
  {
    id: '1004',
    code: 'SPLK-1004',
    name: 'Splunk Core Certified Advanced Power User',
    main: QUESTIONS_1004,
    extra: EXTRA_QUESTIONS_1004,
    keyNote(e) {
      const corrected = e.main.filter(q => q.flag === 'corrected').length;
      const debated = e.main.filter(q => q.flag === 'debated').length;
      return 'The ' + e.main.length + ' main questions come from a community study set that records both a stated answer and a ' +
             'community vote. Where the two disagree, this bank follows the vote: ' + corrected + ' answers differ from the stated key ' +
             'and ' + debated + ' had a tied vote with no majority to follow. Those ' + (corrected + debated) + ' are labelled where they ' +
             'appear, with the letter the stated key gave. The rest keep the stated answer. ' +
             'The ' + e.extra.length + ' extended questions were written for this site from Splunk documentation with AI assistance and ' +
             'are not verified against any answer key. Check the documentation before relying on any of them.';
    }
  },
  {
    id: '2002',
    code: 'SPLK-2002',
    name: 'Splunk Enterprise Certified Architect',
    main: QUESTIONS,
    extra: EXTRA_QUESTIONS,
    keyNote(e) {
      return 'The ' + e.main.length + ' main questions were checked against community discussion and Splunk documentation. ' +
             'The ' + e.extra.length + ' extended questions were answered with AI assistance and Splunk documentation and are not verified. ' +
             'Treat the extended set as a study aid.';
    }
  },
  {
    id: '3003',
    code: 'SPLK-3003',
    name: 'Splunk Core Certified Consultant',
    main: QUESTIONS_3003,
    extra: null,
    keyNote(e) {
      const corrected = e.main.filter(q => q.flag === 'corrected').length;
      const debated = e.main.filter(q => q.flag === 'debated').length;
      return 'These ' + e.main.length + ' questions come from a community study set whose answer key contained errors. ' +
             corrected + ' answers were corrected against Splunk documentation and ' + debated + ' questions are marked as debated. ' +
             'Each one is labelled where it appears. Check the documentation before relying on them.';
    }
  }
];

const S = { exam: null, modeId: null, quiz: null, flash: null, review: null, screen: 'home' };

// ── Small helpers ───────────────────────────────────────

const $ = id => document.getElementById(id);

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function shuffled(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function clock(secs) {
  return String(Math.floor(secs / 60)).padStart(2, '0') + ':' + String(secs % 60).padStart(2, '0');
}

function reducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function answerLines(q, indices) {
  return indices.map(i => q.opts[i].k + '. ' + q.opts[i].t);
}

/* Question text, optional exhibit, optional text after the exhibit. */
function fillPrompt(box, q) {
  box.replaceChildren();
  box.appendChild(el('p', '', q.q));
  if (q.code) box.appendChild(el('pre', 'exhibit', q.code));
  if (q.q2) box.appendChild(el('p', '', q.q2));
}

function noteText(q, extended) {
  if (q.note) return q.note;
  if (extended) return 'AI-assisted answer, not verified. Check the Splunk documentation.';
  return '';
}

function setNote(node, q, extended) {
  const text = noteText(q, extended);
  node.textContent = text;
  node.hidden = !text;
}

// ── Screens ─────────────────────────────────────────────

function show(name, crumb) {
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'screen-' + name; });
  S.screen = name;
  $('crumb').textContent = crumb || '';
  // The control that was just used may now be inside a hidden screen; drop its focus
  // so keyboard shortcuts act on the screen that is showing.
  const active = document.activeElement;
  if (active && active !== document.body && active.offsetParent === null) active.blur();
  window.scrollTo(0, 0);
}

function goHome() {
  stopTimer();
  S.exam = null;
  show('home');
}

function goHub() {
  stopTimer();
  renderHub();
  show('hub', S.exam.code);
}

// ── Home: exam list ─────────────────────────────────────

function renderHome() {
  const list = $('exam-list');
  list.replaceChildren();
  EXAMS.forEach(exam => {
    const row = el('button', 'row row--exam');
    row.type = 'button';
    row.appendChild(el('span', 'row-name', exam.code));
    const meta = exam.main.length + ' questions' + (exam.extra ? ' + ' + exam.extra.length + ' extended' : '');
    row.appendChild(el('span', 'row-meta', meta));
    row.appendChild(el('span', 'row-desc', exam.name));
    row.addEventListener('click', () => { S.exam = exam; goHub(); });
    list.appendChild(row);
  });
}

// ── Hub: modes for one exam ─────────────────────────────

function modesFor(exam) {
  const n = exam.main.length;
  const modes = [
    { id: 'drill',  name: 'Quick drill',    meta: DRILL_SIZE + ' questions', desc: 'A random set. You see the answer and the reason after each question.' },
    { id: 'flash',  name: 'Flashcards',     meta: n + ' cards',              desc: 'Read the question, reveal the answer, move on. Nothing is scored.' },
    { id: 'full',   name: 'Full exam',      meta: n + ' questions',          desc: 'Every question, timed and scored against a ' + TARGET + '% target.' },
    { id: 'review', name: 'Review answers', meta: n + ' questions',          desc: 'Every question with its answer and explanation, searchable.' }
  ];
  if (exam.extra) {
    const m = exam.extra.length;
    modes.push(
      { id: 'xdrill',  name: 'Extended drill',  meta: DRILL_SIZE + ' questions', desc: 'A random set from the extended bank. Answers are AI-assisted, not verified.' },
      { id: 'xreview', name: 'Review extended', meta: m + ' questions',          desc: 'The extended bank with answers and explanations. AI-assisted, not verified.' }
    );
  }
  return modes;
}

function renderHub() {
  const exam = S.exam;
  $('hub-code').textContent = exam.code;
  $('hub-name').textContent = exam.name;

  const list = $('mode-list');
  list.replaceChildren();
  modesFor(exam).forEach(mode => {
    const row = el('button', 'row');
    row.type = 'button';
    row.dataset.mode = mode.id;
    row.appendChild(el('span', 'row-name', mode.name));
    row.appendChild(el('span', 'row-meta', mode.meta));
    row.appendChild(el('span', 'row-desc', mode.desc));
    row.addEventListener('click', () => startMode(mode.id));
    list.appendChild(row);
  });

  $('hub-note').textContent = exam.keyNote(exam);
  renderHistory();
}

function modeName(id) {
  return modesFor(S.exam).find(m => m.id === id).name;
}

function startMode(id) {
  const exam = S.exam;
  S.modeId = id;
  if (id === 'drill')   return startQuiz(exam.main, DRILL_SIZE, false);
  if (id === 'full')    return startQuiz(exam.main, exam.main.length, false);
  if (id === 'xdrill')  return startQuiz(exam.extra, DRILL_SIZE, true);
  if (id === 'flash')   return startFlash(exam.main);
  if (id === 'review')  return startReview(exam.main, false);
  if (id === 'xreview') return startReview(exam.extra, true);
}

// ── Quiz ────────────────────────────────────────────────

let timerId = null;

function stopTimer() {
  if (timerId) { clearInterval(timerId); timerId = null; }
}

function startQuiz(bank, size, extended) {
  stopTimer();
  S.quiz = {
    bank,
    extended,
    deck: shuffled(bank.length).slice(0, Math.min(size, bank.length)),
    i: 0,
    picked: new Set(),
    answered: false,
    results: [],
    secs: 0
  };
  $('quiz-timer').textContent = clock(0);
  timerId = setInterval(() => {
    S.quiz.secs++;
    $('quiz-timer').textContent = clock(S.quiz.secs);
  }, 1000);
  show('quiz', S.exam.code + ' / ' + modeName(S.modeId).toLowerCase());
  renderQuestion();
}

function currentQuestion() {
  const z = S.quiz;
  return z.bank[z.deck[z.i]];
}

function renderQuestion() {
  const z = S.quiz;
  const q = currentQuestion();
  z.picked = new Set();
  z.answered = false;

  $('quiz-count').textContent = 'Question ' + (z.i + 1) + ' of ' + z.deck.length;
  $('quiz-progress').style.width = (z.i / z.deck.length * 100) + '%';
  fillPrompt($('quiz-prompt'), q);
  $('quiz-multi').hidden = !q.multi;

  const opts = $('quiz-opts');
  opts.replaceChildren();
  q.opts.forEach((o, idx) => {
    const b = el('button', 'opt');
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.appendChild(el('span', 'opt-key', o.k));
    b.appendChild(el('span', 'opt-text', o.t));
    b.appendChild(el('span', 'opt-tag', ''));
    b.addEventListener('click', () => pick(idx));
    opts.appendChild(b);
  });

  $('quiz-why').hidden = true;
  const main = $('quiz-main');
  main.textContent = 'Check answer';
  main.disabled = true;
  $('quiz-live').textContent = '';
  window.scrollTo(0, 0);
}

function pick(idx) {
  const z = S.quiz;
  if (z.answered) return;
  const q = currentQuestion();
  if (idx < 0 || idx >= q.opts.length) return;
  if (q.multi) {
    if (z.picked.has(idx)) z.picked.delete(idx); else z.picked.add(idx);
  } else {
    z.picked = new Set([idx]);
  }
  Array.from($('quiz-opts').children).forEach((b, i) => {
    b.setAttribute('aria-pressed', z.picked.has(i) ? 'true' : 'false');
  });
  $('quiz-main').disabled = z.picked.size === 0;
}

function checkAnswer() {
  const z = S.quiz;
  if (z.answered || z.picked.size === 0) return;
  z.answered = true;

  const q = currentQuestion();
  const picked = Array.from(z.picked).sort((a, b) => a - b);
  const answer = q.ans.slice().sort((a, b) => a - b);
  const correct = picked.length === answer.length && picked.every((v, i) => v === answer[i]);
  z.results.push({ qi: z.deck[z.i], picked, correct });

  Array.from($('quiz-opts').children).forEach((b, i) => {
    b.disabled = true;
    const tag = b.querySelector('.opt-tag');
    const isAnswer = answer.includes(i);
    const isPicked = picked.includes(i);
    if (isAnswer && isPicked)       { b.classList.add('is-correct'); tag.textContent = 'correct'; }
    else if (isPicked)              { b.classList.add('is-wrong');   tag.textContent = 'your answer'; }
    else if (isAnswer)              { b.classList.add('is-missed');  tag.textContent = 'correct answer'; }
  });

  $('quiz-explain').textContent = q.explain;
  setNote($('quiz-note'), q, z.extended);
  $('quiz-why').hidden = false;

  $('quiz-progress').style.width = ((z.i + 1) / z.deck.length * 100) + '%';
  const main = $('quiz-main');
  main.textContent = z.i + 1 >= z.deck.length ? 'See results' : 'Next question';
  main.disabled = false;
  $('quiz-live').textContent = correct ? 'Correct.' : 'Incorrect.';
}

function nextQuestion() {
  const z = S.quiz;
  if (!z.answered) return;
  z.i++;
  if (z.i >= z.deck.length) finishQuiz(); else renderQuestion();
}

function exitQuiz() {
  const z = S.quiz;
  if (S.modeId === 'full' && z && z.results.length > 0 &&
      !window.confirm('Leave the exam? Your progress will be lost.')) return;
  goHub();
}

// ── Result ──────────────────────────────────────────────

function kvRow(dl, key, value) {
  dl.appendChild(el('dt', '', key));
  dl.appendChild(el('span', 'eq', '='));
  dl.appendChild(el('dd', '', value));
}

function finishQuiz() {
  stopTimer();
  const z = S.quiz;
  const total = z.results.length;
  const right = z.results.filter(r => r.correct).length;
  const pct = Math.round(right / total * 100);
  const passed = pct >= TARGET;

  const score = $('result-score');
  score.className = 'score ' + (passed ? 'pass' : 'fail');
  $('result-verdict').textContent = (passed ? 'At or above' : 'Below') + ' the ' + TARGET + '% target.';

  const kv = $('result-kv');
  kv.replaceChildren();
  kvRow(kv, 'exam', S.exam.code);
  kvRow(kv, 'mode', modeName(S.modeId).toLowerCase());
  kvRow(kv, 'correct', String(right));
  kvRow(kv, 'incorrect', String(total - right));
  kvRow(kv, 'questions', String(total));
  kvRow(kv, 'time', clock(z.secs));

  const list = $('result-list');
  list.replaceChildren();
  z.results.forEach((r, idx) => {
    const q = z.bank[r.qi];
    list.appendChild(buildItem(q, 'Question ' + (idx + 1), { extended: z.extended, result: r }));
  });

  if (S.modeId === 'full') saveScore(S.exam.id, { pct, correct: right, total, time: clock(z.secs) });

  show('result', S.exam.code + ' / ' + modeName(S.modeId).toLowerCase());

  if (reducedMotion()) {
    score.textContent = pct + '%';
  } else {
    let shown = 0;
    const step = Math.max(1, Math.round(pct / 30));
    score.textContent = '0%';
    const tick = setInterval(() => {
      shown = Math.min(pct, shown + step);
      score.textContent = shown + '%';
      if (shown >= pct) clearInterval(tick);
    }, 25);
    if (passed) setTimeout(launchConfetti, 350);
  }
}

// ── Review items (used by the review screen and the result list) ──

function buildItem(q, label, opt) {
  const item = el('article', 'item');
  const head = el('div', 'item-head');
  head.appendChild(el('span', '', label + (q.multi ? ', select all that apply' : '')));
  if (opt.result) head.appendChild(el('span', opt.result.correct ? 'ok' : 'miss', opt.result.correct ? 'correct' : 'incorrect'));
  item.appendChild(head);

  const prompt = el('div', 'prompt');
  fillPrompt(prompt, q);
  item.appendChild(prompt);

  const answers = el('div', 'answers');
  answerLines(q, q.ans).forEach(line => answers.appendChild(el('p', '', line)));
  item.appendChild(answers);

  if (opt.result && !opt.result.correct) {
    const yours = el('div', 'yours');
    yours.appendChild(el('p', '', 'Your answer: ' + opt.result.picked.map(i => q.opts[i].k).join(', ')));
    item.appendChild(yours);
  }

  const details = el('details');
  details.appendChild(el('summary', '', 'Explanation'));
  details.appendChild(el('p', '', q.explain));
  const note = noteText(q, opt.extended);
  if (note) details.appendChild(el('p', 'flagnote', note));
  item.appendChild(details);
  return item;
}

// ── Review screen ───────────────────────────────────────

function questionNumber(bank, q) {
  return q.n || bank.indexOf(q) + 1;
}

function startReview(bank, extended) {
  S.review = { bank, extended };
  $('review-title').textContent = S.exam.code + ' ' + modeName(S.modeId).toLowerCase();
  $('review-filter').value = '';
  renderReview();
  show('review', S.exam.code + ' / ' + modeName(S.modeId).toLowerCase());
}

function renderReview() {
  const { bank, extended } = S.review;
  const term = $('review-filter').value.trim().toLowerCase();
  const hits = !term ? bank : bank.filter(q =>
    [q.q, q.q2 || '', q.code || '', q.explain, q.note || ''].concat(q.opts.map(o => o.t))
      .some(text => text.toLowerCase().includes(term)));

  $('review-count').textContent = term
    ? hits.length + ' of ' + bank.length + ' questions match.'
    : bank.length + ' questions.';

  const list = $('review-list');
  list.replaceChildren();
  if (!hits.length) {
    list.appendChild(el('p', 'empty', 'No question contains that text. Try a shorter word.'));
    return;
  }
  hits.forEach(q => list.appendChild(buildItem(q, 'Question ' + questionNumber(bank, q), { extended })));
}

// ── Flashcards ──────────────────────────────────────────

function startFlash(bank) {
  S.flash = { bank, deck: shuffled(bank.length), i: 0, shown: false };
  show('flash', S.exam.code + ' / ' + modeName(S.modeId).toLowerCase());
  renderCard();
}

function renderCard() {
  const f = S.flash;
  const q = f.bank[f.deck[f.i]];
  f.shown = false;
  $('flash-count').textContent = 'Card ' + (f.i + 1) + ' of ' + f.deck.length;
  $('flash-progress').style.width = ((f.i + 1) / f.deck.length * 100) + '%';
  fillPrompt($('flash-prompt'), q);

  const answers = $('flash-answer');
  answers.replaceChildren();
  answerLines(q, q.ans).forEach(line => answers.appendChild(el('p', '', line)));
  $('flash-explain').textContent = q.explain;
  setNote($('flash-note'), q, false);

  $('flash-back').hidden = true;
  $('flash-show').textContent = 'Show answer';
  window.scrollTo(0, 0);
}

function toggleCard() {
  const f = S.flash;
  f.shown = !f.shown;
  $('flash-back').hidden = !f.shown;
  $('flash-show').textContent = f.shown ? 'Hide answer' : 'Show answer';
}

function moveCard(delta) {
  const f = S.flash;
  f.i = (f.i + delta + f.deck.length) % f.deck.length;
  renderCard();
}

function shuffleCards() {
  const f = S.flash;
  f.deck = shuffled(f.bank.length);
  f.i = 0;
  renderCard();
}

// ── Full exam history (kept in this browser only) ───────

const HISTORY_KEY = 'splk_history_v2';

function loadHistory() {
  try {
    const all = JSON.parse(localStorage.getItem(HISTORY_KEY) || '{}');
    const legacy = localStorage.getItem('splk_history');     // scores saved before exams were split
    if (legacy && !all['2002']) all['2002'] = JSON.parse(legacy);
    return all && typeof all === 'object' ? all : {};
  } catch (e) {
    return {};
  }
}

function saveScore(examId, entry) {
  try {
    const all = loadHistory();
    entry.date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    all[examId] = [entry].concat(all[examId] || []).slice(0, 10);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(all));
  } catch (e) { /* storage unavailable: history is simply not kept */ }
}

function renderHistory() {
  const rows = loadHistory()[S.exam.id] || [];
  const wrap = $('hub-history-wrap');
  const table = $('hub-history');
  table.replaceChildren();
  wrap.hidden = rows.length === 0;
  rows.forEach(h => {
    const row = el('div', 'table-row');
    row.appendChild(el('span', '', h.date || ''));
    row.appendChild(el('span', h.pct >= TARGET ? 'pass' : 'fail', h.pct + '%'));
    row.appendChild(el('span', '', h.correct + ' / ' + h.total));
    row.appendChild(el('span', '', h.time || ''));
    table.appendChild(row);
  });
}

// ── Confetti (only after a passing score) ───────────────

function launchConfetti() {
  const canvas = $('confetti');
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.display = 'block';

  const css = getComputedStyle(document.documentElement);
  const colors = ['--accent', '--ink', '--ok'].map(v => css.getPropertyValue(v).trim() || '#E4570B');
  const pieces = Array.from({ length: 110 }, () => ({
    x: Math.random() * canvas.width,
    y: -10 - Math.random() * 220,
    s: 5 + Math.random() * 6,
    c: colors[Math.floor(Math.random() * colors.length)],
    vx: (Math.random() - 0.5) * 3,
    vy: 2 + Math.random() * 3,
    a: 1
  }));

  let frame = 0;
  (function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.05;
      if (frame > 80) p.a = Math.max(0, p.a - 0.012);
      if (p.y < canvas.height + 20 && p.a > 0) alive = true;
      ctx.globalAlpha = p.a;
      ctx.fillStyle = p.c;
      ctx.fillRect(p.x, p.y, p.s, p.s);
    });
    frame++;
    if (alive && frame < 200) requestAnimationFrame(draw);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); canvas.style.display = 'none'; }
  })();
}

// ── Keyboard ────────────────────────────────────────────

document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  let active = document.activeElement;
  if (active && active.offsetParent === null) active = null;   // focus left on a hidden control
  const tag = active ? active.tagName : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SUMMARY') return;

  if (S.screen === 'quiz') {
    const letter = e.key.length === 1 ? 'abcd'.indexOf(e.key.toLowerCase()) : -1;
    if (letter !== -1) { pick(letter); return; }
    if (e.key === 'Enter') {
      const onOption = active && active.classList && active.classList.contains('opt');
      if (tag === 'BUTTON' && !onOption) return;      // let the focused button do its own job
      e.preventDefault();
      if (!$('quiz-main').disabled) $('quiz-main').click();
    }
    return;
  }

  if (S.screen === 'flash') {
    if (e.key === 'ArrowRight') { moveCard(1); return; }
    if (e.key === 'ArrowLeft')  { moveCard(-1); return; }
    if (e.key === ' ' && tag !== 'BUTTON') { e.preventDefault(); toggleCard(); }
  }
});

// ── Wiring ──────────────────────────────────────────────

$('brand').addEventListener('click', goHome);
$('hub-back').addEventListener('click', goHome);
$('quiz-exit').addEventListener('click', exitQuiz);
$('quiz-main').addEventListener('click', () => { if (S.quiz.answered) nextQuestion(); else checkAnswer(); });
$('flash-exit').addEventListener('click', goHub);
$('flash-prev').addEventListener('click', () => moveCard(-1));
$('flash-next').addEventListener('click', () => moveCard(1));
$('flash-show').addEventListener('click', toggleCard);
$('flash-shuffle').addEventListener('click', shuffleCards);
$('review-back').addEventListener('click', goHub);
$('review-filter').addEventListener('input', renderReview);
$('result-hub').addEventListener('click', goHub);
$('result-retake').addEventListener('click', () => startMode(S.modeId));

renderHome();
