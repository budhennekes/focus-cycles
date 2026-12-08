# Focus Cycles

Finish the work block you sat down to do.

Focus Cycles is a free, offline macOS desktop app built on the Ultraworking Work Cycles method. Name one concrete target, write the first step, park stray thoughts with one keystroke, and score every block when the bell rings.

## Download

- **Mac (Apple Silicon):** [Download Focus Cycles 2.0.2](https://github.com/budhennekes/focus-cycles/releases/latest/download/FocusCycles-mac-arm64.zip)
- **Landing Page:** [budhennekes.github.io/focus-cycles-site](https://budhennekes.github.io/focus-cycles-site/)
- **Web Edition:** [budhennekes.github.io/focus-cycles](https://budhennekes.github.io/focus-cycles/)

## What's inside

- **2-step interactive onboarding:** Pick a cadence (`Sprint` 30m, `Work Block` 40m, `Deep Session` 50m), watch your cycle timeline update live, name your target, choose a sound, and start in under a minute.
- **Work Cycles without the spreadsheet:** `Prepare` → `Cycles` (target, first move, 1-tap energy/morale, repeat blocker chips) → `Review` (`Yes / Half / No`, carryover, parked thoughts, breathing break) → `Debrief` (Session Pulse chart) → `History` (credited focus time, hit rate, streak, recurring blockers, Markdown & CSV export).
- **Solid floating Mini Bar when minimized:** Minimizing the window (or pressing `⌘M`) floats a crisp, always-on-top Mini Bar across macOS Spaces with live countdown, `+2m`, sound toggle, and inline distraction parking.
- **Menu Bar timer (`⌘⇧F`):** Live monospaced countdown in the macOS menu bar with a quick popover.
- **Continuous offline audio (`M`):** Bundled CC0 `Broad Rain`, `Still Air`, and `Soft Chime`, plus `Brown Noise` and `Lofi` — all crossfaded in Web Audio so loops run continuously without gaps or drops in volume.
- **21 bundled scenes (`B`):** Nature photographs, daylight paintings, paper/graphite solids, and custom photo upload.
- **Local atomic storage:** Saved on your Mac at `~/Library/Application Support/Focus Cycles/focus-cycles-data.json` with a `.bak.json` backup. Zero network requests at runtime.

## Development

```bash
npm install
npm start            # Build and launch Electron
npm run dev:web      # Run web dev server on localhost:5174
npm test             # Run unit tests
npm run package:mac  # Build signed Focus Cycles.app + FocusCycles-mac-arm64.zip
```
