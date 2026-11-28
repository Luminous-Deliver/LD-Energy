import Link from 'next/link'
import { SAME_DAY_LODGEMENT_SURCHARGE } from '@/lib/site'
import './service-standards.css'

/**
 * What you can count on (Abdul 28/11/2026): replaces the money-back "Our promise" (23/10), withdrawn as too risky.
 * Service standards only, no money off: each line restates something the terms already commit to (section 5
 * lodgement, section 7 cancellation) or a fact about the assessor. Shown where people decide to book; the band
 * keeps the .op classes and slots the promise used, so page order is unchanged.
 */
const standards = [
  { k: '72 hrs', text: `Lodged on the GOV.UK register within 72 hours as standard. Same day if you need it, for £${SAME_DAY_LODGEMENT_SURCHARGE} extra.` },
  { k: 'DBS', text: 'DBS checked, insured, and accredited with Elmhurst and Quidos. You can look your assessor up on GOV.UK.' },
  { k: '24 hrs', text: 'Move or cancel free with 24 hours’ notice.' },
]

export function ServiceStandards({ tone = 'paper' }: { tone?: 'paper' | 'night' }) {
  return (
    <aside className="op" data-tone={tone} aria-labelledby="op-h">
      <div className="op__in">
        <p className="op__k">What you can count on</p>
        <h2 id="op-h" className="op__h">One point of contact, from booking to certificate.</h2>
        <ul className="op__list">
          {standards.map((s) => (
            <li key={s.k}>
              <b className="op__amt">{s.k}</b>
              <span>{s.text}</span>
            </li>
          ))}
        </ul>
        <p className="op__small">
          <Link href="/terms#cancellation">Booking terms</Link>
        </p>
      </div>
    </aside>
  )
}
