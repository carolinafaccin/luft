# Luft

A chessboard for two players sharing a tablet. It runs in the browser, installs on the home screen and works offline. *Luft* is the chess word, borrowed from German for *air*, for a square left free so that the king can breathe.

![A game in progress: the board on the left, and the two players with the pieces they took on the right](docs/img/board.png)

## How to use it

It works like a physical board: it knows no rules and never refuses a move. Any piece can go to any square, in any order, and the players decide what is allowed. Lay the tablet between the two players, White at the bottom; the pieces of the player at the top are turned around to face them.

- **Move:** tap a piece and then a square, or drag it there. A piece it lands on comes off the board, beside the player who took it. To land on a piece of the same colour, drag.
- **Castle:** move the king, then the rook.
- **Take off and put back:** drag a piece to a player's panel, or tap both. Tap or drag it from there to bring it back.
- **Promote:** when a pawn reaches the last rank, choose a piece for it, or tap outside to leave the pawn. *+ Piece* adds any other spare piece.
- **Undo** takes back the last steps one by one, and *New game* sets the board up again.
- *Options* turns all the pieces the same way, for players sitting side by side, puts Black at the bottom, and switches the sound off.
- The screen stays on for as long as the app is open, and the board is as you left it after closing it.

There is no clock on the board. [Zeitnot](https://github.com/carolinafaccin/zeitnot), a chess clock for the phone, goes beside it.

## Install on a tablet

Open the published address, then choose *Install app* or *Add to Home screen* in the browser menu (Android, Chrome), or *Add to Home Screen* in the Share menu (iPad, Safari).

## Privacy

Everything stays on the device. There are no accounts, cookies, analytics or requests to other services.

## Run

It needs Node 22 or later to run the tests and [Wrangler](https://developers.cloudflare.com/workers/wrangler/) to serve the site. There are no dependencies and no build step.

```
npm test         # the board and file checks
npm run dev      # http://localhost:8791
npm run deploy   # publishes public/ to Cloudflare Workers
```

## Layout

| Path | What it is |
| --- | --- |
| `public/js/board.js` | The board and the pieces beside it, with no screen |
| `public/js/pieces.js` | The drawings of the pieces |
| `public/js/feedback.js` | Sound and keeping the screen on |
| `public/js/main.js` | The screen |
| `public/sw.js` | Offline support; a test checks that it lists every file |
| `scripts/icons.mjs` | Draws the icons |

## Limits

- Both players use the same device: there is no online play and no computer opponent.
- It does not know whose turn it is, or when there is a check or a mate.
- One game is kept at a time.

## License

GPL-3.0. See `LICENSE`, and `ACKNOWLEDGMENTS.md` for authorship and tools.
