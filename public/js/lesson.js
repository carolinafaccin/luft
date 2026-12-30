// One step of a lesson, with no screen: a position, a goal, and whether a move serves it.
// The learner is always White. The goals are:
//   take    take every black piece; Black does not move
//   reach   bring a piece to a square; Black does not move
//   play    play a line, such as 'b5c7 e8e7 c7a8': the learner's move, the answer, and so on.
//           Moves that are equally good are written together, as in 'e2e4|d2d4'. Checkmate
//           is always right, even if the line has another move
//   check   give check
//   any     any legal move
//   mate    checkmate in this many moves, however Black answers
import { fromFen, inCheck, legalMoves, nameOf, notation, play, squareOf, toFen } from './rules.js';

export const codeOf = (m) => nameOf(m.from) + nameOf(m.to) + (m.promotion ?? '');
const read = (code) => ({ from: squareOf(code.slice(0, 2)), to: squareOf(code.slice(2, 4)) });
const find = (pos, code) => legalMoves(pos).find((m) => codeOf(m) === code);
const free = (step) => Boolean(step.take || step.reach);

// `line` counts the moves of the learner and of Black so far, and `san` writes them down
export function begin(step) {
  return { step, pos: fromFen(step.fen), last: step.last ? read(step.last) : null, line: 0, san: [], done: false };
}

// Can White, to move, force checkmate within n moves?
export const mates = (pos, n) => n > 0 && legalMoves(pos).some((m) => leadsToMate(pos, m, n));
function leadsToMate(pos, m, n) {
  const next = play(pos, m), answers = legalMoves(next);
  if (!answers.length) return inCheck(next);
  return n > 1 && answers.every((a) => mates(play(next, a), n - 1));
}
const met = ({ take, reach }, pos, m) => (take ? pos.board.every((p) => p === null || p < 'a') : m.to === squareOf(reach));
// White moves again at once, with Black standing still
const stay = (pos, m) => ({ ...play(pos, m), turn: 'w', ep: null });

const isMate = (pos) => inCheck(pos) && !legalMoves(pos).length;
function serves({ step, pos, line }, m) {
  if (free(step)) return true;
  if (step.play) return step.play.split(' ')[line].split('|').includes(codeOf(m)) || isMate(play(pos, m));
  if (step.check) return inCheck(play(pos, m));
  if (step.mate) return leadsToMate(pos, m, step.mate - line / 2);
  return true;
}

// Tries a legal move. Returns { state, result }: 'done', 'on' (good, keep going), 'stuck' (the
// goal can no longer be reached), 'stalemate' or 'no'. After the last two nothing has moved.
// If Black has answered, `between` is the state before the answer.
export function attempt(state, { from, to, promotion = null }) {
  const { step, pos, line } = state, m = legalMoves(pos, from).find((l) => l.to === to && l.promotion === promotion);
  if (!m || state.done) return { state, result: 'no' };
  if (free(step)) {
    const next = { ...state, pos: stay(pos, m), last: m }, done = met(step, next.pos, m);
    return { state: { ...next, done }, result: done ? 'done' : hint(next) ? 'on' : 'stuck' };
  }
  const after = play(pos, m), answers = legalMoves(after);
  if (!serves(state, m)) return { state, result: !answers.length && !inCheck(after) ? 'stalemate' : 'no' };
  const next = { ...state, pos: after, last: m, line: line + 1, san: [...state.san, notation(pos, m)] };
  const over = step.play ? !answers.length || !step.play.split(' ')[line + 1] : step.mate ? !answers.length : true;
  if (over) return { state: { ...next, done: true }, result: 'done' };
  // Black answers with the move of the line, or else with one that holds out the longest
  const answer = step.play ? find(after, step.play.split(' ')[line + 1]) : answers.find((a) => !mates(play(after, a), step.mate - line / 2 - 2)) ?? answers[0];
  const done = Boolean(step.play) && !step.play.split(' ')[line + 2];
  return { state: { ...next, pos: play(after, answer), last: answer, line: line + 2, san: [...next.san, notation(after, answer)], done }, result: done ? 'done' : 'on', between: next };
}

// A move that brings the goal closer, or null when there is none
export function hint(state) {
  const { step, pos } = state;
  if (!free(step)) return legalMoves(pos).find((m) => serves(state, m)) ?? null;
  // Tries every way of moving, shortest first
  const seen = new Set([toFen({ ...pos, half: 0, full: 1 })]);
  let edge = [{ pos, first: null }];
  while (edge.length) {
    const further = [];
    for (const e of edge) {
      for (const m of legalMoves(e.pos)) {
        const next = { ...stay(e.pos, m), half: 0, full: 1 }, key = toFen(next), first = e.first ?? m;
        if (met(step, next, m)) return first;
        if (!seen.has(key)) { seen.add(key); further.push({ pos: next, first }); }
      }
    }
    edge = further;
  }
  return null;
}
