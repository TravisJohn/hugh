'use strict';

const app = document.querySelector('#app');
const deckById = new Map(decks.map((deck) => [deck.id, deck]));
const sessionPrefix = 'ml-recall:v1:session:';
const draftKey = 'ml-recall:v1:draft';
const savedDraftPrefix = 'ml-recall:v1:saved-draft:';
const soundKey = 'ml-recall:v1:reward-sound';
const deckKey = 'ml-recall:v1:deck';
const settingsPrefix = 'ml-recall:v1:settings:';
const letters = ['A', 'B', 'C', 'D'];
const awsDeckId = 'aws-mla-c02';
let currentDeckId = readSelectedDeck();
let pendingSelection = new Set();
let revealed = false;

function currentDeck() {
  return deckById.get(currentDeckId);
}

function deckDomains() {
  return currentDeck().domains;
}

function taskNames() {
  return new Map(deckDomains().flatMap((domain) => domain.tasks));
}

function cardMap() {
  return new Map(currentDeck().cards.map((card) => [card.id, card]));
}

function readSelectedDeck() {
  try {
    const id = localStorage.getItem(deckKey);
    if (deckById.has(id)) return id;
  } catch { /* Keep the original deck when storage cannot be read. */ }
  return awsDeckId;
}

function clampInt(value, min, max, fallback) {
  const number = Number(value);
  return Number.isInteger(number) ? Math.min(max, Math.max(min, number)) : fallback;
}

function deckSettings() {
  const pacing = currentDeck().pacing;
  if (!pacing) return null;
  const defaults = {
    lecturesCompleted: pacing.defaultLecturesCompleted,
    includeDp600: false,
    includeGaps: true,
  };
  try {
    const saved = JSON.parse(localStorage.getItem(settingsPrefix + currentDeckId));
    if (!saved || typeof saved !== 'object') return defaults;
    return {
      lecturesCompleted: clampInt(saved.lecturesCompleted, 0, pacing.lectureCount, defaults.lecturesCompleted),
      includeDp600: saved.includeDp600 === true,
      includeGaps: saved.includeGaps !== false,
    };
  } catch {
    return defaults;
  }
}

function saveDeckSettings(next) {
  const pacing = currentDeck().pacing;
  if (!pacing) return null;
  const settings = {
    lecturesCompleted: clampInt(next.lecturesCompleted, 0, pacing.lectureCount, pacing.defaultLecturesCompleted),
    includeDp600: next.includeDp600 === true,
    includeGaps: next.includeGaps !== false,
  };
  try {
    localStorage.setItem(settingsPrefix + currentDeckId, JSON.stringify(settings));
  } catch { /* The next session still uses the values kept in this call. */ }
  return settings;
}

function isEligible(card) {
  if (!card) return false;
  const pacing = currentDeck().pacing;
  if (!pacing) return true;
  const settings = deckSettings();
  if (card.gap) return settings.includeGaps;
  if (card.tag === 'DP-600' && !settings.includeDp600) return false;
  if (card.tag !== 'DP-700' && card.tag !== 'Both' && card.tag !== 'DP-600') return false;
  return Math.max(...card.lectures) <= settings.lecturesCompleted;
}

function eligibleCards() {
  return currentDeck().cards.filter(isEligible);
}

function answerLetters(answer) {
  return [...String(answer).matchAll(/[A-D]/g)].map((match) => match[0]);
}

function withDeckId(key, raw, store = localStorage) {
  if (!raw) return raw;
  try {
    const value = JSON.parse(raw);
    if (value && typeof value === 'object' && !value.deckId) {
      value.deckId = awsDeckId;
      const next = JSON.stringify(value);
      try { store.setItem(key, next); } catch { /* Reading still treats the record as the AWS deck. */ }
      return next;
    }
  } catch { /* Leave damaged JSON for the caller to skip. */ }
  return raw;
}
const dayFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const weekdayFormat = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const timeFormat = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const numberFormat = new Intl.NumberFormat();
const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
let soundEnabled = readSoundPreference();
let answerAudio;
let canSaveHistory = true;
const history = readHistory();
let active = readDraft() ?? newSession();
let view = 'practice';
let performanceView = 'overview';
let result = null;
let clockStarted = null;

function readSoundPreference() {
  try {
    return localStorage.getItem(soundKey) !== 'off';
  } catch {
    return true;
  }
}

function updateSoundButton() {
  const button = document.querySelector('[data-action="toggle-sound"]');
  if (!button) return;
  button.setAttribute('aria-pressed', String(soundEnabled));
  button.textContent = soundEnabled ? 'Sound on' : 'Sound off';
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  try {
    localStorage.setItem(soundKey, soundEnabled ? 'on' : 'off');
  } catch { /* Keep the preference in memory when storage is unavailable. */ }
  updateSoundButton();
}

function playAnswerSound(correct) {
  if (!soundEnabled || !AudioContextClass) return;
  try {
    const audio = (answerAudio ??= new AudioContextClass());
    const chime = () => {
      if (!soundEnabled || audio.state !== 'running') return;
      const now = audio.currentTime;
      const frequencies = correct ? [523.25, 659.25] : [392, 293.66];
      for (const [index, frequency] of frequencies.entries()) {
        const note = audio.createOscillator();
        const gain = audio.createGain();
        const start = now + index * 0.075;
        note.type = 'sine';
        note.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(correct ? 0.055 : 0.036, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
        note.connect(gain);
        gain.connect(audio.destination);
        note.onended = () => { note.disconnect(); gain.disconnect(); };
        note.start(start);
        note.stop(start + 0.19);
      }
    };
    if (audio.state === 'running') chime();
    else void audio.resume().then(chime).catch(() => {});
  } catch { /* Keep grading available when the browser cannot play sound. */ }
}

function readHistory() {
  const sessions = new Map();
  try {
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(sessionPrefix)) continue;
      try {
        const session = JSON.parse(withDeckId(key, localStorage.getItem(key)));
        if (session?.id && Array.isArray(session.answers)) sessions.set(session.id, session);
      } catch { /* A damaged record should not hide the rest of the history. */ }
    }
  } catch {
    canSaveHistory = false;
  }
  return sessions;
}

function optionsMatch(card, options) {
  if (!card || !Array.isArray(options)) return false;
  if (card.distractors) return options.includes(card.answer);
  if (card.type === 'short_recall') return options.length === 0;
  if (card.type === 'mcq') return options.includes(card.answer);
  if (card.type === 'choose_two') return answerLetters(card.answer).every((letter) => options.includes(letter));
  return false;
}

function parseDraft(raw) {
  try {
    const draft = JSON.parse(raw);
    if (!Array.isArray(draft?.deck) || !draft.deck.length || history.has(draft.id)) return null;
    if (!Array.isArray(draft.answers) || !Number.isInteger(draft.index) || draft.index < 0 || draft.index >= draft.deck.length) return null;
    if (draft.answers.length > draft.deck.length) return null;
    const deckId = draft.deckId || awsDeckId;
    const bank = deckById.get(deckId);
    const legacy = new Map((bank?.legacyCards ?? []).map((card) => [card.id, card]));
    const published = new Map((bank?.cards ?? []).map((card) => [card.id, card]));
    // Keep answered retries from older sessions, and move unanswered ones to the next session.
    const deck = draft.deck.filter(({ retry }, index) => !retry || index < draft.answers.length)
      .map(({ id, card, options, retry, review }) => ({
        card: card ?? published.get(id) ?? legacy.get(id),
        options, retry, review,
      }));
    if (deck.every(({ card, options }) => optionsMatch(card, options))) return { ...draft, deckId, deck };
  } catch { /* The session can still run when browser storage is unavailable. */ }
  return null;
}

function readDraft(deckId = currentDeckId) {
  let tabDraft = null;
  try {
    tabDraft = parseDraft(withDeckId(draftKey, sessionStorage.getItem(draftKey), sessionStorage));
  } catch { /* Fall back to the saved browser draft. */ }
  if (tabDraft && tabDraft.deckId !== deckId) tabDraft = null;
  try {
    const saved = Object.keys(localStorage).filter((key) => key.startsWith(savedDraftPrefix))
      .map((key) => parseDraft(withDeckId(key, localStorage.getItem(key))))
      .filter((draft) => draft && draft.deckId === deckId);
    if (tabDraft?.answers.length) {
      const shared = saved.find(({ id }) => id === tabDraft.id);
      return shared && shared.answers.length >= tabDraft.answers.length ? shared : tabDraft;
    }
    return saved.sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? tabDraft;
  } catch {
    return tabDraft;
  }
}

function saveDraft() {
  if (active?.answers.length) {
    try {
      const key = savedDraftPrefix + active.id;
      const saved = parseDraft(localStorage.getItem(key));
      if (!history.has(active.id) && (!saved || saved.answers.length < active.answers.length)) {
        localStorage.setItem(key, JSON.stringify({ ...active, updatedAt: Date.now() }));
      }
    } catch {
      canSaveHistory = false;
    }
  }
  try {
    if (active?.deck.length) sessionStorage.setItem(draftKey, JSON.stringify(active));
    else sessionStorage.removeItem(draftKey);
  } catch { /* Current answers remain in memory. */ }
}

function syncSavedDraft() {
  try {
    const saved = parseDraft(localStorage.getItem(savedDraftPrefix + active.id));
    if (saved && saved.answers.length > active.answers.length) {
      active = saved;
      clockStarted = null;
      return true;
    }
  } catch { /* Continue with the current draft if storage is unavailable. */ }
  return false;
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function newSession(task = null) {
  const seen = new Map();
  const missed = new Map();
  const known = cardMap();
  const pool = eligibleCards();
  for (const session of allSessions().reverse()) {
    for (const answer of session.answers) {
      if (!answer.retry) seen.set(answer.cardId, (seen.get(answer.cardId) ?? 0) + 1);
      missed.delete(answer.cardId);
      if (!answer.correct) missed.set(answer.cardId, answer);
    }
  }
  const reviewCards = [...missed.keys()].map((id) => known.get(id))
    .filter((card) => isEligible(card) && (!task || card.task === task)).slice(0, 12);
  const reviewIds = new Set(reviewCards.map(({ id }) => id));
  const leastPractised = (taskId) => shuffled(pool.filter((card) => card.task === taskId))
    .filter(({ id }) => !reviewIds.has(id))
    .sort((a, b) => (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0));
  const firstAws = currentDeckId === awsDeckId && !task && !allSessions().length;

  let selection;
  if (task) {
    selection = leastPractised(task);
  } else if (firstAws) {
    const starters = ['s3', 'hnsw', 'roc-auc'].map((id) => known.get(id));
    const touched = new Set(starters.map((card) => card.task));
    const remaining = [...taskNames().keys()].filter((key) => !touched.has(key));
    selection = [...starters, ...shuffled(remaining).map((key) => pool.find((card) => card.task === key))];
  } else if (currentDeckId === awsDeckId) {
    const reviewedTasks = new Set(reviewCards.map((card) => card.task));
    const taskOrder = shuffled([...taskNames().keys()])
      .sort((a, b) => Number(reviewedTasks.has(a)) - Number(reviewedTasks.has(b)));
    selection = taskOrder.map((key) => leastPractised(key)[0]).filter(Boolean);
  } else {
    selection = shuffled(pool.filter(({ id }) => !reviewIds.has(id)))
      .sort((a, b) => (seen.get(a.id) ?? 0) - (seen.get(b.id) ?? 0));
  }
  const sessionCards = [...reviewCards, ...selection].filter(Boolean).slice(0, firstAws ? 13 : 12);
  return {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    deckId: currentDeckId,
    task, index: 0, answers: [], elapsedMs: 0,
    deck: sessionCards.map((card) => {
      const review = reviewIds.has(card.id);
      if (card.distractors) {
        const options = shuffled([card.answer, ...card.distractors]);
        const lastPosition = review ? missed.get(card.id).correctOptionIndex : undefined;
        if (options[lastPosition] === card.answer) {
          const adjacent = (lastPosition + 1) % options.length;
          [options[lastPosition], options[adjacent]] = [options[adjacent], options[lastPosition]];
        }
        return { card, options, review };
      }
      if (card.type === 'short_recall') return { card, options: [], review };
      // Letter answers stay in A–D order so the letter on the button is the answer letter.
      return { card, options: ['A', 'B', 'C', 'D'], review };
    }),
  };
}

function startClock() {
  if (active && view === 'practice' && !document.hidden && clockStarted === null) clockStarted = performance.now();
}

function pauseClock() {
  if (active && clockStarted !== null) active.elapsedMs += performance.now() - clockStarted;
  clockStarted = null;
  saveDraft();
}

function elapsed() {
  return (active?.elapsedMs ?? 0) + (clockStarted === null ? 0 : performance.now() - clockStarted);
}

function duration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateClock() {
  const timer = document.querySelector('#timer');
  if (timer) timer.textContent = duration(elapsed());
}

function localDay(date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((value) => String(value).padStart(2, '0')).join('-');
}

function finishActive() {
  if (!active) return null;
  const alreadyFinished = history.get(active.id);
  if (alreadyFinished) {
    active = null;
    clockStarted = null;
    saveDraft();
    return alreadyFinished;
  }
  syncSavedDraft();
  pauseClock();
  const now = new Date();
  const finished = {
    id: active.id, deckId: active.deckId || currentDeckId, finishedAt: now.toISOString(), day: localDay(now), task: active.task,
    totalCards: active.deck.filter(({ retry }) => !retry).length,
    answers: active.answers, elapsedMs: active.elapsedMs,
  };
  if (finished.answers.length) {
    history.set(finished.id, finished);
    try {
      localStorage.setItem(sessionPrefix + finished.id, JSON.stringify(finished));
      localStorage.removeItem(savedDraftPrefix + finished.id);
    } catch {
      canSaveHistory = false;
    }
  }
  active = null;
  saveDraft();
  return finished;
}

function canGrade() {
  if (view !== 'practice' || !active?.deck.length || active.answers[active.index]) return false;
  if (history.has(active.id)) {
    showResult(finishActive());
    return false;
  }
  if (syncSavedDraft()) {
    showPractice(false);
    return false;
  }
  return true;
}

function displayOption(card, choice) {
  return card.options?.[choice] ? `${choice}. ${card.options[choice]}` : choice;
}

function formatLetters(card, chosen) {
  return chosen.map((letter) => displayOption(card, letter)).join('; ');
}

function recordAnswer(entry, choice, answer, correct, correctOptionIndex) {
  const { id, task, domain, prompt, explanation } = entry.card;
  const saved = {
    cardId: id, task, domain, prompt, choice, answer, explanation, correct,
    review: entry.review === true, correctOptionIndex,
  };
  if (entry.card.whyNot) saved.whyNot = entry.card.whyNot;
  if (entry.card.sourceUrl) saved.sourceUrl = entry.card.sourceUrl;
  active.answers.push(saved);
  playAnswerSound(correct);
  pendingSelection = new Set();
  revealed = false;
  if (active.index === active.deck.length - 1) {
    showResult(finishActive());
    return;
  }
  active.index += 1;
  pauseClock();
  startClock();
  draw('#question-title');
}

function grade(index) {
  if (!canGrade()) return;
  const entry = active.deck[active.index];
  if (entry.card.type === 'choose_two' || entry.card.type === 'short_recall') return;
  const choice = entry.options[index];
  if (choice === undefined) return;
  recordAnswer(entry, displayOption(entry.card, choice), displayOption(entry.card, entry.card.answer),
    choice === entry.card.answer, entry.options.indexOf(entry.card.answer));
}

function toggleOption(index) {
  if (view !== 'practice' || !active?.deck.length || active.answers[active.index]) return;
  const entry = active.deck[active.index];
  if (entry?.card.type !== 'choose_two' || !entry.options[index]) return;
  if (pendingSelection.has(index)) pendingSelection.delete(index);
  else if (pendingSelection.size < 2) pendingSelection.add(index);
  draw();
}

function submitMulti() {
  if (!canGrade()) return;
  const entry = active.deck[active.index];
  if (entry.card.type !== 'choose_two' || pendingSelection.size !== 2) return;
  const selected = [...pendingSelection].map((index) => entry.options[index]).sort();
  const expected = answerLetters(entry.card.answer).sort();
  const correct = selected.length === expected.length && selected.every((letter, index) => letter === expected[index]);
  recordAnswer(entry, formatLetters(entry.card, selected), formatLetters(entry.card, expected), correct, -1);
}

function revealAnswer() {
  const entry = active?.deck[active.index];
  if (view !== 'practice' || entry?.card.type !== 'short_recall' || active.answers[active.index]) return;
  revealed = true;
  draw('#question-title');
}

function selfGrade(correct) {
  if (!canGrade()) return;
  const entry = active.deck[active.index];
  if (entry.card.type !== 'short_recall' || !revealed) return;
  recordAnswer(entry, correct ? 'Marked right' : 'Marked wrong', entry.card.answer, correct === true, -1);
}

function showResult(session) {
  pauseClock();
  result = session;
  view = 'result';
  draw('#page-title');
}

const escape = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function heading(title, subtitle, label = '') {
  return `<div class="page-heading">
    ${label ? `<span class="eyebrow">${label}</span>` : ''}
    <h1 id="page-title" tabindex="-1">${title}</h1>
    <p>${subtitle}</p>
  </div>`;
}

function taskLabel(card) {
  if (!String(card.task).startsWith('gap-')) return card.task;
  return {
    'gap-lifecycle': 'Git and release',
    'gap-security': 'Security',
    'gap-optimize': 'Monitoring',
    'gap-mirroring': 'Mirroring',
    'gap-streaming': 'Streaming',
  }[card.task] ?? taskNames().get(card.task);
}

function scopeNote() {
  const pacing = currentDeck().pacing;
  if (!pacing) return '';
  const settings = deckSettings();
  const tags = settings.includeDp600 ? 'Includes questions tagged DP-700, DP-600, or Both.' : 'Includes questions tagged DP-700 or Both.';
  const gaps = settings.includeGaps ? 'Exam-gap cards are on.' : 'Exam-gap cards are off.';
  return `<p class="summary-note">Through lecture ${settings.lecturesCompleted} of ${pacing.lectureCount}. ${tags} ${gaps} Adjust scope in Progress; it applies to the next session.</p>`;
}

function questionBody(item, previous) {
  const { card } = item;
  const status = previous
    ? `${previous.correct
      ? '<strong class="right">Previous answer correct</strong>'
      : `<strong class="wrong">Previous answer incorrect.</strong> The correct answer was ${escape(previous.answer)}.`}`
    : card.type === 'choose_two'
      ? 'Select exactly two answers, then submit<span class="keyboard-hint"> · A–D, Enter</span>'
      : card.type === 'short_recall'
        ? (revealed ? 'Mark whether you recalled it<span class="keyboard-hint"> · Y or N</span>' : 'Recall the answer, then reveal it.')
        : 'Choose one answer<span class="keyboard-hint"> · A–D</span>';
  if (card.type === 'short_recall') {
    return `${revealed
      ? `<p class="recall-answer"><strong>${escape(card.answer)}</strong></p>
        <div class="summary-actions">
          <button class="button primary" type="button" data-action="self-grade" data-correct="true">I was right</button>
          <button class="button" type="button" data-action="self-grade" data-correct="false">I was wrong</button>
        </div>`
      : '<button class="button primary" type="button" data-action="reveal">Reveal answer</button>'}
      <p class="question-status"${previous ? ' id="previous-answer"' : ''}>${status}</p>`;
  }
  const chooseTwo = card.type === 'choose_two';
  return `<div class="options" role="group" aria-label="Answer choices">
    ${item.options.map((choice, option) => {
      const letter = card.options ? choice : letters[option];
      const text = card.options ? card.options[choice] : choice;
      const pressed = chooseTwo && pendingSelection.has(option) ? ' aria-pressed="true"' : '';
      return `<button class="option" type="button" data-action="${chooseTwo ? 'toggle' : 'answer'}" data-index="${option}"${pressed}>
            <span aria-hidden="true">${escape(letter)}</span><span>${escape(text)}</span>
          </button>`;
    }).join('')}
  </div>
  ${chooseTwo ? `<div class="summary-actions"><button class="button primary" type="button" data-action="submit"${pendingSelection.size === 2 ? '' : ' disabled'}>Submit two answers</button></div>` : ''}
  <p class="question-status"${previous ? ' id="previous-answer"' : ''}>${status}</p>`;
}

function practiceMarkup() {
  if (!active.deck.length) {
    return `
      ${heading('Practice', currentDeck().blurb)}
      ${scopeNote()}
      <p class="panel empty-state">No cards match this scope. In Progress, raise the lecture limit or turn a filter back on, then start a new session.</p>`;
  }
  const { deck, index, answers, task } = active;
  const item = deck[index];
  const { card } = item;
  const domain = deckDomains().find(({ id }) => id === card.domain);
  const previous = answers[index - 1];
  return `
    <div class="practice-heading">
    ${heading('Practice', task ? `Focus drill · ${taskNames().get(task)}` : currentDeck().blurb, task ? 'Focused practice' : 'Mixed practice')}
    ${AudioContextClass ? `<button class="sound-toggle" type="button" data-action="toggle-sound" aria-label="Answer sounds" aria-pressed="${soundEnabled}">${soundEnabled ? 'Sound on' : 'Sound off'}</button>` : ''}
    </div>
    ${scopeNote()}
    <div class="session-toolbar">
      <div class="toolbar-stats">
        <span class="count">Card ${index + 1} of ${deck.length}</span>
        <span class="clock" role="timer" aria-label="Elapsed session time"><i aria-hidden="true" class="clock-icon"></i><span id="timer">${duration(elapsed())}</span></span>
      </div>
      <div class="toolbar-actions"><button class="button" type="button" data-action="finish">Finish session</button></div>
    </div>
    <ol class="track" aria-hidden="true">${deck.map((_, step) => `<li class="${step < answers.length ? 'done' : step === index ? 'now' : ''}"></li>`).join('')}</ol>
    <article class="panel question" aria-labelledby="question-title">
      <header class="question-head">
        <p class="question-meta"><span class="domain-pill">${escape(taskLabel(card))}</span> ${escape(domain.name)}${card.tag ? ` <span class="domain-pill">${escape(card.tag)}</span>` : ''}${item.review ? ' <span class="domain-pill">Review</span>' : ''}</p>
        <h2 id="question-title" tabindex="-1"${previous ? ' aria-describedby="previous-answer"' : ''}>${escape(card.prompt)}</h2>
      </header>
      <div class="question-body">
        ${questionBody(item, previous)}
      </div>
    </article>`;
}

function tally(answers) {
  const firstAttempts = answers.filter(({ retry }) => !retry);
  return { total: firstAttempts.length, correct: firstAttempts.filter(({ correct }) => correct).length };
}

function percentage({ total, correct }) {
  return total ? Math.round(correct * 100 / total) : 0;
}

function accuracy(score) {
  return score.total ? `${percentage(score)}%` : '—';
}

function summaryStats(answers, thirdLabel, thirdValue) {
  const score = tally(answers);
  return `<div class="stats">
    <div class="stat"><strong>${accuracy(score)}</strong><span>Accuracy</span></div>
    <div class="stat"><strong>${score.correct} / ${score.total}</strong><span>Correct / answered</span></div>
    <div class="stat"><strong>${thirdValue}</strong><span>${thirdLabel}</span></div>
  </div>`;
}

function scoreText(answers) {
  const score = tally(answers);
  return score.total
    ? `<span class="score">${score.correct}/${score.total} · ${accuracy(score)}</span>`
    : '<span class="score empty">Unpractised</span>';
}

function domainBreakdown(answers, allowDrills) {
  return `<div class="panel breakdown">${deckDomains().map((domain) => `
    <details class="domain-row">
      <summary>
        <span class="row-label">${escape(domain.name)} ${allowDrills && domain.weight ? `<small>${domain.weight}% of exam</small>` : ''}</span>
        ${scoreText(answers.filter((answer) => answer.domain === domain.id))}
      </summary>
      <ul class="task-list">${domain.tasks.map(([id, name]) => `<li>
        <span><strong>${id}</strong> ${escape(name)}</span>
        <span class="task-result">${scoreText(answers.filter((answer) => answer.task === id))}
          ${allowDrills ? `<button class="drill" type="button" data-action="drill" data-task="${id}" aria-label="${active?.answers.length ? 'Save session and drill' : 'Drill'} ${escape(name)}">Drill</button>` : ''}
        </span>
      </li>`).join('')}</ul>
    </details>`).join('')}</div>`;
}

function allSessions() {
  return [...history.values()]
    .filter((session) => (session.deckId || awsDeckId) === currentDeckId)
    .sort((a, b) => b.finishedAt.localeCompare(a.finishedAt));
}

function deckName(session) {
  return taskNames().get(session.task) ?? 'Mixed practice';
}

function displayDay(day) {
  return dayFormat.format(new Date(`${day}T12:00:00`));
}

function sessionHistory(sessions) {
  if (!sessions.length) return '<p class="panel empty-state">Finish a session after answering at least one card to see it here.</p>';
  return `<ul class="panel history-list">${sessions.map((session) => `<li>
    <button type="button" class="history-line" data-action="session" data-id="${escape(session.id)}">
      <span><strong>${escape(deckName(session))}</strong><small>${displayDay(session.day)} · ${timeFormat.format(new Date(session.finishedAt))} · ${duration(session.elapsedMs)}</small></span>
      ${scoreText(session.answers)}
    </button>
  </li>`).join('')}</ul>`;
}

function sessionsByDay(sessions) {
  const days = new Map();
  for (const session of sessions) {
    const entries = days.get(session.day) ?? [];
    entries.push(session);
    days.set(session.day, entries);
  }
  return days;
}

function dailyHistory(sessions) {
  if (!sessions.length) return '<p class="panel empty-state">Daily scores appear after you finish your first scored session.</p>';
  const days = sessionsByDay(sessions);
  return `<ul class="panel history-list">${[...days.entries()].sort(([a], [b]) => b.localeCompare(a)).map(([day, entries]) => `<li class="history-line">
    <span><strong>${displayDay(day)}</strong><small>${entries.length} ${entries.length === 1 ? 'session' : 'sessions'}</small></span>
    ${scoreText(entries.flatMap((session) => session.answers))}
  </li>`).join('')}</ul>`;
}

function activityChart(sessions) {
  const byDay = sessionsByDay(sessions);
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6 + index, 12);
    const entries = byDay.get(localDay(date)) ?? [];
    return { date, ...tally(entries.flatMap((session) => session.answers)) };
  });
  const maximum = Math.max(1, ...days.map(({ total }) => total));
  return `<section class="panel dashboard-panel" aria-labelledby="activity-title">
    <h2 id="activity-title">Practice activity</h2>
    <p class="dashboard-caption">First attempts in the last 7 days</p>
    <ul class="activity-legend" aria-label="Chart legend">
      <li><i class="key-correct" aria-hidden="true"></i>Correct</li>
      <li><i class="key-incorrect" aria-hidden="true"></i>Incorrect</li>
    </ul>
    <ul class="activity-chart" aria-label="Answers by day">${days.map(({ date, total, correct }, index) => {
      const label = `${dayFormat.format(date)}: ${total} answered, ${correct} correct`;
      return `<li class="${index === days.length - 1 ? 'today' : ''}" title="${escape(label)}">
        <span class="visually-hidden">${escape(label)}</span>
        <div class="activity-plot" aria-hidden="true">
          <span class="activity-stack" style="--height: ${100 * total / maximum}%; --correct: ${total ? 100 * correct / total : 0}%">
            ${total ? `<b>${numberFormat.format(total)}</b>` : ''}
          </span>
        </div>
        <span class="activity-day" aria-hidden="true">${escape(weekdayFormat.format(date))}</span>
      </li>`;
    }).join('')}</ul>
    ${days.every(({ total }) => !total) ? `<p class="dashboard-caption activity-empty">${sessions.length ? 'No answers in the last 7 days.' : 'Your completed sessions will appear here.'}</p>` : ''}
  </section>`;
}

function progressOverview(sessions, answers) {
  const score = tally(answers);
  const seen = new Set(answers.map(({ cardId }) => cardId).filter((id) => cardMap().has(id)));
  return `<section class="progress-metrics" aria-label="Overall performance">
    <article class="panel progress-metric accuracy-metric">
      <div><h2>Overall accuracy</h2><strong>${accuracy(score)}</strong>
        <p>${numberFormat.format(score.correct)} correct of ${numberFormat.format(score.total)} answered</p></div>
      <div class="accuracy-ring" aria-hidden="true" style="--score: ${percentage(score)}%"></div>
    </article>
    <article class="panel progress-metric">
      <h2>Cards practised</h2><strong>${numberFormat.format(seen.size)} <small>/ ${numberFormat.format(currentDeck().cards.length)}</small></strong>
      <p>Unique cards answered</p>
    </article>
    <article class="panel progress-metric">
      <h2>Completed sessions</h2><strong>${numberFormat.format(sessions.length)}</strong>
      ${sessions.length ? `<p>Last practised ${displayDay(sessions[0].day)}</p>` : ''}
    </article>
  </section>
  <div class="dashboard-grid">
    ${activityChart(sessions)}
    <section class="panel dashboard-panel" aria-labelledby="accuracy-title">
      <h2 id="accuracy-title">Domain accuracy</h2>
      <p class="dashboard-caption">Correct answers across completed sessions</p>
      <ul class="accuracy-list">${deckDomains().map(({ id, name }) => {
        const rows = answers.filter((answer) => answer.domain === id);
        return `<li class="accuracy-row">
          <div><span>${escape(name)}</span>${scoreText(rows)}</div>
          <span class="accuracy-track" aria-hidden="true" style="--score: ${percentage(tally(rows))}%"><i></i></span>
        </li>`;
      }).join('')}</ul>
    </section>
  </div>`;
}

function progressMarkup() {
  const sessions = allSessions();
  const answers = sessions.flatMap((session) => session.answers);
  const inProgress = active ? tally(active.answers).total : 0;
  const choices = [['overview', 'Overview'], ['domains', 'Domains'], ['days', 'Days'], ['sessions', 'Sessions']];
  const detail = performanceView === 'overview' ? progressOverview(sessions, answers)
    : performanceView === 'domains' ? domainBreakdown(answers, true)
    : performanceView === 'days' ? dailyHistory(sessions) : sessionHistory(sessions);
  return `
    ${heading('Progress', 'Review first-attempt accuracy by domain, task, day or session.')}
    ${scopeControls()}
    ${inProgress ? `<section class="panel resume-panel" aria-label="Session in progress">
      <div><strong>Session in progress</strong><p>${inProgress} ${inProgress === 1 ? 'card' : 'cards'} answered</p></div>
      <button class="button" type="button" data-action="practice">Resume session</button>
    </section>` : ''}
    <section aria-label="Performance breakdown">
      <div class="performance-switch" role="group" aria-label="Breakdown view">${choices.map(([id, label]) => `
        <button class="button" type="button" data-action="breakdown" data-value="${id}" aria-pressed="${performanceView === id}">${label}</button>`).join('')}</div>
      ${active?.answers.length && performanceView === 'domains' ? '<p class="summary-note drill-note">Starting a drill saves your current answers as a session.</p>' : ''}
      ${detail}
      ${canSaveHistory ? '' : '<p class="summary-note">Progress is available for this visit only.</p>'}
    </section>`;
}

function reviewOverview(answers) {
  const reviews = answers.filter(({ review, retry }) => review || retry);
  const lastAnswers = new Map(answers.map((answer) => [answer.cardId, answer]));
  const known = cardMap();
  const queued = [...lastAnswers.values()].filter((answer) => !answer.correct && isEligible(known.get(answer.cardId)));
  if (!reviews.length && !queued.length) return '';
  const missedAgain = reviews.filter(({ correct }) => !correct);
  return `<section aria-labelledby="retry-title">
    <h2 class="section-title" id="retry-title">Missed-card review</h2>
    <div class="panel summary-panel retry-panel">
      ${reviews.length ? `<p><strong>${reviews.length - missedAgain.length} of ${reviews.length} correct on review</strong></p>` : ''}
      ${queued.length ? `<p>${queued.length} ${queued.length === 1 ? 'card queued' : 'cards queued'} for the next session.</p>` : ''}
      ${missedAgain.length ? `<h3 class="wrong">Missed again</h3>
        <ul>${missedAgain.map((answer) => `<li>${escape(answer.prompt)}<small>Correct answer: ${escape(answer.answer)}</small></li>`).join('')}</ul>` : ''}
    </div>
  </section>`;
}

function resultMarkup() {
  const { answers, elapsedMs, totalCards } = result;
  const answered = tally(answers).total;
  const description = answered ? `${escape(deckName(result))} · ${answered} of ${totalCards} cards answered` : 'You finished before answering a card.';
  return `
    ${heading('Session results', description)}
    <section class="panel summary-panel" aria-label="Session performance">
      ${summaryStats(answers, 'Elapsed time', duration(elapsedMs))}
      <p class="summary-note">${answered ? 'Accuracy is based on your first answer to each card.' : 'Answer a card to record a score.'}</p>
      <div class="summary-actions">
        <button class="button primary" type="button" data-action="new">${active ? 'Resume practice' : 'New session'}</button>
        <button class="button" type="button" data-action="progress">View progress</button>
      </div>
    </section>
    ${reviewOverview(answers)}
    ${answers.length ? `<section aria-labelledby="session-breakdown">
      <h2 class="section-title" id="session-breakdown">Session breakdown</h2>
      ${domainBreakdown(answers, false)}
    </section>
    <section aria-labelledby="review-title">
      <h2 class="section-title review-title" id="review-title">Review answers</h2>
      <div class="panel breakdown">${answers.map((answer) => `<details class="review-row">
        <summary><span>${answer.review || answer.retry ? '<small class="retry-label">Review</small> ' : ''}${escape(answer.prompt)}</span><span class="score ${answer.correct ? 'right' : 'wrong'}">${answer.correct ? 'Correct' : 'Incorrect'}</span></summary>
        <div class="review-copy">
          ${answer.correct ? '' : `<p>Your answer · ${escape(answer.choice)}</p>`}
          <p><strong>${escape(answer.answer)}</strong>${answer.explanation ? ` · ${escape(answer.explanation)}` : ''}</p>
          ${answer.whyNot ? `<p>${escape(answer.whyNot)}</p>` : ''}
          ${answer.sourceUrl ? `<p><a href="${escape(answer.sourceUrl)}" target="_blank" rel="noopener noreferrer">Microsoft Learn</a></p>` : ''}
        </div>
      </details>`).join('')}</div>
    </section>` : ''}`;
}

function scopeControls() {
  const pacing = currentDeck().pacing;
  if (!pacing) return '';
  const settings = deckSettings();
  return `<section class="panel scope-panel" aria-label="Practice scope">
    <h2>Practice scope</h2>
    <p class="dashboard-caption">Course cards are eligible when their highest lecture is within the lectures you have completed. DP-700 and Both are on by default. Exam-gap cards are not tied to a lecture, because the course does not teach them, so they stay on unless you turn them off. Changes apply the next time a session starts.</p>
    <div class="scope-controls">
      <label>Lectures completed
        <input type="number" min="0" max="${pacing.lectureCount}" step="1" data-setting="lecturesCompleted" value="${settings.lecturesCompleted}">
        <span>of ${pacing.lectureCount}</span>
      </label>
      <label class="check-label"><input type="checkbox" data-setting="includeDp600"${settings.includeDp600 ? ' checked' : ''}> Include DP-600 questions</label>
      <label class="check-label"><input type="checkbox" data-setting="includeGaps"${settings.includeGaps ? ' checked' : ''}> Include exam-gap cards</label>
    </div>
    <button class="button" type="button" data-action="restart">Apply and start a new session</button>
  </section>`;
}

function updateChrome() {
  const deck = currentDeck();
  document.title = `ML Recall · ${deck.title}`;
  const brand = document.querySelector('#brand-subtitle');
  if (brand) brand.textContent = deck.brand;
  const note = document.querySelector('#exam-note');
  if (note) note.textContent = deck.badgeNote;
  const guide = document.querySelector('#guide-link');
  if (guide) {
    guide.href = deck.guideUrl;
    guide.innerHTML = `${escape(deck.guideName)} <span aria-hidden="true">↗</span>`;
  }
  const picker = document.querySelector('#deck-picker');
  if (picker) picker.value = currentDeckId;
}

function switchDeck(id) {
  if (!deckById.has(id) || id === currentDeckId) return;
  pauseClock();
  currentDeckId = id;
  try { localStorage.setItem(deckKey, id); } catch { /* The choice still applies for this visit. */ }
  result = null;
  pendingSelection = new Set();
  revealed = false;
  clockStarted = null;
  active = readDraft() ?? newSession();
  showPractice();
}

function draw(focusSelector) {
  updateChrome();
  app.classList.toggle('app-progress', view === 'progress');
  app.innerHTML = view === 'practice' ? practiceMarkup() : view === 'progress' ? progressMarkup() : resultMarkup();
  for (const button of document.querySelectorAll('.nav-button')) {
    const current = view === 'result' ? (active ? 'progress' : 'practice') : view;
    if (button.dataset.action === current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  if (focusSelector) document.querySelector(focusSelector)?.focus();
}

function showPractice(focus = true) {
  if (!active || (!active.deck.length && !active.answers.length)) active = readDraft() ?? newSession();
  pendingSelection = new Set();
  revealed = false;
  if (!active.deck.length) {
    view = 'practice';
    clockStarted = null;
    draw(focus ? '#page-title' : undefined);
    return;
  }
  if (active.answers.length === active.deck.length) {
    showResult(finishActive());
    return;
  }
  // Resume older drafts at the next unanswered card.
  active.index = active.answers.length;
  view = 'practice';
  startClock();
  saveDraft();
  draw(focus ? '#page-title' : undefined);
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  switch (button.dataset.action) {
    case 'toggle-sound': toggleSound(); break;
    case 'answer':
      if (app.contains(button)) grade(Number(button.dataset.index));
      break;
    case 'toggle':
      if (app.contains(button)) toggleOption(Number(button.dataset.index));
      break;
    case 'submit':
      if (app.contains(button)) submitMulti();
      break;
    case 'reveal':
      if (app.contains(button)) revealAnswer();
      break;
    case 'self-grade':
      if (app.contains(button)) selfGrade(button.dataset.correct === 'true');
      break;
    case 'restart':
      finishActive();
      pendingSelection = new Set();
      revealed = false;
      active = newSession();
      showPractice();
      break;
    case 'finish': showResult(finishActive()); break;
    case 'practice':
    case 'new':
      if (view !== 'practice') showPractice();
      break;
    case 'progress':
      if (view === 'progress') break;
      pauseClock();
      view = 'progress';
      draw('#page-title');
      break;
    case 'breakdown':
      performanceView = button.dataset.value;
      draw(`[data-value="${performanceView}"]`);
      break;
    case 'session':
      showResult(history.get(button.dataset.id));
      break;
    case 'drill':
      finishActive();
      active = newSession(button.dataset.task);
      showPractice();
      break;
  }
});

document.addEventListener('keydown', (event) => {
  if (view !== 'practice' || !active?.deck.length || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
  const entry = active.deck[active.index];
  if (!entry || active.answers[active.index]) return;
  if (entry.card.type === 'short_recall') {
    if (!revealed) return;
    const key = event.key.toLowerCase();
    if (key === 'y' || key === 'n') {
      event.preventDefault();
      selfGrade(key === 'y');
    }
    return;
  }
  if (entry.card.type === 'choose_two') {
    const option = entry.options.indexOf(event.key.toUpperCase());
    if (option >= 0) {
      event.preventDefault();
      toggleOption(option);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      submitMulti();
    }
    return;
  }
  if (entry.card.options) {
    const option = entry.options.indexOf(event.key.toUpperCase());
    if (option >= 0) {
      event.preventDefault();
      grade(option);
    }
    return;
  }
  const index = letters.indexOf(event.key.toUpperCase());
  if (index >= 0) {
    event.preventDefault();
    grade(index);
  }
});

document.addEventListener('change', (event) => {
  const name = event.target?.dataset?.setting;
  if (!name || !currentDeck().pacing) return;
  const settings = deckSettings();
  if (name === 'lecturesCompleted') settings.lecturesCompleted = event.target.value;
  if (name === 'includeDp600') settings.includeDp600 = event.target.checked === true;
  if (name === 'includeGaps') settings.includeGaps = event.target.checked === true;
  const saved = saveDeckSettings(settings);
  if (name === 'lecturesCompleted' && saved) event.target.value = saved.lecturesCompleted;
  if (view === 'progress') draw();
});

document.querySelector('#deck-picker')?.addEventListener?.('change', (event) => switchDeck(event.target.value));

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseClock();
  else startClock();
  updateClock();
});
window.addEventListener('pagehide', pauseClock);
window.addEventListener('pageshow', startClock);
window.addEventListener('storage', (event) => {
  if (event.key === null || event.key === soundKey) {
    soundEnabled = readSoundPreference();
    updateSoundButton();
  }
  if (event.key === null || event.key.startsWith(sessionPrefix)) {
    const latest = readHistory();
    history.clear();
    for (const [id, session] of latest) history.set(id, session);
    if (view === 'practice' && active && history.has(active.id)) {
      showResult(finishActive());
      return;
    }
    if (view === 'progress') draw();
  }
});
setInterval(updateClock, 250);
showPractice(false);
