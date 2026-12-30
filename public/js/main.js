// The screen of the game: the players, the buttons and the settings. Keeps everything on the device.
import * as G from './game.js';
import { inCheck, other } from './rules.js';
import { createBoard } from './board.js';
import { setUpLessons } from './learn.js';
import { keepUpdated } from './updates.js';
import { NAMES, drawPiece } from './pieces.js';
import { allowSound, keepAwake, signal } from './feedback.js';

const $ = (id) => document.getElementById(id);
const COLORS = { w: 'White', b: 'Black' };

// ---- storage ----
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full: the game still goes on */ }
}
// What the settings page turns on and off. Everything here is a switch with the same id.
const DEFAULTS = { hints: true, last: true, check: true, undoing: true, lessons: true, coordinates: true, taken: true, list: true, facing: true, flipped: false, sound: true };
const options = { ...DEFAULTS, ...load('options') };
let game = G.unpack(load('game')) ?? G.newGame();
const bottom = () => (options.flipped ? 'b' : 'w');
// Pieces of the player at the top are turned to face them
const turned = (color) => options.facing && color !== bottom();
const board = createBoard($('board'), {
  position: () => G.position(game),
  over: () => G.status(game).over,
  last: () => game.moves.at(-1),
  show: () => options,
  turned,
  move: (move) => { if (G.make(game, move)) { changed(); announce(); } },
});

// ---- the players and the moves ----
function stateText(color, now) {
  const { turn } = G.position(game);
  if (now.over) return now.winner === null ? `Draw: ${now.reason}` : `${now.winner === color ? 'Won' : 'Lost'} by ${now.reason}`;
  if (color !== turn) return '';
  return options.check && inCheck(G.position(game)) ? 'Check' : now.claim ? `Your move. Draw possible: ${now.claim}` : 'Your move';
}
function drawPlayers(now) {
  const { taken, lead } = G.material(game), { turn } = G.position(game);
  for (const [id, color] of [['player-bottom', bottom()], ['player-top', other(bottom())]]) {
    const panel = $(id), state = panel.querySelector('.state'), row = panel.querySelector('.taken');
    panel.classList.toggle('turn', !now.over && color === turn);
    panel.classList.toggle('won', now.over && color === now.winner);
    panel.querySelector('h2').textContent = COLORS[color];
    state.textContent = stateText(color, now);
    state.classList.toggle('alert', !now.over && color === turn && options.check && inCheck(G.position(game)));
    row.hidden = !options.taken;
    row.replaceChildren(...taken[color].map((p, i, all) => {
      const svg = drawPiece(p);
      svg.classList.toggle('next', i > 0 && all[i - 1] !== p);
      return svg;
    }));
    row.setAttribute('aria-label', taken[color].length ? `Taken: ${taken[color].map((p) => NAMES[p.toLowerCase()]).join(', ')}` : '');
    if (lead[color]) { const b = document.createElement('b'); b.textContent = `+${lead[color]}`; row.append(b); }
  }
}
function drawMoves() {
  const rows = [];
  for (let i = 0; i < game.san.length; i += 2) {
    const row = document.createElement('li'), last = document.createElement('b'), pair = game.san.slice(i, i + 2);
    row.textContent = `${i / 2 + 1}. `;
    if (i + 2 >= game.san.length) { last.textContent = pair.pop(); row.append(pair.length ? `${pair[0]} ` : '', last); } else row.append(pair.join(' '));
    rows.push(row);
  }
  $('moves').replaceChildren(...rows);
  $('moves').scrollTo($('moves').scrollWidth, $('moves').scrollHeight);
}
function draw() {
  const now = G.status(game);
  document.body.classList.toggle('facing', options.facing);
  $('moves').hidden = !options.list;
  $('undo').hidden = $('undo-note').hidden = !options.undoing;
  $('learn').hidden = !options.lessons;
  board.draw();
  drawPlayers(now);
  drawMoves();
  $('undo').disabled = !game.moves.length && !game.ended;
  $('end').disabled = now.over || !game.moves.length;
  $('new').disabled = !game.moves.length && !game.ended;
  askNew(false);
}
// After every change to the game: store it and redraw
function changed() {
  board.clear();
  store('game', G.pack(game));
  draw();
}

function announce() {
  const now = G.status(game), color = other(G.position(game).turn), check = options.check && inCheck(G.position(game));
  $('live').textContent = `${COLORS[color]}: ${game.san.at(-1)}. ${now.over ? (now.winner ? `${COLORS[now.winner]} wins by ${now.reason}` : `Draw: ${now.reason}`) : ''}`;
  if (options.sound) signal(now.over ? 'end' : check ? 'check' : game.moves.at(-1).captured ? 'capture' : 'move');
}

for (const type of ['pointerup', 'touchend', 'keydown']) document.addEventListener(type, () => { keepAwake(); if (options.sound) allowSound(); });

// ---- buttons ----
$('undo').addEventListener('click', () => { if (G.undo(game)) changed(); });

// A new game asks once more while there is a game to lose.
let askTimer = 0;
function askNew(on) {
  clearTimeout(askTimer);
  $('new').classList.toggle('asking', on);
  $('new-text').textContent = on ? 'Tap again' : 'New game';
  if (on) askTimer = setTimeout(askNew, 3000, false);
}
$('new').addEventListener('click', () => {
  if (!G.status(game).over && !$('new').classList.contains('asking')) { askNew(true); return; }
  game = G.newGame();
  changed();
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
$('end').addEventListener('click', () => {
  const { claim } = G.status(game);
  $('draw').textContent = claim ? `Draw by ${claim}` : 'Agree a draw';
  $('end-dialog').showModal();
});
function finish(done) {
  $('end-dialog').close();
  if (!done) return;
  changed();
  if (options.sound) signal('end');
}
$('draw').addEventListener('click', () => finish(G.draw(game)));
for (const color of ['w', 'b']) $(`resign-${color}`).addEventListener('click', () => finish(G.resign(game, color)));

const COPY_NOTE = $('copy-note').textContent;
$('settings').addEventListener('click', () => { $('copy-note').textContent = COPY_NOTE; $('copy').disabled = !game.moves.length; $('settings-dialog').showModal(); $('settings-dialog').querySelector('.body').scrollTop = 0; });
for (const name of Object.keys(DEFAULTS)) {
  $(name).checked = options[name];
  $(name).addEventListener('change', () => { options[name] = $(name).checked; store('options', options); board.lay(); draw(); });
}
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(G.toPgn(game, new Date())); $('copy-note').textContent = 'Copied.'; } catch { $('copy-note').textContent = 'This browser did not allow copying.'; }
});

setUpLessons({ load, store, sound: (name) => { if (options.sound) signal(name); } });
document.addEventListener('visibilitychange', keepAwake);
board.lay();
draw();
keepAwake();
keepUpdated(() => $('game').hidden);
