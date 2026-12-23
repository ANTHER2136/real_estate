import { assetById, assetManifest } from '@/data/asset-manifest'
import { computeBalconySqm, computeCarpetSqm, getInterior } from '@/data/interiors'
import { formatArea, formatINR } from '@/lib/format'
import type { AreaUnit, PropertyConfig } from '@/types/property'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Generates a print-ready luxury brochure HTML document from the live project config & asset manifest. */
export function openBrochure(project: PropertyConfig, unit: AreaUnit = 'sqft') {
  const origin = window.location.origin
  const hero = assetById(project.building.facadeReferenceId)
  const heroSrc = hero ? `${origin}${hero.optimised}` : ''

  const prices = project.apartments.map((a) => a.priceInr).filter((p): p is number => p != null)
  const minPrice = prices.length ? Math.min(...prices) : null

  const typeCards = project.apartmentTypes.map((t) => {
    const layout = getInterior(t.interiorId)
    const carpet = formatArea(computeCarpetSqm(layout), unit)
    const balcony = formatArea(computeBalconySqm(layout), unit)
    const plan = t.referenceAssetIds.map((id) => assetById(id)).find((a) => a?.category === 'floor-plan')
    const rooms = t.referenceAssetIds.map((id) => assetById(id)).filter((a) => a && a.category !== 'floor-plan').slice(0, 4)
    return `
      <div class="card">
        <div class="eyebrow">${t.bhk} BHK · ${t.fidelity === 'reference-matched' ? 'Reference-matched' : 'Plan reconstruction'}</div>
        <h3>${esc(t.name)}</h3>
        <div class="meta">
          <div><span>Carpet (provisional)</span><b>${esc(carpet)}</b></div>
          <div><span>Balcony</span><b>${esc(balcony)}</b></div>
          <div><span>Bedrooms / Baths</span><b>${t.bedrooms} Bed · ${t.bathrooms} Bath</b></div>
        </div>
        ${plan ? `<img class="plan" src="${origin}${plan.optimised}" alt="${esc(t.name)} floor plan" />` : ''}
        ${rooms.length ? `<div class="thumbs">${rooms.map((r) => `<figure><img src="${origin}${r!.optimised}" alt="${esc(r!.title)}" /><figcaption>${esc(r!.title)}</figcaption></figure>`).join('')}</div>` : ''}
      </div>`
  }).join('')

  const amenityItems = project.amenities.map((a) => {
    const asset = a.assetId ? assetById(a.assetId) : undefined
    return `
      <div class="amenity">
        ${asset ? `<img src="${origin}${asset.optimised}" alt="${esc(a.name)}" />` : ''}
        <div class="amenity-body">
          <div class="eyebrow">${esc(a.level)}</div>
          <h4>${esc(a.name)}</h4>
          <p>${esc(a.blurb)}</p>
        </div>
      </div>`
  }).join('')

  const exteriorExtra = assetManifest
    .filter((a) => a.category === 'exterior' && a.id !== project.building.facadeReferenceId)
    .map((a) => `<figure><img src="${origin}${a.optimised}" alt="${esc(a.title)}" /><figcaption>${esc(a.title)}</figcaption></figure>`)
    .join('')

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${esc(project.project.name)} — Project Brochure</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Inter", "Segoe UI", system-ui, sans-serif; background: #14110e; color: #f4efe8; line-height: 1.5; }
  .toolbar { position: sticky; top: 0; z-index: 10; display: flex; justify-content: space-between; align-items: center; padding: 14px 28px; background: rgba(20,17,14,.95); border-bottom: 1px solid rgba(217,193,154,.2); }
  .toolbar button { background: #b08a57; color: #1b1510; border: 0; padding: 10px 18px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; font-size: 12px; cursor: pointer; }
  .wrap { max-width: 980px; margin: 0 auto; padding: 36px 28px 64px; }
  .eyebrow { font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: #d9c19a; }
  h1, h2, h3, h4 { font-family: "Georgia", serif; font-weight: 500; margin: 6px 0 12px; }
  h1 { font-size: 52px; line-height: 1; }
  h2 { font-size: 32px; border-bottom: 1px solid rgba(217,193,154,.2); padding-bottom: 8px; margin-top: 40px; }
  .hero { display: grid; grid-template-columns: 1.05fr 1fr; gap: 28px; align-items: center; }
  .hero img { width: 100%; border: 1px solid rgba(217,193,154,.2); }
  .facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 24px; }
  .fact { border: 1px solid rgba(217,193,154,.2); padding: 14px; background: rgba(255,255,255,.03); }
  .fact span { display: block; font-size: 11px; text-transform: uppercase; letter-spacing: .14em; color: rgba(244,239,232,.55); }
  .fact b { display: block; font-size: 17px; margin-top: 4px; }
  .card { border: 1px solid rgba(217,193,154,.2); padding: 22px; margin-top: 20px; background: rgba(255,255,255,.02); break-inside: avoid; }
  .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 14px 0; font-size: 13px; }
  .meta span { display: block; font-size: 10px; text-transform: uppercase; letter-spacing: .14em; color: rgba(244,239,232,.5); }
  .plan { width: 100%; border: 1px solid rgba(255,255,255,.12); margin-top: 10px; }
  .thumbs { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-top: 14px; }
  .thumbs figure, .ext figure { margin: 0; }
  .thumbs img, .ext img { width: 100%; aspect-ratio: 16/9; object-fit: cover; border: 1px solid rgba(255,255,255,.12); }
  figcaption { font-size: 11px; color: rgba(244,239,232,.6); margin-top: 4px; }
  .ext { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-top: 16px; }
  .amenities { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin-top: 16px; }
  .amenity { border: 1px solid rgba(217,193,154,.18); overflow: hidden; background: rgba(255,255,255,.02); break-inside: avoid; }
  .amenity img { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }
  .amenity-body { padding: 14px; }
  .amenity p { margin: 4px 0 0; font-size: 13px; color: rgba(244,239,232,.7); }
  .disclaimer { margin-top: 36px; padding: 16px; border: 1px solid rgba(224,176,74,.4); background: rgba(224,176,74,.08); font-size: 12px; color: #f0cf85; }
  @media print {
    body { background: #fff; color: #1b1510; }
    .toolbar { display: none; }
    .eyebrow, .fact span, .meta span, figcaption, .amenity p { color: #5c4c3a; }
    .fact, .card, .amenity { border-color: #d6cbb9; background: #faf7f2; }
    .disclaimer { border-color: #b08a57; background: #fbf5e8; color: #5c4314; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <div class="eyebrow">${esc(project.project.builder.name)} · ${esc(project.project.name)}</div>
    <button onclick="window.print()">Print / Save as PDF</button>
  </div>
  <div class="wrap">
    <section class="hero">
      <div>
        <div class="eyebrow">${esc(project.project.address.locality)}, ${esc(project.project.address.city)}</div>
        <h1>${esc(project.project.name)}</h1>
        <p style="font-family:Georgia,serif;font-style:italic;font-size:22px;color:#d9c19a">${esc(project.project.tagline)}</p>
        <p style="color:rgba(244,239,232,.75);font-size:14px">${project.building.residentialFloors} residential storeys over a double-height commercial podium with curated 1 BHK residences and a landscaped sky lounge terrace.</p>
      </div>
      ${heroSrc ? `<img src="${heroSrc}" alt="${esc(project.project.name)}" />` : ''}
    </section>

    <div class="facts">
      <div class="fact"><span>Residences</span><b>${project.apartments.length} Homes (${project.building.residentialFloors} Floors)</b></div>
      <div class="fact"><span>Starting Price (sample)</span><b>${minPrice ? formatINR(minPrice) : 'On request'}</b></div>
      <div class="fact"><span>Possession</span><b>${esc(project.project.possession)}</b></div>
      <div class="fact"><span>RERA (${esc(project.project.rera.authority)})</span><b>${esc(project.project.rera.number)}</b></div>
      <div class="fact"><span>Sales Office</span><b>${esc(project.contact.salesOffice)}</b></div>
      <div class="fact"><span>Contact</span><b>${esc(project.contact.phone)} · ${esc(project.contact.email)}</b></div>
    </div>

    ${exteriorExtra ? `<h2>Architectural Perspectives</h2><div class="ext">${exteriorExtra}</div>` : ''}

    <h2>Residences & Floor Plans</h2>
    ${typeCards}

    <h2>Amenities</h2>
    <div class="amenities">${amenityItems}</div>

    <div class="disclaimer">
      <b>Provisional & Sample Notice:</b> Areas, pricing, RERA number, address, and contact details marked sample/provisional are illustrative placeholders until replaced with approved developer drawings and registrations.
    </div>
  </div>
</body>
</html>`

  const w = window.open('', '_blank', 'noopener,noreferrer')
  if (w) {
    w.document.open()
    w.document.write(html)
    w.document.close()
  } else {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project.project.slug}-brochure.html`
    a.click()
    URL.revokeObjectURL(url)
  }
}
