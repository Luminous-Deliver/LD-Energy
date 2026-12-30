'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'
import type { PostHog } from 'posthog-js'
import { cleanUrl, clearTrackers, contactMethod, maskReplayAttribute, trackingConsent, trackingConsentEvent, withoutUnknownQuery } from '@/lib/tracking-consent'

type Props = Record<string, string | number>
type AnalyticsWindow = Window & { dataLayer?: unknown[] } & Record<string, unknown>

// Everything a customer types or gets read back: the booking form, the enquiry form and the quote dialog. Their success
// screens repeat the name and the request, and sit inside the same elements.
const PRIVATE = 'form, form *, .bf, .bf *, .eq, .eq *, .qd, .qd *, [data-private], [data-private] *'
const PRIVACY_PAGE = '/privacy-policy'

const gtag: (...args: unknown[]) => void = function () {
  // Google's tag reads the arguments object itself; an array is ignored
  // eslint-disable-next-line prefer-rest-params
  (window as unknown as AnalyticsWindow).dataLayer?.push(arguments)
}

// Enhanced measurement must stay off for this stream in Google Analytics. Its outbound-click events send a link's whole
// address, and the form's WhatsApp link holds the customer's details after a failed send.
function loadGoogle(id: string) {
  const w = window as unknown as AnalyticsWindow
  w.dataLayer = w.dataLayer ?? []
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' })
  gtag('js', new Date())
  gtag('config', id, {
    send_page_view: false,
    // this host only: a parent-domain cookie would reach the other L&D sites (decisions/log.md 20/10/2026)
    cookie_domain: window.location.hostname,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: cleanUrl(window.location.href),
    page_referrer: cleanUrl(document.referrer),
  })
  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
  document.head.appendChild(script)
}

/** Every address in an event loses its query, whatever PostHog calls the property. */
function cleanProps(props: Record<string, unknown> | undefined) {
  if (!props) return
  for (const [key, value] of Object.entries(props)) {
    if (typeof value === 'string' && /^https?:\/\//.test(value) && !key.endsWith('_host')) props[key] = cleanUrl(value)
  }
}

async function loadPostHog(key: string): Promise<PostHog> {
  const { default: posthog } = await import('posthog-js')
  posthog.init(key, {
    api_host: 'https://eu.i.posthog.com',
    ui_host: 'https://eu.posthog.com',
    persistence: 'localStorage', // no cookies
    person_profiles: 'identified_only', // and nothing here ever identifies anyone
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: true,
    capture_heatmaps: false,
    disable_surveys: true,
    enable_recording_console_log: false,
    capture_performance: false,
    before_send: (event) => {
      if (event && event.event !== '$snapshot') { cleanProps(event.properties); cleanProps(event.$set); cleanProps(event.$set_once) }
      return event
    },
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: PRIVATE,
      maskAttributeFn: (name, value, element) => maskReplayAttribute(name, value, !!element?.closest?.(PRIVATE)),
      recordHeaders: false,
      recordBody: false,
      // also applied to the page address shown in a recording
      maskCapturedNetworkRequestFn: (request) => { if (request.name) request.name = cleanUrl(request.name); return request },
    },
  })
  return posthog
}

/**
 * Google Analytics and PostHog, after an opt-in and never before. Page views, the booking funnel's own events
 * (lib/conversion-events.ts, already limited to service, size band and step) and call, WhatsApp and email taps.
 * A tool without its public ID stays off. Neither runs on the privacy page.
 */
export function OptInAnalytics({ ga4Id, posthogKey }: { ga4Id?: string; posthogKey?: string }) {
  const pathname = usePathname()
  const google = ga4Id && /^G-[A-Z0-9]{6,}$/.test(ga4Id) ? ga4Id : null
  const hog = posthogKey && /^phc_[A-Za-z0-9]{20,}$/.test(posthogKey) ? posthogKey : null
  const loaded = useRef(false)
  const posthog = useRef<Promise<PostHog | null> | null>(null)
  const lastPage = useRef('')

  useEffect(() => {
    if (!google && !hog) return
    const send = (name: string, props: Props) => {
      if (!loaded.current) return
      if (google) gtag('event', name, props)
      void posthog.current?.then((client) => client?.capture(name, props))
    }
    const sync = () => {
      const consent = trackingConsent()
      if (window.location.pathname === PRIVACY_PAGE || consent !== 'granted') {
        if (consent === 'denied') {
          if (google) (window as unknown as AnalyticsWindow)[`ga-disable-${google}`] = true
          clearTrackers()
        }
        // an executed script cannot be unloaded, so a fresh page is what switches it off
        if (loaded.current) window.location.reload()
        return
      }
      const safe = withoutUnknownQuery(window.location.href)
      if (safe !== window.location.href) window.history.replaceState(window.history.state, '', safe)
      if (!loaded.current) {
        loaded.current = true
        if (google) loadGoogle(google)
        // blocked or offline: the site carries on without it
        if (hog) posthog.current = loadPostHog(hog).catch(() => null)
      }
      if (lastPage.current === window.location.pathname) return
      lastPage.current = window.location.pathname
      const page = cleanUrl(window.location.href)
      if (google) gtag('event', 'page_view', { page_location: page, page_title: document.title })
      void posthog.current?.then((client) => client?.capture('$pageview', { $current_url: page }))
    }
    const onConversion = (event: Event) => {
      const { name, ...props } = (event as CustomEvent<Props & { name: string }>).detail
      send(name, props)
    }
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null
      const method = link && contactMethod(link.href)
      if (method) send('contact_click', { method, page: window.location.pathname })
    }
    sync()
    window.addEventListener(trackingConsentEvent, sync)
    window.addEventListener('storage', sync) // a choice made in another tab
    window.addEventListener('ld-energy:conversion', onConversion)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener(trackingConsentEvent, sync)
      window.removeEventListener('storage', sync)
      window.removeEventListener('ld-energy:conversion', onConversion)
      document.removeEventListener('click', onClick, true)
    }
  }, [pathname, google, hog])

  return null
}
