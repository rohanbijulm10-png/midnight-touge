# MIDNIGHT TOUGE

**V2 · Built with Astra**

A keyboard-controlled, client-side night racer. Serve the repository root with `python3 -m http.server 8000` and visit `http://localhost:8000/` in a desktop browser with WebGL 2. For GitHub Pages, publish the root of `main`. No build, package installation, backend or CDN is required.

## Modes

- **Free Drift** keeps the V1 driving physics and session high score. Turn in at speed and tap the handbrake to start a slide. Counter-steer to straighten out.
- **Street Race** runs three laps against five rivals. Draft behind another car for extra acceleration. The leaderboard shows distance gaps and the split gates time each sector.
- **Midnight Highway** recycles four lanes of commuter traffic. Pass close alongside a car at 140 km/h or faster and clear its front bumper for a near miss. Contact breaks your multiplier.
- **Boss Duel** introduces Rohan and his Touge-Spec GTR in a one-on-one mountain sprint. Reach the finish gantry before he does.

Pause and choose **End Run** to review an open session. Ending a race early records a DNF. Race standings are taken at the player’s finish, with remaining distance shown for unfinished rivals.

## Default keys

| Action | Key |
| --- | --- |
| Throttle | W or ↑ |
| Brake and reverse | S or ↓ |
| Steer | A / D or ← / → |
| Handbrake | Space |
| Nitrous | Shift while accelerating |
| Chase / hood camera | C |
| Pause / resume | Esc |

Use **Settings** on the title screen or **Key Settings** while paused. Select an action and press the new key. Assigning an occupied key swaps actions. Direction and Shift aliases apply to default bindings. Browser and operating system shortcuts may intercept reserved keys. Bindings, drift best and highway best use local storage.

The title bar controls render quality, procedural music and sound. The portrait in `rohan.png` is an original illustration based on the supplied reference. The vehicles, scenery, effects and audio are generated in JavaScript. The native import map uses the included Three.js 0.170.0 distribution and matching postprocessing modules under `vendor/` (MIT, see `vendor/LICENSE`).

## Optional checks

Run `node tests/controls.mjs` and `node tests/modes.mjs` with Node 24. They exercise input mapping, race progress, AI movement, traffic scoring and drift effects without installing packages. The mode checks stub canvas drawing and use a scripted driver. Verify rendering and sound in a browser.
