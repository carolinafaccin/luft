// The screen of the lessons. It has a board of its own, so the game is never touched.
import { createBoard } from './board.js';
import { LESSONS } from './lessons.js';
import { attempt, begin, hint } from './lesson.js';
import { inCheck, squareOf } from './rules.js';

const $ = (id) => document.getElementById(id);
const ALL = LESSONS.flatMap((g) => g.lessons);
const SHOW = { hints: true, last: true, check: true, coordinates: true, flipped: false };
const TICK = '<svg viewBox="0 0 24 24" role="img" aria-label="Done"><path d="M5 13l4.5 4.5L19 7.5"/></svg>';

export function setUpLessons({ load, store, sound }) {
  const stored = load('learned'), learned = new Set(Array.isArray(stored) ? stored : []);
  let lesson = ALL[0], at = 0, state = begin(lesson.steps[0]);
  const board = createBoard($('lesson-board'), {
    position: () => state.pos,
    over: () => state.done,
    last: () => state.last,
    show: () => SHOW,
    turned: () => false,
    move,
  });

  function reply(text, done = false) {
    $('reply').textContent = text;
    $('page').classList.toggle('done', done);
    if (text) $('page').scrollTop = $('page').scrollHeight;
  }
  function draw() {
    board.clear();
    board.draw();
    board.mark('shown', []);
    $('show').hidden = state.done;
    $('next').hidden = !state.done;
  }
  function startStep() {
    const step = lesson.steps[at];
    state = begin(step);
    $('lesson-title').textContent = lesson.title;
    $('step').textContent = `${at + 1} of ${lesson.steps.length}`;
    $('say').textContent = step.say;
    $('next').textContent = at + 1 < lesson.steps.length ? 'Next' : lesson === ALL.at(-1) ? 'Finish' : 'Next lesson';
    reply('');
    draw();
    board.mark('goal', step.reach && !step.unmarked ? [squareOf(step.reach)] : []);
    $('page').scrollTop = 0;
  }
  function move(m) {
    const captured = Boolean(state.pos.board[m.to]), { step } = state, { state: next, result } = attempt(state, m);
    state = next;
    draw();
    if (result === 'no') { reply(step.no ?? 'Not this one. Have another look.'); return; }
    if (result === 'stalemate') { reply('That would be stalemate: Black is not in check but has no move left, so it is a draw. Try another.'); return; }
    sound(inCheck(state.pos) ? 'check' : captured ? 'capture' : 'move');
    if (result === 'stuck') reply('There is no way there from here. Start again whenever you like.');
    if (result === 'on') reply(step.play || step.mate ? 'Yes. Now finish it.' : '');
    if (result !== 'done') return;
    reply(step.done, true);
    if (at + 1 === lesson.steps.length && !learned.has(lesson.id)) {
      learned.add(lesson.id);
      store('learned', [...learned]);
    }
  }

  // ---- moving between the game and the lessons ----
  const open = () => !$('lesson').hidden;
  function start(chosen) {
    lesson = chosen;
    at = 0;
    $('lessons-dialog').close();
    // The back gesture of the tablet then returns to the game instead of closing the app
    if (!open()) history.pushState({ lesson: true }, '');
    $('game').hidden = true;
    $('lesson').hidden = false;
    startStep();
  }
  window.addEventListener('popstate', () => {
    $('lesson').hidden = true;
    $('game').hidden = false;
  });
  function list() {
    $('lessons-list').replaceChildren(...LESSONS.map((group) => {
      const part = document.createElement('section'), title = document.createElement('h3');
      title.textContent = group.group;
      part.append(title, ...group.lessons.map((l) => {
        const b = document.createElement('button');
        b.className = 'lesson';
        b.textContent = l.title;
        if (learned.has(l.id)) b.insertAdjacentHTML('beforeend', TICK);
        b.addEventListener('click', () => start(l));
        return b;
      }));
      return part;
    }));
    $('lessons-dialog').showModal();
    $('lessons-dialog').querySelector('.body').scrollTop = 0;
  }
  $('learn').addEventListener('click', list);
  $('all').addEventListener('click', list);
  $('leave').addEventListener('click', () => history.back());
  $('again').addEventListener('click', startStep);
  $('show').addEventListener('click', () => {
    const m = hint(state);
    if (!m) { startStep(); return; }
    board.clear();
    board.draw();
    board.mark('shown', [m.from, m.to]);
  });
  $('next').addEventListener('click', () => {
    if (at + 1 < lesson.steps.length) { at += 1; startStep(); } else if (lesson === ALL.at(-1)) history.back();
    else start(ALL[ALL.indexOf(lesson) + 1]);
  });
  // The address ending in #learn opens on the lessons, to send to a friend
  if (location.hash === '#learn') {
    history.replaceState(null, '', location.pathname);
    list();
  }
  board.lay();
}
