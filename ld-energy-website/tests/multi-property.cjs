// Several homes in one booking (01/12/2026), in a real browser: add and remove homes, the live total, the extra
// homes' questions holding step 1, their addresses on the last step, the same-postcode saving, and the phone rail.
// Run against a local build: BOOKING_TEST_URL (default http://localhost:3100). SHOTS=<dir> also saves screenshots.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const { rail } = require('./quote-rail.cjs')
const base = process.env.BOOKING_TEST_URL || 'http://localhost:3100'
if (!['localhost', '127.0.0.1'].includes(new URL(base).hostname)) throw new Error('Local preview only')
const shots = process.env.SHOTS

// Flats 2-5 of the five-flat case: 62, 38, 55 and 77 m²
const extraSizes = ['55-75', 'up-to-40', '40-55', '75-95']

;(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true })
  let checks = 0
  const ok = (value, message) => { assert.ok(value, message); checks++ }
  try {
    /* ---------------------------------------------------------------- desktop */
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.addInitScript(() => { if (window.top === window) localStorage.setItem('cookie-consent', 'declined') })
    await page.goto(`${base}/#pricing`, { waitUntil: 'networkidle' })
    const form = page.locator('#pricing form').first()
    const price = form.locator('[data-price]').first()
    await form.getByRole('radio', { name: 'Letting agent / firm', exact: true }).check({ force: true })
    await form.getByRole('radio', { name: 'Flat', exact: true }).check({ force: true })
    await form.locator('input[name="areaBand"][value="up-to-40"]').check({ force: true })
    ok(await price.innerText() === '£65', `one flat up to 40 m² is £65 (${await price.innerText()})`)

    await form.getByRole('button', { name: 'More than one property? Add another' }).click()
    await page.waitForFunction(() => document.activeElement?.getAttribute('name') === 'properties.0.areaBand', null, { timeout: 2000 }).catch(() => {})
    ok(await form.locator('select[name="properties.0.areaBand"]').evaluate(e => e === document.activeElement), 'the new home’s size takes focus')
    ok(await form.locator('select[name="properties.0.dwellingType"]').inputValue() === 'Flat', 'a new home starts with the first home’s type')
    // a home without a size holds step 1
    await form.getByRole('button', { name: 'Continue', exact: true }).click()
    await form.getByText('Property 2: choose a size, or Not sure').waitFor()
    ok(await form.locator('.bf__h').innerText() === 'Your guide price', 'still on step 1 with a size missing')

    for (const [i, size] of extraSizes.entries()) {
      if (i) await form.getByRole('button', { name: 'Add another property' }).click()
      await form.locator(`select[name="properties.${i}.areaBand"]`).selectOption(size)
    }
    await page.waitForTimeout(600)
    ok(await price.innerText() === '£385', `five flats at band prices: £385 (${await price.innerText()})`)
    ok(await form.getByText(/up to £15\. Confirmed with your quote/).count() === 1, 'the shared-trip saving is offered as "up to"')
    ok(await form.locator('.bf__rows dt').filter({ hasText: /^Property \d/ }).count() === 5, 'one row per home')
    if (shots) await form.screenshot({ path: path.join(shots, 'multi-desktop-step1.png') })

    // removing a home takes its price off; adding it back restores it
    await form.getByRole('button', { name: 'Remove property 5' }).click()
    await page.waitForTimeout(600)
    ok(await price.innerText() === '£290', `four flats: £290 (${await price.innerText()})`)
    await form.getByRole('button', { name: 'Add another property' }).click()
    await form.locator('select[name="properties.3.areaBand"]').selectOption('75-95')

    await form.getByRole('button', { name: 'Continue', exact: true }).click()
    await form.getByRole('button', { name: 'Continue to your details' }).click()
    await form.getByLabel('Property 1 address').waitFor()
    ok(await form.getByLabel(/^Property \d address/).count() === 5, 'an address for every home on the last step')
    await form.getByLabel('Property 1 postcode').fill('N1 6PJ')
    for (let i = 0; i < 4; i++) {
      await form.locator(`[name="properties.${i}.address"]`).fill(`Flat ${i + 2}, 1 Test Street`)
      await form.locator(`[name="properties.${i}.postcode"]`).fill('N1 6PJ')
    }
    const summary = form.locator('[data-estimate-summary]')
    ok(/£370 for 5 properties/.test(await summary.innerText()), `same postcode takes £15 off: ${await summary.innerText()}`)
    if (shots) await form.screenshot({ path: path.join(shots, 'multi-desktop-details.png') })

    // choosing Several properties clears the list: a portfolio is quoted from a pasted list
    await summary.getByRole('button', { name: 'Change' }).click()
    await form.getByRole('radio', { name: /Bulk|Several|portfolio/i }).first().check({ force: true })
    ok(await form.locator('.bf__home').count() === 0, 'a portfolio enquiry has no home cards')
    await page.close()

    /* ---------------------------------------------------------------- phone rail */
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    await phone.addInitScript(() => { if (window.top === window) localStorage.setItem('cookie-consent', 'declined') })
    await phone.goto(`${base}/quote`, { waitUntil: 'networkidle' })
    const pform = phone.locator('form[data-rail]').first()
    const r = rail(phone, pform)
    await r.go('price', { who: 'Landlord (tenanted)', dwelling: 'Flat', size: '40-55' })
    const open = pform.locator('.bf-st.is-open')
    await open.getByRole('button', { name: 'More than one property? Add another' }).click()
    await open.locator('select[name="properties.0.areaBand"]').selectOption('up-to-40')
    await phone.waitForTimeout(600)
    ok(await open.locator('[data-price]').first().innerText() === '£140', `two flats on a phone: £140 (${await open.locator('[data-price]').first().innerText()})`)
    if (shots) await open.screenshot({ path: path.join(shots, 'multi-phone-price.png') })
    await open.getByRole('button', { name: /^Continue to/ }).click()
    await pform.locator('.bf-st.is-open [data-rail-q]').filter({ hasText: /How quickly|When it/ }).waitFor()
    ok(/£140, 2 properties/.test(await pform.locator('.bf-fold__price').innerText()), 'the folded price says how many homes')
    await phone.close()

    console.log(`PASS multi-property: ${checks} checks`)
  } finally {
    await browser.close()
  }
})().catch(err => { console.error(err); process.exitCode = 1 })
