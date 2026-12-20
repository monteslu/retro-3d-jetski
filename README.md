# Reef Rush

[Open the local video gallery](index.html) after extracting the collection.

Chase five rivals around Crater Atoll or carve through the S-bends of Breakwater Bay in Sprint. Both events run for three laps. Reef Rush brings together the Cartwheel Jet Ski course and the [Water](https://github.com/monteslu/retro-3d-water) ocean renderers using [romdev](https://romdev.org/). The downloads contain 20 builds for 19 systems, including two Macintosh display modes.

[![Crater Atoll on Game Boy Advance](screenshots/gba/race4.png)](downloads/JetSki-gba.mp4)
[![Breakwater Bay on NES](screenshots/nes/race1.png)](downloads/JetSki-nes.mp4)

## Crater Atoll

**Start with [Game Boy Advance](downloads/JetSki-gba.gba).** Race five rivals for three laps. Follow the indicator above the horizon and pass each buoy on the side shown by its arrow. Keep red buoys on your right and yellow on your left. Five clean passes charge the turbo. Miss a buoy and you lose the chain. Hit the striped ramps at speed for big air.

**Try the first jump.** Once you pass the second buoy, steer left for the red ramp. Straighten the ski before touchdown or hold Down as you come in to land. A smooth landing gives you a short burst of speed. A hard landing costs a third of your speed. Cross the V-shaped wake behind another rider to pick up speed and skip over the chop.

| System | Gas | Steer | Tight turn | Turbo |
| --- | --- | --- | --- | --- |
| GBA | A or Up | Left and Right | Down | B |
| Amiga | Fire or Up | Joystick | Down | Fire |
| Macintosh | Up, Space or Z | Arrow keys | Down | Space or Z |

Release gas after the finish and press it again to retry. Steering assist pulls you back toward the course. On GBA tap B once the meter fills. On Mac and Amiga holding the turbo button spends a charge as soon as it becomes available.

The [race engine](src/race.h) uses world coordinates, a fixed-point heading, depth-sorted projection and computer riders following the 256-point racing line. The [course](src/atoll.json) contains 29 buoy positions and 11 ramps from the Cartwheel game. Every third buoy moves onto the centerline, so you need to choose a side to keep your streak. The GBA turns a panoramic skyline with the camera and samples the same pair of swells for hull lift and water highlights. Amiga and Macintosh select a panoramic shoreline by heading and animate the sea independently. Buoyancy is simplified. This version has a single course and single-player racing.

## Sprint

**Try [NES](downloads/JetSki-nes.nes) first.** Hold Up or the primary action button and steer with Left and Right. Launch off the opening ramp, bank left, then swing hard right. Start steering before the apex. If you hold the throttle straight through a bend, the ski will run wide. Release the throttle after the result and press it again to retry.

Clear nine of twelve gates **on each lap**. The second lap mirrors the course. Four consecutive passes increase your speed until you miss. On Atari 2600 the target is five of seven per lap and the throttle has one speed.

| Builds | Race details |
| --- | --- |
| NES | Beat the blue pace rider and qualify on all three laps. The left counter tracks passes toward nine. Follow the arrows past the single buoys, leaving yellow on your left and red on your right. Four wide ramps per lap launch the ski. The small buoys preview the next turn. MMC5 combines 96 shoreline views with 12 ocean phases. The hull samples the same wave function as the water art. |
| SNES and Genesis | Finish ahead of the gold rider and qualify each lap. L shows the lap, P shows position and the four segments show power. Watch the lines of orange floats for the next bend. Center the steering and hold Down with the throttle button at touchdown for a burst of speed. |
| Game Boy, Game Boy Color, Master System and Game Gear | A pace rider pulls ahead when you miss and falls back when you build a streak. Gate counts decide the result. |
| Other Sprint builds | Solo gate challenge with jumps and a mirrored second lap. |

## How the turns work

[Breakwater Bay](src/bay.js) starts with a straight, a 45° left and an 84° right. Two longer corners take you around the headland, including a 90° turn. The second half runs on opposite headings to close the loop. Sprint ties camera direction to progress along this line. Changes in heading push the ski toward the outside of each bend, and you steer across the racing line to compensate. The Atari 2600 uses a shorter seven-gate route with its own camera sequence and lateral targets. Crater Atoll gives the rider an independent heading and position. All versions are single player.

[Benj Edwards’ BX3D](https://www.bxfoundry.com/bx3d/) inspired the use of precomputed views and shared graphics. Each port adapts the idea to its hardware. SNES runs in **Mode 1**. It selects one of 128 tilemaps built from a shared shoreline dictionary. Genesis also has 128 bearings. The two machines project guide floats ahead of the ski using tables baked from the course. On machines with bitmap displays, the game selects strips or banks of pixels instead of indexing a hardware tilemap. The controller, gate tests, jump timing and race results run in the game.

## Games and recordings

All videos are emulator captures with game audio. The Mac files use the romdev Macintosh preview loader. Amiga uses a bootable disk image. Hardware compatibility remains untested.

| Platform | Game | Build | Recording | Screenshot |
| --- | --- | --- | --- | --- |
| Game Boy Advance | Crater Atoll | [gba](downloads/JetSki-gba.gba) | [MP4](downloads/JetSki-gba.mp4) | [PNG](screenshots/gba/race4.png) |
| Amiga | Crater Atoll | [adf](downloads/JetSki-amiga.adf) | [MP4](downloads/JetSki-amiga.mp4) | [PNG](screenshots/amiga/race4.png) |
| Macintosh II mono | Crater Atoll | [bin](downloads/JetSki-mac.bin) | [MP4](downloads/JetSki-mac.mp4) | [PNG](screenshots/mac/race4.png) |
| Macintosh II color | Crater Atoll | [bin](downloads/JetSki-maccolor.bin) | [MP4](downloads/JetSki-maccolor.mp4) | [PNG](screenshots/maccolor/race4.png) |
| NES | Sprint | [nes](downloads/JetSki-nes.nes) | [MP4](downloads/JetSki-nes.mp4) | [PNG](screenshots/nes/race1.png) |
| SNES | Sprint | [sfc](downloads/JetSki-snes.sfc) | [MP4](downloads/JetSki-snes.mp4) | [PNG](screenshots/snes/race4.png) |
| Genesis | Sprint | [bin](downloads/JetSki-genesis.bin) | [MP4](downloads/JetSki-genesis.mp4) | [PNG](screenshots/genesis/race4.png) |
| Master System | Sprint | [sms](downloads/JetSki-sms.sms) | [MP4](downloads/JetSki-sms.mp4) | [PNG](screenshots/sms/race4.png) |
| Game Boy | Sprint | [gb](downloads/JetSki-gb.gb) | [MP4](downloads/JetSki-gb.mp4) | [PNG](screenshots/gb/race4.png) |
| Game Boy Color | Sprint | [gbc](downloads/JetSki-gbc.gbc) | [MP4](downloads/JetSki-gbc.mp4) | [PNG](screenshots/gbc/race4.png) |
| Game Gear | Sprint | [gg](downloads/JetSki-gg.gg) | [MP4](downloads/JetSki-gg.mp4) | [PNG](screenshots/gg/race4.png) |
| Commodore 64 | Sprint | [crt](downloads/JetSki-c64.crt) | [MP4](downloads/JetSki-c64.mp4) | [PNG](screenshots/c64/race4.png) |
| PC Engine | Sprint | [pce](downloads/JetSki-pce.pce) | [MP4](downloads/JetSki-pce.mp4) | [PNG](screenshots/pce/race4.png) |
| Atari Lynx | Sprint | [lnx](downloads/JetSki-lynx.lnx) | [MP4](downloads/JetSki-lynx.mp4) | [PNG](screenshots/lynx/race4.png) |
| Atari 2600 | Sprint | [bin](downloads/JetSki-atari2600.bin) | [MP4](downloads/JetSki-atari2600.mp4) | [PNG](screenshots/atari2600/race4.png) |
| Atari 5200 | Sprint | [a52](downloads/JetSki-atari5200.a52) | [MP4](downloads/JetSki-atari5200.mp4) | [PNG](screenshots/atari5200/race4.png) |
| Atari 7800 | Sprint | [a78](downloads/JetSki-atari7800.a78) | [MP4](downloads/JetSki-atari7800.mp4) | [PNG](screenshots/atari7800/race4.png) |
| GameTank | Sprint | [gtr](downloads/JetSki-gametank.gtr) | [MP4](downloads/JetSki-gametank.mp4) | [PNG](screenshots/gametank/race4.png) |
| MSX | Sprint | [rom](downloads/JetSki-msx.rom) | [MP4](downloads/JetSki-msx.mp4) | [PNG](screenshots/msx/race4.png) |
| MSX2 | Sprint | [rom](downloads/JetSki-msx2.rom) | [MP4](downloads/JetSki-msx2.mp4) | [PNG](screenshots/msx2/race4.png) |

## Build and play

Use Node 24 or later and a running romdev server. The scripts default to http://127.0.0.1:7331 and accept ROMDEV_URL for an existing server. On a fresh machine start the server once with `npx romdevtools@0.174.0`. Run these commands from this folder.

```sh
node scripts/build.js gba
node scripts/play.js gba --video
node scripts/play.js gba --win
node scripts/play.js nes --win
node scripts/play.js nes --finish
node scripts/play.js snes --win
node scripts/play.js genesis --win
npm test
```

The build command accepts any identifier in [systems.json](systems.json). The play script sends inputs through romdev, captures screenshots or a video and shuts down its session. The test command checks the circuit geometry, guide positions and SNES background mode, then rebuilds each target in sequence and compares every output byte to the matching download. The course data is already included. Only the optional course import script needs the sibling Cartwheel example checkout.

## Replaying the races

The four `--win` routes use only timed controller inputs. The GBA replay steers for the buoy line and pulses turbo. Compare [first place](screenshots/gba/win.png) with [throttle and turbo alone](screenshots/gba/turbo.png). The other winning runs finish ahead of the pace rider on [NES](screenshots/nes/win.png), [SNES](screenshots/snes/win.png) and [Genesis](screenshots/genesis/win.png). These are emulator runs. Input timing may differ on other setups.
