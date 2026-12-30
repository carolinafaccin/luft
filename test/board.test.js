import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../public/js/board.js';

const at = (name) => 'abcdefgh'.indexOf(name[0]) + 8 * (name[1] - 1);
const after = (...moves) => moves.reduce((p, m) => B.move(p, at(m), at(m.slice(2))), B.START);

test('the pieces start on their squares', () => {
  for (const [square, piece] of [['a1', 'R'], ['e1', 'K'], ['d8', 'q'], ['h7', 'p'], ['e4', '.']]) assert.equal(B.START.board[at(square)], piece);
  assert.equal(B.nameOf(at('g5')), 'g5');
});
test('any piece can go to any square, from any square', () => {
  for (let from = 0; from < 64; from++) {
    if (B.START.board[from] === '.') continue;
    for (let to = 0; to < 64; to++) {
      if (to === from) continue;
      const p = B.move(B.START, from, to);
      assert.equal(p.board[to], B.START.board[from]);
      assert.equal(p.board[from], '.');
      assert.equal(p.off, B.START.board[to].replace('.', ''));
    }
  }
});
test('one colour can move twice, castle by hand and even take a king', () => {
  const p = after('e1g1', 'h1f1', 'd1e8');
  assert.equal(p.board.slice(4, 8), '.RK.');
  assert.equal(p.off, 'NBk'); // the knight and the bishop were still there
});
test('a piece taken off can come back, on an occupied square too', () => {
  const off = B.takeOff(B.START, at('d8'));
  assert.deepEqual([off.board[at('d8')], off.off], ['.', 'q']);
  const back = B.putBack(off, 'q', at('d2'));
  assert.deepEqual([back.board[at('d2')], back.off], ['q', 'P']);
});
test('putting back takes only one of several equal pieces', () => {
  assert.equal(B.putBack({ board: B.START.board, off: 'pnp' }, 'p', at('e4')).off, 'np');
});
test('spare pieces and promotion', () => {
  assert.equal(B.add(B.START, 'Q', at('e4')).board[at('e4')], 'Q');
  assert.equal(B.swap(B.START, at('a2'), 'N').off, '');
  assert.ok(B.atLastRank('P', at('c8')) && B.atLastRank('p', at('c1')));
  assert.ok(!B.atLastRank('P', at('c1')) && !B.atLastRank('Q', at('c8')));
});
test('knows which squares changed', () => {
  assert.deepEqual(B.changes(B.START, after('e2e4')), [at('e2'), at('e4')]);
});
test('stored positions come back, and damaged ones do not', () => {
  const list = [B.START, after('e2e4')];
  assert.deepEqual(B.restore(JSON.parse(JSON.stringify(list))), list);
  for (const bad of [null, [], {}, [{}], [{ board: 'x', off: '' }], [{ board: B.START.board }]]) assert.equal(B.restore(bad), null);
});
