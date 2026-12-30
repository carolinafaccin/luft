# Luft

A chessboard for two players sharing a tablet. It runs in the browser, installs on the home screen and works offline. *Luft* is the chess word, borrowed from German for *air*, for a square left free so that the king can breathe.

![A game in progress: the board on the left, the two players and the list of moves on the right](docs/img/board.png)

## How to use it

Lay the tablet between the two players, White at the bottom. Tap a piece and then a square, or drag it there. The panel of the player to move lights up, and the top player's pieces and panel are turned around to face them.

- Only legal moves are accepted, including castling, en passant and the choice of piece when a pawn is promoted.
- Checkmate, stalemate, positions that nobody can win, the fifth repetition and the 75-move rule end the game. After a third repetition or 50 moves without progress, the players may take the draw.
- *Undo* takes back moves one by one. *End game* is for resigning or agreeing a draw.
- *Settings* turns each of these on or off: hints of where a piece can go, the marks for the last move and for check, undo, the coordinates, the taken pieces, the list of moves and the sound. It also turns all the pieces the same way, for players sitting side by side, and puts Black at the bottom. The choices are remembered.
- *Settings* also copies the game as PGN, to open in a chess site or program.
- The screen stays on for as long as the app is open, and the game is still there after closing it.

## Learn

*Learn* has short lessons for someone who has never played: what each piece does, check and checkmate, castling and the other special moves, and first ideas for playing well. Each one is a few positions solved by moving the pieces. There is no score, no clock and nothing to keep up with. Start anywhere and stop at any point, and a game in progress stays as it was. *Settings* can hide the button.

*Training*, in the same place, has 75 positions to solve, from easier to harder: checkmates in one, two and three moves, forks, pins, discovered attacks, special moves, promoting a pawn, holding a difficult game, and a mixed set with no clues. Black answers each move, and *Show me* points to the next one.

To send the lessons to someone, use the address with `#learn` at the end: <https://luft.faccincarolina.workers.dev/#learn>. It works on a phone too.

## The clock

There is no clock on the board. [Zeitnot](https://github.com/carolinafaccin/zeitnot), a chess clock for the phone, goes beside it.

## Install on a tablet

Open the published address, then choose *Install app* or *Add to Home screen* in the browser menu (Android, Chrome), or *Add to Home Screen* in the Share menu (iPad, Safari).

## Privacy

Everything stays on the device. There are no accounts, cookies, analytics or requests to other services.

## Run

It needs Node 22 or later to run the tests and [Wrangler](https://developers.cloudflare.com/workers/wrangler/) to serve the site. There are no dependencies and no build step.

```
npm test         # rules of chess, the game and file checks
npm run dev      # http://localhost:8791
npm run stamp    # after changing anything in public/: updates the list in sw.js
npm run deploy   # publishes public/ to Cloudflare Workers
```

The move generator is checked with *perft*: it counts every line of play to a given depth from five positions, and the totals must match the [published reference values](https://www.chessprogramming.org/Perft_Results).

The tests also play every step of the lessons through the same rules: the hints must lead to the end, a checkmate must be there in the number of moves given, and in lessons about winning pieces a small search must agree that the move asked for is the best one.

The training positions come from games that [Stockfish](https://stockfishchess.org) played against itself for this app. It also checked that no other move does as well as the solution.

## Layout

| Path | What it is |
| --- | --- |
| `public/js/rules.js` | The rules of chess: legal moves, check, notation |
| `public/js/game.js` | One game: how it ends, undo, storing and PGN |
| `public/js/pieces.js` | The drawings of the pieces |
| `public/js/feedback.js` | Sound and keeping the screen on |
| `public/js/board.js` | A board on the screen: drawing, taps and drags |
| `public/js/main.js` | The screen of the game |
| `public/js/lessons.js` | The lessons: positions, goals and texts |
| `public/js/training.js` | The training: positions and solutions |
| `public/js/lesson.js` | Whether a move serves the goal of a lesson |
| `public/js/learn.js` | The screen of the lessons and the training |
| `public/sw.js` | Offline support and updates: stores a release whole, or not at all |
| `public/js/updates.js` | When to move to a new version |
| `scripts/stamp.mjs` | Lists the published files in `sw.js` |
| `scripts/icons.mjs` | Draws the icons |

## Limits

- Both players use the same device: there is no online play and no computer opponent.
- One game is kept at a time.

## License

GPL-3.0. See `LICENSE`, and `ACKNOWLEDGMENTS.md` for authorship and tools.
