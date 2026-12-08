# Focus Cycles

Work in cycles. Plan, sprint, review, repeat.

A local-first, keyboard-first macOS desktop app built on the Ultraworking Work Cycles method.

## Download

- **Mac (Apple Silicon):** [Download Focus Cycles 2.0.0](https://github.com/budhennekes/focus-cycles/releases/latest/download/FocusCycles-mac-arm64.zip)
- **Web Edition:** [budhennekes.github.io/focus-cycles](https://budhennekes.github.io/focus-cycles/)
- **Landing Page:** [budhennekes.github.io/focus-cycles-site](https://budhennekes.github.io/focus-cycles-site/)

## Highlights in 2.0.0

- **Interactive 2-step onboarding:** Pick a cadence (`Sprint`, `Work Block`, `Deep Session`), see your cycle timeline update live, name your target, choose a sound, and start.
- **Full Ultraworking rhythm without the spreadsheet:** `Prepare` → `Cycles` (target, first action, 1-tap energy/morale, learned hazards) → `Review` (`Yes / Half / No`, carryover, parked thoughts, breathing rest) → `Debrief` (Session Pulse chart) → `History` (credited focus time, hit rate, streak, recurring blockers, energy breakdown, Markdown & CSV export).
- **Floating Mini Bar when minimized:** Minimizing the window (or pressing `⌘M`) floats an always-on-top Mini Bar across Spaces with live countdown, `+2m`, sound toggle, and inline distraction parking.
- **Menu Bar Tray & Popover (`⌘⇧F`):** Live monospaced countdown in the macOS menu bar.
- **100% offline:** 21 bundled scenes (nature photography, daylight paintings, tactile solids, plus custom photo upload) and bundled CC0 audio (`Broad Rain`, `Still Air`, `Soft Chime`, plus `Brown Noise` and `Lofi`). Zero network requests.
- **Atomic local storage:** Saved to `~/Library/Application Support/Focus Cycles/focus-cycles-data.json` with `.bak.json` backup.

## Development

```bash
npm install
npm start         # Build and launch Electron
npm run dev:web   # Run web dev server on localhost:5174
npm test          # Run unit tests
npm run package:mac  # Build signed Focus Cycles.app + FocusCycles-mac-arm64.zip
```
