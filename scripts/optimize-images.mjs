// Reads ./images (never modified) and writes optimised WebP copies to public/assets/reference.
// Also emits docs/asset-report.json (real dimensions + format sniffing) used by the audit docs.
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'

const SRC = 'images'
const OUT = 'public/assets/reference'
fs.mkdirSync(OUT, { recursive: true })

const slug = (n) => path.parse(n).name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
const report = []
for (const f of fs.readdirSync(SRC).sort()) {
  const p = path.join(SRC, f)
  if (!fs.statSync(p).isFile()) continue
  const img = sharp(p)
  const m = await img.metadata()
  const id = slug(f)
  await sharp(p).resize({ width: 1920, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(OUT, `${id}.webp`))
  await sharp(p).resize({ width: 480 }).webp({ quality: 74 }).toFile(path.join(OUT, `${id}.thumb.webp`))
  const { dominant } = await sharp(p).stats()
  report.push({
    original: f, id, sniffedFormat: m.format, extension: path.extname(f).toLowerCase(),
    width: m.width, height: m.height, bytes: fs.statSync(p).size,
    dominantRgb: [dominant.r, dominant.g, dominant.b],
    optimised: `/assets/reference/${id}.webp`, thumb: `/assets/reference/${id}.thumb.webp`,
  })
  console.log(id, m.format, `${m.width}x${m.height}`)
}
fs.writeFileSync('docs/asset-report.json', JSON.stringify(report, null, 2))

// Distant outdoor view used behind balcony/windows: a crop of the supplied balcony render (sky/tree-line only).
// This is a flat backdrop far outside the apartment — NOT a panorama.
await sharp(path.join(SRC, 'Modern_apartment_balcony_with_pl…_5d1e7047.png'))
  .extract({ left: 290, top: 360, width: 680, height: 410 }).resize({ width: 1700 }).webp({ quality: 86 })
  .toFile(path.join(OUT, 'backdrop-city.webp'))
