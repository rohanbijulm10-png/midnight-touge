# MIDNIGHT TOUGE

**v1 · Free Drift · Built with Astra**

Drift a procedural sports coupe around a closed mountain pass at night. Choose one of four paints, start driving, and chain long slides to grow your multiplier. The best session total is stored locally in your browser.

## Run

From the repository root, run `python3 -m http.server 8000` and open `http://localhost:8000/` in a modern desktop browser with WebGL 2. Opening the HTML directly from disk won't work reliably with ES modules.

For GitHub Pages, publish the repository root from the branch containing these files. No build or package installation is required. The import map loads Three.js 0.170.0 and its matching addons from jsDelivr, so internet access is required. All models, textures and sounds are generated at runtime.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Accelerate |
| S / ↓ | Brake, then reverse |
| A D / ← → | Steer |
| Space | Handbrake |
| Shift + throttle | Nitrous |
| C | Switch chase and hood cameras |
| Esc | Pause or resume |

Build speed, turn in and tap Space to break traction. Ease off the handbrake and counter-steer to straighten out. The top-right buttons switch Medium/High rendering quality and toggle audio.

## Scope

Free Drift is the only v1 mode. The session factory in `main.js` owns the player and fixed-step updates. The track surface, driver physics, rendering, effects, sound and HUD are separate modules. Race Mode, AI rivals and Time Attack are outside this release.
