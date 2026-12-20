import { rider } from './art.js';
export { source } from './common.js';
export const table = (name, n, f) =>
  name + ': .byte ' + Array.from({ length: n }, (_, i) => f(i) & 255).join(',') + '\n';
export function riderSprite(n, w, h) {
  const data = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const j = Math.floor((y * 34) / h),
        i = Math.floor((x * 29) / w - 3 - ((n & 7) - 3) * (1 - j / 29));
      const c = rider[j]?.[i];
      if (c && c !== ' ') data[y * w + x] = '0123f'.includes(c) ? 1 : 'ed'.includes(c) ? 2 : 3;
      else if (j >= 23 && Math.abs(i - 11) > 6 && (x * 17 + y * 49 + n) % 7 < 3) data[y * w + x] = 3;
    }
  return data;
}
// Paired pylons expand in perspective. Last two poses are the results.
export function ring(x, y, n, ratio = 1) {
  y *= ratio;
  n = Math.round(n);
  if (n === 15) return Math.abs(Math.abs(x) - Math.abs(y)) <= 2 && Math.abs(x) < 13 ? 3 : 0;
  if (n === 14)
    return (y < -1 && y > -14 && Math.abs(x) < 9 - y * 0.42) ||
      (Math.abs(x) < 2 && Math.abs(y) < 9) ||
      (y >= 8 && y <= 11 && Math.abs(x) < 9)
      ? 3
      : 0;
  const k = 0.32 + n * 0.056,
    dx = Math.abs(Math.abs(x) / k - 17),
    dy = y / k;
  // Floating kicker. The rails spread toward the camera, framing a white chevron.
  const u = Math.abs(x) / k;
  if (dy >= -6 && dy <= 7 && u < 8 + dy * 0.38)
    return dy < -4.6 || dy > 5 || u > 6 + dy * 0.38 || Math.abs(dy + 2 - u * 0.72) < 1.45 ? 3 : 2;
  if (dy > -15 && dy < 10 && dx < (dy < 6 ? 3.1 + 0.12 * (dy + 14) : 6))
    return dy < -11 || (dy > -5 && dy < -1) || dy >= 6 ? 3 : 2;
  if (dx < 7 && dy >= 10 && dy < 13) return 3;
  return 0;
}
