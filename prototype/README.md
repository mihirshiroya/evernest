# Kinwell screen prototype

Open [the standalone HTML file](public/index.html) in a browser after downloading it. It includes the UI, fonts, icons and illustrations. No API, account or health records are needed.

Use **All screens** for a thumbnail gallery or press **/** to search. Use the arrow keys to step through screens. Each screen has a URL fragment, for example `#senior-home`. On phones the menu button opens the library. Reset returns to the sample home screen.

This is a separate visual concept for the React Native flows. Sample controls demonstrate screen transitions. Some inputs use fixed example values. Language choices preview selected labels. Sign-in, biometric unlock, recording, audio, health import, reminders, purchases, calls and account actions are simulations. Please use sample data only.

## Development

The generated HTML is checked in so it can be used directly. To rebuild, use Node 24 and run these commands inside this folder.

```sh
npm ci
npm run build
npm start
```

The server uses Python 3 on port 4173 and serves only the public folder. Open the root path. After a cloud restart, rerun `npm start`. To run the browser checks with Chromium and Python Playwright installed, keep the server running and execute `python test.py` in a second terminal.

Icons are from Lucide. DM Sans is bundled through Fontsource. The standalone file includes their licenses.

## Design system

The OpenUI Lang specification in `kinwell.openui` defines palette, geometry, navigation and summary order for the prototype and native app. The build parses it with @openuidev/lang-core and writes `../mobile/design.json`. Commit both the generated JSON and HTML when changing the specification. Original runner photography-style imagery and the botanical sprite are in `../mobile/art`. The prototype embeds WebP versions for offline use.
