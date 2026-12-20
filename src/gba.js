import { engine, source } from './common.js';
import { surface, inks, horizon } from './gba-sky.js';
export function makeProject() {
  return {
    language: 'c',
    ext: 'gba',
    sources: { 'main.c': source('gba.c').replace('// GAME', engine()) },
    pack(code) {
      if (code.length > 65536) throw Error('overlap');
      const data = Buffer.alloc(16 << 20);
      code.copy(data);
      data.set(horizon(), 0x11000);
      inks.forEach((c, i) =>
        data.writeUInt16LE(((c >> 19) & 31) | ((c >> 6) & 992) | ((c << 7) & 31744), 65536 + i * 2),
      );
      for (let f = 0; f < 256; f++) data.set(surface(f), 131072 + 38400 * f);
      return data;
    },
  };
}
