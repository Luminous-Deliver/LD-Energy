// Several homes in one booking (01/12/2026): pricing, the schema and both emails.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { site, SAME_DAY_LODGEMENT_SURCHARGE } = require('../lib/site.ts')
const { contactSchema, BULK, SAME_DAY_LODGEMENT_SPEED } = require('../lib/validators.ts')
const { multiEstimate, MAX_HOMES } = require('../lib/pricing-estimate.ts')
const { enquirySummaryText } = require('../lib/booking-copy.ts')
const { POST } = require('../app/api/contact/route.ts')

// Five flats in one building, sized from their previous certificates: 38, 62, 38, 55 and 77 m².
const flats = (postcode = 'N1 6PJ') => [
  { dwellingType: 'Flat', areaBand: '55-75', address: 'Flat 2, 1 Test Street', postcode },
  { dwellingType: 'Flat', areaBand: 'up-to-40', address: 'Flat 3, 1 Test Street', postcode },
  { dwellingType: 'Flat', areaBand: '40-55', address: 'Flat 4, 1 Test Street', postcode },
  { dwellingType: 'Flat', areaBand: '75-95', address: 'Flat 5, 1 Test Street', postcode },
]
const sample = {
  name: 'Test Customer', email: 'test@example.invalid', phone: '07000000000', address: 'Flat 1, 1 Test Street', postcode: 'N1 6PJ',
  areaBand: 'up-to-40', dwellingType: 'Flat', services: ['EPC Certificate'], customerType: 'Letting agent / firm',
  speed: 'Standard (72 hours)', consent: true, turnstileToken: 'mock-token', website: '', properties: flats(),
}

test('each home priced as its own booking; same postcode takes the shared-trip rule with the £65 floor', () => {
  const m = multiEstimate(sample)
  assert.equal(m.count, 5)
  assert.equal(m.subtotal, 65 + 85 + 65 + 75 + 95)
  // first home full price, £5 off each after it, never below £65: the two 38 m² flats cannot be discounted
  assert.equal(m.sharedTripSaving, 15)
  assert.equal(m.total, 370)

  // postcodes not given yet: nothing taken, the most it could save shown as "up to"
  const early = multiEstimate({ ...sample, postcode: '', properties: flats('') })
  assert.equal(early.sharedTripSaving, 0)
  assert.equal(early.sharedTripMax, 15)
  assert.equal(early.total, 385)

  // different postcodes are Abdul's call, so nothing is taken across them
  const apart = multiEstimate({ ...sample, properties: flats().map((h, i) => ({ ...h, postcode: `E${i + 1} 1AA` })) })
  assert.equal(apart.sharedTripSaving, 0)

  // two £65 homes at one postcode save nothing
  assert.equal(multiEstimate({ ...sample, properties: [flats()[1]] }).sharedTripSaving, 0)

  // never on a bundle, which already has its saving
  const bundle = multiEstimate({ ...sample, services: ['Both (Bundle)'] })
  assert.equal(bundle.sharedTripSaving, 0)
  assert.equal(bundle.total, 115 + 145 + 115 + 130 + 160)

  // faster options stay full price, per home lodged
  const fast = multiEstimate({ ...sample, speed: SAME_DAY_LODGEMENT_SPEED, improvementPlan: true })
  assert.equal(fast.total, 370 + 5 * (SAME_DAY_LODGEMENT_SURCHARGE + site.addOns.improvementPlan))

  // a home whose size is unknown leaves the total to be confirmed
  const unsure = multiEstimate({ ...sample, properties: [{ ...flats()[0], areaBand: 'unknown' }] })
  assert.equal(unsure.state, 'manual-quote')
  assert.equal(unsure.total, null)

  // one home is exactly the single booking
  const single = multiEstimate({ ...sample, properties: [] })
  assert.equal(single.count, 1)
  assert.equal(single.total, 65)
})

test('schema: every extra home needs a type, size, address and postcode; at most MAX_HOMES; never with a portfolio', () => {
  assert.equal(contactSchema.safeParse(sample).success, true)
  assert.equal(contactSchema.safeParse({ ...sample, properties: undefined }).success, true)

  const missing = contactSchema.safeParse({ ...sample, properties: [{ dwellingType: '', areaBand: '', address: '', postcode: 'nope' }] })
  assert.equal(missing.success, false)
  const paths = missing.error.issues.map(issue => issue.path.join('.'))
  for (const field of ['dwellingType', 'areaBand', 'address', 'postcode']) assert.ok(paths.includes(`properties.0.${field}`), field)
  assert.ok(missing.error.issues.every(issue => /^Property 2: /.test(issue.message)))

  const tooMany = Array.from({ length: MAX_HOMES }, () => flats()[0])
  assert.equal(contactSchema.safeParse({ ...sample, properties: tooMany }).success, false)
  assert.equal(contactSchema.safeParse({ ...sample, properties: tooMany.slice(1) }).success, true)

  assert.equal(contactSchema.safeParse({ ...sample, services: [BULK], propertyCount: '5' }).success, false)
})

test('the fallback summary lists every home', () => {
  const text = enquirySummaryText(sample)
  assert.match(text, /Address: Flat 1, 1 Test Street, N1 6PJ/)
  assert.match(text, /Property 5: Flat, 76–95 m², Flat 5, 1 Test Street, N1 6PJ/)
})

test('a five-flat booking reaches Abdul and the customer with every home and one total', async () => {
  const previous = { fetch: global.fetch, node: process.env.NODE_ENV, turnstile: process.env.TURNSTILE_SECRET_KEY, resend: process.env.RESEND_API_KEY }
  process.env.NODE_ENV = 'production'
  process.env.TURNSTILE_SECRET_KEY = 'test-only-secret'
  process.env.RESEND_API_KEY = 'test-only-key'
  const messages = []
  global.fetch = async (url, options) => {
    if (url.includes('siteverify')) return Response.json({ success: true })
    if (url.includes('api.postcodes.io')) return Response.json({ status: 404 }, { status: 404 })
    if (url.includes('cloudflare-dns.com')) return Response.json({ Status: 0, Answer: [{ type: 15, data: '10 mx.example.com.' }] })
    messages.push(JSON.parse(options.body))
    return Response.json({ id: 'mock-message' })
  }
  try {
    const response = await POST(new Request(site.url + '/api/contact', {
      method: 'POST', headers: { origin: site.url, 'Content-Type': 'application/json' }, body: JSON.stringify(sample),
    }))
    assert.equal(response.status, 200)
    assert.ok(JSON.stringify(sample).length < 10_000)
    const [business, customer] = messages
    assert.equal(business.subject, 'EPC booking: Test Customer — 5 homes (N1 6PJ)')
    assert.equal(customer.subject, 'We’ve received your EPC request — L&D Energy')
    assert.match(business.text, /Homes: 5, listed below/)
    assert.match(business.text, /Property 1: Flat, Up to 40 m²/i)
    assert.match(business.text, /Property 5: Flat, 76–95 m²: £95/)
    assert.match(business.text, /Shared trip, same postcode: -£15/)
    assert.match(business.text, /Guide price shown: £370/)
    assert.match(business.html, /Flat 5, 1 Test Street/)
    assert.match(customer.text, /Property 4: Flat, 41–55 m²/)
    assert.match(customer.text, /Total: £370\./)
    for (const message of messages) assert.doesNotMatch(message.text + message.html, /undefined|NaN|£null/)
  } finally {
    global.fetch = previous.fetch
    process.env.NODE_ENV = previous.node
    process.env.TURNSTILE_SECRET_KEY = previous.turnstile
    process.env.RESEND_API_KEY = previous.resend
  }
})
