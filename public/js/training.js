// The training: positions to solve, sorted by theme and from easier to harder. Each line is
//   position | the last move | the solution, as the moves of White and Black in turn
// The positions come from games and endings that Stockfish played against itself for this app,
// with White and Black swapped where needed so that the learner is always White. Stockfish also
// checked that no other move does as well. The tests check the rest through the rules of chess.
// Solved positions are remembered by their place in the list, so add new ones at the end.
const BETTER = 'Not bad, perhaps, but there is something better. Have another look.';
const set = (id, title, { mate, ...texts }, lines) => ({
  id, title,
  steps: lines.map((l) => { const [fen, last, play] = l.split(' | '); return { fen, last: last === '-' ? null : last, ...(mate ? { mate } : { play }), ...texts }; }),
});

export const TRAINING = [
  { group: 'Checkmates', lessons: [
    set('mate-1', 'Checkmate in one', { say: 'Checkmate in one move.', no: 'He still has a way out. Which squares can he reach?', mate: 1 }, [
      '5rk1/3rbp2/qP2p1pB/4Q3/p1P1n3/5P2/PP4PP/R4R1K w - - 3 23 | d6e4 | e5g7',
      '1r1q1rk1/p2b1pp1/3bp2p/8/1p2Q3/2PB2P1/PB3P1P/2R2RK1 w - - 0 20 | h7h6 | e4h7',
      '4kr2/4q1p1/p3PB1p/1R6/Q2r3P/P7/1P4P1/3R2K1 w - - 1 29 | d8d4 | b5b8',
      '2r1kb1r/1pp2ppb/7p/pN2q3/P7/4P3/1P1Q1PPP/3RKB1R w Kk - 0 15 | d5e5 | d2d7',
      'r3k3/pp3p1p/n2Q1B2/1bp2q2/2P5/P4P2/6PP/3nKB1R w Kq - 2 22 | h5f5 | d6e7',
      '5r1r/1bk1bRp1/1pp5/p1n1P1q1/3Q2Bp/1P2P2P/PBPP4/2K4R w - - 10 26 | a8f8 | d4d6',
      '4kbR1/1Q6/P1rp3q/3Npp2/2PnP3/1b4P1/1P2B3/R3K3 w - - 0 33 | f7f5 | b7e7',
      '2kr2nr/2p1ppbp/1RP3p1/p7/8/2P1P3/P1PBBPbP/3K3R w - - 0 14 | f3g2 | e2a6',
    ]),
    set('mate-2', 'Checkmate in two', { say: 'Checkmate in two moves.', no: 'That lets him get away. Look at every check first, even the ones that give something up.', mate: 2 }, [
      'r5k1/7R/1p4p1/3P1pP1/2p1P3/P3n2Q/4q3/6RK w - - 0 46 | c5c4 | h7h8 g8f7 h3h7',
      '1rnqr1k1/p2p4/4p1p1/1pp2pP1/5P2/1P1PP2Q/NKP5/3R1B1R w - - 1 22 | d6c8 | h3h8 g8f7 h1h7',
      'rn3rk1/pq4p1/1p2p1Qp/4P3/3p2N1/P1PB4/5PPP/1K5R w - - 0 29 | c5d4 | g4h6 g8h8 g6h7',
      'r1k2b1r/1p4p1/p1P1p3/q2n4/8/PQ2PP1P/1P2N2P/RNB2K1R w - - 1 17 | f6d5 | b3b7 c8d8 b7d7',
      '5n2/2Rbk3/4p1Pp/7r/2pBN3/1p6/1P4B1/6K1 w - - 0 44 | f5h5 | d4f6 e7e8 e4d6',
      'r1bqk2r/2ppbppp/p1n5/1n1N3Q/1p5P/1B1p4/PPP2PP1/R1B1K1NR w KQkq - 0 12 | e4d3 | d5f6 g7f6 h5f7',
      '3r1rk1/1bq2pbR/p1n1n1P1/3pp3/PP5Q/2P1P3/3BBP2/RN2K3 w Q - 2 25 | c5e6 | h7h8 g7h8 h4h7',
      '2r1rk2/2p2pbQ/p2p4/1q1b2NP/2n4P/8/PP3P2/K1B1R1R1 w - - 1 28 | e5c4 | h7h8 g7h8 g5h7',
    ]),
    set('mate-3', 'Checkmate in three', { say: 'Checkmate in three moves.', no: 'There is something faster. Look at the checks, and at where the king can go after each one.' }, [
      '1k6/1b6/pP1qBrQ1/2p4p/3b3P/BP1P2P1/6PK/4R3 w - - 1 30 | f2f6 | g6e8 d6d8 e8d8 b7c8 d8c8',
      '4k3/1p3r1p/1b4pB/1p6/3NN3/4R2P/1PP1K3/8 w - - 6 36 | c7b6 | e4f6 e8d8 e3e8 d8c7 h6f4',
      'r2k1b1R/3p4/8/pN1p4/1n3B2/pp6/1P3P1P/1B3K2 w - - 0 29 | a4a3 | h8f8 d8e7 f4d6 e7e6 b1f5',
      '2q2k1r/1p3ppp/r7/p2P4/P2P3n/2N2P2/4QK1P/4R2R w - - 1 27 | c6c8 | e2e7 f8g8 e7e8 c8e8 e1e8',
      '2r3k1/p1q4r/6p1/2p4p/5P2/P2QRKP1/7P/4R3 w - - 0 35 | g7c7 | d3g6 h7g7 e3e8 c8e8 e1e8',
      '1r3r2/p1p1k3/n2p3p/3QP1pq/3P4/4P1P1/PP3R1P/2R1B1K1 w - - 3 26 | a8b8 | c1c7 a6c7 d5d6 e7e8 f2f8',
    ]),
  ] },
  { group: 'Winning a piece', lessons: [
    set('t-forks', 'Forks', { say: 'One move attacks two things at once. Win a piece.', no: BETTER }, [
      '6k1/5p1p/1b2p2p/p3Q3/3P4/q5P1/5P1P/5BK1 w - - 0 32 | c5b6 | e5b8 g8g7 b8b6',
      '3r2k1/5pp1/1p5p/p1pq1N1P/3r1PP1/P1Q2PK1/1P6/3R4 w - - 3 39 | h8g8 | f5e7 g8f8 e7d5',
      '2b1k2r/3n1p2/rpnp2p1/2pNp2p/2P1P2P/P2P1N2/1R2BPP1/R5K1 w k - 3 23 | a7a6 | d5c7 e8e7 c7a6',
      'r2qkbnr/p1p1pppp/np6/3p4/4P3/2P5/PP1P1PPP/RNBQK1NR w KQkq - 0 5 | d6d5 | d1a4 d8d7 a4a6',
      '2r5/1b1p4/pp1kp1pr/2p1N3/1PP1P2p/4K2P/P4RP1/6R1 w - - 5 31 | e7d6 | e5f7 d6c7 f7h6',
      'rnb1k1nr/ppp1qppp/3p4/4p3/1b2P3/2N2N2/P1PP1PPP/R1BQKB1R w KQkq - 0 5 | c5b4 | c3d5 e7d8 d5b4',
      'rnq1r1k1/1p1bbpp1/3p1n1p/pp1Np3/2PPP3/P4NPP/3B1PB1/R1QR2K1 w - - 2 21 | f8e8 | d5b6 c8d8 b6a8',
      '8/1p3r1k/p3rq2/P2np1pP/R2p2p1/1P1P2N1/1KP2P2/4QR2 w - - 8 44 | f4f6 | e1e4 h7h6 e4d5',
    ]),
    set('t-pins', 'Pins and skewers', { say: 'Two black pieces stand on one line. Make use of it.', no: BETTER }, [
      '2R5/5p2/p2p1k1N/B1nP2r1/P3p3/3b4/1P3P2/4K3 w - - 1 45 | g4g5 | a5d8 f6g7 d8g5',
      '4k1r1/1p3p2/3bp2p/Qp1p4/P1rP2n1/1q3N1B/2bBPP2/R4R1K w - - 0 27 | a6b5 | a5a8 e8e7 a8g8',
      '5b1r/pp1k2q1/8/2P5/5P2/4P2p/P5PP/1RB2RK1 w - - 0 28 | e8d7 | b1b7 d7c6 b7g7',
      '2k3rr/1p2bp2/p1q1p3/3p1p2/PP6/3RP1P1/2P1N1QP/5RK1 w - - 0 26 | c4c6 | d3c3 c6c3 e2c3',
      'r4k1r/p2b1pbp/1pnp2p1/2P2q2/3P4/1P3B1P/P4PP1/BR1Q1RK1 w - - 1 18 | f6f5 | f3g4 f5d5 g4d7',
      'r1b1k2r/1pppqpp1/8/p7/NP1p1b1p/P1P2B1P/1B1n1PP1/R2Q1RK1 w kq - 0 14 | e4d2 | f1e1 e7e1 d1e1',
      '3k3r/p4pbp/1pp1n1p1/3qP1PP/5B2/2P2QKN/2P5/5R2 w - - 2 26 | c4d5 | f1d1 d5d1 f3d1',
    ]),
    set('t-discovered', 'Discovered attacks', { say: 'Move one piece away, and the one behind it attacks. Win a piece.', no: BETTER }, [
      '6k1/3r1pp1/p6p/bp1Nr3/2p4P/4BB2/P1K2PP1/3R4 w - - 3 37 | d6d7 | d5f6 g7f6 d1d7',
      '7r/p2kbp2/2n4p/3pP2R/P3b1P1/2B1PN2/6B1/5K2 w - - 1 35 | d6d7 | e5e6 f7e6 c3h8',
      'r3k2r/2p1bppp/1p2b3/P2p2Pn/3P4/1PB2P1P/P1NQ4/1K1R1Bq1 w kq - 0 21 | h2g1 | f1b5 e8d8 d1g1',
      'r3kb1r/1p2pppp/pqn2n2/1N5b/P1Bp4/1Q2P3/1P1B1PPP/R4RK1 w kq - 2 14 | f3h5 | b5d6 e7d6 b3b6',
      'rn2kbnr/1p2pppp/p7/2p5/3p1Pb1/1P2PNP1/PBPP1K1P/RN1Q1B1q w kq - 1 8 | c8g4 | f1b5 a6b5 d1h1',
      '1r3r2/1p5k/2n1b1p1/pNp2nq1/P3p2p/1PP2PP1/1Q1RP1BP/R1B3K1 w - - 2 26 | d8g5 | d2d7 e6d7 c1g5',
      '4k2r/nq2pn2/3p2pb/2pNPp1p/5P1P/2pP1QPB/1P3K2/2B4R w k - 0 27 | f6f5 | d5f6 e7f6 f3b7',
      '2b1k2r/1pp2pbp/rnn5/4p2q/1pPpP1N1/P2P2PP/1B2BP2/RQ2K1NR w KQk - 1 17 | a8a6 | g4f6 g7f6 e2h5',
    ]),
  ] },
  { group: 'Special moves', lessons: [
    set('t-special', 'En passant and castling', { say: 'One of the special moves is the best one here.', no: BETTER }, [
      'r1bqkb1r/pp2n2p/2n1p1p1/2ppPp2/P7/1P1B1N2/1BPP1PPP/RN1Q1RK1 w kq f6 0 9 | f7f5 | e5f6',
      '2kr1b1r/2pq1ppp/p4n2/Pp1Pp3/R2n4/1P1P1NP1/2P2PKP/1NBQ1R2 w - b6 0 13 | b7b5 | a5b6',
      'r3r1k1/p3qppp/bp6/2np4/3p4/PP1P4/R3BPPP/1QBNK2R w K - 2 19 | c8a6 | e1g1',
      '1kr1r3/pp1n1pp1/3b2q1/2pP1b1p/QP1Bp3/2N1PnPP/P2PNPB1/R4K1R w - c6 0 20 | c7c5 | d5c6 d7b6 d4b6',
      'r2qr1k1/pp3pp1/1b6/2PpP1Pp/3Bn1QP/2P1P2N/3P4/RN1K4 w - h6 0 24 | h7h5 | g5h6',
      '1n2k3/5pp1/1pp4r/p2p4/3PrP2/PQ2N2q/1P1B1R2/R3K3 w Q - 5 24 | e7e4 | e1c1',
      'b2q1rk1/r2pb1pp/p1n1p3/2p1Pp1Q/R2PB3/2P5/2PN1PPP/2B2RK1 w - f6 0 17 | f7f5 | e5f6',
      '1rb1k2r/pp1n1p2/2q2npb/8/P4p2/2N2N1P/BP1B3P/2QRK2R w Kk - 4 23 | c7c6 | e1g1',
    ]),
    set('t-promotion', 'Promoting a pawn', { say: 'Bring a pawn to the far side in time, and make a queen.', no: 'That is too slow, or it lets Black catch the pawn. Count the moves of both sides.' }, [
      '8/8/1P6/7k/8/3K3p/8/8 w - - 1 3 | h4h5 | b6b7 h5g4 b7b8q',
      '8/8/7P/5p2/1p5K/8/3k4/8 w - - 3 9 | c2d2 | h6h7 b4b3 h7h8q',
      '8/8/P4pK1/p7/3p4/3k1p2/8/8 w - - 0 1 | f4f3 | a6a7 d3e3 a7a8q',
      '1K6/6p1/3P4/8/7k/7p/8/8 w - - 0 1 | - | d6d7 h3h2 d7d8q',
      '2K5/8/4Pk2/8/1p6/3P4/5P2/8 w - - 1 1 | e5f6 | c8d7 b4b3 e6e7 b3b2 e7e8q',
      '4K3/8/6p1/8/3P4/8/5k2/8 w - - 1 2 | e2f2 | d4d5 g6g5 d5d6 g5g4 d6d7 g4g3 d7d8q',
      '8/p2k4/5K2/4P2p/8/8/8/8 w - - 1 5 | c6d7 | f6f7 h5h4 e5e6 d7d6 e6e7 h4h3 e7e8q',
      '8/6K1/5P2/8/2p5/3k4/8/8 w - - 7 12 | d4d3 | f6f7 c4c3 f7f8q c3c2 f8f4 c2c1q f4c1',
    ]),
  ] },
  { group: 'Harder situations', lessons: [
    set('t-defence', 'Holding on', { say: 'White is in trouble. Only one move holds the game.', no: 'After that, Black gets the upper hand. What is the threat?' }, [
      'R7/8/8/1kp5/4P2p/8/1p4K1/7r w - - 6 9 | a4b5 | a8b8 b5a4 g2h1',
      '8/2b3k1/2p3p1/2P4p/1pK5/4R1P1/3rP2P/8 w - - 0 42 | d7d2 | e3e7 g7f6 e7c7',
      'r3k3/1P3pp1/4r3/2b2b1p/q6P/Pp2P3/1B2BKP1/R2R4 w q - 0 23 | b4b3 | e2b5 e8f8 b5a4',
      '3k3r/1p1r2pp/2p5/3n2P1/1b3B2/5K2/2P2Pp1/R5R1 w - - 0 29 | c3d5 | a1a8 d8e7 a8h8 d5f4 f3f4',
      '1rq2rk1/2p1b3/2n4p/1p2p2Q/pP1pP2P/P1PP4/5PKp/RN3R2 w - - 0 23 | g3h2 | h5g6 g8h8 g6h6 h8g8 h6g6',
      '6k1/p3b3/1p2pp2/6p1/nn5p/5PP1/PPr1NB1P/1K1RR3 w - - 2 26 | c4c2 | f2d4',
    ]),
    set('t-mixed', 'A bit of everything', { say: 'White to play and come out ahead. No other clue this time.', no: BETTER }, [
      'rn2kb1r/1p1qpppp/p2p1n2/1N6/Q2pP3/2P5/PP2NPPP/R1B1K2R w KQkq - 2 9 | d8d7 | b5c7 e8d8 a4d7 b8d7 c7a8',
      'rnb1kb1r/4ppp1/ppq2n1p/1Npp4/Q2P4/2P1BN2/PP2PPPP/R3KB1R w KQkq - 0 8 | a7a6 | b5c7 e8d8 a4c6 b8c6 c7a8',
      'r3k2r/1pq1bppp/p1b1pn2/P1p1N3/5B2/2N5/1PQ2PPP/R3R1K1 w kq - 5 14 | d7c6 | e5g6 e7d6 f4d6 c7d6 g6h8',
      'rnb1k2r/pp2p1bp/2p2ppB/q2p4/3P4/4PNP1/PPP2PBP/RN1QK2R w KQkq - 1 8 | d8a5 | b2b4 a5b4 c2c3 b4b2 h6g7',
      '3qr1k1/2pbn3/Bp1r2p1/p3Q1N1/P6P/2P5/2P2PP1/6KR w - - 1 31 | g7g8 | a6c4 e7d5 c4d5 d7e6 g5e6',
      '5rk1/1bp1bppp/1n6/1Bn5/8/1qQ1NN2/1P3PPP/2B2RK1 w - - 3 21 | d5b3 | e3f5 b3c3 f5e7 g8h8 b2c3',
      '6k1/1p3p1p/p2q2p1/8/2rr4/4R2Q/P2P1PP1/4R1K1 w - - 3 33 | c8c4 | h3h6 d4e4 e3e4 c4e4 e1e4',
      '2kr3r/1bN3pp/1p3n2/p7/Q2Pp1p1/b5P1/2R1KP1P/q4B1R w - - 0 25 | d5e4 | c7a6 a3c5 a4a1 b7a6 e2e1',
    ]),
  ] },
];
