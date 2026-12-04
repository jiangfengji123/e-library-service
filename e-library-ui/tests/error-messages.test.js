import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ApiError,
  borrowBook,
  formatApiError,
  getBook,
  getBookForReader,
  getLoans,
  listBooks,
  returnLoan,
} from '../src/api.js'
import { errorMessages } from '../src/i18n/errorMessages.js'

const locales = ['en', 'zh-CN', 'zh-TW']

function translator(locale) {
  return (key, params = {}) => {
    const message = errorMessages[locale][key]
    return typeof message === 'function' ? message(params) : message
  }
}

test('every API error has English, simplified Chinese and traditional Chinese text', () => {
  const keys = Object.keys(errorMessages.en).sort()
  for (const locale of locales) {
    assert.deepEqual(Object.keys(errorMessages[locale]).sort(), keys)
    for (const key of keys) {
      const message = translator(locale)(key, { status: 418 })
      assert.ok(typeof message === 'string' && message.trim().length > 0)
      if (key === 'error.httpStatus') assert.match(message, /418/)
      if (key === 'error.bookOnLoan') assert.match(message, /409/)
    }
  }
})

test('one HTTP error can be rendered in all three languages without any extra request', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 409 }))
  await assert.rejects(getBook(1), (error) => {
    assert.equal(error.status, 409)
    assert.equal(error.code, 'error.bookOnLoan')
    assert.match(formatApiError(error, translator('en')), /on loan/)
    assert.match(formatApiError(error, translator('zh-CN')), /借阅冲突/)
    assert.match(formatApiError(error, translator('zh-TW')), /借閱衝突/)
    assert.equal(error.message, formatApiError(error, translator('zh-CN')))
    return true
  })
  assert.equal(fetch.mock.callCount(), 1)
})

test('HTTP and proxy responses keep their status and distinct translation keys', async (t) => {
  let response
  t.mock.method(globalThis, 'fetch', async () => response)
  for (const [status, json, read, expectedCode] of [
    [400, true, () => getBook(1), 'error.badRequest'],
    [401, true, () => getBook(1), 'error.unauthorized'],
    [404, true, () => getBook(1), 'error.bookNotFound'],
    [404, true, () => returnLoan('fengji', 8), 'error.loanNotFound'],
    [404, false, () => getBook(1), 'error.apiNotFound'],
    [500, true, () => getBook(1), 'error.server'],
    [500, false, () => getBook(1), 'error.proxy'],
    [502, false, () => getBook(1), 'error.unavailable'],
    [503, true, () => getBook(1), 'error.unavailable'],
    [504, false, () => getBook(1), 'error.unavailable'],
    [418, true, () => getBook(1), 'error.httpStatus'],
  ]) {
    response = json ? Response.json({}, { status }) : new Response('', { status })
    await assert.rejects(read(), (error) => {
      assert.equal(error.code, expectedCode)
      assert.equal(error.status, status)
      assert.deepEqual(error.params, expectedCode === 'error.httpStatus' ? { status } : {})
      return true
    })
  }
})

test('network failure, unreadable JSON, invalid filter and changing snapshot have separate codes', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('offline')
  })
  await assert.rejects(getBook(1), { code: 'error.network', status: 0 })
  fetch.mock.mockImplementation(async () => new Response('<html>'))
  await assert.rejects(getBook(1), { code: 'error.invalidJson', status: 502 })
  await assert.rejects(listBooks({ available: 'true' }), { code: 'error.invalidFilter' })

  const book = { id: 1, title: 'Title', author: 'Author', description: '', available: true }
  const loan = {
    id: 8,
    bookId: 1,
    bookTitle: 'Title',
    userId: 'fengji',
    borrowedAt: '2026-12-01T00:00:00Z',
    returnedAt: null,
  }
  fetch.mock.mockImplementation(async (url) => Response.json(url.includes('/me/loans') ? [loan] : book))
  await assert.rejects(getBookForReader(1, 'fengji'), { code: 'error.snapshotChanged' })
})

test('malformed payloads identify the affected operation', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}))
  for (const [invoke, code] of [
    [() => listBooks(), 'error.invalidCatalog'],
    [() => getBook(1), 'error.invalidBook'],
    [() => getLoans('fengji'), 'error.invalidLoans'],
    [() => borrowBook('fengji', 1), 'error.invalidBorrow'],
  ]) {
    await assert.rejects(invoke(), { status: 502, code })
  }
})

test('local errors can change language, and unfamiliar errors use the localized fallback', () => {
  const busy = new ApiError(undefined, 'error.actionPending')
  for (const locale of locales) {
    const t = translator(locale)
    assert.equal(formatApiError(busy, t), t('error.actionPending'))
    for (const unexpected of [new Error('internal diagnostic'), { code: 'unknown.key' }, null]) {
      assert.equal(formatApiError(unexpected, t), t('error.unknown'))
    }
  }
})
