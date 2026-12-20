import { ocean, coast, surface } from './nes-ocean.js';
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
  for (let f = 0; f < 48; f++) {
    const { ink, pal } = ocean(f / 48);
    for (let x = 0; x < 64; x++)
      maps[f * 1024 + 960 + x] = Math.round(8 - 6 * surface(x * 4, 184, (f * Math.PI) / 24));
    for (let j = 256; j < 960; j++) {
      const bank = 4 + 4 * (f % 12) + (j >> 8),
        base = (j % 32) * 8 + (j >> 5) * 2048;
      maps[f * 1024 + j] = bank + 64 * pal[j];
      put((((f / 12) | 0) * 64 + bank) * 256 + (j & 255), (x, y) => ink[base + y * 256 + x]);
    }
  }
  // Every high CHR page can pair any of its 12 wave phases with any
  // of 24 shoreline positions. Bank 6 in PRG holds the attribute strips.
  for (let p = 0; p < 24; p++) {
    const { ink, pal } = coast(p * 0.17, 12 - p),
      bank = p < 12 ? 4 + p * 4 : 40 + p;
    for (let j = 0; j < 256; j++) {
      maps[49152 + p * 256 + j] = bank + 64 * pal[j];
      const base = (j % 32) * 8 + (j >> 5) * 2048;
      for (let page = 0; page < 4; page++)
        put((page * 64 + bank) * 256 + j, (x, y) => ink[base + 256 * y + x]);
    }
  }
  for (let n = 0; n < 16; n++) {
    const b = riderSprite(n, 24, 32);
    for (let j = 0; j < 12; j++)
      put(n * 12 + j, (x, y) => b[(((j / 3) | 0) * 8 + y) * 24 + (j % 3) * 8 + x]);
    // Each MMC5 sprite page holds two depth steps. Leave room for the poles.
    for (let j = 0; j < 8; j++)
      put((4 + (n >> 1)) * 64 + 16 + (n & 1) * 8 + j, (x, y) => {
        const k = 0.33 + n * 0.051,
          u = Math.abs(x + (j % 4) * 8 - 15.5) / k,
          v = (y + (j >> 2) * 8 - 7.5) / k;
        if (Math.abs(v) > 7 || u > 11 + v * 0.47) return 0;
        if (v > 5.5) return 1;
        if (v < -5.5 || u > 9 + v * 0.47 || Math.abs(v + 3 - u * 0.69) < 1.6) return 3;
        return 2;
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
  const asm =
    '.segment "HEADER"\n.byte $4e,$45,$53,$1a,32,128,$50,0,0,0,0,0,0,0,0,0\n.segment "WATER"\n.incbin "maps.bin"\n.segment "CHR"\n.incbin "water.chr"\n.segment "AUX"\n' +
    source('slalom.s') +
    table('pages', 48, (i) => (i / 12) | 0) +
    table('bearing', 160, (i) => Math.max(0, Math.min(23, Math.round((i - 19) * 0.19)))) +
    table('scale', 160, (i) => i * 1.6) +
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
