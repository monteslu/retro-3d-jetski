// Cut short gameplay loops from the romdev recordings. Keep pixel edges sharp.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import systems from '../systems.json' with { type: 'json' };

mkdirSync('previews/v2', { recursive: true });
for (const id of Object.keys(systems)) {
  if (process.argv[2] && id !== process.argv[2]) continue;
  const preview = id === 'nes' ? 'previews/v2/nes-reef-rush.gif' : id === 'amiga' ? 'previews/v2/amiga-blitter.gif' : 'previews/v2/' + id + '.gif';
  const width =
    {
      mac: 320,
      maccolor: 320,
      amiga: 320,
      atari2600: 320,
      gb: 160,
      gbc: 160,
      gg: 160,
      gba: 240,
      lynx: 160,
      gametank: 128,
    }[id] ?? 256;
  const start =
    { nes: 0.5, gb: 1.1, gbc: 1.6, amiga: 1.5, atari7800: 2.2, lynx: 3, gba: 8.2, mac: 6.65, maccolor: 1.6 }[id] ?? 1.5;
  const graph =
    'fps=30:start_time=0,trim=end_frame=150,scale=' +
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
    '5.1',
    '-i',
    'downloads/JetSki-' + id + '.mp4',
    '-filter_complex',
    graph,
    '-an',
    '-loop',
    '0',
    '-y',
    preview,
  ]);
  // A 30 fps GIF alternates 3 and 4 centisecond delays. Check the muxed
  // timeline as well as its duration so no capture gets a longer last frame.
  const timing = JSON.parse(
    execFileSync('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'packet=pts_time,duration_time',
      '-of',
      'json',
      preview,
    ]),
  );
  assert.equal(timing.packets.length, 150, id);
  for (const [i, packet] of timing.packets.entries()) {
    assert.equal(Math.round(packet.pts_time * 100), Math.round((i * 100) / 30), id);
    assert.equal(
      Math.round(packet.duration_time * 100),
      Math.round(((i + 1) * 100) / 30) - Math.round((i * 100) / 30),
      id,
    );
  }
  console.log(id);
}
