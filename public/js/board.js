// A board on the screen: draws a position and turns taps and drags into moves. The game and
// the lessons each have their own. The host tells it what to draw and receives the moves:
//   position()   the position to draw
//   over()       true when nothing can be moved
//   last()       the move just played, or nothing
//   show()       what to draw: { hints, last, check, coordinates, flipped }
//   turned(c)    true when the pieces of a colour are drawn upside down
//   move(m)      receives { from, to, promotion }, always a legal move
import { colorOf, fileOf, rankOf, inCheck, kingSquare, legalMoves, nameOf } from './rules.js';
import { NAMES, drawPiece } from './pieces.js';

const pieceName = (p) => `${colorOf(p) === 'w' ? 'white' : 'black'} ${NAMES[p.toLowerCase()]}`;

function choosePromotion(turn, turned) {
  const dialog = document.getElementById('promotion');
  dialog.classList.toggle('turned', turned);
  dialog.returnValue = '';
  document.getElementById('choices').replaceChildren(...['q', 'r', 'b', 'n'].map((type) => {
    const b = document.createElement('button');
    b.append(drawPiece(turn === 'w' ? type.toUpperCase() : type));
    b.setAttribute('aria-label', NAMES[type]);
    b.addEventListener('click', () => dialog.close(type));
    return b;
  }));
  dialog.showModal();
  return new Promise((done) => dialog.addEventListener('close', () => done(dialog.returnValue || null), { once: true }));
}

export function createBoard(root, host) {
  let picked = null; // the square of the piece in hand
  let targets = []; // the moves it can make
  const squares = Array.from({ length: 64 }, (_, s) => {
    const b = document.createElement('button');
    b.className = `square${(fileOf(s) + rankOf(s)) % 2 ? '' : ' odd'}`;
    b.dataset.square = s;
    return b;
  });

  // Puts the squares in reading order, so that the keyboard follows what is on the screen
  function lay() {
    const order = [...squares.keys()].sort((a, b) => rankOf(b) - rankOf(a) || fileOf(a) - fileOf(b));
    if (host.show().flipped) order.reverse();
    order.forEach((s, i) => {
      squares[s].querySelectorAll('.label').forEach((l) => l.remove());
      const label = (kind, text) => { const l = document.createElement('span'); l.className = `label ${kind}`; l.textContent = text; squares[s].prepend(l); };
      if (i % 8 === 0) label('rank', rankOf(s) + 1);
      if (i >= 56) label('file', nameOf(s)[0]);
    });
    root.replaceChildren(...order.map((s) => squares[s]));
  }
  function draw() {
    const pos = host.position(), over = host.over(), show = host.show(), last = show.last ? host.last() : null, checked = show.check && inCheck(pos) ? kingSquare(pos, pos.turn) : -1;
    root.classList.toggle('bare', !show.coordinates);
    squares.forEach((b, s) => {
      const p = pos.board[s], move = targets.find((m) => m.to === s), hint = move && show.hints;
      b.querySelector('.piece')?.remove();
      if (p) {
        const svg = drawPiece(p);
        svg.classList.toggle('turned', host.turned(colorOf(p)));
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
  // Gives a class to these squares and takes it from the others
  const mark = (name, list) => squares.forEach((b, s) => b.classList.toggle(name, list.includes(s)));
  function clear() {
    picked = null;
    targets = [];
  }

  function pick(s) {
    picked = s;
    targets = s === null ? [] : legalMoves(host.position(), s);
    draw();
  }
  const mine = (s) => !host.over() && colorOf(host.position().board[s]) === host.position().turn;
  async function tryMove(to) {
    const from = picked, fits = targets.filter((m) => m.to === to), { turn } = host.position();
    if (!fits.length) return;
    const promotion = fits.length > 1 ? await choosePromotion(turn, host.turned(turn)) : null;
    if (fits.length > 1 && !promotion) pick(null);
    else host.move({ from, to, promotion });
  }

  // Tap a piece and then a square, or drag the piece there. The pointer decides everything;
  // a click without one comes from the keyboard.
  let drag = null; // { id, from, wasPicked, x, y, ghost }
  const squareAt = (x, y) => { const b = document.elementFromPoint(x, y)?.closest('.square'); return b ? Number(b.dataset.square) : null; };
  function choose(s) {
    if (picked !== null && targets.some((m) => m.to === s)) tryMove(s);
    else pick(mine(s) && s !== picked ? s : null);
  }
  root.addEventListener('pointerdown', (e) => {
    const s = squareAt(e.clientX, e.clientY);
    if (s === null || e.button !== 0 || drag) return;
    if (!mine(s)) { choose(s); return; }
    drag = { id: e.pointerId, from: s, wasPicked: s === picked, x: e.clientX, y: e.clientY, ghost: null };
    root.setPointerCapture(e.pointerId);
    if (s !== picked) pick(s);
  });
  root.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drag?.id) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const size = squares[0].clientWidth * 1.35;
      drag.ghost = drawPiece(host.position().board[drag.from]);
      drag.ghost.id = 'ghost';
      drag.ghost.classList.toggle('turned', host.turned(host.position().turn));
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
  root.addEventListener('pointerup', (e) => drop(e, false));
  root.addEventListener('pointercancel', (e) => drop(e, true));
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.square');
    if (b && e.detail === 0) choose(Number(b.dataset.square));
  });
  root.addEventListener('keydown', (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key], all = [...root.children], at = all.indexOf(document.activeElement);
    if (!by || at < 0) return;
    e.preventDefault();
    if (Math.abs(by) === 1 && Math.floor((at + by) / 8) !== Math.floor(at / 8)) return;
    all[at + by]?.focus();
  });
  return { lay, draw, clear, mark };
}
