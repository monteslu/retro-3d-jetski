import { riderSprite } from './slalom.js';
export function model(n, w, h) {
  return riderSprite([3, 4, 6, 5, 3, 1, 0, 2][n & 7] + (n & 8), w, h).map(
    (c) => [0, 1, n >= 32 ? 12 : 14, 9][c],
  );
}
// Hardware mirror flags create opposite gate, vertical reflection and finish icons.
export function marker(x, y, n) {
  if (n === 31) return Math.abs(x - y) < 3 && y < 20 ? 9 : 0;
  if (n === 30) return (x < 4 && y < 17) || (y > 13 && y < 17 && x < 11) || (y < 5 && x < 13) ? 13 : 0;
  let k = 0.32 + n * 0.024,
    dx = Math.abs(x / k - 37),
    dy = y / k;
  if (dx < 9 && dy < 21) return dx > 7 ? 1 : dy > 16 || dy < 4 || (dy > 9 && dy < 12) ? 9 : 14;
  return 0;
}
