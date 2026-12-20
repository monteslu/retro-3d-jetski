"""Edit the romdev recordings into a 720p reel. Run from the repository root."""
from pathlib import Path
from subprocess import run
import sys

# System, title, cut-in (seconds), presentation width, gain (dB).
# Reverse gallery order. Preserve the game clocks, including held frames.
shots = [
    ('gba', 'Game Boy Advance', 1.85, 1080, -4),
    ('gametank', 'GameTank', 2.2, 720, -6),
    ('maccolor', 'Macintosh II Color', 7, 960, 10),
    ('mac', 'Macintosh II Mono', 7, 960, 11),
    ('snes', 'Super NES', 1.0, 960, -3),
    ('genesis', 'Sega Genesis', 1.1, 960, 2),
    ('amiga', 'Amiga 500', 9.5, 1152, 9),
    ('pce', 'PC Engine', 1.6, 960, 15),
    ('lynx', 'Atari Lynx', 2.7, 1128, 6),
    ('msx2', 'MSX2', 1.9, 960, 9),
    ('gbc', 'Game Boy Color', 1.2, 800, 8),
    ('gg', 'Game Gear', 1.8, 800, 9),
    ('sms', 'Sega Master System', 1.75, 960, 9),
    ('atari7800', 'Atari 7800', 1.3, 960, 4),
    ('nes', 'NES', 1.5, 960, -4),
    ('gb', 'Game Boy', 1.15, 800, 9),
    ('c64', 'Commodore 64', 2.4, 960, 10),
    ('atari5200', 'Atari 5200', 1.65, 960, 8),
    ('msx', 'MSX1', 1.95, 960, 9),
    ('atari2600', 'Atari 2600', 3.9, 960, -2),
]
crops = {'c64': '960:600:96:105:exact=1', 'msx': '768:576:24:72',
         'msx2': '768:576:24:72', 'atari2600': '480:582:0:0'}
out = Path('build/reel')
out.mkdir(exist_ok=True, parents=True)
base = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-threads', '2']
for i, (code, name, start, width, gain) in enumerate(shots, 1):
    if sys.argv[1:] and code not in sys.argv[1:]:
        continue
    print(code, flush=True)
    on = "enable='between(t,0.25,3.25)'"
    filters = ([f'crop={crops[code]}'] if code in crops else []) + [
        'fps=60:start_time=0', 'trim=end_frame=330', f'scale={width}:720:flags=neighbor', 'setsar=1',
        'pad=1280:720:(ow-iw)/2:0:color=0x061528',
        f'drawbox=x=32:y=583:w=388:h=104:c=0x041428@0.95:t=fill:{on}',
        f'drawbox=x=32:y=583:w=7:h=104:c=0x35edcf:t=fill:{on}',
        f"drawtext=fontfile=/usr/share/fonts/truetype/lato/Lato-Black.ttf:text='REEF RUSH    /    {i:02} OF 20':fontsize=19:x=58:y=600:fontcolor=0x55f3db:{on}",
        f"drawtext=fontfile=/usr/share/fonts/truetype/lato/Lato-Heavy.ttf:text='{name}':fontsize=35:x=56:y=634:fontcolor=white:{on}",
        'format=yuv420p',
        'fade=t=in:d=0.12:color=0x061528',
        'fade=t=out:st=5.32:d=0.18:color=0x061528',
    ]
    audio = (f'aresample=48000:first_pts=0,apad,atrim=end_sample=264000,aformat=channel_layouts=stereo,volume={gain}dB,'
             'afade=t=in:d=0.12,afade=t=out:st=5.25:d=0.25')
    run(base + ['-ss', str(start), '-t', '5.65', '-i', f'downloads/JetSki-{code}.mp4',
                '-filter_threads', '2', '-vf', ','.join(filters), '-af', audio,
                '-c:v', 'libx264', '-threads', '3', '-preset', 'veryfast', '-crf', '17',
                '-c:a', 'pcm_s16le', str(out / (code + '.mkv'))], check=True)
if all((out / (s[0] + '.mkv')).is_file() for s in shots):
    (out / 'order.txt').write_text(''.join(f"file '{s[0]}.mkv'\n" for s in shots))
    run(base + ['-f', 'concat', '-safe', '0', '-i', str(out / 'order.txt'),
                '-metadata', 'title=Reef Rush | From Game Boy Advance to Atari 2600',
                '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart',
                str(out / 'render.mp4')], check=True)
    (out / 'render.mp4').replace('build/Reef-Rush-20-builds-720p.mp4')
