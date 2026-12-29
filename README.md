# Dope Sauce

A private, offline sobriety app for one person. Data stays in IndexedDB on the device.

    npm install
    npm run dev       # develop
    npm test          # streaks, time zones, daylight saving, slips, import and export
    npm run build     # dist/, ready for any static HTTPS host
    npm run e2e       # browser journeys against dist/, needs Playwright with Chromium

## Put it on an iPhone

1. Host `dist/` on any static HTTPS host. Paths are relative, so a subfolder works.
2. Open the address in Safari, tap Share, then Add to Home Screen.
3. Open it once from the icon while online. After that it works offline.

Updates download when the app opens or comes back, and show the next time it launches.

Keep the same address. Data belongs to the address, so moving hosts means exporting and importing.

## Where things are

- `src/logic/` counting, insights and backup rules, with no UI
- `src/facts.ts` health notes and their sources
- `src/style.css` colors for both modes
- `scripts/icons.py` the lime green icon
- `src/logic/affirm.ts` every affirmation, easy to edit
- `docs/design.html` the first design, before the rename and the brighter look
