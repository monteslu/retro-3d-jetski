// Breakwater Bay, two opposed halves. In the second half every tangent
// reverses, closing the circuit exactly. Heading is measured in turns.
import { horizon } from './gba-sky.js';
import { quantize } from './ridge-tiles.js';
const { floor, round, sin, cos, PI, abs, min, max } = Math;
const turns = [0, 0, -16, 14, 4, 32, 64];
export function heading(s) {
  const h = floor(s / 6),
    i = floor(s) - 6 * h,
    t = s - floor(s);
  return (64 * h + turns[i] + (turns[i + 1] - turns[i]) * t * t * (3 - 2 * t)) / 128;
}
// Integrate the tangent in camera coordinates to project a string of
// guide floats past the apex. Hide anything behind the camera.
export function courseView(s) {
  const a = heading(s),
    points = [];
  let u = 0,
    z = 0;
  for (let i = 1; i <= 112; i++) {
    const b = 2 * PI * (heading(s + (i - 0.5) / 64) - a);
    u += sin(b) / 64;
    z += cos(b) / 64;
    if (i % 16 === 0) points.push([u, z]);
  }
  return { a, points };
}
export function track(steps) {
  const direction = viewTable(128, steps);
  const force = direction.map((a, i) => {
    const next = direction[(i + 1) % direction.length];
    return ((next - a + 64) & 127) - 64;
  });
  // The gate approaches the centerline at crossing. Guide floats beyond
  // it still follow the next sector, even in a tight switchback.
  const lead = direction.map((a, i) =>
    round(courseView(i / steps).points[2][0] * 82 * min(1, 3 * (1 - (i % steps) / steps))),
  );
  return { direction, force, lead };
}
const strip = horizon();
export function skyPixel(x, y) {
  const i = floor(x * 1024) & 1023,
    j = min(44, floor(y * 45));
  let c = strip[j * 1280 + i];
  if (c >= 16 && Math.abs(i - 160) < 16 && Math.abs(j - 22) < 13) {
    const r = Math.hypot(i - 160, (j - 22) * 1.45);
    if (r < 10) c = 47;
    else if (c === 47) c = 37;
  }
  if (c < 16) return c;
  return min(9, max(3, round(3 + (c - 16) * 0.195)));
}
export function panorama(count, cap, cols, snes = false) {
  const tiles = [];
  for (let i = 0; i < count * 8; i++) {
    const x = i % count,
      y = (i / count) | 0;
    const tile = Uint8Array.from({ length: 64 }, (_, k) =>
      skyPixel((x + (k % 8) / 8) / count, (8 * y + (k >> 3)) / 64),
    );
    tiles.push(tile);
  }
  // Protect the lighthouse and palm silhouettes from averaging.
  const land = tiles.filter((t) => t.some((v) => v >= 10 || v < 3)),
    water = tiles.filter((t) => !land.includes(t));
  const l = quantize(land, min(land.length, Math.floor(cap * 0.53))),
    w = quantize(water, cap - l.length);
  for (const t of water) t.id += l.length;
  const map = Buffer.alloc(count * 1024);
  for (let j = 0; j < count; j++)
    for (let i = 0; i < cols * 8; i++) {
      const id = tiles[Math.floor(i / cols) * count + ((j + (i % cols)) % count)].id;
      if (snes) map.writeUInt16LE(0x2000 | id, j * 512 + i * 2);
      else map.writeUInt16BE(960 + id, j * 1024 + Math.floor(i / cols) * 128 + (i % cols) * 2);
    }
  return { dict: l.concat(w), map };
}
export function viewTable(n, steps) {
  return Array.from({ length: 12 * steps }, (_, i) => ((round(n * heading(i / steps)) % n) + n) % n);
}
export function horizonView(pixels, w, h, angle) {
  const rows = Math.round(h * 0.29);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < w; x++) pixels[y * w + x] = skyPixel(angle + (x / w) * 0.237, y / rows);
  return pixels;
}

// Course-side floats stay anchored a quarter sector apart. Integrate
// forward in the rider's frame, then divide by depth for perspective.
export function guides(width) {
  return Array.from({ length: 4 }, (_, j) =>
    Array.from({ length: 720 }, (_, i) => {
      const s = i / 60,
        a = heading(s),
        n = 15 * (j + 2) - (i % 15);
      let u = 0,
        z = 0;
      for (let k = 0; k < n; k++) {
        const b = 2 * PI * (heading(s + (k + 0.5) / 60) - a);
        u += sin(b);
        z += cos(b);
      }
      const scale = (width * 0.34) / (z + 9);
      return [
        round(max(-width * 0.35, min(width * 0.35, u * scale))),
        round(64 + 1180 / (z + 7)),
        round(10 * scale),
      ];
    }),
  );
}
export function floatTile(k) {
  return Uint8Array.from({ length: 64 }, (_, i) => {
    const x = abs((i % 8) - 3.5),
      y = i >> 3;
    if (y < k || x > (y - k) * 0.32 + 0.6) return 0;
    return y === 7 ? 1 : y === 5 ? 9 : i % 8 < 4 ? 13 : 14;
  });
}
