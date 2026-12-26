# GREATCOAT

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/CodingRangga22/greatcoat/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/CodingRangga22/greatcoat/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**The country is a coat, and somebody is wearing it.** Unzip a road, then sew it open or shut for good.

![Dorrie rides the brass Pull up the Long Zip: the land tears open behind her, and Hop Lane will be cut in two seconds](screenshots/1-cover.jpg)

You are Dorrie Darn, who mends things. Six square kilometres of fields, pockets, seams and sleeves lie over a sleeping giant, and it is five days to First Frost. Twelve zips run through the land. Ride a brass Pull and the ground folds open behind you: there is a warm red way straight through the Lining, and every road that crossed it is cut. Ride it back and the land closes.

## Then make it last

Dorrie carries a needle and red thread. Standing at any Pull she can finish its zip, and it cannot be unpicked:

| | What it does for good | What it does to him |
|---|---|---|
| **Sew it open** | The Lining is a road for ever. By next morning the towns have laid a plank bridge wherever a road was cut, with bunting, and carts use it. | The highest warmth he can reach falls by 6 |
| **Sew it shut** | Red stitches close the seam. No road across it can ever be cut again, and the way through is gone. | It rises by 4, never above 100 |
| **Leave it** | Open or shut it as you need, and answer for it at night. | Nothing, yet |

Twelve zips with three fates make 531,441 different coats. `node tools/sew-check.mjs` sews all twelve both ways with real keys, saves, and loads them again.

Each of the 8 regions has a town. It is joined when a cart can bring it a loaf from the Toll while the bread is still warm, by a road that is not cut or shut. A joined town has stalls, carts and lit windows, pays more, and offers more to do. A town that is cut off goes dark, and its people come down to the edge and wave. The three endings follow the coat you made, and name what you sewed.

## Run it

```
node serve.ts
```

Then open http://localhost:8080. Any static file server pointed at `game/` works too. There is nothing to install and nothing is fetched from anywhere else.

## The one rule

Every journey has three ways, planned live for the coat as it stands, with real times. Its flag also says the strongest thing that it does to people, such as `JOINS 2 TOWNS`, `CUTS HOP LANE` or `SMOKE ON THE WAY`:

| | Way | What it does |
|---|---|---|
| 1 | **Over** | By road, over the buttons you have fastened. Cuts nothing. |
| 2 | **Through** | Open a zip and go down through the Lining. Often far quicker. Shuts the lanes it cuts, and lets the cold in. |
| 3 | **Round** | Another road, for another reason: something odd to look at, or a hole to mend. |

Each metre left open after dark costs him warmth. Below 60 he shivers and a road shuts until dawn. Below 30 he turns over. Red light from an open zip brings the moths, and moths eat roads. So at night the game asks you: go back and close it, or leave it and pay by morning?

No choice can strand you. `node tools/prove-crossings.mjs` checks every pair of landmarks with every zip shut, the Long Zip open, every zip open, all twelve sewn open and all twelve sewn shut: 1,380 proven crossings.

## What is in it

- 24 landmarks, 8 regions, 8 towns, 12 zips, 9 buttons, 36 errands of 6 kinds, 72 things to notice, 6 upgrades and 3 endings
- Four ways to travel: on foot, the Reel (a cotton-reel cart with weight on slopes), a Pull, and a Handkerchief that glides on his breath
- He breathes every 40 seconds. Jump on the out-breath and open the Handkerchief, and it throws you into the air
- A paper pattern map printed from the same data as the land, with a small picture of each landmark, so the map cannot disagree with the country
- Shepherds, flocks and neighbours out walking by day, who make room for the cart
- Sound made in the browser: teeth clicking by, wind through wool, breathing, and a small tune for each region

`node tools/count-content.mjs` counts all of this from the data.

## Three endings

On the fifth day you decide, at the Sleeper's Chin. Button him up, and he sleeps on. Take the coat in, and everybody helps. Or wake him: he opens both eyes and stands, his head goes up through the clouds, the snow slides off his hat, and the country walks south.

![He gets up: both eyes open, high above the clouds, with everybody cheering on the lookout under his chin](screenshots/4-ending.jpg)

## Keys

| | |
|---|---|
| W A S D or arrows | walk, drive, ride, lean |
| Shift | hurry |
| Space | jump, and again in the air for the Handkerchief; slide the Reel |
| E or click | whatever is in reach |
| F | at a Pull: sew the zip open or shut, for good |
| 1 2 3 | choose a way |
| M, J, R | map, errands, whistle for the Reel |
| Drag, or comma and full stop | look around |
| H, P, N | help, rest, sound |

The whole game can be played with the keyboard alone. It saves in your browser as you go.

## How it is made

Plain JavaScript modules and three.js, with no build step. Everything you see and hear is made in code: there are no image, model or sound files. `game/src/main.js` lists the files in the order they are best read.

| Folder | Holds |
|---|---|
| `coat/` | the coat as a distance field, the height of the land, warmth, shivering, breathing |
| `zips/` | the twelve zips, the gorge they open, the tearing, sewing them for good, teeth, Pulls, buttons |
| `towns/` | the 8 towns, which of them are joined, bunting, bridges, carters, people who wave |
| `routes/` | roads, what each way costs, and the planner that runs on its own thread |
| `notice/` | 72 odd things, and the paths, winds and pins that they open |
| `travel/`, `camera/`, `mender/` | weight, the camera that frames the distance, Dorrie |
| `landmarks/`, `errands/`, `night/`, `story/` | places, people, moths, the week |
| `map/`, `hud/`, `sound/`, `look/` | the pattern, the paper labels, sound, light and paint |

## Checks

```
node tools/count-content.mjs     counts the content from its data
node tools/prove-crossings.mjs   proves 1,380 crossings in five states of the coat
node tools/sew-check.mjs         sews all twelve zips both ways, sleeps, saves and loads
node tools/play-check.mjs        plays it with real keys and a real mouse
node tools/week-check.mjs        finishes every errand, sits out cold nights, reaches every ending
node tools/play-the-endings.mjs  earns each of the three endings from a cleared save, at two window sizes
node tools/try-to-break-it.mjs   crosses every zip, shuts zips on the cart, goes to sea, presses keys at random
node tools/capture.mjs           takes and measures the four screenshots
node tools/look-around.mjs       lays many cameras on one moment side by side
node tools/tour.mjs              shows 12 places at four hours of the day in one grid
node tools/frame-rate.mjs        measures the frame rate by cart, in the air and at night
node tools/banner-at-every-width.mjs  says the longest news in every window from 1024 px up
```

The browser tools use an installed Edge or Chrome.

## Credits

Code is under the [MIT licence](LICENSE). [three.js](https://threejs.org) is MIT. The typefaces Young Serif and Bricolage Grotesque are under the SIL Open Font License; their licences are in `game/vendor/fonts/`.

Built by an AI agent. Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000).
