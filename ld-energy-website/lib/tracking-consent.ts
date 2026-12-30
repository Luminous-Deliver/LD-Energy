import { analyticsPreferenceKey } from '@/lib/analytics-preference'

/**
 * The opt-in for Google Analytics and PostHog (references/uk-web-compliance.md §2: GA4 and session recordings are
 * consent-only). Separate from lib/analytics-preference.ts, which is the objection to Cloudflare's cookieless
 * statistics. Unset means off.
 */
export const trackingConsentKey = 'ld-energy-tracking'
export const trackingConsentEvent = 'ld-energy:tracking-consent'
const askedKey = 'ld-energy-tracking-asked'
export type TrackingConsent = 'granted' | 'denied' | 'unset'

export function trackingConsent(): TrackingConsent {
  try {
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return 'denied'
    const choice = localStorage.getItem(trackingConsentKey)
    if (choice === 'granted') return choice
    if (choice === 'denied' || choice === 'never') return 'denied'
    // someone who already said no to analytics here is not asked again
    if (localStorage.getItem(analyticsPreferenceKey) === 'off' || localStorage.getItem('cookie-consent') === 'declined') return 'denied'
    return 'unset'
  } catch {
    return 'denied'
  }
}

/**
 * Save the choice and tell the page. Returns what now applies: a browser privacy signal still wins.
 * 'denied' is Reject on the banner, which may remind later. 'never' is Reject on the privacy page, which ends the asking.
 */
export function setTrackingConsent(choice: 'granted' | 'denied' | 'never'): TrackingConsent {
  try {
    localStorage.setItem(trackingConsentKey, choice)
    sessionStorage.setItem(askedKey, '1')
  } catch { return 'denied' }
  window.dispatchEvent(new Event(trackingConsentEvent))
  return trackingConsent()
}

/**
 * Whether a page that has just loaded reminds someone who rejected on the banner (Abdul, 30/12/2026): after a refresh or
 * on a later visit, never while they move between pages. Tracking stays off throughout.
 */
export function shouldRemind(): boolean {
  try {
    if (trackingConsent() !== 'denied' || localStorage.getItem(trackingConsentKey) !== 'denied') return false
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
    if (nav.doNotTrack === '1' || nav.globalPrivacyControl) return false
    const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
    return entry?.type === 'reload' || !sessionStorage.getItem(askedKey)
  } catch { return false }
}

const trackerKey = /^(_ga|_gid|_gat|ph_|__ph)/

/** Remove what Google Analytics and PostHog stored in this browser. */
export function clearTrackers() {
  try {
    for (const pair of document.cookie.split(';')) {
      const name = pair.split('=')[0].trim()
      if (!trackerKey.test(name)) continue
      for (const domain of ['', `; domain=${location.hostname}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`
    }
    for (const store of [localStorage, sessionStorage]) {
      for (const key of Object.keys(store)) if (trackerKey.test(key)) store.removeItem(key)
    }
  } catch { /* storage is unavailable, so nothing was stored */ }
}

/** A campaign tag with an ordinary value. An email address or a phone number in one is not a campaign. */
function isCampaignTag(key: string, value: string): boolean {
  return /^utm_(source|medium|campaign|term|content)$/.test(key) && /^[\w .~+|-]{1,80}$/.test(value) && !/(\d[ .-]?){7,}/.test(value)
}

/** A page address safe to send: no fragment, and no query except campaign tags. */
export function cleanUrl(value: string): string {
  try {
    const url = new URL(value)
    for (const [key, entry] of [...url.searchParams]) if (!isCampaignTag(key, entry)) url.searchParams.delete(key)
    url.hash = ''
    return url.toString()
  } catch { return '' }
}

/**
 * The address with only campaign tags and the site's own fixed choices (lib/quote-context.ts) left in its query.
 * A recording resolves every #link against the page's address, so the address bar itself has to be clean.
 */
export function withoutUnknownQuery(value: string): string {
  const url = new URL(value)
  for (const [key, entry] of [...url.searchParams]) {
    const ours = /^(service|area|speed|plan|source|cta|page)$/.test(key) && /^[a-z0-9-]{1,64}$/i.test(entry)
    if (!ours && !isCampaignTag(key, entry)) url.searchParams.delete(key)
  }
  return url.toString()
}

/**
 * An element's attribute as a recording may keep it. When a request fails to send, the form offers WhatsApp and email
 * links with the customer's details already written in them, and masking text does not reach a link.
 */
export function maskReplayAttribute(name: string, value: string, isPrivate = false): string {
  if (/^(mailto:|sms:|whatsapp:|https?:\/\/(wa\.me|(api|web)\.whatsapp\.com)\/)/i.test(value)) return value.split('?')[0]
  return isPrivate && /^(aria-label|title|alt|value|placeholder)$/.test(name) ? '' : value
}

/** How a contact link reaches us, or null for any other link. The number or address itself is never returned. */
export function contactMethod(href: string): 'call' | 'whatsapp' | 'email' | null {
  if (/^tel:/i.test(href)) return 'call'
  if (/^mailto:/i.test(href)) return 'email'
  if (/^https:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(href)) return 'whatsapp'
  return null
}
