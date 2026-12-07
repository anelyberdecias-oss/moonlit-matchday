# moonlit-matchday

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/anelyberdecias-oss/moonlit-matchday/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/anelyberdecias-oss/moonlit-matchday/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Moonlit Matchday is an original seven-a-side night football game that plays
entirely in a desktop browser from static files — no build step, no network.
Under floodlights and a bouncing crowd, the Amber Owls (you) take on the
Frost Wolves over a 150-second match that the stadium clock stretches to a
full 90 minutes. Dribble with the gold-ringed Owl, thread passes to runners,
sprint on a draining stamina gauge, and shoot for the corners while the
Wolves press in pairs, their keeper dives, and every goal sets the stands
jumping. Kickoff, throw-ins, corners, goal kicks, goal celebrations and a
full-time panel with the final score are all in.

Controls: move with WASD or the arrow keys (control switches automatically
to the Owl nearest the ball), pass with J, shoot with K or Space, tackle
with J when you do not have the ball, and hold Shift to sprint. Press Enter
or click to play again at full time.

The source is split by job under `game/src/`: `matchState.js` referees the
phases, clock and restarts, `opponentAi.js` runs the Wolves' pressing and
both keepers, `pitchRender.js` draws the stadium, `spritesRender.js` the
players and ball, and `hudRender.js` the scoreboard, banners and full-time
panel. `shotPoses.js` freezes the four story beats used for the screenshots
in `screenshots/`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Any static file server pointed at `game/` works just as well. To stage the
make.fun hand-in (copies `game/` and `screenshots/` out and writes
`dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=0jf76bmj&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
