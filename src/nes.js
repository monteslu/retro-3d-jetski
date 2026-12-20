import { courseView, skyPixel } from './bay.js';
import { ocean, surface } from './nes-ocean.js';
import { riderSprite, source, table } from './slalom.js';
import { font } from './art.js';
export function makeProject() {
  const chr = Buffer.alloc(1048576),
    maps = Buffer.alloc(507904);
  function put(id, fn) {
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const v = fn(x, y);
        for (let p = 0; p < 2; p++) chr[16 * id + 8 * p + y] |= ((v >> p) & 1) << (7 - x);
      }
  }
  // Four quadrants each carry the same 12 sea states, with 24 different
  // sky strips. The two indices can advance independently in MMC5 ExRAM.
  for (let f = 0; f < 12; f++) {
    const { ink, pal } = ocean(f / 12);
    for (let x = 0; x < 64; x++)
      maps[f * 1024 + 960 + x] = Math.round(8 - 6 * surface(x * 4, 184, (f * Math.PI) / 6));
    for (let j = 256; j < 960; j++) {
      const bank = 4 + 4 * f + (j >> 8),
        base = (j % 32) * 8 + (j >> 5) * 2048;
      maps[f * 1024 + j] = bank + 64 * pal[j];
      for (let page = 0; page < 4; page++)
        put((page * 64 + bank) * 256 + (j & 255), (x, y) => ink[base + y * 256 + x]);
    }
  }
  for (let h = 0; h < 96; h++) {
    const p = h % 24,
      page = (h / 24) | 0,
      bank = p < 12 ? 4 + p * 4 : 40 + p;
    for (let j = 0; j < 256; j++) {
      const t = Array.from({ length: 64 }, (_, k) =>
        skyPixel(h / 96 + ((j % 32) * 8 + (k & 7)) / 1088, ((j >> 5) * 8 + (k >> 3)) / 64),
      );
      const pal = t.some((c) => c === 14 || c === 15) ? 3 : t.some((c) => c >= 10 || c < 3) ? 2 : 0;
      maps[(8 + page) * 8192 + p * 256 + j] = bank + 64 * pal;
      put((page * 64 + bank) * 256 + j, (x, y) => {
        const v = t[x + 8 * y];
        return pal === 2
          ? v === 12
            ? 3
            : v === 11
              ? 2
              : v === 10 || v < 3
                ? 1
                : 0
          : pal === 3
            ? v === 14 || v === 15
              ? 2
              : v === 9
                ? 3
                : v < 3
                  ? 0
                  : 1
            : Math.max(0, Math.min(3, Math.round((v - 3) / 2)));
      });
    }
  }
  for (let n = 0; n < 16; n++) {
    const b = riderSprite(n, 24, 32);
    for (let j = 0; j < 12; j++)
      put(n * 12 + j, (x, y) => b[(((j / 3) | 0) * 8 + y) * 24 + (j % 3) * 8 + x]);
    // A full-width dock and the pylons occupy separate tiles in the same bank.
    for (let j = 0; j < 18; j++)
      put((4 + (n >> 1)) * 64 + 16 + (n & 1) * 18 + j, (x, y) => {
        let k = 0.23 + 0.77 * (Math.min(13, n) / 13) ** 1.6;
        const u = Math.abs(x + (j % 6) * 8 - 23.5) / k,
          v = (y + Math.floor(j / 6) * 8 - 11.5) / k;
        const edge = 19.5 + v * 0.4;
        if (Math.abs(v) > 11.5 || u > edge) return 0;
        if (v > 9 || v < -10 || u > edge - 1) return 1;
        if (u > edge - 4) return Math.floor((v + 12) / 4) & 1 ? 1 : 3;
        if (v > 7 || v < -8) return 3;
        if (u > edge - 5.7) return 1;
        return Math.abs(v + 5 - u * 0.58) < 2.1 || Math.abs(v - 2 - u * 0.58) < 1.7 ? 3 : 2;
      });
    const h = 5 + n * 1.65;
    for (let j = 0; j < 8; j++)
      put((4 + (n >> 1)) * 64 + (n & 1) * 8 + j, (x, y) => {
        const u = Math.abs(x + (j & 1) * 8 - 7.5),
          v = 31 - y - (j >> 1) * 8;
        if (v >= h || u > h * (v < 4 ? 0.28 : 0.22)) return 0;
        return v > h - 3 || v < 3 || (v > h * 0.35 && v < h * 0.5) ? 3 : u > h * 0.16 ? 1 : 2;
      });
  }
  // Small paired leading beacons and foam spray below the transom.
  // Eight perspective sizes for the blue pace rider.
  for (let i = 0; i < 8; i++) {
    const w = 9 + i,
      h = 10 + 2 * i,
      pic = riderSprite(3, w, h);
    for (let j = 0; j < 6; j++)
      put((i < 5 ? 96 + i * 6 : 224 + (i - 5) * 6) + j, (x, y) => {
        let u = x + 8 * (j % 2) - ((16 - w) >> 1),
          v = y + 8 * (j >> 1) - 24 + h;
        return u >= 0 && u < w && v >= 0 ? pic[v * w + u] : 0;
      });
  }
  put(223, (x, y) => ((x - 3.5) ** 2 + (y - 3) ** 2 * 5 < 18 ? 1 : 0));
  put(214, (x, y) => (x < 1 || x > 6 || Math.abs(x - 3.5) > 1.5 + y / 4 ? 0 : y === 1 || y === 5 ? 3 : 2));
  for (let n = 0; n < 8; n++)
    put(215 + n, (x, y) => {
      const d = x - 1 - y * 0.71;
      return Math.abs(d) < 2 + (n % 3) * 0.5 ? ((x * 13 + y * 11 + n * 7) % 9 < 5 ? 3 : 2) : 0;
    });
  const chars = '0123456789WINLOSE/GAT';
  for (let n = 0; n < chars.length; n++)
    put(192 + n, (x, y) =>
      y > 0 && y < 6 && x < 6 ? (+font[chars[n]][y - 1] & (4 >> (x >> 1)) ? 3 : 1) : 1,
    );
  // 32 depth slices. Index by signed lateral distance from the hull.
  for (let d = 0; d < 32; d++)
    for (let x = 0; x < 256; x++) {
      const dx = x < 128 ? x : x - 256;
      maps[57344 + d * 256 + x] = Math.max(
        -66,
        Math.min(66, Math.round((dx * 1.6) / (1 + (3 * (31 - d)) / 31))),
      );
    }
  for (let i = 0; i < 12; i++)
    put(242 + i, (x, y) => {
      const u = x - 3.5,
        v = y - 3.5;
      if (i >= 8) return Math.hypot(u, v) < 1 + (i & 3) * 0.66 ? (y < 4 ? 3 : 2) : 0;
      const edge = u - v * 0.52 + Math.sin(y * 1.7 + i) * 0.85;
      if (Math.abs(edge) > 3.7 - 0.32 * y || (x * 31 + y * 17 + i * 19) % 17 < 2) return 0;
      return edge < 0.8 ? 3 : 2;
    });
  put(254, (x, y) =>
    (Math.abs(y - 3.5) < 1.5 && x < 7) || Math.abs(x - 6 + Math.abs(y - 3.5)) < 1.3 ? 3 : 0,
  );
  const views = Array.from({ length: 384 }, (_, i) => courseView(i / 32));
  const asm =
    '.segment "HEADER"\n.byte $4e,$45,$53,$1a,32,128,$50,0,0,0,0,0,0,0,0,0\n.segment "WATER"\n.incbin "maps.bin"\n.segment "CHR"\n.incbin "water.chr"\n.segment "AUX"\n' +
    source('nes-race.s') +
    table('pose', 32, (i) => Math.max(0, Math.min(6, Math.round((i - 8) * 0.375)))) +
    table('impactRise', 21, (i) => Math.round(i * (20 - i) * 0.27)) +
    table('impactSpread', 21, (i) => Math.round(9 + 1.5 * (20 - i))) +
    table('drift', 384, (i) => Math.round(views[i].a * 128) & 127) +
    table('azimuth', 384, (i) => Math.round(views[i].a * 96) % 96) +
    table('bearingBank', 96, (i) => 136 + Math.floor(i / 24)) +
    table('bearingPage', 96, (i) => (i % 24) + 160) +
    table('quadrant', 96, (i) => Math.floor(i / 24)) +
    table('bend', 384, (i) => Math.round(views[i].points[2][0] * 38 * Math.min(1, (32 - (i % 32)) / 10))) +
    table('ahead', 384, (i) => Math.round(views[i].points[3][0] * 65)) +
    table('farther', 384, (i) => Math.round(views[i].points[4][0] * 66)) +
    source('nes.s');
  const cfg = `MEMORY {
 HEADER:start=0,size=16,file=%O;
 WATER:start=0,size=507904,file=%O,fill=yes;
 AUX:start=$c000,size=8192,file=%O,fill=yes;
 FIXED:start=$e000,size=8186,file=%O,fill=yes;
 VECTORS:start=$fffa,size=6,file=%O;
 CHR:start=0,size=1048576,file=%O;
 }
 SEGMENTS {
 HEADER:load=HEADER,type=ro;
 WATER:load=WATER,type=ro;
 AUX:load=AUX,type=ro;
 FIXED:load=FIXED,type=ro;
 VECTORS:load=VECTORS,type=ro;
 CHR:load=CHR,type=ro;
 }`;
  return { asm, cfg, files: { 'maps.bin': maps, 'water.chr': chr }, ext: 'nes' };
}
