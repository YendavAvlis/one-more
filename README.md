# One More 2.0 · React PWA

This repository includes the compiled GitHub Pages site at the root. The same root also contains the editable React source. The separate Pages archive contains only the deployable files.

## Upgrade

Export from Settings before upgrading. Use the same site origin, path, browser profile and device to retain the existing oneMorePlannerV1 storage key. Open the site online after installation, then close all tabs and installed windows and reopen to activate a waiting update. Settings should display 2.0.0. Do not clear site storage. Offline use requires a successful initial online load. Install through the browser menu on Android or desktop, or Share → Add to Home Screen in Safari.

The app stores data locally, with no account or cloud sync. Use one tab at a time. JSON exports include personal reflections and relationship notes in plain text and exclude the current timer. Keep backups private. Import replaces local data after validation and confirmation. v1.3 and earlier planner backups are supported. Retain the original backup before upgrading or rolling back.

## Daily workflow

- v1.4 · Rate mood, energy and motivation from 1 to 5. Tap again to clear. Minimum mode affects quick checks and new focus sessions for the chosen day. Journal → Daily offers a trigger, reframe and courage exercise.
- v1.5 · Set a goal and closing note for each period. Log interruptions separately. Enter actual focus minutes when checking in, or copy whole elapsed minutes from a running or paused timer. Pause during interruptions. The quick check records an effort standard only.
- v1.6 · Progress supports 7, 28 and 84 days plus month to date, an activity filter, interactive calendar, effort mix, recovery, interruptions and mood association. Older entries with no actual minutes remain unmeasured. The earlier One More impact panel uses the selected effort standard. The activity filter applies to the Consistency card only. Set an output unit and a cumulative goal in Routines. Use lessons for a course, applications for career work, or words for writing. Pace estimates use up to 28 calendar days, require at least seven days of history and matching output units. They assume a steady pace. Mood correlations need at least five paired scheduled days with variation in both measures. Suggestions use simple rules.
- v1.7 · Journal → People records connections and service. Optional dated follow-ups stay in the app and send no messages or notifications.
- v1.8 · Daily notes and Monday-based weekly reviews carry the next action and priority forward. Use the date picker to revisit any day since the plan started.
- v1.9 · Settings offers Sunrise, Forest and Midnight themes, compact spacing and reduced motion. System reduced-motion preferences are respected.
- v2.0 · Integrated build, backup validation, service worker cache refresh, and regression tests. A recovery in the selected period requires a completed routine immediately following a missed scheduled occurrence within that period. Streaks count scheduled days with a check-in.

## Build and test

Use Node 22.12+ or 24. Run npm ci, npm test, npm run build. Run npm run dev for development. Vite reads source.html and main.jsx via vite.config.js. Keep the compiled index.html in the root. Copy all contents of dist into the root after building, including assets, manifest and sw.js. Keep .nojekyll. Never deploy source.html as index.html. Avoid committing node_modules, personal data or local test artifacts.

For the two browser suites, extract the complete repository to a directory named one-more. From the parent serve on 127.0.0.1 port 8013 using python -m http.server 8013 --bind 127.0.0.1. In a second shell in the parent, with Python Playwright installed and CHROME pointing to a Chromium executable, run python one-more/tests/browser.py and python one-more/tests/journey.py. Tests use disposable browser profiles and generate synthetic backups and screenshots in the working directory. From the project root run python tests/upgrade.py /path/to/One-More-v1.3-GitHub-Pages.zip for the cache upgrade test after npm run build.

Tested in Chromium with simulated viewport widths. Physical installation and a public v2.0 deployment remain unverified. Independent project inspired by Ed Mylett's The Power of One More.
