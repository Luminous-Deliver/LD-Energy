// Browser check of the opt-in for Google Analytics and PostHog. No real collector or enquiry API is contacted.
// Usage: build with NEXT_PUBLIC_GA4_ID and NEXT_PUBLIC_POSTHOG_KEY set, `next start -p 3107`, then
//   node tests/opt-in-analytics.cjs [base url] [screenshot folder]
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { chromium } = require('playwright')

const base = process.argv[2] ?? 'http://localhost:3107'
const shots = process.argv[3]
// next start does not read public/_headers, so the page gets the shipped policy here
const csp = fs.readFileSync(path.join(__dirname, '../public/_headers'), 'utf8').match(/Content-Security-Policy: (.+)/)[1].trim().replace('; upgrade-insecure-requests', '')
const TRACKER = /googletagmanager|google-analytics|posthog\.com/

async function open(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options })
  const page = await context.newPage()
  const calls = [], blocked = []
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()) })
  await context.route('**/*', async (route) => {
    const url = route.request().url()
    if (TRACKER.test(url)) { calls.push(url); return route.fulfill({ status: 200, contentType: url.includes('.js') || url.includes('gtag') ? 'text/javascript' : 'application/json', headers: { 'access-control-allow-origin': '*' }, body: url.includes('.js') || url.includes('gtag') ? '' : '{}' }) }
    if (!url.startsWith(base)) return route.abort()
    if (url.includes('/api/')) return route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"delivered":true}' })
    if (route.request().resourceType() !== 'document') return route.continue()
    const response = await route.fetch()
    return route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': csp } })
  })
  const stored = async () => ({ cookies: (await context.cookies()).map((c) => c.name), keys: await page.evaluate(() => Object.keys(localStorage)) })
  const go = async (url) => { await page.goto(base + url, { waitUntil: 'load' }); await page.waitForTimeout(900) }
  const events = () => page.evaluate(() => (window.dataLayer ?? []).map((a) => Array.from(a)).filter((a) => a[0] === 'event').map((a) => [a[1], a[2]]))
  return { context, page, calls, blocked, stored, go, events }
}
const banner = (page) => page.locator('[data-cookie-banner]')

const checks = {
  'nothing loads before a choice, and Reject keeps it so': async (browser) => {
    const t = await open(browser)
    await t.go('/')
    assert.equal(await banner(t.page).count(), 1)
    const [a, b] = await banner(t.page).getByRole('button').all()
    const [x, y] = [await a.boundingBox(), await b.boundingBox()]
    assert.equal(Math.round(x.width), Math.round(y.width)); assert.equal(x.height, y.height)
    assert.deepEqual(t.calls, []); assert.deepEqual((await t.stored()).keys.filter((k) => /ph_|_ga/.test(k)), [])
    if (shots) await t.page.screenshot({ path: path.join(shots, 'banner-desktop.png') })
    await banner(t.page).getByRole('button', { name: 'Reject' }).click()
    assert.equal(await banner(t.page).count(), 0)
    await t.go('/pricing')
    assert.equal(await banner(t.page).count(), 0)
    assert.deepEqual(t.calls, []); assert.deepEqual((await t.stored()).cookies, [])
    // a refresh reminds, and so does a later visit (a new tab has no session of its own yet); tracking stays off
    await t.page.reload(); await t.page.waitForTimeout(900)
    assert.equal(await banner(t.page).count(), 1, 'reminded after a refresh')
    await banner(t.page).getByRole('button', { name: 'Reject' }).click()
    assert.equal(await banner(t.page).count(), 0)
    const later = await t.context.newPage()
    await later.goto(base + '/pricing', { waitUntil: 'load' }); await later.waitForTimeout(900)
    assert.equal(await banner(later).count(), 1, 'reminded on a later visit')
    assert.deepEqual(t.calls, [])
    await t.context.close()
  },
  'Accept starts both, sends the funnel without personal data, and withdrawing clears it': async (browser) => {
    const t = await open(browser)
    await t.go('/pricing?email=a%40b.c&utm_source=test')
    await banner(t.page).getByRole('button', { name: 'Accept' }).click()
    await t.page.waitForTimeout(2500)
    assert.ok(t.calls.some((u) => u.includes('googletagmanager.com/gtag/js')), 'gtag'); assert.ok(t.calls.some((u) => u.includes('posthog.com')), 'posthog')
    assert.deepEqual(t.blocked, [])
    const [name, props] = (await t.events())[0]
    assert.equal(name, 'page_view'); assert.equal(props.page_location, `${base}/pricing?utm_source=test`)
    const config = await t.page.evaluate(() => Array.from(window.dataLayer).map((a) => Array.from(a)).find((a) => a[0] === 'config')[2])
    assert.equal(config.cookie_domain, new URL(base).hostname); assert.equal(config.send_page_view, false); assert.equal(config.allow_google_signals, false)
    await t.page.evaluate(() => {
      window.dispatchEvent(new CustomEvent('ld-energy:conversion', { detail: { name: 'enquiry_submitted', service: 'epc' } }))
      const a = document.querySelector('a[href^="tel:"]'); a.addEventListener('click', (e) => e.preventDefault()); a.click()
    })
    const sent = await t.events()
    assert.ok(sent.some(([n]) => n === 'enquiry_submitted')); assert.deepEqual(sent.find(([n]) => n === 'contact_click')[1], { method: 'call', page: '/pricing' })
    assert.ok((await t.stored()).keys.some((k) => k.startsWith('ph_')), 'posthog stored an id')
    await t.go('/privacy-policy')
    const before = t.calls.length
    await t.page.locator('#analytics-choices').getByRole('button', { name: 'Reject' }).click()
    if (shots) await t.page.locator('#analytics-choices').screenshot({ path: path.join(shots, 'privacy-choices.png') })
    assert.deepEqual((await t.stored()).keys.filter((k) => /ph_|_ga/.test(k)), [])
    await t.go('/pricing')
    assert.equal(t.calls.length, before); assert.equal(await banner(t.page).count(), 0)
    await t.page.reload(); await t.page.waitForTimeout(900)
    assert.equal(await banner(t.page).count(), 0, 'the privacy page ends the reminders')
    await t.context.close()
  },
  'the banner stays off the quote, contact and privacy pages, and off with a privacy signal': async (browser) => {
    const t = await open(browser)
    for (const url of ['/quote', '/contact', '/privacy-policy']) { await t.go(url); assert.equal(await banner(t.page).count(), 0, url) }
    await t.context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }))
    await t.go('/pricing'); assert.equal(await banner(t.page).count(), 0); assert.deepEqual(t.calls, [])
    await t.context.close()
  },
  'on a phone the banner replaces the bottom bar, then gives it back': async (browser) => {
    const t = await open(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await t.go('/pricing')
    if (shots) await t.page.screenshot({ path: path.join(shots, 'banner-phone.png') })
    const box = await banner(t.page).boundingBox()
    assert.ok(box.height < 844 * 0.36, `banner is ${box.height}px tall`)
    assert.equal(await t.page.locator('.dock').evaluate((e) => getComputedStyle(e).display), 'none')
    await banner(t.page).getByRole('button', { name: 'Reject' }).click()
    assert.equal(await t.page.locator('.dock').evaluate((e) => getComputedStyle(e).display), 'grid')
    await t.context.close()
  },
}

;(async () => {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {})
  const results = await Promise.all(Object.entries(checks).map(([name, run]) => run(browser).then(() => [true, name], (e) => [false, name, e])))
  await browser.close()
  for (const [ok, name, error] of results) console.log(ok ? 'PASS' : 'FAIL', name, error ? `\n${error.stack.split('\n').slice(0, 6).join('\n')}` : '')
  process.exit(results.every(([ok]) => ok) ? 0 : 1)
})()
