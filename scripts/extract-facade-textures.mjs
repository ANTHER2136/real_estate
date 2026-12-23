import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const SRC = 'public/assets/reference/ddsr-heights.webp'
const OUT = 'public/assets/textures'
fs.mkdirSync(OUT, { recursive: true })

// 1. Real backlit carved jaali frieze extracted from podium band of ddsr-heights.webp
await sharp(SRC)
  .extract({ left: 605, top: 1474, width: 320, height: 52 })
  .resize(512, 128, { fit: 'fill' })
  .sharpen()
  .webp({ quality: 90 })
  .toFile(path.join(OUT, 'jaali-real.webp'))

// 2. Real illuminated commercial showroom shopfront extracted from ddsr-heights.webp
await sharp(SRC)
  .extract({ left: 706, top: 1546, width: 230, height: 136 })
  .resize(512, 256, { fit: 'fill' })
  .sharpen()
  .webp({ quality: 90 })
  .toFile(path.join(OUT, 'podium-shopfront.webp'))

// 3. Real terracotta roof tile swatch extracted from central crown of ddsr-heights.webp
const roofPatch = await sharp(SRC)
  .extract({ left: 590, top: 148, width: 108, height: 64 })
  .resize(256, 256, { fit: 'fill' })
  .toBuffer()
await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 158, g: 68, b: 44, alpha: 1 } },
})
  .composite([
    { input: roofPatch, left: 0, top: 0 },
    { input: roofPatch, left: 256, top: 0 },
    { input: roofPatch, left: 0, top: 256 },
    { input: roofPatch, left: 256, top: 256 },
  ])
  .sharpen()
  .webp({ quality: 90 })
  .toFile(path.join(OUT, 'terracotta-roof.webp'))

// 4. Real 2x2 photographic window bay mosaic extracted from 4 lit recessed bays of ddsr-heights.webp
const winPatches = [
  { left: 536, top: 612, width: 92, height: 74 },
  { left: 616, top: 734, width: 92, height: 74 },
  { left: 836, top: 648, width: 88, height: 74 },
  { left: 952, top: 912, width: 92, height: 74 },
]
const resizedWins = await Promise.all(
  winPatches.map((r) => sharp(SRC).extract(r).resize(256, 256, { fit: 'fill' }).sharpen().toBuffer()),
)
await sharp({
  create: { width: 512, height: 512, channels: 4, background: { r: 40, g: 32, b: 24, alpha: 1 } },
})
  .composite([
    { input: resizedWins[0], left: 0, top: 0 },
    { input: resizedWins[1], left: 256, top: 0 },
    { input: resizedWins[2], left: 0, top: 256 },
    { input: resizedWins[3], left: 256, top: 256 },
  ])
  .webp({ quality: 90 })
  .toFile(path.join(OUT, 'facade-window-real.webp'))

// 5. Real atmospheric neighboring high-rise skyline facade from ddsr-heights.webp
await sharp(SRC)
  .extract({ left: 1428, top: 1210, width: 140, height: 270 })
  .resize(256, 512, { fit: 'fill' })
  .webp({ quality: 88 })
  .toFile(path.join(OUT, 'skyline-tower-real.webp'))

console.log('Extracted real photographic building textures to', OUT)
