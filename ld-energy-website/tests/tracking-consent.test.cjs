const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { trackingConsent, setTrackingConsent, trackingConsentKey, cleanUrl, contactMethod, withoutUnknownQuery, maskReplayAttribute, shouldRemind } = require('../lib/tracking-consent.ts')

let values, loadType
beforeEach(() => {
  values = new Map()
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { doNotTrack: null } })
  globalThis.localStorage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
  const session = new Map()
  globalThis.sessionStorage = { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, v), clear: () => session.clear() }
  loadType = 'navigate'
  Object.defineProperty(globalThis, 'performance', { configurable: true, value: { getEntriesByType: () => [{ type: loadType }] } })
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

test('a banner rejection is reminded after a refresh or on a later visit, and stays off', () => {
  assert.equal(shouldRemind(), false)
  setTrackingConsent('denied')
  assert.equal(shouldRemind(), false) // the next page of the same visit
  loadType = 'reload'
  assert.equal(shouldRemind(), true)
  loadType = 'navigate'
  sessionStorage.clear()
  assert.equal(shouldRemind(), true)
  assert.equal(trackingConsent(), 'denied')
  navigator.globalPrivacyControl = true
  assert.equal(shouldRemind(), false)
})

test('rejecting on the privacy page, or accepting, ends the reminders', () => {
  loadType = 'reload'
  assert.equal(setTrackingConsent('never'), 'denied')
  assert.equal(shouldRemind(), false)
  setTrackingConsent('granted')
  assert.equal(shouldRemind(), false)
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

test('a campaign tag that holds a contact detail is dropped', () => {
  assert.equal(cleanUrl('https://epc.example/?utm_source=a%40b.c&utm_term=07700%20900123&utm_campaign=spring-sale'), 'https://epc.example/?utm_campaign=spring-sale')
  assert.equal(withoutUnknownQuery('https://epc.example/?utm_content=%2B447700900123&utm_medium=email'), 'https://epc.example/?utm_medium=email')
})

test('a recording keeps no message written into a contact link', () => {
  assert.equal(maskReplayAttribute('href', 'https://wa.me/447000000000?text=Name%3A%20Zebedee'), 'https://wa.me/447000000000')
  assert.equal(maskReplayAttribute('href', 'mailto:a@b.c?subject=x&body=Zebedee'), 'mailto:a@b.c')
  assert.equal(maskReplayAttribute('aria-label', 'Remove Zebedee', true), '')
  assert.equal(maskReplayAttribute('class', 'bf__go', true), 'bf__go')
  assert.equal(maskReplayAttribute('href', '/quote?service=epc'), '/quote?service=epc')
})

test('contact links report the method only', () => {
  assert.equal(contactMethod('tel:+447000000000'), 'call')
  assert.equal(contactMethod('https://wa.me/447000000000?text=hi'), 'whatsapp')
  assert.equal(contactMethod('mailto:a@b.c'), 'email')
  assert.equal(contactMethod('https://example.com/wa.me/'), null)
})
