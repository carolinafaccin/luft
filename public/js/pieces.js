// The pieces, drawn for this app in a 48 by 48 box: an outline that is filled, then the
// lines on top of it. The colours come from the style sheet.
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const BASE = 'M13 42v-3.5l3-3.5h16l3 3.5V42z';
const SHAPES = {
  p: [`M20.5 23C20.5 29 18 32 16.5 35h15C30 32 27.5 29 27.5 23z${dot(24, 17, 6.5)}${BASE}`, ''],
  r: [`M17.5 35l1.5-15h10l1.5 15zM14 9h5v3.5h2.7V9h4.6v3.5H29V9h5v7.5L30.5 20h-13L14 16.5z${BASE}`, ''],
  n: [`M16 35C15.5 28.5 22 26.5 22.5 21.5C19.5 22 18 25 14.5 25.5C12 25.8 10 23.5 10.8 21C13 17.5 14 12.5 18.5 10L19 5.5L23.5 8.5C32 9.5 35.5 18 32.5 35z${BASE}`, 'M19 15.2v.1M27.5 13.5C30 17 30.5 22 29.8 28'],
  b: [`M20 27C20 31 18.5 33 17 35h14C29.5 33 28 31 28 27zM24 9.5C30 13.5 32 18 31.5 22C31 25.5 28.5 27 28.5 27h-9C19.5 27 17 25.5 16.5 22C16 18 18 13.5 24 9.5z${dot(24, 7.5, 2.5)}${BASE}`, 'M24 15.5v7M20.5 19h7'],
  q: [`M15.5 35L10.5 15l7.2 8L19 11.5l5 10.5l5-10.5L30.3 23l7.2-8L32.5 35z${dot(10, 13, 2.4)}${dot(18.5, 9.3, 2.4)}${dot(29.5, 9.3, 2.4)}${dot(38, 13, 2.4)}${BASE}`, 'M16.5 30.5h15'],
  k: [`M22.5 14V10.5H19V7.5h3.5V4h3v3.5H29v3h-3.5V14zM16 35C11 28 10.5 24 12.5 20.5C15 16.5 20.5 16.5 24 21.5C20.5 16 21 13.5 24 13.5S27.5 16 24 21.5C27.5 16.5 33 16.5 35.5 20.5C37.5 24 37 28 32 35z${BASE}`, 'M24 21.5V30M16.5 30.5h15'],
};
export const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };

const SVG = 'http://www.w3.org/2000/svg';
// An SVG of a piece given by its FEN letter: capitals are White
export function drawPiece(letter) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '2.5 1.5 43 43');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('piece', letter < 'a' ? 'white' : 'black');
  SHAPES[letter.toLowerCase()].forEach((d, i) => {
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', d);
    if (i) path.classList.add('detail');
    svg.append(path);
  });
  return svg;
}
