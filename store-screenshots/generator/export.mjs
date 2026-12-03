// Flattens the rendered slides to opaque RGB PNGs (App Store Connect rejects alpha channels):
// 6.9" (1320×2868) into store-screenshots/, 6.5" (1284×2778) into store-screenshots/6.5-inch/.
import sharp from 'sharp';
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
// Source: node export.mjs [final-light|final-bold] (the rendered set to publish).
const src = new URL(`./${process.argv[2] ?? 'final-light'}/`, import.meta.url).pathname;
const dst = new URL('../', import.meta.url).pathname;
const dst65 = `${dst}6.5-inch/`;
mkdirSync(dst65, { recursive: true });
const ids = readdirSync(src).filter((f) => /^\d\d\.png$/.test(f)).sort().map((f) => f.slice(0, 2));
// Drop slides left over from an older, longer set.
for (const dir of [dst, dst65]) {
  for (const f of readdirSync(dir).filter((f) => /^\d\d\.png$/.test(f) && !ids.includes(f.slice(0, 2)))) rmSync(`${dir}${f}`);
}
for (const id of ids) {
  await sharp(`${src}${id}.png`).flatten({ background: '#0A0E15' }).removeAlpha().png({ compressionLevel: 9 }).toFile(`${dst}${id}.png`);
  // The phone bleeds off the bottom edge, so the 6.5" crop only trims a few pixels of phone.
  await sharp(`${src}${id}.png`).resize(1284, 2778, { fit: 'cover', position: 'top' }).flatten({ background: '#0A0E15' }).removeAlpha().png({ compressionLevel: 9 }).toFile(`${dst65}${id}.png`);
  const a = await sharp(`${dst}${id}.png`).metadata();
  const b = await sharp(`${dst65}${id}.png`).metadata();
  console.log(id, `6.9: ${a.width}x${a.height} alpha ${a.hasAlpha}`, `| 6.5: ${b.width}x${b.height} alpha ${b.hasAlpha}`);
}
await sharp(`${src}_sheet.png`).flatten({ background: '#fff' }).removeAlpha().png().toFile(`${dst}overview.png`);
console.log('overview.png');
