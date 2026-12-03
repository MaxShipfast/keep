# App icon

An emoji-style blue flame with a white-hot core: a flame ramping from #94B8FF at the tips to
#2F58DA at the base, with a soft blue glow. Since 2026-10-01 the app uses the light version on soft
white (option `LIGHT_A` in `icon.mjs`) to match the light app; `LIGHT_B`–`LIGHT_D` were the other
light candidates, and `FLAME` is the earlier dark-navy icon. All artwork is original SVG, so there are no third-party emoji
licences. `I`, `H` and `J` are earlier versions with a dumbbell.

```
cd design/icon
npm i --no-save sharp
node icon.mjs       # renders out/*.png (needs Google Chrome)
node install.mjs    # writes icon.png, splash-icon.png, the Android layers and favicon into ../../assets
```

Apple rejects an App Store icon with an alpha channel; `install.mjs` flattens `icon.png`.
