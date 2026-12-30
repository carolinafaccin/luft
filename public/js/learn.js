// The screen of the lessons and the training. It has a board of its own, so the game is never touched.
import { createBoard } from './board.js';
import { LESSONS } from './lessons.js';
import { TRAINING } from './training.js';
import { attempt, begin, hint } from './lesson.js';
import { inCheck, squareOf } from './rules.js';

const $ = (id) => document.getElementById(id);
const PARTS = {
  basics: { groups: LESSONS, note: 'Short lessons that start from zero, done by moving the pieces. Start anywhere, stop whenever you like. A game in progress stays as it was.' },
  training: { groups: TRAINING, note: 'Positions to solve, from easier to harder. Take all the time you want, and come back to where you stopped.' },
};
const SHOW = { hints: true, last: true, check: true, coordinates: true, flipped: false };
const TICK = '<svg viewBox="0 0 24 24" role="img" aria-label="Done"><path d="M5 13l4.5 4.5L19 7.5"/></svg>';
const ANSWER = 500; // how long Black waits before answering, in milliseconds

// 1. Nc7+ Kd8 2. Nxa8
const written = (san) => san.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)).join(' ');

export function setUpLessons({ load, store, sound }) {
  // The ids of the finished lessons, and of the solved positions as 'forks:0'
  const stored = load('learned'), learned = new Set(Array.isArray(stored) ? stored : []);
  let part = load('learning') === 'training' ? 'training' : 'basics';
  let track = [], lesson = LESSONS[0].lessons[0], at = 0, state = begin(lesson.steps[0]), timer = 0;
  const training = () => track === PARTS.training.all;
  for (const p of Object.values(PARTS)) p.all = p.groups.flatMap((g) => g.lessons);
  const solved = (l) => l.steps.filter((_, i) => learned.has(`${l.id}:${i}`)).length;
  const board = createBoard($('lesson-board'), {
    position: () => state.pos,
    over: () => state.done || timer > 0,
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
  function stopWaiting() {
    clearTimeout(timer);
    timer = 0;
  }
  function startStep() {
    const step = lesson.steps[at];
    stopWaiting();
    state = begin(step);
    $('lesson-title').textContent = lesson.title;
    $('step').textContent = `${at + 1} of ${lesson.steps.length}`;
    $('say').textContent = step.say;
    $('next').textContent = at + 1 < lesson.steps.length ? 'Next' : lesson !== track.at(-1) ? 'Next lesson' : 'Finish';
    reply('');
    draw();
    board.mark('goal', step.reach && !step.unmarked ? [squareOf(step.reach)] : []);
    $('page').scrollTop = 0;
  }
  function move(m) {
    const captured = Boolean(state.pos.board[m.to]), { step } = state, { state: next, result, between } = attempt(state, m);
    if (result === 'no' || result === 'stalemate') {
      draw();
      reply(result === 'no' ? step.no ?? 'Not this one. Have another look.' : 'That would be stalemate: Black is not in check but has no move left, so it is a draw. Try another.');
      return;
    }
    state = between ?? next;
    sound(inCheck(state.pos) ? 'check' : captured ? 'capture' : 'move');
    if (!between) { settle(result); return; }
    timer = setTimeout(() => {
      timer = 0;
      state = next;
      sound(next.san.at(-1).includes('x') ? 'capture' : 'move');
      settle(result);
    }, ANSWER);
    draw();
    reply('');
  }
  function settle(result) {
    const { step } = state;
    draw();
    if (result === 'stuck') reply('There is no way there from here. Start again whenever you like.');
    if (result === 'on') reply(step.play || step.mate ? 'Yes. Keep going.' : '');
    if (result !== 'done') return;
    reply(step.done ?? `That’s it. ${written(state.san)}`, true);
    if (training()) learned.add(`${lesson.id}:${at}`);
    if (training() ? solved(lesson) === lesson.steps.length : at + 1 === lesson.steps.length) learned.add(lesson.id);
    store('learned', [...learned]);
  }

  // ---- moving between the game and the lessons ----
  const open = () => !$('lesson').hidden;
  function start(chosen, all) {
    track = all;
    lesson = chosen;
    // Training goes on from the first position that is not solved yet
    at = training() ? Math.max(0, lesson.steps.findIndex((_, i) => !learned.has(`${lesson.id}:${i}`))) : 0;
    $('lessons-dialog').close();
    // The back gesture of the tablet then returns to the game instead of closing the app
    if (!open()) history.pushState({ lesson: true }, '');
    $('game').hidden = true;
    $('lesson').hidden = false;
    startStep();
  }
  window.addEventListener('popstate', () => {
    stopWaiting();
    $('lesson').hidden = true;
    $('game').hidden = false;
  });
  function fill() {
    const { groups, note, all } = PARTS[part];
    $('lessons-note').textContent = note;
    for (const name of Object.keys(PARTS)) $(name).setAttribute('aria-pressed', name === part);
    // The groups of the basics have very different lengths, so they flow down one column and then the other
    $('lessons-list').classList.toggle('flow', part === 'basics');
    $('lessons-list').replaceChildren(...groups.map((group) => {
      const section = document.createElement('section'), title = document.createElement('h3'), box = document.createElement('div');
      title.textContent = group.group;
      box.className = 'group';
      box.append(...group.lessons.map((l) => {
        const b = document.createElement('button'), some = solved(l);
        b.className = 'lesson';
        b.textContent = l.title;
        if (learned.has(l.id)) b.insertAdjacentHTML('beforeend', TICK);
        else if (some) { const s = document.createElement('small'); s.textContent = `${some} of ${l.steps.length}`; b.append(s); }
        b.addEventListener('click', () => start(l, all));
        return b;
      }));
      section.append(title, box);
      return section;
    }));
    $('lessons-dialog').querySelector('.body').scrollTop = 0;
  }
  function list() {
    fill();
    $('lessons-dialog').showModal();
  }
  for (const name of Object.keys(PARTS)) $(name).addEventListener('click', () => { part = name; store('learning', part); fill(); });
  $('learn').addEventListener('click', list);
  $('all').addEventListener('click', list);
  $('leave').addEventListener('click', () => history.back());
  $('again').addEventListener('click', startStep);
  $('show').addEventListener('click', () => {
    if (timer) return;
    const m = hint(state);
    if (!m) { startStep(); return; }
    board.clear();
    board.draw();
    board.mark('shown', [m.from, m.to]);
  });
  $('next').addEventListener('click', () => {
    if (at + 1 < lesson.steps.length) { at += 1; startStep(); } else if (lesson === track.at(-1)) history.back();
    else start(track[track.indexOf(lesson) + 1], track);
  });
  // The address ending in #learn opens on the lessons, to send to a friend
  if (location.hash === '#learn') {
    history.replaceState(null, '', location.pathname);
    part = 'basics';
    list();
  }
  board.lay();
}
