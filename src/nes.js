import { ocean } from './nes-ocean.js';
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
    for (let j = 0; j < 960; j++) {
      const bank = 4 + 4 * (f % 12) + (j >> 8),
        base = (j % 32) * 8 + (j >> 5) * 2048;
      maps[f * 1024 + j] = bank + 64 * pal[j];
      put((((f / 12) | 0) * 64 + bank) * 256 + (j & 255), (x, y) => ink[base + y * 256 + x]);
    }
  }
  for (let n = 0; n < 16; n++) {
    const b = riderSprite(n, 24, 32);
    for (let j = 0; j < 12; j++)
      put(n * 12 + j, (x, y) => b[(((j / 3) | 0) * 8 + y) * 24 + (j % 3) * 8 + x]);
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
