import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';

// Perft counts every line of play to a depth. The totals are the published reference values
// for these positions, which between them cover castling, en passant, promotion and pins.
const perft = (pos, depth) => (depth === 0 ? 1 : R.legalMoves(pos).reduce((n, m) => n + perft(R.play(pos, m), depth - 1), 0));
for (const [name, fen, counts] of [
  ['the starting position', R.START, [20, 400, 8902]],
  ['castling and pins', 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039]],
  ['en passant pins', '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['promotion', 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['promotion with check', 'rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486]],
]) {
  test(`counts every line from ${name}`, () => counts.forEach((n, i) => assert.equal(perft(R.fromFen(fen), i + 1), n)));
}
test('FEN goes in and comes out the same', () => {
  for (const fen of [R.START, 'r3k2r/8/8/3pP3/8/8/8/R3K2R w Kq d6 4 31']) assert.equal(R.toFen(R.fromFen(fen)), fen);
});

const san = (fen, from, to, promotion = null) => {
  const pos = R.fromFen(fen);
  return R.notation(pos, R.legalMoves(pos).find((m) => R.nameOf(m.from) === from && R.nameOf(m.to) === to && m.promotion === promotion));
};
test('writes moves in standard notation', () => {
  assert.equal(san(R.START, 'g1', 'f3'), 'Nf3');
  assert.equal(san('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1', 'e5', 'd6'), 'exd6');
  assert.equal(san('4k3/8/8/8/8/8/8/4K2R w K - 0 1', 'e1', 'g1'), 'O-O');
  assert.equal(san('k7/4P3/8/8/8/8/8/4K3 w - - 0 1', 'e7', 'e8', 'q'), 'e8=Q+');
  assert.equal(san('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1', 'a8'), 'Ra8#');
  assert.equal(san('4k3/8/8/8/8/4K3/8/R6R w - - 0 1', 'a1', 'd1'), 'Rad1');
  assert.equal(san('R7/8/8/4k3/8/8/8/R3K3 w - - 0 1', 'a1', 'a4'), 'R1a4');
  assert.equal(san('6k1/8/8/8/Q6Q/8/8/K6Q w - - 0 1', 'h4', 'e4'), 'Qh4e4');
});
test('knows when nobody can win any more', () => {
  const dead = (fen) => R.deadPosition(R.fromFen(`${fen} w - - 0 1`));
  assert.ok(dead('4k3/8/8/8/8/8/8/4K3'));
  assert.ok(dead('4k3/8/8/8/8/8/8/4KN2'));
  assert.ok(dead('2b1k3/8/8/8/8/8/8/4KB2'));
  assert.ok(!dead('4kb2/8/8/8/8/8/8/4KB2'));
  assert.ok(!dead('4k3/8/8/8/8/8/8/3NKN2'));
  assert.ok(!dead('4k3/8/8/8/8/8/P7/4K3'));
});
