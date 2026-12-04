import assert from 'node:assert/strict'
import test from 'node:test'
import { getBookForReader, getLibraryView, getLoans, listBooks } from '../src/api.js'

const book = (id, available) => ({
  id,
  title: `Book ${id}`,
  author: 'Author',
  description: 'Description',
  available,
})

const loan = (id) => ({
  id,
  bookId: 1,
  bookTitle: 'Book 1',
  userId: 'fengji',
  borrowedAt: '2026-12-01T08:00:00Z',
  returnedAt: null,
})

function mockReads(t, handler) {
  t.mock.method(globalThis, 'fetch', async (path, options) => {
    assert.equal(options.method, 'GET')
    return Response.json(handler(new URL(path, 'http://mock.test'), options))
  })
}

test('rechecks a conflicting server filter and derives rows and counts from one catalog', async (t) => {
  let catalogReads = 0
  let filteredReads = 0
  mockReads(t, (url) => {
    if (url.pathname === '/api/me/loans') return []
    if (!url.searchParams.has('available')) return [book(1, ++catalogReads > 1)]
    assert.equal(url.searchParams.get('available'), 'true')
    filteredReads++
    return [book(1, true)]
  })

  const view = await getLibraryView('fengji', true)
  assert.deepEqual(view, { books: [book(1, true)], loans: [], totalBooks: 1, availableBooks: 1 })
  assert.equal(catalogReads, 2)
  assert.equal(filteredReads, 2)
})

test('retries when a return and reborrow replace one active loan with another', async (t) => {
  const ids = [6, 7, 7, 7]
  mockReads(t, (url) => url.pathname === '/api/me/loans' ? [loan(ids.shift())] : [book(1, false)])

  const view = await getLibraryView('fengji', undefined)
  assert.deepEqual(view.loans, [loan(7)])
  assert.equal(view.availableBooks, 0)
  assert.equal(ids.length, 0)
})

test('never presents an available book with an active personal loan', async (t) => {
  let catalogReads = 0
  mockReads(t, (url) => {
    if (url.pathname === '/api/me/loans') return [loan(1)]
    catalogReads++
    return [book(1, true)]
  })

  await assert.rejects(getLibraryView('fengji', undefined), /重新加载/)
  assert.equal(catalogReads, 2)
})

test('recovers a continuously available title skipped by shifting filtered offsets', async (t) => {
  let attempt = 0
  const ids = Array.from({ length: 102 }, (_, i) => i + 1)
  mockReads(t, (url) => {
    const page = Number(url.searchParams.get('page'))
    const filtered = url.searchParams.has('available')
    if (!filtered && page === 0) attempt++
    const afterBorrow = attempt > 1 || (filtered && page > 0)
    let rows = ids.map((id) => book(id, !afterBorrow || id !== 1))
    if (filtered) rows = rows.filter((item) => item.available)
    return rows.slice(page * 100, (page + 1) * 100)
  })

  const books = await listBooks({ available: true })
  assert.deepEqual(books.map((item) => item.id), ids.slice(1))
  assert.equal(attempt, 2)
})

test('stops a server that repeats a full page instead of advancing its offset', async (t) => {
  const repeated = Array.from({ length: 100 }, (_, i) => book(i + 1, true))
  let reads = 0
  mockReads(t, () => {
    assert.ok(++reads <= 4)
    return repeated
  })

  await assert.rejects(listBooks(), /重新加载/)
  assert.equal(reads, 4)
})

test('reports malformed loan data before rendering another identity, duplicate or invalid date', async (t) => {
  let body
  mockReads(t, () => body)
  for (body of [
    {},
    [null],
    [{ ...loan(1), bookId: null }],
    [{ ...loan(1), borrowedAt: 'unknown' }],
    [{ ...loan(1), returnedAt: '2026-12-02T08:00:00Z' }],
    [{ ...loan(1), userId: 'bob' }],
    [loan(1), loan(2)],
  ]) {
    await assert.rejects(getLoans('fengji'), (error) => error.status === 502)
  }
})

test('rechecks detail when the book is returned between the book and ownership reads', async (t) => {
  const availability = [false, true, true, true]
  mockReads(t, (url) => url.pathname === '/api/me/loans' ? [] : book(1, availability.shift()))

  assert.deepEqual(await getBookForReader(1, 'fengji'), { book: book(1, true), loan: undefined })
  assert.equal(availability.length, 0)
})

test('shows a retryable error when detail remains inconsistent', async (t) => {
  let bookReads = 0
  mockReads(t, (url) => {
    if (url.pathname === '/api/me/loans') return [loan(1)]
    bookReads++
    return book(1, true)
  })

  await assert.rejects(getBookForReader(1, 'fengji'), /重新加载/)
  assert.equal(bookReads, 2)
})

test('detail uses the new loan ID after a return and reborrow keep availability false', async (t) => {
  const ids = [6, 7, 7, 7]
  mockReads(t, (url) => url.pathname === '/api/me/loans' ? [loan(ids.shift())] : book(1, false))
  assert.deepEqual(await getBookForReader(1, 'fengji'), { book: book(1, false), loan: loan(7) })
  assert.equal(ids.length, 0)
})
