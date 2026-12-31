'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { setTrackingConsent, shouldRemind, trackingConsent, trackingConsentEvent } from '@/lib/tracking-consent'

// Never over a quote or an enquiry; the privacy page has the same choice in full.
const QUIET_PATHS = ['/quote', '/contact', '/privacy-policy']

/** Asks, and reminds after a refresh or on a later visit if the answer was no (shouldRemind). Accept and Reject look the same and take one tap each; ignoring it means off. */
export function ConsentBanner({ enabled }: { enabled: boolean }) {
  const pathname = usePathname()
  const [ask, setAsk] = useState(false)

  useEffect(() => {
    if (!enabled) return
    const sync = () => setAsk(trackingConsent() === 'unset')
    setAsk(trackingConsent() === 'unset' || shouldRemind())
    window.addEventListener(trackingConsentEvent, sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener(trackingConsentEvent, sync); window.removeEventListener('storage', sync) }
  }, [enabled])

  if (!ask || QUIET_PATHS.includes(pathname)) return null
  return (
    <section className="cb" data-cookie-banner aria-labelledby="cb-title">
      <h2 id="cb-title" className="cb__title">Can we see how this site is used?</h2>
      <p className="cb__text">
        Google Analytics and PostHog show us which pages help and where people get stuck. PostHog also records taps and
        scrolling, with everything in our forms hidden. Both stay off unless you accept.{' '}
        <a href="/privacy-policy#analytics-choices">Privacy details</a>
      </p>
      <div className="cb__acts">
        <button type="button" className="ld-btn ld-btn--line" onClick={() => setTrackingConsent('granted')}>Accept</button>
        <button type="button" className="ld-btn ld-btn--line" onClick={() => setTrackingConsent('denied')}>Reject</button>
      </div>
    </section>
  )
}
