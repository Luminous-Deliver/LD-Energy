const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { trackingConsent, setTrackingConsent, trackingConsentKey, cleanUrl, contactMethod, withoutUnknownQuery } = require('../lib/tracking-consent.ts')

let values
beforeEach(() => {
  values = new Map()
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { doNotTrack: null } })
  globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
  globalThis.window = new EventTarget()
})

test('no choice is not consent', () => assert.equal(trackingConsent(), 'unset'))

test('a choice is kept, and junk is not consent', () => {
  assert.equal(setTrackingConsent('granted'), 'granted')
  assert.equal(setTrackingConsent('denied'), 'denied')
  values.set(trackingConsentKey, 'on')
  assert.equal(trackingConsent(), 'unset')
})

test('an earlier analytics rejection counts until the visitor opts in', () => {
  values.set('ld-energy-analytics', 'off')
  assert.equal(trackingConsent(), 'denied')
  assert.equal(setTrackingConsent('granted'), 'granted')
  values.clear()
  values.set('cookie-consent', 'declined')
  assert.equal(trackingConsent(), 'denied')
})

test('browser privacy signals beat a stored yes', () => {
  values.set(trackingConsentKey, 'granted')
  navigator.doNotTrack = '1'
  assert.equal(trackingConsent(), 'denied')
  navigator.doNotTrack = null
  navigator.globalPrivacyControl = true
  assert.equal(trackingConsent(), 'denied')
})

test('no storage means off', () => {
  globalThis.localStorage = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
  assert.equal(trackingConsent(), 'denied')
  assert.equal(setTrackingConsent('granted'), 'denied')
})

test('addresses lose everything but campaign tags', () => {
  assert.equal(cleanUrl('https://epc.example/quote?area=70&email=a%40b.c&utm_source=google#x'), 'https://epc.example/quote?utm_source=google')
  assert.equal(cleanUrl(''), '')
})

test('the address keeps our own choices and campaign tags, and nothing else', () => {
  assert.equal(withoutUnknownQuery('https://epc.example/quote?service=bulk&cta=inline&email=a%40b.c&gclid=1&utm_source=x#book'), 'https://epc.example/quote?service=bulk&cta=inline&utm_source=x#book')
  assert.equal(withoutUnknownQuery('https://epc.example/quote?service=a%40b.c'), 'https://epc.example/quote')
})

test('contact links report the method only', () => {
  assert.equal(contactMethod('tel:+447000000000'), 'call')
  assert.equal(contactMethod('https://wa.me/447000000000?text=hi'), 'whatsapp')
  assert.equal(contactMethod('mailto:a@b.c'), 'email')
  assert.equal(contactMethod('https://example.com/wa.me/'), null)
})
