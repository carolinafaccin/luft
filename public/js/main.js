// The screen: draws the board, listens to the players and keeps everything on the device.
import * as B from './board.js';
import { NAMES, drawPiece } from './pieces.js';
import { allowSound, keepAwake, signal } from './feedback.js';

const $ = (id) => document.getElementById(id);
const COLORS = { w: 'White', b: 'Black' };
const LONGEST = 600; // positions kept for undo

// ---- storage ----
function load(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode or full: the board still works */ }
}
const options = { facing: true, flipped: false, sound: true, ...load('options') };
let history = B.restore(load('board')) ?? [B.START];
const now = () => history.at(-1);
// The piece picked up: { piece, from }, where `from` is a square, 'off' (beside the board) or 'spare'
let hand = null;
const onBoard = () => typeof hand?.from === 'number';

// ---- drawing ----
const squares = Array.from({ length: 64 }, (_, s) => {
  const b = document.createElement('button');
  b.className = `square${(B.fileOf(s) + B.rankOf(s)) % 2 ? '' : ' odd'}`;
  b.dataset.square = s;
  return b;
});
const bottom = () => (options.flipped ? 'b' : 'w');
// Pieces of the player at the top are turned to face them
const turned = (color) => options.facing && color !== bottom();
const pieceName = (p) => `${COLORS[B.colorOf(p)].toLowerCase()} ${NAMES[p.toLowerCase()]}`;

// Puts the squares in reading order, so that the keyboard follows what is on the screen
function layBoard() {
  const order = [...squares.keys()].sort((a, b) => B.rankOf(b) - B.rankOf(a) || B.fileOf(a) - B.fileOf(b));
  if (options.flipped) order.reverse();
  order.forEach((s, i) => {
    squares[s].querySelectorAll('.label').forEach((l) => l.remove());
    const label = (kind, text) => { const l = document.createElement('span'); l.className = `label ${kind}`; l.textContent = text; squares[s].prepend(l); };
    if (i % 8 === 0) label('rank', B.rankOf(s) + 1);
    if (i >= 56) label('file', B.nameOf(s)[0]);
  });
  $('board').replaceChildren(...order.map((s) => squares[s]));
}
function drawBoard() {
  const { board } = now(), last = history.length > 1 ? B.changes(history.at(-2), now()) : [];
  squares.forEach((b, s) => {
    const p = board[s];
    b.querySelector('.piece')?.remove();
    if (p !== '.') {
      const svg = drawPiece(p);
      svg.classList.toggle('turned', turned(B.colorOf(p)));
      b.append(svg);
    }
    b.classList.toggle('last', last.includes(s));
    b.classList.toggle('picked', s === hand?.from);
    b.setAttribute('aria-label', `${B.nameOf(s)}${p === '.' ? '' : `, ${pieceName(p)}`}`);
    b.setAttribute('aria-pressed', s === hand?.from);
  });
}
// Each player keeps the pieces taken from the other one, equal pieces in one pile
function drawPlayers() {
  for (const [id, color] of [['player-bottom', bottom()], ['player-top', B.other(bottom())]]) {
    const panel = $(id), types = [...'qrbnpk'].map((t) => (color === 'w' ? t : t.toUpperCase()));
    panel.classList.toggle('target', onBoard());
    panel.querySelector('h2').textContent = COLORS[color];
    panel.querySelector('.state').textContent = onBoard() ? 'Tap here to take it off' : hand ? 'Tap a square to place it' : '';
    panel.querySelector('.add').dataset.color = color;
    panel.querySelector('.add').setAttribute('aria-label', `Add a ${COLORS[color].toLowerCase()} piece`);
    panel.querySelector('.taken').replaceChildren(...types.flatMap((p) => {
      const count = now().off.split(p).length - 1;
      if (!count) return [];
      const b = document.createElement('button');
      b.className = 'pile';
      b.dataset.piece = p;
      b.setAttribute('aria-label', `${pieceName(p)}, ${count} off the board`);
      b.setAttribute('aria-pressed', hand?.from === 'off' && hand.piece === p);
      b.append(drawPiece(p));
      if (count > 1) { const n = document.createElement('span'); n.textContent = count; b.append(n); }
      return [b];
    }));
  }
}
function draw() {
  document.body.classList.toggle('facing', options.facing);
  drawBoard();
  drawPlayers();
  $('undo').disabled = $('new').disabled = history.length < 2;
  askNew(false);
}
function pick(next) { hand = next; drawBoard(); drawPlayers(); }

// ---- moving ----
function save() { hand = null; store('board', history); draw(); }
function step(position, said) {
  const lost = position.off.length > now().off.length;
  history = [...history, position].slice(-LONGEST);
  save();
  $('live').textContent = said;
  if (options.sound) signal(lost ? 'capture' : 'move');
}
async function placeOn(to) {
  const { piece, from } = hand;
  if (from === to) { pick(null); return; }
  const next = onBoard() ? B.move(now(), from, to) : from === 'off' ? B.putBack(now(), piece, to) : B.add(now(), piece, to);
  step(next, `${pieceName(piece)} to ${B.nameOf(to)}`);
  if (typeof from !== 'number' || !B.atLastRank(piece, to)) return;
  // The pawn is already there, so closing the choice just leaves it as it is
  const choice = await choosePiece(B.colorOf(piece), 'qrbnp', 'Swap the pawn for');
  if (!choice || choice === piece || now() !== next) return;
  history[history.length - 1] = B.swap(next, to, choice);
  save();
}
function removeFrom(s) { const p = now().board[s]; if (p !== '.') step(B.takeOff(now(), s), `${pieceName(p)} off the board`); }
function choosePiece(color, types, title) {
  const dialog = $('choice');
  dialog.classList.toggle('turned', turned(color));
  dialog.setAttribute('aria-label', title);
  dialog.returnValue = '';
  $('choices').replaceChildren(...[...types].map((type) => {
    const b = document.createElement('button'), piece = color === 'w' ? type.toUpperCase() : type;
    b.append(drawPiece(piece));
    b.setAttribute('aria-label', NAMES[type]);
    b.addEventListener('click', () => dialog.close(piece));
    return b;
  }));
  dialog.showModal();
  return new Promise((done) => dialog.addEventListener('close', () => done(dialog.returnValue || null), { once: true }));
}

// ---- input ----
// Tap a piece and then a square, or drag it. Nothing moves until the finger lifts, so a
// piece picked up earlier never takes the one that somebody starts to drag.
const placeAt = (x, y) => {
  const e = document.elementFromPoint(x, y), square = e?.closest('.square'), pile = e?.closest('.pile');
  return { square: square ? Number(square.dataset.square) : null, pile: pile?.dataset.piece ?? null, panel: Boolean(e?.closest('.player')), button: Boolean(e?.closest('.add')) };
};
const pieceAt = ({ square, pile }) => {
  if (square !== null && now().board[square] !== '.') return { piece: now().board[square], from: square };
  return pile ? { piece: pile, from: 'off' } : null;
};
function tap(place) {
  const there = pieceAt(place);
  if (place.square !== null) {
    // Another piece of the same colour is a change of mind; to land on it, drag
    const changed = hand && there && there.from !== hand.from && B.colorOf(there.piece) === B.colorOf(hand.piece);
    if (hand && !changed) placeOn(place.square); else pick(there);
  } else if (place.panel && !place.button) {
    if (onBoard()) removeFrom(hand.from);
    else pick(there && !(hand?.from === 'off' && hand.piece === there.piece) ? there : null);
  }
}
let touch = null; // { id, x, y, place, held, ghost }
const main = document.querySelector('main');
main.addEventListener('pointerdown', (e) => {
  const place = placeAt(e.clientX, e.clientY);
  if (e.button !== 0 || touch || place.button || (place.square === null && !place.panel)) return;
  touch = { id: e.pointerId, x: e.clientX, y: e.clientY, place, held: pieceAt(place), ghost: null };
  main.setPointerCapture(e.pointerId);
});
main.addEventListener('pointermove', (e) => {
  if (e.pointerId !== touch?.id || !touch.held) return;
  if (!touch.ghost) {
    if (Math.hypot(e.clientX - touch.x, e.clientY - touch.y) < 8) return;
    pick(touch.held);
    touch.ghost = drawPiece(touch.held.piece);
    touch.ghost.id = 'ghost';
    touch.ghost.classList.toggle('turned', turned(B.colorOf(touch.held.piece)));
    touch.size = squares[0].clientWidth * 1.35;
    Object.assign(touch.ghost.style, { width: `${touch.size}px`, height: `${touch.size}px` });
    document.body.append(touch.ghost);
    if (onBoard()) squares[hand.from].querySelector('.piece').classList.add('dragged');
  }
  Object.assign(touch.ghost.style, { left: `${e.clientX - touch.size / 2}px`, top: `${e.clientY - touch.size / 2}px` });
  const { square } = placeAt(e.clientX, e.clientY);
  squares.forEach((b, s) => b.classList.toggle('over', s === square));
});
function lift(e, cancelled) {
  if (e.pointerId !== touch?.id) return;
  const { ghost, place, held } = touch, end = placeAt(e.clientX, e.clientY);
  touch = null;
  squares.forEach((b) => b.classList.remove('over'));
  if (!ghost) { if (!cancelled && end.square === place.square && end.panel === place.panel) tap(place); return; }
  ghost.remove();
  hand = held;
  if (!cancelled && end.square !== null) placeOn(end.square);
  else if (!cancelled && end.panel && onBoard()) removeFrom(hand.from);
  else pick(null);
}
main.addEventListener('pointerup', (e) => lift(e, false));
main.addEventListener('pointercancel', (e) => lift(e, true));
main.addEventListener('contextmenu', (e) => e.preventDefault());
// A click without a pointer comes from the keyboard
main.addEventListener('click', (e) => {
  const square = e.target.closest('.square'), pile = e.target.closest('.pile');
  if (e.detail === 0 && (square || pile)) tap({ square: square ? Number(square.dataset.square) : null, pile: pile?.dataset.piece ?? null, panel: Boolean(pile), button: false });
});
$('board').addEventListener('keydown', (e) => {
  const all = [...$('board').children], at = all.indexOf(document.activeElement);
  if (at < 0) return;
  if (e.key === 'Delete' || e.key === 'Backspace') { removeFrom(Number(all[at].dataset.square)); return; }
  const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
  if (!by) return;
  e.preventDefault();
  if (Math.abs(by) === 1 && Math.floor((at + by) / 8) !== Math.floor(at / 8)) return;
  all[at + by]?.focus();
});
for (const type of ['pointerup', 'touchend', 'keydown']) document.addEventListener(type, () => { keepAwake(); if (options.sound) allowSound(); });

// ---- buttons ----
for (const b of document.querySelectorAll('.add')) {
  b.addEventListener('click', async () => {
    const piece = await choosePiece(b.dataset.color, 'qrbnpk', 'Add a piece');
    pick(piece && { piece, from: 'spare' });
  });
}
$('undo').addEventListener('click', () => { if (history.length > 1) { history = history.slice(0, -1); save(); } });

// A new game asks once more, because it puts every piece back.
let askTimer = 0;
function askNew(on) {
  clearTimeout(askTimer);
  $('new').classList.toggle('asking', on);
  $('new-text').textContent = on ? 'Tap again' : 'New game';
  if (on) askTimer = setTimeout(askNew, 3000, false);
}
$('new').addEventListener('click', () => {
  if (!$('new').classList.contains('asking')) { askNew(true); return; }
  history = [B.START];
  save();
});

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close')?.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
}
$('options').addEventListener('click', () => $('options-dialog').showModal());
for (const name of ['facing', 'flipped', 'sound']) {
  $(name).checked = options[name];
  $(name).addEventListener('change', () => { options[name] = $(name).checked; store('options', options); layBoard(); draw(); });
}

document.addEventListener('visibilitychange', keepAwake);
layBoard();
draw();
keepAwake();
navigator.serviceWorker?.register('/sw.js').catch(() => {});
