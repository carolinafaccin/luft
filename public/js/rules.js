// The rules of chess, with no screen. A position is a plain object that is never changed:
//   board     64 entries from a1 (0) to h8 (63), each a FEN letter or null
//   turn      'w' or 'b'
//   castling  the rights that are left, as in FEN ('KQkq', or '' for none)
//   ep        the square a pawn has just jumped over, or null
//   half      half-moves since the last capture or pawn move
//   full      the move number
// A move is { from, to, piece, captured, promotion, castle, ep }.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const other = (color) => (color === 'w' ? 'b' : 'w');
export const colorOf = (piece) => (piece === null ? null : piece < 'a' ? 'w' : 'b');
export const fileOf = (s) => s & 7, rankOf = (s) => s >> 3;
export const nameOf = (s) => 'abcdefgh'[fileOf(s)] + (rankOf(s) + 1);
export const squareOf = (name) => 'abcdefgh'.indexOf(name[0]) + 8 * (name[1] - 1);
const paint = (type, color) => (color === 'w' ? type.toUpperCase() : type);

export function fromFen(fen) {
  const [rows, turn, castling, ep, half = '0', full = '1'] = fen.split(' ');
  const board = rows.split('/').reverse().flatMap((row) => [...row].flatMap((c) => (c > '0' && c < '9' ? Array(Number(c)).fill(null) : [c])));
  return { board, turn, castling: castling === '-' ? '' : castling, ep: ep === '-' ? null : squareOf(ep), half: Number(half), full: Number(full) };
}
export function toFen({ board, turn, castling, ep, half, full }) {
  const rows = [7, 6, 5, 4, 3, 2, 1, 0].map((r) => board.slice(r * 8, r * 8 + 8).map((p) => p ?? '1').join('').replace(/1+/g, (ones) => ones.length));
  return `${rows.join('/')} ${turn} ${castling || '-'} ${ep === null ? '-' : nameOf(ep)} ${half} ${full}`;
}

const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ALL = [...STRAIGHT, ...DIAGONAL], JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const REACH = { n: [JUMPS, 1], k: [ALL, 1], b: [DIAGONAL, 7], r: [STRAIGHT, 7], q: [ALL, 7] };
// The square df files and dr ranks away, or -1 off the board
function step(s, df, dr) {
  const f = fileOf(s) + df, r = rankOf(s) + dr;
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : f + 8 * r;
}

function attacked(board, target, by) {
  const forward = by === 'w' ? 1 : -1;
  for (const df of [-1, 1]) {
    const s = step(target, df, -forward);
    if (s >= 0 && board[s] === paint('p', by)) return true;
  }
  for (const type of ['n', 'k', 'b', 'r', 'q']) {
    const [ways, reach] = REACH[type], piece = paint(type, by);
    for (const [df, dr] of ways) {
      for (let s = target, i = 0; i < reach; i++) {
        s = step(s, df, dr);
        if (s < 0) break;
        if (board[s] === piece) return true;
        if (board[s] !== null) break;
      }
    }
  }
  return false;
}
export const kingSquare = (pos, color) => pos.board.indexOf(paint('k', color));
// A side without a king, as in some lessons, is never in check
export const inCheck = (pos, color = pos.turn) => kingSquare(pos, color) >= 0 && attacked(pos.board, kingSquare(pos, color), other(color));

// Moves that follow how each piece moves, before asking whether the king is left in check
function* candidates(pos, from) {
  const { board, turn } = pos, piece = board[from], type = piece.toLowerCase();
  const move = (to, extra) => ({ from, to, piece, captured: board[to], promotion: null, castle: null, ep: false, ...extra });
  if (type === 'p') {
    const forward = turn === 'w' ? 1 : -1, last = turn === 'w' ? 7 : 0, home = turn === 'w' ? 1 : 6;
    const arrive = (to, extra) => (rankOf(to) === last ? ['q', 'r', 'b', 'n'].map((promotion) => move(to, { promotion })) : [move(to, extra)]);
    const one = step(from, 0, forward);
    if (board[one] === null) {
      yield* arrive(one);
      const two = rankOf(from) === home ? step(from, 0, 2 * forward) : -1;
      if (two >= 0 && board[two] === null) yield move(two);
    }
    for (const df of [-1, 1]) {
      const to = step(from, df, forward);
      if (to < 0) continue;
      if (board[to] !== null && colorOf(board[to]) !== turn) yield* arrive(to);
      else if (to === pos.ep) yield move(to, { ep: true, captured: paint('p', other(turn)) });
    }
    return;
  }
  const [ways, reach] = REACH[type];
  for (const [df, dr] of ways) {
    for (let to = from, i = 0; i < reach; i++) {
      to = step(to, df, dr);
      if (to < 0 || colorOf(board[to]) === turn) break;
      yield move(to);
      if (board[to] !== null) break;
    }
  }
  if (type !== 'k') return;
  const enemy = other(turn), safe = (...squares) => squares.every((s) => !attacked(board, s, enemy)), empty = (...squares) => squares.every((s) => board[s] === null);
  if (pos.castling.includes(paint('k', turn)) && empty(from + 1, from + 2) && safe(from, from + 1, from + 2)) yield move(from + 2, { castle: 'k' });
  if (pos.castling.includes(paint('q', turn)) && empty(from - 1, from - 2, from - 3) && safe(from, from - 1, from - 2)) yield move(from - 2, { castle: 'q' });
}

const HOMES = { K: [4, 7], Q: [4, 0], k: [60, 63], q: [60, 56] }; // king and rook of each right
export function play(pos, m) {
  const board = [...pos.board], pawn = m.piece.toLowerCase() === 'p';
  board[m.from] = null;
  board[m.to] = m.promotion ? paint(m.promotion, pos.turn) : m.piece;
  if (m.ep) board[fileOf(m.to) + 8 * rankOf(m.from)] = null;
  if (m.castle) {
    const [rook, to] = m.castle === 'k' ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
    board[to] = board[rook];
    board[rook] = null;
  }
  return {
    board, turn: other(pos.turn),
    castling: [...pos.castling].filter((right) => !HOMES[right].includes(m.from) && !HOMES[right].includes(m.to)).join(''),
    ep: pawn && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null,
    half: pawn || m.captured ? 0 : pos.half + 1,
    full: pos.full + (pos.turn === 'b' ? 1 : 0),
  };
}
// Every legal move, or only those of the piece on one square
export function legalMoves(pos, from = null) {
  const squares = from === null ? pos.board.keys() : [from], found = [];
  for (const s of squares) {
    if (colorOf(pos.board[s]) !== pos.turn) continue;
    for (const m of candidates(pos, s)) if (!inCheck(play(pos, m), pos.turn)) found.push(m);
  }
  return found;
}

// Two positions are the same when the same moves are possible, so the square behind a pawn
// counts only if it can really be taken there.
export function positionKey(pos) {
  const ep = pos.ep !== null && legalMoves(pos).some((m) => m.ep) ? pos.ep : null;
  return toFen({ ...pos, ep }).split(' ').slice(0, 4).join(' ');
}
// No sequence of moves can give mate: bare kings, one minor piece, or bishops all on one colour
export function deadPosition({ board }) {
  const rest = [...board.entries()].filter(([, p]) => p !== null && p.toLowerCase() !== 'k');
  if (rest.length <= 1) return rest.every(([, p]) => 'bn'.includes(p.toLowerCase()));
  return rest.every(([, p]) => p.toLowerCase() === 'b') && new Set(rest.map(([s]) => (fileOf(s) + rankOf(s)) % 2)).size === 1;
}

// Standard notation: Nf3, exd6, O-O, e8=Q+, R1a3#
export function notation(pos, m) {
  const type = m.piece.toLowerCase(), after = play(pos, m);
  let text;
  if (m.castle) text = m.castle === 'k' ? 'O-O' : 'O-O-O';
  else {
    const takes = m.captured ? 'x' : '', to = nameOf(m.to);
    if (type === 'p') text = (takes ? nameOf(m.from)[0] : '') + takes + to + (m.promotion ? `=${m.promotion.toUpperCase()}` : '');
    else {
      const rivals = legalMoves(pos).filter((r) => r.piece === m.piece && r.to === m.to && r.from !== m.from);
      const [file, rank] = nameOf(m.from);
      const which = !rivals.length ? '' : rivals.every((r) => fileOf(r.from) !== fileOf(m.from)) ? file : rivals.every((r) => rankOf(r.from) !== rankOf(m.from)) ? rank : file + rank;
      text = type.toUpperCase() + which + takes + to;
    }
  }
  return text + (inCheck(after) ? (legalMoves(after).length ? '+' : '#') : '');
}
