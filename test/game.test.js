import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../public/js/game.js';
import { squareOf, toFen, START } from '../public/js/rules.js';

function play(g, line) {
  for (const c of line.split(' ')) assert.ok(G.make(g, { from: squareOf(c), to: squareOf(c.slice(2)), promotion: c[4] ?? null }), c);
  return g;
}
const from = (line) => play(G.newGame(), line);
const MATE = 'f2f3 e7e5 g2g4 d8h4';

test('checkmate ends the game', () => {
  const g = from(MATE);
  assert.deepEqual(G.status(g), { over: true, winner: 'b', reason: 'checkmate', claim: null });
  assert.equal(G.make(g, { from: squareOf('a2'), to: squareOf('a3') }), false);
  assert.deepEqual(g.san, ['f3', 'e5', 'g4', 'Qh4#']);
});
test('stalemate is a draw', () => {
  const g = from('e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6');
  assert.equal(G.status(g).reason, 'stalemate');
  assert.equal(G.status(g).winner, null);
});
test('refuses illegal moves and a promotion without a piece', () => {
  const g = G.newGame();
  assert.equal(G.make(g, { from: squareOf('e2'), to: squareOf('e5') }), false);
  play(g, 'a2a4 b7b5 a4b5 a7a6 b5a6 c8b7 a6b7 h7h6');
  assert.equal(G.make(g, { from: squareOf('b7'), to: squareOf('a8') }), false);
  assert.ok(G.make(g, { from: squareOf('b7'), to: squareOf('a8'), promotion: 'n' }));
  assert.equal(g.san.at(-1), 'bxa8=N');
});
test('a third repetition can be claimed and the fifth ends the game', () => {
  const back = 'g1f3 g8f6 f3g1 f6g8', g = from(`${back} ${back}`);
  assert.equal(G.status(g).claim, 'threefold repetition');
  assert.equal(G.status(g).over, false);
  play(g, `${back} ${back}`);
  assert.equal(G.status(g).reason, 'fivefold repetition');
});
test('players can resign or agree a draw, and take it back', () => {
  const g = from('e2e4');
  assert.ok(G.resign(g, 'w'));
  assert.equal(G.status(g).winner, 'b');
  assert.equal(G.draw(g), false);
  G.undo(g);
  assert.equal(g.moves.length, 1);
  assert.ok(G.draw(g));
  assert.equal(G.status(g).reason, 'agreement');
});
test('undo goes back to the first position', () => {
  const g = from(MATE);
  while (G.undo(g));
  assert.equal(toFen(G.position(g)), START);
});
test('counts the pieces taken', () => {
  const { taken, lead } = G.material(from('e2e4 d7d5 e4d5 d8d5 b1c3 a7a6 c3d5'));
  assert.deepEqual(taken, { w: ['q', 'p'], b: ['P'] });
  assert.deepEqual(lead, { w: 9, b: 0 });
});
test('a stored game comes back, and a damaged one does not', () => {
  const g = from('e2e4 e7e5'); G.resign(g, 'b');
  assert.deepEqual(G.unpack(JSON.parse(JSON.stringify(G.pack(g)))), g);
  for (const bad of [null, {}, { moves: ['e2e5'] }, { moves: ['zz'] }, { moves: [3] }]) assert.equal(G.unpack(bad), null);
});
test('writes PGN', () => {
  const pgn = G.toPgn(from(MATE), new Date(2027, 0, 5));
  assert.match(pgn, /\[Date "2027\.01\.05"\]/);
  assert.match(pgn, /\n\n1\. f3 e5 2\. g4 Qh4# 0-1\n$/);
});
