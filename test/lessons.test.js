import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../public/js/rules.js';
import { LESSONS } from '../public/js/lessons.js';
import { TRAINING } from '../public/js/training.js';
import { attempt, begin, codeOf, hint, mates } from '../public/js/lesson.js';

const lessons = LESSONS.flatMap((g) => g.lessons), training = TRAINING.flatMap((g) => g.lessons);
const steps = [...lessons, ...training].flatMap((l) => l.steps.map((step, i) => ({ step, id: l.id, name: `${l.id} ${i + 1}` })));
const GOALS = ['take', 'reach', 'play', 'check', 'any', 'mate'];

test('every lesson has its own id, and every step one goal and its texts', () => {
  assert.equal(new Set([...lessons, ...training].map((l) => l.id)).size, lessons.length + training.length);
  assert.equal(new Set(training.flatMap((l) => l.steps.map((s) => s.fen))).size, training.flatMap((l) => l.steps).length);
  for (const { step, name } of steps) {
    assert.equal(GOALS.filter((g) => step[g]).length, 1, name);
    assert.ok(step.say && (step.done || step.no), name);
  }
});
test('every position could be on a board', () => {
  for (const { step, name } of steps) {
    const pos = R.fromFen(step.fen);
    assert.equal(pos.board.length, 64, name);
    assert.equal(R.toFen(pos), step.fen, name);
    assert.equal(pos.turn, 'w', name);
    assert.ok(!R.inCheck(pos, 'b'), `${name}: Black is in check on White's move`);
    assert.ok(pos.board.every((p, s) => p?.toLowerCase() !== 'p' || (R.rankOf(s) > 0 && R.rankOf(s) < 7)), `${name}: a pawn on the first or last row`);
    for (const k of ['K', 'k']) assert.ok(pos.board.filter((p) => p === k).length <= 1, name);
    if (!step.take && !step.reach) assert.ok(pos.board.includes('K') && pos.board.includes('k'), `${name}: a king is missing`);
    if (step.last) {
      assert.equal(R.colorOf(pos.board[R.squareOf(step.last.slice(2))]), 'b', name);
      assert.equal(pos.board[R.squareOf(step.last)], null, name);
    }
  }
});
test('following the hints finishes every step', () => {
  for (const { step, name } of steps) {
    let state = begin(step);
    for (let i = 0; i < 12 && !state.done; i++) {
      const m = hint(state);
      assert.ok(m, `${name}: no hint`);
      const tried = attempt(state, m);
      assert.ok(['on', 'done'].includes(tried.result), `${name}: ${tried.result}`);
      state = tried.state;
    }
    assert.ok(state.done, name);
  }
});
test('every move written in a line is legal, whichever way it goes', () => {
  for (const { step, name } of steps.filter((s) => s.step.play)) {
    const walk = (pos, [now, ...rest]) => now?.split('|').forEach((code) => {
      const m = R.legalMoves(pos).find((l) => codeOf(l) === code);
      assert.ok(m, `${name}: ${code}`);
      walk(R.play(pos, m), rest);
    });
    walk(R.fromFen(step.fen), step.play.split(' '));
  }
});
test('checkmates take exactly the moves they say', () => {
  for (const { step, name } of steps.filter((s) => s.step.mate)) {
    const pos = R.fromFen(step.fen);
    assert.ok(mates(pos, step.mate), name);
    assert.ok(!mates(pos, step.mate - 1), `${name}: there is a shorter one`);
  }
});

// A small search: how many points White comes out ahead, with best play for a few moves and
// then only captures
const VALUES = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };
const points = (pos) => pos.board.reduce((n, p) => n + (p ? VALUES[p.toLowerCase()] * (R.colorOf(p) === pos.turn ? 1 : -1) : 0), 0);
function search(pos, depth, low = -999, high = 999) {
  const all = R.legalMoves(pos), checked = R.inCheck(pos);
  if (!all.length) return checked ? -500 - depth : 0;
  let best = -999;
  if (depth <= 0 && !checked) { best = points(pos); if (best >= high) return best; low = Math.max(low, best); }
  const moves = (depth > 0 || checked ? all : all.filter((m) => m.captured)).sort((a, b) => (VALUES[b.captured?.toLowerCase()] ?? -1) - (VALUES[a.captured?.toLowerCase()] ?? -1));
  for (const m of moves) {
    best = Math.max(best, -search(R.play(pos, m), depth - 1, -high, -low));
    low = Math.max(low, best);
    if (low >= high) break;
  }
  return best;
}
const scores = (pos, depth) => new Map(R.legalMoves(pos).map((m) => [codeOf(m), -search(R.play(pos, m), depth)]));
test('in lessons about winning or keeping pieces, the moves asked for are the best ones', () => {
  for (const { step, name } of steps.filter((s) => ['values', 'safety', 'forks', 'pins'].includes(s.id))) {
    const all = scores(R.fromFen(step.fen), 3), asked = step.play.split(' ')[0].split('|');
    const worst = Math.min(...asked.map((c) => all.get(c))), other = Math.max(...[...all].filter(([c]) => !asked.includes(c)).map(([, v]) => v));
    assert.ok(worst > other, `${name}: asked ${worst}, another move ${other} ${JSON.stringify([...all])}`);
  }
});
test('training does what each theme promises', () => {
  const played = (step) => step.play.split(' ').reduce(([pos, moves], code) => { const m = R.legalMoves(pos).find((l) => codeOf(l) === code); return [R.play(pos, m), [...moves, m]]; }, [R.fromFen(step.fen), []]);
  for (const { id, steps: list } of training) {
    list.forEach((step, i) => {
      const name = `${id} ${i + 1}`;
      if (step.mate) return; // checked above
      const [end, moves] = played(step), mine = moves.filter((_, k) => k % 2 === 0), gain = -points(end) - points(R.fromFen(step.fen));
      if (id === 'mate-3') { assert.ok(R.inCheck(end) && !R.legalMoves(end).length, name); assert.equal(mine.length, 3, name); }
      if (['t-forks', 't-pins', 't-discovered', 't-mixed'].includes(id) && moves.length < 7) assert.ok(gain >= 2, `${name}: ${gain}`);
      if (id === 't-special') assert.ok(mine.some((m) => m.ep || m.castle), name);
      if (id === 't-promotion') assert.ok(mine.some((m) => m.promotion === 'q'), name);
    });
  }
});
test('getting out of check: one way at a time', () => {
  const ways = steps.filter((s) => s.id === 'escape').map(({ step }) => {
    const pos = R.fromFen(step.fen);
    assert.ok(R.inCheck(pos));
    return [...new Set(R.legalMoves(pos).map((m) => (m.captured ? 'take' : m.piece === 'K' ? 'move' : 'block')))].join();
  });
  assert.deepEqual(ways, ['move', 'block', 'take']);
});
test('what the texts say about the positions is true', () => {
  const at = (id, i) => R.fromFen(lessons.find((l) => l.id === id).steps[i - 1].fen);
  const after = (pos, code) => R.play(pos, R.legalMoves(pos).find((m) => codeOf(m) === code));
  assert.equal(R.legalMoves(at('pawn', 3)).length, 1); // just one move left
  for (const [i, code] of [[1, 'f1f7'], [2, 'b1b6']]) { // the draws to avoid
    const pos = after(at('stalemate', i), code);
    assert.ok(!R.legalMoves(pos).length && !R.inCheck(pos));
  }
  assert.ok(!R.legalMoves(at('castling', 3)).some((m) => m.castle === 'k')); // not through an attacked square
  const fork = after(after(after(at('forks', 3), 'd1d5'), 'g8h8'), 'd5a8');
  assert.ok(R.inCheck(fork) && !R.legalMoves(fork).length); // it is even checkmate
  const scholar = after(at('notation', 4), 'h5f7');
  assert.ok(R.inCheck(scholar) && !R.legalMoves(scholar).length);
  assert.equal(R.legalMoves(at('values', 1)).filter((m) => m.piece === 'N' && m.captured).length, 3);
});
test('a move that misses changes nothing, and a dead end is noticed', () => {
  const find = (id, i) => begin(lessons.find((l) => l.id === id).steps[i - 1]);
  const go = (state, code) => attempt(state, { from: R.squareOf(code), to: R.squareOf(code.slice(2)) });
  const mate = find('stalemate', 1);
  assert.deepEqual(go(mate, 'f1f7'), { state: mate, result: 'stalemate' });
  assert.deepEqual(go(mate, 'f1f2'), { state: mate, result: 'no' });
  assert.equal(go(go(find('pawn', 4), 'b2c3').state, 'c3c4').result, 'stuck');
});
