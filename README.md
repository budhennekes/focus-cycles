# Focus Cycles

Finish the work block you sat down to do.

Focus Cycles is a free, offline macOS desktop app built around a simple three-part focus loop: spend sixty seconds naming one concrete target and your first physical step, work for 30 to 50 minutes while parking stray thoughts with one keystroke, and score what happened when the bell rings.

*(Inspired by the structured work-cycle routine popularized by Ultraworking's spreadsheets, rebuilt as a calm, keyboard-first Mac app where every prompt is optional.)*

## Download

- **Mac (Apple Silicon):** [Download Focus Cycles 2.0.3](https://github.com/budhennekes/focus-cycles/releases/latest/download/FocusCycles-mac-arm64.zip)
- **Landing Page:** [budhennekes.github.io/focus-cycles-site](https://budhennekes.github.io/focus-cycles-site/)
- **Web Edition:** [budhennekes.github.io/focus-cycles](https://budhennekes.github.io/focus-cycles/)

## How a focus cycle works

1. **Plan (60 seconds):** Pick a single 30-minute sprint or a 3-to-4 block session. Name one concrete target, write the exact first step to begin, and note any distraction likely to pull you off track.
2. **Focus (30–50 minutes):** Work alongside continuous crossfaded audio and a solid floating Mini Bar. When a stray thought hits mid-block, press `D` to park it in your break list instead of opening a new tab.
3. **Review & Break (5–10 minutes):** At the bell, ambient audio ducks while a warm chime rings and the Mini Bar pulses amber so you never blow past the end. Mark the block `Yes`, `Half`, or `No`, review parked thoughts, rest, and watch your real hit rate, peak focus hour, and recurring blockers emerge over time.

## Highlights

- **Clear 2-step onboarding:** Explains the Plan → Focus → Review loop in seconds and gets you into Block 1 immediately.
- **Unmistakable Time's Up alerts:** Ambient audio ducks smoothly for a warm bell chime, the Mini Bar pulses amber with a `TIME'S UP` badge and one-click `Review →` button, and the HUD surfaces automatically across macOS Spaces without stealing focus.
- **Solid floating Mini Bar (`⌘M`) + Menu Bar timer (`⌘⇧F`):** Minimize the window and keep your timer, `+2m`, sound toggle, and inline distraction parking pinned above your editor.
- **Continuous offline audio (`M`):** Bundled CC0 `Broad Rain`, `Still Air`, and `Soft Chime`, plus `Brown Noise` and `Lofi`, all equal-power crossfaded so loops never gap or dip.
- **21 bundled scenes (`B`):** Nature photographs, daylight paintings, tactile paper/graphite solids, and custom photo upload.
- **Local atomic storage:** Saved on your Mac at `~/Library/Application Support/Focus Cycles/focus-cycles-data.json` with automatic `.bak.json` backups and Markdown / CSV export. Zero network requests at runtime.

## Development

```bash
npm install
npm start            # Build and launch Electron
npm run dev:web      # Run web dev server on localhost:5174
npm test             # Run unit tests
npm run package:mac  # Build signed Focus Cycles.app + FocusCycles-mac-arm64.zip
```
