# MIDNIGHT TOUGE

**V3 · Devil’s Spine · Built with Astra**

Serve the repository root with `python3 -m http.server 8000` and visit `http://localhost:8000/` in a desktop browser with WebGL 2. For GitHub Pages, publish the root of the branch containing the game. No build, package installation, backend or CDN is required.

## Dealership and Garage

Start with the KAZE S15-R and 15,000 CR. Filter the dealership by brand and tier. The lime bars represent the selected car and the silver bars show the equipped car. Buying a vehicle opens the garage. Equip it there for every mode, or change its paint, finish, wheel color and underglow. Inventory, balance, finishes, settings and best scores stay in the current browser’s local storage.

The 50 standard vehicles range from Street to Hypercar. The 51st is the KRONOS JSK-C Rohan Carbon Edition. You can preview it under KRONOS or Boss.

## Events and credits

- **Free Drift** pays 2 CR per drift point. Turn in at speed, tap the handbrake and counter-steer to straighten out.
- **Street Race** runs three laps against five rivals. Draft behind a rival to accelerate. First, second and third pay 85,000, 50,000 and 30,000 CR.
- **Midnight Highway** pays 3 CR per point plus 1.5 CR per meter of net forward distance. Pass close alongside a vehicle at 140 km/h or faster. Contact breaks the multiplier.
- **Boss Duel** runs three laps of Devil’s Spine. Brake before the switchbacks and watch for the alternating concrete barriers. A win awards 500,000 CR and permanently unlocks the JSK-C in this browser.

Credits settle at the finish or when leaving a run through the pause menu. Unfinished races pay no podium prize. Choose **End Run** to review the results. Race standings are taken at the player’s finish, with remaining distance shown for unfinished rivals.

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

Use **Settings** on the title screen or **Key Settings** while paused. Select an action and press the new key. Assigning an occupied key swaps actions. Direction and Shift aliases apply to default bindings. Browser and operating system shortcuts may intercept reserved keys.

The title bar controls render quality, procedural music and sound. The illustration in `rohan.png` is based on the supplied reference. The vehicles, scenery, effects and audio are generated in JavaScript. The import map uses the included Three.js 0.170.0 distribution and matching postprocessing modules under `vendor/` (MIT, see `vendor/LICENSE`).

## Optional checks

Run `node tests/controls.mjs` and `node tests/modes.mjs` with Node 24. They exercise key mapping, the catalog, vehicle geometry, saved purchases, race progress, AI movement, rewards, traffic and drift effects. The mode checks stub canvas drawing and use a scripted driver. Verify rendering and sound in a browser.
