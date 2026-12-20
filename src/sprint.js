import { font } from './art.js';
import { riderSprite } from './slalom.js';
// Four sizes of a gold-helmeted opponent, shrink around the waterline.
export function challenger(write) {
  for (let f = 0; f < 4; f++) {
    const w = 16 - f * 2,
      h = 24 - f * 4,
      p = riderSprite(3, w, h);
    for (let j = 0; j < 6; j++)
      write(
        f * 6 + j,
        Uint8Array.from({ length: 64 }, (_, i) => {
          let x = (j & 1) * 8 + (i & 7) - f,
            y = (j >> 1) * 8 + (i >> 3) - 4 * f;
          if (x < 0 || x >= w || y < 0) return 0;
          return [0, 1, 13, 9][p[y * w + x]];
        }),
      );
  }
}
export function meter(write) {
  // Lap, position and four illuminated power segments.
  for (const [n, c] of [...'123LP'].entries())
    write(
      24 + n,
      Uint8Array.from({ length: 64 }, (_, i) => {
        const x = i & 7,
          y = i >> 3;
        return y > 0 && y < 6 && x >= 1 && x < 7 && font[c][y - 1] & (4 >> ((x - 1) >> 1))
          ? n > 2
            ? 13
            : 9
          : 1;
      }),
    );
  for (let n = 0; n < 2; n++)
    write(
      29 + n,
      Uint8Array.from({ length: 64 }, (_, i) => {
        const x = (i & 7) + ((i >> 3) >> 1);
        return x < 3 || x > 9 ? 0 : x === 3 || x === 9 || i < 8 || i >= 56 ? 1 : n ? 13 : 5;
      }),
    );
}
export function model(n, w, h) {
  return riderSprite([3, 4, 6, 5, 3, 1, 0, 2][n & 7] + (n & 8), w, h).map(
    (c) => [0, 1, n >= 32 ? 12 : 14, 9][c],
  );
}
// Hardware mirror flags create opposite gate, vertical reflection and finish icons.
export function marker(x, y, n) {
  if (n === 31) return Math.abs(x - y) < 3 && y < 20 ? 9 : 0;
  if (n === 30) {
    const r = Math.hypot(x, y),
      edge = Math.min(x, y) + 0.48 * Math.max(x, y);
    if (edge < 11) return edge > 9 ? 9 : edge < 5 ? 9 : 13;
    if (r > 24 && r < 28) return r > 26 ? 15 : 13;
    if (r > 30 && r < 37 && Math.abs(x - y) < 1.8) return 9;
    return 0;
  }
  let k = 0.32 + n * 0.024,
    dx = Math.abs(x / k - 37),
    dy = y / k;
  const u = x / k;
  // A beveled floating launch pad. Hull paint, twin white rails and gold inset.
  if (u <= 21 && dy <= 11) {
    if (u + dy > 29) return 0;
    if (dy > 9.5 || u > 19) return 1;
    if (dy > 8 || u > 16.5) return 9;
    let edge = dy + 0.55 * u;
    return edge < 3.8 ? 13 : edge < 5.8 ? 15 : edge < 8 ? 9 : 14;
  }
  if (dx < 8.2 - dy * 0.12 && dy < 21 && dx + dy < 24) {
    if (dx > 6.8 - dy * 0.12 || dy > 19) return 1;
    if (dy < 2 || (dy > 9 && dy < 13) || dy > 17) return 9;
    return u < 34 ? 13 : u > 39 ? 15 : 14;
  }
  return 0;
}
