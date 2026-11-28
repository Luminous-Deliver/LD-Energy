import Link from 'next/link'
import { Container } from '@/components/ui/Container'
import { boroughMeta, boroughPlace } from '@/lib/boroughs'
import './area-links.css'

/**
 * EPC prices by area (28/11/2026): every area page, A to Z, on /pricing and /services/domestic-epc. GSC 29/10–25/11
 * showed "cost of epc in {area}" searches landing on these two pages while they linked to no area page; Bing ranks the
 * area pages 4 to 10 for the same searches, Google 20 to 40. The anchor is the place name, so the list reads as a
 * directory rather than 34 repeats of the same phrase.
 */
export function AreaLinks({ id = 'prices-by-area' }: { id?: string }) {
  const areas = Object.values(boroughMeta)
    .map((m) => ({ slug: m.slug, label: boroughPlace(m.slug, m.name), base: m.slug === 'stratford' }))
    .sort((a, b) => a.label.localeCompare(b.label, 'en-GB'))
  return (
    <section className="in-sec in-sec--band" id={id} aria-labelledby={`${id}-h`}>
      <Container>
        <p className="in-eyebrow">Across London</p>
        <h2 className="in-h2" id={`${id}-h`}>EPC prices by area</h2>
        <p className="in-lede">
          The price is the same in every area. Each area page shows how local homes rate and what tends to hold them back.
        </p>
        <ul className="al-list">
          {areas.map((a) => (
            <li key={a.slug}>
              <Link href={`/areas/${a.slug}`}>
                {a.label}
                {a.base ? <span className="al-base"> (our base)</span> : null}
              </Link>
            </li>
          ))}
        </ul>
        <p className="al-all">
          <Link href="/areas" className="in-link">All areas on the map</Link>
        </p>
      </Container>
    </section>
  )
}
