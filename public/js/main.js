// The screen: draws the board, listens to the players and keeps everything on the device.
import * as G from './game.js';
import { colorOf, fileOf, rankOf, inCheck, kingSquare, legalMoves, nameOf, other } from './rules.js';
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
const DEFAULTS = { hints: true, last: true, check: true, undoing: true, coordinates: true, taken: true, list: true, facing: true, flipped: false, sound: true };
const options = { ...DEFAULTS, ...load('options') };
let game = G.unpack(load('game')) ?? G.newGame();
let picked = null; // the square of the piece in hand
let targets = []; // the moves it can make

// ---- the board ----
const squares = Array.from({ length: 64 }, (_, s) => {
  const b = document.createElement('button');
  b.className = `square${(fileOf(s) + rankOf(s)) % 2 ? '' : ' odd'}`;
  b.dataset.square = s;
  return b;
});
const bottom = () => (options.flipped ? 'b' : 'w');
// Pieces of the player at the top are turned to face them
const turned = (color) => options.facing && color !== bottom();
const pieceName = (p) => `${COLORS[colorOf(p)].toLowerCase()} ${NAMES[p.toLowerCase()]}`;

// Puts the squares in reading order, so that the keyboard follows what is on the screen
function layBoard() {
  const order = [...squares.keys()].sort((a, b) => rankOf(b) - rankOf(a) || fileOf(a) - fileOf(b));
  if (options.flipped) order.reverse();
  order.forEach((s, i) => {
    squares[s].querySelectorAll('.label').forEach((l) => l.remove());
    const label = (kind, text) => { const l = document.createElement('span'); l.className = `label ${kind}`; l.textContent = text; squares[s].prepend(l); };
    if (i % 8 === 0) label('rank', rankOf(s) + 1);
    if (i >= 56) label('file', nameOf(s)[0]);
  });
  $('board').replaceChildren(...order.map((s) => squares[s]));
}
function drawBoard(over) {
  const pos = G.position(game), last = options.last ? game.moves.at(-1) : null, checked = options.check && inCheck(pos) ? kingSquare(pos, pos.turn) : -1;
  squares.forEach((b, s) => {
    const p = pos.board[s], move = targets.find((m) => m.to === s), hint = move && options.hints;
    b.querySelector('.piece')?.remove();
    if (p) {
      const svg = drawPiece(p);
      svg.classList.toggle('turned', turned(colorOf(p)));
      b.append(svg);
    }
    b.classList.toggle('last', s === last?.from || s === last?.to);
    b.classList.toggle('check', s === checked);
    b.classList.toggle('picked', s === picked);
    b.classList.toggle('hint', Boolean(hint));
    b.classList.toggle('full', Boolean(hint && move.captured));
    b.setAttribute('aria-label', `${nameOf(s)}${p ? `, ${pieceName(p)}` : ''}${hint ? ', possible move' : ''}`);
    b.setAttribute('aria-pressed', s === picked);
    b.setAttribute('aria-disabled', over);
  });
}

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
  $('board').classList.toggle('bare', !options.coordinates);
  $('moves').hidden = !options.list;
  $('undo').hidden = $('undo-note').hidden = !options.undoing;
  drawBoard(now.over);
  drawPlayers(now);
  drawMoves();
  $('undo').disabled = !game.moves.length && !game.ended;
  $('end').disabled = now.over || !game.moves.length;
  $('new').disabled = !game.moves.length && !game.ended;
  askNew(false);
}
// After every change to the game: store it and redraw
function changed() {
  picked = null;
  targets = [];
  store('game', G.pack(game));
  draw();
}

function announce() {
  const now = G.status(game), color = other(G.position(game).turn), check = options.check && inCheck(G.position(game));
  $('live').textContent = `${COLORS[color]}: ${game.san.at(-1)}. ${now.over ? (now.winner ? `${COLORS[now.winner]} wins by ${now.reason}` : `Draw: ${now.reason}`) : ''}`;
  if (options.sound) signal(now.over ? 'end' : check ? 'check' : game.moves.at(-1).captured ? 'capture' : 'move');
}

// ---- moving ----
function pick(s) {
  picked = s;
  targets = s === null ? [] : legalMoves(G.position(game), s);
  drawBoard(false);
}
const mine = (s) => !G.status(game).over && colorOf(G.position(game).board[s]) === G.position(game).turn;
async function tryMove(to) {
  const from = picked, fits = targets.filter((m) => m.to === to);
  if (!fits.length) return false;
  const promotion = fits.length > 1 ? await choosePromotion() : null;
  if (fits.length > 1 && !promotion) { pick(null); return true; }
  if (G.make(game, { from, to, promotion })) { changed(); announce(); }
  return true;
}
function choosePromotion() {
  const dialog = $('promotion'), { turn } = G.position(game);
  dialog.classList.toggle('turned', turned(turn));
  dialog.returnValue = '';
  $('choices').replaceChildren(...['q', 'r', 'b', 'n'].map((type) => {
    const b = document.createElement('button');
    b.append(drawPiece(turn === 'w' ? type.toUpperCase() : type));
    b.setAttribute('aria-label', NAMES[type]);
    b.addEventListener('click', () => dialog.close(type));
    return b;
  }));
  dialog.showModal();
  return new Promise((done) => dialog.addEventListener('close', () => done(dialog.returnValue || null), { once: true }));
}

// Tap a piece and then a square, or drag the piece there. The pointer decides everything;
// a click without one comes from the keyboard.
let drag = null; // { id, from, wasPicked, x, y, ghost }
const squareAt = (x, y) => { const b = document.elementFromPoint(x, y)?.closest('.square'); return b ? Number(b.dataset.square) : null; };
function choose(s) {
  if (picked !== null && targets.some((m) => m.to === s)) tryMove(s);
  else pick(mine(s) && s !== picked ? s : null);
}
$('board').addEventListener('pointerdown', (e) => {
  const s = squareAt(e.clientX, e.clientY);
  if (s === null || e.button !== 0 || drag) return;
  if (!mine(s)) { choose(s); return; }
  drag = { id: e.pointerId, from: s, wasPicked: s === picked, x: e.clientX, y: e.clientY, ghost: null };
  $('board').setPointerCapture(e.pointerId);
  if (s !== picked) pick(s);
});
$('board').addEventListener('pointermove', (e) => {
  if (e.pointerId !== drag?.id) return;
  if (!drag.ghost) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    const size = squares[0].clientWidth * 1.35;
    drag.ghost = drawPiece(G.position(game).board[drag.from]);
    drag.ghost.id = 'ghost';
    drag.ghost.classList.toggle('turned', turned(G.position(game).turn));
    Object.assign(drag.ghost.style, { width: `${size}px`, height: `${size}px` });
    document.body.append(drag.ghost);
    squares[drag.from].querySelector('.piece').classList.add('dragged');
  }
  const half = drag.ghost.clientWidth / 2 || squares[0].clientWidth * 0.675;
  Object.assign(drag.ghost.style, { left: `${e.clientX - half}px`, top: `${e.clientY - half}px` });
  const over = squareAt(e.clientX, e.clientY);
  squares.forEach((b, s) => b.classList.toggle('over', s === over && targets.some((m) => m.to === s)));
});
function drop(e, cancelled) {
  if (e.pointerId !== drag?.id) return;
  const { from, wasPicked, ghost } = drag, to = cancelled ? null : squareAt(e.clientX, e.clientY);
  drag = null;
  ghost?.remove();
  squares.forEach((b) => b.classList.remove('over'));
  squares[from].querySelector('.piece')?.classList.remove('dragged');
  if (ghost) { if (to !== null && to !== from) tryMove(to); } else if (wasPicked) pick(null);
}
$('board').addEventListener('pointerup', (e) => drop(e, false));
$('board').addEventListener('pointercancel', (e) => drop(e, true));
$('board').addEventListener('contextmenu', (e) => e.preventDefault());
$('board').addEventListener('click', (e) => {
  const b = e.target.closest('.square');
  if (b && e.detail === 0) choose(Number(b.dataset.square));
});
$('board').addEventListener('keydown', (e) => {
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], all = [...$('board').children], at = all.indexOf(document.activeElement);
  if (!by || at < 0) return;
  e.preventDefault();
  if (Math.abs(by) === 1 && Math.floor((at + by) / 8) !== Math.floor(at / 8)) return;
  all[at + by]?.focus();
});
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
  $(name).addEventListener('change', () => { options[name] = $(name).checked; store('options', options); layBoard(); draw(); });
}
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(G.toPgn(game, new Date())); $('copy-note').textContent = 'Copied.'; } catch { $('copy-note').textContent = 'This browser did not allow copying.'; }
});

document.addEventListener('visibilitychange', keepAwake);
layBoard();
draw();
keepAwake();
navigator.serviceWorker?.register('/sw.js').catch(() => {});
