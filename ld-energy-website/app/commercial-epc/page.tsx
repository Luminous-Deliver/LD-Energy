import type { Metadata } from 'next'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { Container } from '@/components/ui/Container'
import { Ico } from '@/components/sections/home/HomeIcon'
import { InnerEnding } from '@/components/inner/InnerEnding'
import { whatsappQuoteHref } from '@/lib/area-page'
import { quoteHref } from '@/lib/quote-context'
import { site, priceFrom, defaultOgImage, SAME_DAY_LODGEMENT_SURCHARGE } from '@/lib/site'
import '@/app/inner.css'

/*
 * /commercial-epc, restored 29/12/2026 as an honest triage page (approved by Abdul).
 * He is a domestic energy assessor only; this URL still earns ~5,000 impressions a
 * quarter, so it answers the question plainly instead of 404ing or redirecting
 * commercial searchers onto a sales page. Guardrails: not in nav/footer, no
 * commercial Service/Offer schema, no commercial pricing — WebPage, FAQPage and
 * BreadcrumbList only.
 */
const PATH = '/commercial-epc'

export const metadata: Metadata = {
  title: "Commercial EPCs: We Don't Do Them — Domestic EPCs Only",
  description:
    "L&D Energy is a domestic energy assessor in Stratford, London — we don't do commercial (non-domestic) EPCs. Flat over a shop, HMO or mixed-use home? That may still be a domestic EPC from £65. Shop or office? Here's where to find a commercial assessor.",
  alternates: { canonical: `${site.url}${PATH}` },
  openGraph: {
    images: [defaultOgImage],
    title: "Commercial EPCs: We Don't Do Them — Domestic EPCs Only | L&D Energy",
    description:
      "Domestic EPCs only, across all 32 London boroughs. Flat over a shop, HMO or mixed-use home may still be domestic — check before you book.",
    url: `${site.url}${PATH}`,
  },
  twitter: {
    images: [defaultOgImage.url],
    title: "Commercial EPCs: We Don't Do Them | L&D Energy",
    description:
      "L&D Energy does domestic EPCs only. Here's how to tell which assessor your property needs.",
  },
}

const faqs = [
  {
    q: 'My commercial building is small. Can a domestic assessor do it?',
    a: 'No. Size does not change the qualification. Shops, offices and other non-domestic buildings need a non-domestic energy assessor, whatever their floor area. A domestic energy assessor (DEA) can only lodge EPCs for dwellings.',
  },
  {
    q: 'I have a flat above a shop. Who does that EPC?',
    a: 'A domestic energy assessor. The flat is a dwelling, so it gets a domestic EPC; the commercial space below is recorded in the assessment. That is routine work for us across London.',
  },
  {
    q: 'Do you cover my area?',
    a: 'We cover all 32 London boroughs plus the City of London, based in Stratford, with no travel or call-out charges.',
  },
  {
    q: 'How much is a domestic EPC, and how fast?',
    a: `Guide prices start from £${priceFrom.epc} by internal floor area, with your exact quote confirmed before booking and no VAT to add. Standard lodgement is within 72 hours of the visit; same-day lodgement is £${SAME_DAY_LODGEMENT_SURCHARGE} extra.`,
  },
  {
    q: 'Are you qualified and accredited?',
    a: 'Yes, for domestic work. Abdul Motaleb Taher is accredited with Elmhurst (EES/036265) and Quidos (QUID202220), and you can verify both records on the GOV.UK register before you book.',
  },
]

const schema = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: "Commercial EPCs: We Don't Do Them — Domestic EPCs Only",
    description:
      "L&D Energy provides domestic EPCs only and does not provide commercial (non-domestic) EPCs. Guidance on which assessor a property needs.",
    url: `${site.url}${PATH}`,
    isPartOf: { '@id': `${site.url}/#website` },
    about: { '@id': `${site.url}/#business` },
  },
  {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: site.url },
      { '@type': 'ListItem', position: 2, name: 'Commercial EPCs', item: `${site.url}${PATH}` },
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
]

export default function CommercialEpcPage() {
  return (
    <div className="in">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />

      <section className="in-hd" aria-labelledby="commercial-h1">
        <Container>
          <nav className="in-crumbs" aria-label="Breadcrumb">
            <ol>
              <li><Link href="/">Home</Link><span className="sep" aria-hidden="true">›</span></li>
              <li><span aria-current="page">Commercial EPCs</span></li>
            </ol>
          </nav>
          <p className="in-eyebrow">Domestic EPCs only</p>
          <h1 id="commercial-h1">Commercial EPCs — we don’t do them. Here’s what you need instead.</h1>
          <p className="in-hd__answer">
            L&amp;D Energy only does domestic EPCs — houses, flats, maisonettes and bungalows across all 32 London
            boroughs. I’m Abdul, an Elmhurst (EES/036265) and Quidos (QUID202220) accredited Domestic Energy Assessor
            based in Stratford. Shops, offices, warehouses and other non-domestic buildings need a non-domestic energy
            assessor, which is a different qualification — so I can’t legally lodge a commercial EPC for you, and I
            won’t pretend otherwise. This page tells you in one minute which side of the line your property falls on.
          </p>
          <div className="in-hd__acts">
            <a className="ld-btn ld-btn--primary" href={quoteHref({ service: 'epc', sourcePage: 'commercial-epc', ctaId: 'hero' })} data-enquiry-cta="hero">Get my exact domestic EPC quote</a>
            <a className="in-wa" href={whatsappQuoteHref()} target="_blank" rel="noopener noreferrer"><Ico name="message" size={18} /> WhatsApp us</a>
          </div>
        </Container>
      </section>

      <section className="in-sec" aria-labelledby="commercial-need-h">
        <Container>
          <p className="in-eyebrow">Non-domestic premises</p>
          <h2 className="in-h2" id="commercial-need-h">You need a commercial (non-domestic) assessor if…</h2>
          <p className="in-lede">
            It’s a shop, office, café, warehouse, industrial unit or other business premises being sold or let, or the
            building is marketed as a whole as commercial premises.
          </p>
          <p className="in-note">
            Find one free on GOV.UK — choose “a non-domestic property” at{' '}
            <a className="in-link" href="https://www.gov.uk/get-new-energy-certificate" target="_blank" rel="noopener noreferrer">gov.uk/get-new-energy-certificate</a>.
            Check they’re accredited for non-domestic work (Level 3, 4 or 5 by building), and check the register first —
            an existing commercial EPC is normally valid for 10 years:{' '}
            <a className="in-link" href="https://www.gov.uk/find-energy-certificate" target="_blank" rel="noopener noreferrer">gov.uk/find-energy-certificate</a>.
          </p>
        </Container>
      </section>

      <section className="in-sec in-sec--band" aria-labelledby="commercial-domestic-h">
        <Container>
          <p className="in-eyebrow">Still a home?</p>
          <h2 className="in-h2" id="commercial-domestic-h">It might still be a domestic EPC — and that’s us — if…</h2>
          <ul className="in-ticks">
            <li>
              <b>Flat or maisonette over a shop:</b> the home gets a domestic EPC; the commercial space below is recorded
              in the assessment. Routine work for us.
            </li>
            <li>
              <b>HMO:</b> usually domestic, but the letting arrangement and self-contained units change what’s needed —
              send the address and I’ll check before you book.
            </li>
            <li>
              <b>Mixed-use (shop + flat) sold or let together:</b> you may need both certificates; I can do the domestic
              part and tell you plainly what else is needed.
            </li>
            <li>
              <b>A house or flat:</b> our standard service, from £{priceFrom.epc} by floor area, lodged within 72 hours,
              same-day lodgement +£{SAME_DAY_LODGEMENT_SURCHARGE}, exact quote before booking, no VAT to add and no
              travel or call-out charges. See the <Link className="in-link" href="/services/domestic-epc">domestic EPC service</Link>{' '}
              and <Link className="in-link" href="/pricing">guide prices</Link>.
            </li>
          </ul>
          <p className="in-note">
            Not sure which yours is? WhatsApp the address and postcode to {site.phone} and I’ll tell you straight —
            including if the answer is “you need someone else.” Not sure whether you need an EPC at all? Start with{' '}
            <Link className="in-link" href="/guides/do-i-need-an-epc">do I need an EPC?</Link>
          </p>
        </Container>
      </section>

      <section className="in-sec" aria-labelledby="commercial-faq-h">
        <Container>
          <p className="in-eyebrow">Questions</p>
          <h2 className="in-h2" id="commercial-faq-h">Commercial or domestic? FAQs</h2>
          <div className="in-faq">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0}>
                <summary><span>{f.q}</span><ChevronDown size={20} className="i" aria-hidden="true" /></summary>
                <div className="in-faq__a"><p>{f.a}</p></div>
              </details>
            ))}
          </div>
          <p className="in-note">
            More on who we are: <Link className="in-link" href="/domestic-energy-assessor-london">your domestic energy assessor in London</Link>,{' '}
            <Link className="in-link" href="/about">about L&amp;D Energy</Link>, and the{' '}
            <Link className="in-link" href="/areas">London areas we cover</Link>.
          </p>
        </Container>
      </section>

      <div id="book">
        <InnerEnding
          variant="a"
          source="commercial-epc"
          heading="Home, flat or HMO? Get your exact quote."
          text="Send the address and the size. We confirm your exact price and a visit time before you book — and if it turns out to be commercial, we’ll tell you who you need instead."
        />
      </div>
    </div>
  )
}
