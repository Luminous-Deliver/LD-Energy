'use client'

import { useEffect, useState } from 'react'
import { analyticsAllowed, analyticsPreferenceKey } from '@/lib/analytics-preference'
import { clearTrackers, setTrackingConsent, trackingConsent, type TrackingConsent } from '@/lib/tracking-consent'

const button = 'min-h-12 rounded-lg border border-secondary-600 px-4 py-2 text-base font-semibold text-secondary-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4'

export function AnalyticsChoices() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [message, setMessage] = useState('')
  const [tracking, setTracking] = useState<TrackingConsent | null>(null)
  const [trackingMessage, setTrackingMessage] = useState('')

  useEffect(() => { setEnabled(analyticsAllowed()); setTracking(trackingConsent()) }, [])

  function chooseTracking(choice: 'granted' | 'denied') {
    const now = setTrackingConsent(choice === 'denied' ? 'never' : choice)
    if (now === 'denied') clearTrackers()
    setTracking(now)
    setTrackingMessage(choice === 'granted' && now !== 'granted'
      ? 'Your browser’s privacy setting keeps these off.'
      : now === 'granted' ? 'Saved. They start when you open another page.' : 'Saved. They are off, what they stored in this browser is deleted, and we will not ask again.')
  }

  function choose(value: boolean) {
    try {
      localStorage.setItem(analyticsPreferenceKey, value ? 'on' : 'off')
      const allowed = analyticsAllowed()
      setEnabled(allowed)
      setMessage(value && !allowed
        ? 'Your browser privacy signal keeps analytics off.'
        : `Preference saved. Analytics will be ${allowed ? 'on' : 'off'} when you open another page.`)
    } catch {
      setEnabled(false)
      setMessage('Your browser cannot save this preference. Analytics stays off while storage is unavailable.')
    }
  }

  return (
    <div id="analytics-choices" className="scroll-mt-32 my-6 rounded-xl border border-secondary-200 p-5 not-prose">
      <h3 className="text-lg font-semibold text-secondary-900">Cloudflare statistics</h3>
      <p className="mt-2 text-base leading-relaxed text-secondary-700">Aggregate usage and speed statistics, without cookies, help us improve this website. You can switch them off for this browser, free of charge. Enquiries, Call and WhatsApp still work. No analytics runs on this privacy page.</p>
      <p className="mt-3 text-base text-secondary-900">{enabled === null ? 'Checking your preference…' : `Analytics is ${enabled ? 'on' : 'off'} for other pages.`}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={() => choose(false)} aria-pressed={enabled === false} className={button}>Switch analytics off</button>
        <button type="button" onClick={() => choose(true)} aria-pressed={enabled === true} className={button}>Switch analytics on</button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm leading-relaxed text-secondary-700">{message}</p>

      <h3 className="mt-6 border-t border-secondary-200 pt-5 text-lg font-semibold text-secondary-900">Google Analytics and PostHog</h3>
      <p className="mt-2 text-base leading-relaxed text-secondary-700">Off unless you accept. They show us which pages help and where people get stuck, and PostHog records taps and scrolling. You can change your mind here at any time.</p>
      <p className="mt-3 text-base text-secondary-900">{tracking === null ? 'Checking your preference…' : `They are ${tracking === 'granted' ? 'on' : 'off'} for other pages.`}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" onClick={() => chooseTracking('denied')} aria-pressed={tracking === 'denied'} className={button}>Reject</button>
        <button type="button" onClick={() => chooseTracking('granted')} aria-pressed={tracking === 'granted'} className={button}>Accept</button>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm leading-relaxed text-secondary-700">{trackingMessage}</p>
    </div>
  )
}
