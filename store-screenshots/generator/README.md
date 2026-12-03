# Screenshot generator

Renders the App Store screenshots in `../01.png` … `../08.png` (6.9", 1320×2868) and
`../6.5-inch/01…08.png` (1284×2778). Needs Google Chrome and Node 22.

```
cd store-screenshots/generator
npm i --no-save sharp
node capture-web.mjs        # only to retake captures (see below); needs the web preview on :8099
node benefit.mjs light      # final-light/01…08.png and _sheet.png
node benefit.mjs bold       # final-bold/…, the bold blue alternative (last rendered for 1.1.0)
node export.mjs final-light # flattens to opaque RGB and writes both sizes into store-screenshots/
```

- `benefit.mjs` holds the slides: a benefit headline, the real screen that delivers it in an iPhone 17
  frame, and an enlarged detail cropped from the same captures. `node benefit.mjs light 03` renders
  one slide. The 1.1.1 order (`keep-launch/research/apple-ads-aso.md` §7.4): 01 GLP-1 Protein
  Tracker, 02 Works with any GLP-1, 03 Help protect your muscle, 04 See the protein in any meal,
  then 1.1.0's muscle check, queasy days, doctor report and progress slides.
- Slide 02's medication list is drawn, not captured: the app's picker shows brand names, so the
  slide names each GLP-1 by what it contains. The Meds capture below it stops above the "Dose
  steps" card, which the app now calls "Dose history".
- `../captures/*.png` are 1206×2622 screens (iPhone 17, 402×874 pt at 3x) with a sample user (106 g
  protein goal, weekly Tirzepatide shots on Sundays, Sunday 4 Oct 2026, 4:30 pm).
  - `today`, `scan`, `muscle-check`, `report` and `report-page` were retaken for 1.1.1 with
    `capture-web.mjs`, because this Mac has no iOS simulator runtime. It drives the web preview in
    headless Chrome laid out as an iPhone 17 (safe areas, iOS 26 switches) and composites the 9:41
    status bar from `statusbar.png`, cut from the simulator captures. The sample user is built in
    the script (`buildSeed`). It reproduces the simulator's Progress capture exactly, but its
    side-effect days differ from the week strip in the Meds capture. `report-page.png` is page one of
    the app's own report HTML (`lib/report.ts`) at US Letter size.
  - `gentle`, `today-gentle`, `meds`, `progress` and `strength-plan` (and the unused
    `recent-shots`) are iPhone 17 simulator screenshots of the 1.1.0 development build.
- `capture-web.mjs` needs the web preview running with `EXPO_PUBLIC_DESIGN_CAPTURE=1` in `.env`
  (the scanner then shows `assets/meal-poke.jpg` instead of the camera):
  `npx expo start --web --port 8099`, then `node capture-web.mjs [today|scan|muscle-check|report]`.
- How the simulator captures were taken: write the sample state into the simulator's AsyncStorage
  file for `keep-store`, start Metro with `EXPO_PUBLIC_DESIGN_CAPTURE=1`, hide the dev Tools button,
  set the status bar with
  `xcrun simctl status_bar <device> override --time 9:41 --batteryState discharging --batteryLevel 100 --wifiBars 3 --cellularBars 4`,
  and take each screen with `xcrun simctl io <device> screenshot` once scrolling has stopped.
- Rules: no drug brand names on screen (the Meds screens and the report use "Tirzepatide"), no
  exercise pictures (RepDB's free licence covers use inside the app, not store marketing), captions
  describe features rather than promise results ("help protect", never "protects"), the app's
  current words ("protein goal", "Goal hit", never "floor"), and no em dashes.
- `final.mjs` and `screens.mjs` are the older HTML re-creations of the dark design, kept for reference.
- `poke.jpg` is "Salmon Poke Bowl (S) with Spicy mayo sauce - Kitokito.jpg" from Wikimedia
  Commons, released under CC0 (public domain). `assets/meal-poke.jpg` is a square crop of it.
- The eyebrow and list icons are the app's own Phosphor duotone icons (MIT), read from
  `node_modules/phosphor-react-native`. The 3D art in the captures is Microsoft Fluent Emoji (MIT),
  as in the app.
