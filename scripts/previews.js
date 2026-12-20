// Cut short gameplay loops from the romdev recordings. Keep pixel edges sharp.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import systems from '../systems.json' with { type: 'json' };

mkdirSync('previews', { recursive: true });
for (const id of Object.keys(systems)) {
  const width =
    {
      mac: 320,
      maccolor: 320,
      amiga: 320,
      atari2600: 160,
      gb: 160,
      gbc: 160,
      gg: 160,
      gba: 240,
      lynx: 160,
      gametank: 128,
    }[id] ?? 256;
  const start =
    { nes: 0.5, gb: 1.1, gbc: 1.6, amiga: 3, lynx: 3, gba: 8.2, mac: 2, maccolor: 2 }[id] ?? 1.5;
  const graph =
    'fps=' +
    (['nes', 'gbc', 'sms', 'gg', 'gba', 'genesis', 'snes', 'lynx'].includes(id) ? 30 : 15) +
    ',scale=' +
    width +
    ':-1:flags=' +
    (id === 'mac' ? 'area' : 'neighbor') +
    ',split[a][b];[a]palettegen=max_colors=128:reserve_transparent=1[p];[b][p]paletteuse=dither=none';
  execFileSync('ffmpeg', [
    '-loglevel',
    'error',
    '-threads',
    '2',
    '-filter_complex_threads',
    '2',
    '-ss',
    String(start),
    '-t',
    '5',
    '-i',
    'downloads/JetSki-' + id + '.mp4',
    '-filter_complex',
    graph,
    '-an',
    '-loop',
    '0',
    '-y',
    'previews/' + id + '.gif',
  ]);
  console.log(id);
}
