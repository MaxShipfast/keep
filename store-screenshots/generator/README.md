# Screenshot generator

Renders the App Store screenshots in `../01.png` … `../08.png` (6.9", 1320×2868) and
`../6.5-inch/01…08.png` (1284×2778). Needs Google Chrome and Node 22.

```
cd store-screenshots/generator
npm i --no-save sharp
node benefit.mjs light      # final-light/01…08.png and _sheet.png
node benefit.mjs bold       # final-bold/…, the bold blue alternative
node export.mjs final-light # flattens to opaque RGB and writes both sizes into store-screenshots/
```

- `benefit.mjs` holds the slides: a benefit headline, the real screen that delivers it in an iPhone 17
  frame, and an enlarged detail cropped from the same captures. `node benefit.mjs light 03` renders
  one slide.
- `../captures/*.png` are iPhone 17 simulator screenshots (1206×2622) of the development build with a
  sample user (106 g protein floor, weekly shots on today's weekday, generic "Tirzepatide"). `report-page.png` is the app's own
  report HTML (`lib/report.ts`) for that user, rendered in Chrome.
- How the captures were taken: write the sample state into the simulator's AsyncStorage file for
  `keep-store`, start Metro with `EXPO_PUBLIC_DESIGN_CAPTURE=1` (the scanner then shows
  `assets/meal-poke.jpg` instead of the camera), hide the dev Tools button, set the status bar with
  `xcrun simctl status_bar <device> override --time 9:41 --batteryState discharging --batteryLevel 100 --wifiBars 3 --cellularBars 4`,
  and take each screen with `xcrun simctl io <device> screenshot` once scrolling has stopped.
- Rules: no drug brand names on screen (the Meds screens and the report use "Tirzepatide"), no
  exercise pictures (RepDB's free licence covers use inside the app, not store marketing), captions
  describe features rather than promise results, and no em dashes.
- `final.mjs` and `screens.mjs` are the older HTML re-creations of the dark design, kept for reference.
- `poke.jpg` is "Salmon Poke Bowl (S) with Spicy mayo sauce - Kitokito.jpg" from Wikimedia
  Commons, released under CC0 (public domain). `assets/meal-poke.jpg` is a square crop of it.
- The eyebrow icons are the app's own Phosphor duotone icons (MIT), read from `node_modules/phosphor-react-native`. The
  3D art in the captures is Microsoft Fluent Emoji (MIT), as in the app.
