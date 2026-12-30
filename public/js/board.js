// A physical chessboard: 64 squares and the pieces lying beside it. There are no rules here.
// Any piece can go anywhere, and what it lands on comes off the board.
//   board  64 characters from a1 (0) to h8 (63): a FEN letter, or '.' for an empty square
//   off    the pieces beside the board, as FEN letters
// Each step returns a new position and never changes the old one.
export const START = { board: `RNBQKBNRPPPPPPPP${'.'.repeat(32)}pppppppprnbqkbnr`, off: '' };
export const colorOf = (piece) => (piece === '.' ? null : piece < 'a' ? 'w' : 'b');
export const other = (color) => (color === 'w' ? 'b' : 'w');
export const fileOf = (s) => s & 7, rankOf = (s) => s >> 3;
export const nameOf = (s) => 'abcdefgh'[fileOf(s)] + (rankOf(s) + 1);

const put = (board, s, piece) => board.slice(0, s) + piece + board.slice(s + 1);
const taken = (piece) => (piece === '.' ? '' : piece);

export const move = ({ board, off }, from, to) => ({ board: put(put(board, from, '.'), to, board[from]), off: off + taken(board[to]) });
export const takeOff = ({ board, off }, from) => ({ board: put(board, from, '.'), off: off + taken(board[from]) });
// Puts one of the pieces beside the board back on it
export const putBack = ({ board, off }, piece, to) => ({ board: put(board, to, piece), off: off.replace(piece, '') + taken(board[to]) });
// Puts a spare piece on the board, as from a second set
export const add = ({ board, off }, piece, to) => ({ board: put(board, to, piece), off: off + taken(board[to]) });
// Swaps the piece on a square for another, as when a pawn is promoted
export const swap = ({ board, off }, s, piece) => ({ board: put(board, s, piece), off });
export const atLastRank = (piece, s) => (piece === 'P' && rankOf(s) === 7) || (piece === 'p' && rankOf(s) === 0);

// The squares that differ between two positions
export const changes = (a, b) => [...b.board].flatMap((p, s) => (p === a.board[s] ? [] : [s]));

const valid = (p) => /^[KQRBNPkqrbnp.]{64}$/.test(p?.board) && /^[KQRBNPkqrbnp]*$/.test(p.off);
// The stored positions, oldest first, or null if there is none or one is damaged
export const restore = (stored) => (Array.isArray(stored) && stored.length && stored.every(valid) ? stored.map(({ board, off }) => ({ board, off })) : null);
