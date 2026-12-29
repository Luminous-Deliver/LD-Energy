import {
  site, pricing, priceFrom, formatPrice, bundleSaving, maxBundleSaving, topBand, largerHomesText,
  SAME_DAY_LODGEMENT_SURCHARGE, NEXT_DAY_VISIT_SURCHARGE,
} from '@/lib/site'

/**
 * Static Markdown twins of the key pages (29/12/2026, approved by Abdul).
 *
 * Cloudflare Markdown for Agents is Pro-plan only and this zone is Free, so the
 * key service/pricing pages get generated .md versions instead — built from
 * lib/site.ts like llms.txt, so prices and facts cannot drift from the HTML.
 * Each twin names its canonical HTML page. No new claims: same facts, plain text.
 */

function priceTable(): string {
  const rows = pricing.map((p) => {
    const price = (value: number) => `${p.startingPrice ? 'From ' : ''}£${formatPrice(value)}`
    const bundle = p.startingPrice ? price(p.bundle) : `${price(p.bundle)} (saves £${formatPrice(bundleSaving(p))})`
    return `| ${p.areaLabel} | ${p.typicalLabel} | ${price(p.epc)} | ${price(p.floorPlan)} | ${bundle} | ${price(p.preAssessment)} |`
  })
  return [
    '| Internal floor area | Typical property (rough guide) | EPC | Floor plan | EPC + floor plan | Pre-Assessment (not lodged) |',
    '|---|---|---|---|---|---|',
    ...rows,
  ].join('\n')
}

function header(title: string, canonicalPath: string): string {
  return [
    `# ${title}`,
    '',
    `> Markdown version of ${site.url}${canonicalPath} — L&D Energy, Elmhurst (EES/036265) and Quidos (QUID202220) accredited Domestic Energy Assessor, Stratford, London. Domestic EPCs only; we do not provide commercial (non-domestic) EPCs.`,
    '',
  ].join('\n')
}

function keyFacts(): string {
  return [
    '## Key facts',
    `- Guide prices from £${priceFrom.epc}, priced mainly by internal floor area; exact quote confirmed before booking.`,
    '- No travel or call-out charges anywhere we cover (all 32 London boroughs plus the City of London).',
    '- Not VAT registered, so no VAT is added to any price. No upfront payment.',
    `- Standard lodgement on the GOV.UK EPC Register within 72 hours of the visit; same-day lodgement +£${SAME_DAY_LODGEMENT_SURCHARGE}; next-day visit and lodgement +£${NEXT_DAY_VISIT_SURCHARGE}.`,
    '- The certificate is lodged on the GOV.UK register and you are sent the link; we do not email a PDF certificate.',
    `- Contact: ${site.phone} (call or WhatsApp), ${site.email}, ${site.hours}. Exact quote: ${site.url}/quote`,
    '',
  ].join('\n')
}

function prices(): string {
  return [
    '## Guide prices by floor area',
    '',
    priceTable(),
    '',
    `Properties ${topBand.areaLabel.toLowerCase()} show starting prices. ${largerHomesText}`,
    `Booking an EPC and floor plan together saves up to £${formatPrice(maxBundleSaving)} against booking separately, in a single visit.`,
    `EPC Improvement Plan add-on: £${site.addOns.improvementPlan}.`,
    '',
  ].join('\n')
}

export type MarkdownPage = 'domestic-epc' | 'floor-plans' | 'pricing' | 'landlords' | 'sellers' | 'commercial-epc'

export function markdownPage(page: MarkdownPage): string {
  switch (page) {
    case 'domestic-epc':
      return header('Domestic EPC Certificate in London', '/services/domestic-epc') + [
        `Official domestic Energy Performance Certificates for houses, flats, maisonettes and bungalows across London, from £${priceFrom.epc}.`,
        '',
        '## What happens',
        'An accredited assessor visits, records construction, insulation, heating, hot water, glazing, lighting and ventilation room by room, and the rating is calculated in government-approved RdSAP software. The EPC is lodged on the official GOV.UK EPC Register within 72 hours as standard.',
        '',
        keyFacts(),
        prices(),
      ].join('\n')
    case 'floor-plans':
      return header('Property Floor Plans in London', '/services/floor-plans') + [
        `Laser-measured property floor plans across London, from £${priceFrom.floorPlan}, supplied as high-resolution JPG and PDF files. Better value booked with an EPC in the same visit.`,
        '',
        'Floor plans are illustrative marketing plans with approximate dimensions, not architectural or legal plans. Their floor area may differ from EPC floor area because EPC conventions differ.',
        '',
        keyFacts(),
        prices(),
      ].join('\n')
    case 'pricing':
      return header('EPC Prices in London', '/pricing') + [
        `Guide prices for EPC and floor plan services in London, from £${priceFrom.epc}. Priced mainly on internal floor area (m²); bedroom counts are only a familiar reference. Your exact quote is confirmed before booking, never afterwards.`,
        '',
        keyFacts(),
        prices(),
      ].join('\n')
    case 'landlords':
      return header('EPC for Landlords in London — MEES Compliance', '/landlords') + [
        `Domestic EPCs for London landlords, from £${priceFrom.epc} per home, exact quote before booking. One accredited visit per home and a certificate on the GOV.UK register within 72 hours, with a straight answer on where the home stands against the band E minimum.`,
        '',
        'For domestic rentals covered by MEES in England and Wales, the current minimum is EPC E unless a valid exemption is registered. Government has confirmed a higher standard equivalent to C for 1 October 2030 using reformed EPC metrics, but implementing legislation is still required.',
        '',
        'Three homes or more: send the addresses in one message; visits are grouped by area. Homes visited on the same day within 23 minutes’ travel of each other: first full price, then £5 off each one after it, never below £65.',
        '',
        keyFacts(),
        prices(),
      ].join('\n')
    case 'sellers':
      return header('EPC for Selling Your Home in London', '/sellers') + [
        `EPC certificates for selling your London home, from £${priceFrom.epc}, commissioned before marketing and lodged within 72 hours as standard. Next-day visits available.`,
        '',
        'An EPC generally needs to be commissioned before marketing a home for sale in England and Wales; exemptions and time limits apply. EPCs are normally valid for 10 years unless replaced.',
        '',
        keyFacts(),
        prices(),
      ].join('\n')
    case 'commercial-epc':
      return header("Commercial EPCs: We Don't Do Them — Domestic EPCs Only", '/commercial-epc') + [
        'L&D Energy only does domestic EPCs — houses, flats, maisonettes and bungalows across all 32 London boroughs. Shops, offices, warehouses and other non-domestic buildings need a non-domestic energy assessor, a different qualification, so we cannot legally lodge a commercial EPC.',
        '',
        '## You need a commercial (non-domestic) assessor if',
        'It is a shop, office, café, warehouse, industrial unit or other business premises being sold or let, or the building is marketed as a whole as commercial premises. Find one free on GOV.UK (choose "a non-domestic property"): https://www.gov.uk/get-new-energy-certificate — and check the register first, as an existing commercial EPC is normally valid 10 years: https://www.gov.uk/find-energy-certificate',
        '',
        '## It might still be a domestic EPC — and that is us — if',
        '- Flat or maisonette over a shop: the home gets a domestic EPC; the commercial space below is recorded in the assessment.',
        '- HMO: usually domestic, but letting arrangement and self-contained units change what is needed — send the address and we will check before you book.',
        '- Mixed-use (shop + flat) sold or let together: you may need both; we can do the domestic part.',
        `- A house or flat: from £${priceFrom.epc} by floor area, lodged within 72 hours, same-day lodgement +£${SAME_DAY_LODGEMENT_SURCHARGE}.`,
        '',
        keyFacts(),
      ].join('\n')
  }
}

export function markdownResponse(page: MarkdownPage): Response {
  return new Response(markdownPage(page), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
