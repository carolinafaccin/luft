// One game: its moves, how it ends, and how it is stored and written down.
import * as R from './rules.js';

// `ended` is how the players finished the game themselves: a resignation or a draw.
export function newGame() {
  const first = R.fromFen(R.START);
  return { positions: [first], keys: [R.positionKey(first)], moves: [], san: [], ended: null };
}
export const position = (g) => g.positions.at(-1);
const code = (m) => R.nameOf(m.from) + R.nameOf(m.to) + (m.promotion ?? '');

// Where the game stands: { over, winner, reason, claim }. The winner is 'w', 'b' or null for
// a draw. `claim` is a draw that the players may take but are not forced to.
export function status(g) {
  const pos = position(g), over = (winner, reason) => ({ over: true, winner, reason, claim: null });
  if (g.ended) return over(g.ended.winner, g.ended.reason);
  if (!R.legalMoves(pos).length) return R.inCheck(pos) ? over(R.other(pos.turn), 'checkmate') : over(null, 'stalemate');
  if (R.deadPosition(pos)) return over(null, 'not enough pieces to win');
  const seen = g.keys.filter((k) => k === g.keys.at(-1)).length;
  if (seen >= 5) return over(null, 'fivefold repetition');
  if (pos.half >= 150) return over(null, 'the 75-move rule');
  return { over: false, winner: null, reason: null, claim: seen >= 3 ? 'threefold repetition' : pos.half >= 100 ? 'the 50-move rule' : null };
}
export function make(g, move) {
  if (status(g).over) return false;
  const pos = position(g), m = R.legalMoves(pos, move.from).find((l) => l.to === move.to && l.promotion === (move.promotion ?? null));
  if (!m) return false;
  const next = R.play(pos, m);
  g.san.push(R.notation(pos, m));
  g.moves.push(m);
  g.positions.push(next);
  g.keys.push(R.positionKey(next));
  return true;
}
// Takes back the end of the game if the players called it, or else the last move
export function undo(g) {
  if (g.ended) { g.ended = null; return true; }
  if (!g.moves.length) return false;
  for (const list of [g.moves, g.san, g.positions, g.keys]) list.pop();
  return true;
}
export function resign(g, color) {
  if (status(g).over) return false;
  g.ended = { winner: R.other(color), reason: 'resignation' };
  return true;
}
export function draw(g) {
  const { over, claim } = status(g);
  if (over) return false;
  g.ended = { winner: null, reason: claim ?? 'agreement' };
  return true;
}

const VALUES = { q: 9, r: 5, b: 3, n: 3, p: 1 };
// The pieces each colour has taken, strongest first, and how far ahead it is on the board
export function material(g) {
  const taken = { w: [], b: [] }, points = { w: 0, b: 0 };
  for (const m of g.moves) if (m.captured) taken[R.other(R.colorOf(m.captured))].push(m.captured);
  for (const list of Object.values(taken)) list.sort((a, b) => 'qrbnp'.indexOf(a.toLowerCase()) - 'qrbnp'.indexOf(b.toLowerCase()));
  for (const p of position(g).board) if (p) points[R.colorOf(p)] += VALUES[p.toLowerCase()] ?? 0;
  return { taken, lead: { w: Math.max(0, points.w - points.b), b: Math.max(0, points.b - points.w) } };
}

// ---- storing and sharing ----
export const pack = (g) => ({ moves: g.moves.map(code), ended: g.ended });
// Replays a stored game, or returns null if any of it is damaged
export function unpack(stored) {
  if (!Array.isArray(stored?.moves)) return null;
  const g = newGame();
  for (const c of stored.moves) {
    if (typeof c !== 'string' || !/^([a-h][1-8]){2}[qrbn]?$/.test(c)) return null;
    if (!make(g, { from: R.squareOf(c.slice(0, 2)), to: R.squareOf(c.slice(2, 4)), promotion: c[4] ?? null })) return null;
  }
  const e = stored.ended;
  if (e && ['w', 'b', null].includes(e.winner) && typeof e.reason === 'string') g.ended = { winner: e.winner, reason: e.reason };
  return g;
}
// The game as PGN, which chess sites and programs can open
export function toPgn(g, date) {
  const { over, winner } = status(g), result = !over ? '*' : winner === 'w' ? '1-0' : winner === 'b' ? '0-1' : '1/2-1/2';
  const two = (n) => String(n).padStart(2, '0');
  const tags = { Event: 'Casual game', Site: '?', Date: `${date.getFullYear()}.${two(date.getMonth() + 1)}.${two(date.getDate())}`, Round: '-', White: 'White', Black: 'Black', Result: result };
  const body = [...g.san.map((s, i) => (i % 2 ? s : `${i / 2 + 1}. ${s}`)), result].join(' ');
  return `${Object.entries(tags).map(([k, v]) => `[${k} "${v}"]`).join('\n')}\n\n${body.replace(/(.{1,79})(\s|$)/g, '$1\n')}`;
}
