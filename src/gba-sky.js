import { foreground } from './sea.js';
// Keep water indices 48..255 for the lens. Reserve 32 shades for the sky.
import { color, light } from './gba-light.js';
const { sin, cos, round, hypot, min, max, exp, abs } = Math;
function gradient(stops, count) {
  return Array.from({ length: count }, (_, i) => {
    const s = ((stops.length - 1) * i) / (count - 1),
      j = min(stops.length - 2, Math.floor(s)),
      f = s - j;
    return [0, 8, 16].reduce(
      (c, b) => c | (round(((stops[j] >> b) & 255) * (1 - f) + ((stops[j + 1] >> b) & 255) * f) << b),
      0,
    );
  });
}
export const inks = [...color];
inks.splice(16, 32, ...gradient([0x12449d, 0x218cda, 0x50c9f2, 0xa0ecf7, 0xffdf9c, 0xfffcec], 32));
const clamp = (x, a, b) => min(b, max(a, x));
export function bay(frame) {
  const phase = frame / 80,
    t = phase * 2 * Math.PI;
  const image = light(240, 160, phase);
  for (let y = 0; y < 160; y++)
    for (let x = 0; x < 240; x++) {
      const pos = y * 240 + x,
        c = image[pos];
      if (y >= 45) {
        if (c < 16) continue;
        const z = (y - 45) / 115;
        const m = x + 5 * sin(y * 1.47 + t * 3) + z * 11 * sin(x * 0.12 + y * 0.74 + t);
        const island = max(0, 1 - (y - 45) / 34) * max(0, 1 - min(abs(m - 25), abs(m - 222)) / 48);
        const sliver = 18 * max(0, 1 - abs(m - 41) / 5) * max(0, 1 - (y - 45) / 24);
        image[pos] = clamp(round(c - 25 * island + sliver), 48, 255);
        continue;
      }
      if (land[pos] >= 0) {
        image[pos] = land[pos];
        continue;
      }
      if (c === 1 && x > 78 && x < 112) continue;
      const d = hypot(x - 160, y - 22);
      const ray = exp((-d * d) / 630);
      let shade = 18 + 0.32 * y + ray * 11 + exp(-((x - 160) ** 2) / 3200) * 4;
      if (d < 9.2) shade = 47;
      const cloudX = x + sin(t) * 1.5;
      for (const [a, b, w, h] of clouds) {
        const u = (cloudX - a) / w;
        if (abs(u) > 1) continue;
        const line =
          b - h * (1 - u * u) * (0.72 + 0.16 * cos(u * 8) + 0.09 * sin(17 * u) + 0.06 * sin(u * 37));
        if (y < line || y > b) continue;
        const edge = y - line;
        shade = clamp(32 + 4 * ray + 5 * u + 9 * exp(-edge * 0.6) + 1.8 * sin(0.28 * x + y * 0.57), 29, 47);
      }
      if (
        y >=
        42 -
          6 * exp(-(((x - 124) / 20) ** 2)) -
          3 * exp(-(((x - 90) / 12) ** 2)) +
          sin(0.27 * x) +
          0.5 * cos(x * 0.56)
      )
        shade = 23 + 5 * ray;
      if (y >= 44 - 3 * exp(-(((x - 96) / 23) ** 2)) + sin(0.19 * x)) shade = 20 + 5 * ray;
      image[pos] = clamp(round(shade), 16, 47);
    }
  return image;
}
const clouds = [
  [18, 14, 26, 6],
  [55, 22, 29, 14],
  [74, 22, 15, 6],
  [121, 30, 17, 5],
  [213, 12, 31, 10],
  [185, 15, 12, 3],
  [8, 26, 19, 4],
];
const land = Int16Array.from({ length: 240 * 45 }, (_, i) =>
  foreground(Math.floor(((i % 240) * 256) / 240), Math.floor((Math.floor(i / 240) * 192) / 160)),
);

// Azimuth strip with extra pixels past north so a DMA row can wrap.
export function horizon() {
  const pixels = Buffer.alloc(1280 * 45);
  for (let y = 0; y < 45; y++)
    for (let i = 0; i < 1280; i++) {
      const x = i % 1024,
        a = (x * Math.PI) / 512;
      const d = hypot(x - 160, y - 22);
      let col = round(18 + 0.32 * y + 12 * exp((-d * d) / 630) + 4 * exp(-((x - 160) ** 2) / 3200));
      if (d < 9.2) col = 47;
      for (const [cx, b, w, h] of [
        ...clouds,
        [351, 26, 46, 11],
        [472, 13, 28, 6],
        [525, 16, 58, 12],
        [711, 22, 39, 14],
        [849, 25, 59, 8],
        [929, 21, 31, 12],
      ]) {
        const u = (x - cx) / w;
        if (abs(u) > 1) continue;
        let edge =
          y - b + h * (1 - u * u) * (0.72 + 0.16 * cos(8 * u) + 0.09 * sin(17 * u) + 0.06 * sin(37 * u));
        if (edge >= 0 && y <= b)
          col = round(33 + 5 * u + 10 * exp(-edge * 0.6) + 2 * sin(0.28 * x + y * 0.57));
      }
      const m = abs(sin(4 * a + 0.23)) ** 5 * 12 + abs(cos(3 * a - 0.5)) ** 16 * 9;
      const ridge = 43 - m + sin(a * 23) * 2 + sin(a * 63) + 0.8 * sin(1.53 * x);
      if (y >= ridge) col = round(23 + 3 * cos(a * 3) + 2 * sin(a * 91 - y * 0.9));
      if (y >= ridge + 5) col = y < ridge + 7 ? 11 : 10;
      // Keep both coastal silhouettes intact as the view wraps through north.
      if (x < 78 || (x >= 194 && x < 240)) {
        let c = land[y * 240 + x];
        if (c >= 0) col = c;
      }
      if ((x >= 240 && x < 288) || x > 990) {
        const u = x > 990 ? 1024 - x : x - 239;
        let shore = 32 + Math.floor(u * 0.33 + 1.2 * sin(x * 0.45) + 0.63 * sin(x * 2.1));
        if (y >= shore) col = y === shore ? 12 : y < shore + 3 ? 11 : 10;
      }
      if (y === 44 && col >= 16) col = 6;
      pixels[y * 1280 + i] = clamp(col, 0, 47);
    }
  return pixels;
}

// Project distance to the same pair of swells used for hull lift.
// Negative slopes deepen the trough and the sun catches the forward face.
export function surface(f) {
  const pic = bay((f * 80) / 256);
  const height = (a) => Math.sin((a * Math.PI) / 64) + 0.5 * Math.sin(((a * 3 + 45) * Math.PI) / 128);
  for (let y = 49; y < 160; y++) {
    const a = f + 7300 / (y - 45) - 99;
    for (let x = 0; x < 240; x++) {
      const p = y * 240 + x;
      if (pic[p] < 48) continue;
      let q = a + Math.sin((x - 120) * 0.046) * 6 + (x - 120) * 0.11;
      let crest = height(q);
      let slope = height(q + 6) - height(q - 6);
      pic[p] = clamp(round(pic[p] + slope * 26 + max(0, crest - 1) * 64), 48, 255);
    }
  }
  return pic;
}
