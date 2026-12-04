import { errorMessages } from './i18n/errorMessages.js'

export { formatApiError } from './i18n/errorMessages.js'

const PAGE_SIZE = 100

export class ApiError extends Error {
  constructor(status, code, params = {}) {
    const message = errorMessages['zh-CN'][code]
    super(typeof message === 'function' ? message(params) : message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.params = params
  }
}

function responseError(response, path) {
  const status = response.status
  switch (status) {
    case 400:
      return new ApiError(status, 'error.badRequest')
    case 401:
      return new ApiError(status, 'error.unauthorized')
    case 404:
      if (!response.headers.get('Content-Type')?.includes('json')) {
        return new ApiError(status, 'error.apiNotFound')
      }
      return new ApiError(
        status,
        path.endsWith('/return') ? 'error.loanNotFound' : 'error.bookNotFound',
      )
    case 409:
      return new ApiError(status, 'error.bookOnLoan')
    case 500:
      if (response.headers.get('Content-Type')?.includes('json')) {
        return new ApiError(status, 'error.server')
      }
      return new ApiError(status, 'error.proxy')
    case 502:
    case 503:
    case 504:
      return new ApiError(status, 'error.unavailable')
    default:
      return new ApiError(status, 'error.httpStatus', { status })
  }
}

async function request(path, { method = 'GET', userId, body, signal } = {}) {
  const headers = { Accept: 'application/json, application/problem+json' }
  if (userId != null) {
    headers['X-User-Id'] = userId
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  try {
    const response = await fetch(`/api${path}`, {
      method,
      headers,
      cache: 'no-store',
      signal,
      body: JSON.stringify(body),
    })
    if (!response.ok) {
      throw responseError(response, path)
    }
    if (response.status === 204) {
      return null
    }
    return await response.json()
  } catch (error) {
    if (error instanceof ApiError || error?.name === 'AbortError' || signal?.aborted) {
      throw error
    }
    if (error instanceof SyntaxError) {
      throw new ApiError(502, 'error.invalidJson')
    }
    throw new ApiError(0, 'error.network')
  }
}

class SnapshotChanged extends ApiError {
  constructor() {
    super(409, 'error.snapshotChanged')
  }
}

// The API exposes separate reads. Retry a conflicting snapshot once before asking the reader to retry.
async function readConsistently(read, signal) {
  try {
    return await read()
  } catch (error) {
    if (!(error instanceof SnapshotChanged)) throw error
    signal?.throwIfAborted()
    return read()
  }
}

function validId(value) {
  return Number.isSafeInteger(value) && value > 0
}

function validBook(book) {
  return (
    validId(book?.id) &&
    typeof book.title === 'string' &&
    typeof book.author === 'string' &&
    typeof book.description === 'string' &&
    typeof book.available === 'boolean'
  )
}

function validLoan(loan, userId) {
  return (
    validId(loan?.id) &&
    validId(loan.bookId) &&
    loan.userId === userId &&
    typeof loan.bookTitle === 'string' &&
    loan.returnedAt === null &&
    typeof loan.borrowedAt === 'string' &&
    Number.isFinite(Date.parse(loan.borrowedAt))
  )
}

async function readBookPage(page, available, signal) {
  const query = new URLSearchParams({ page: String(page), size: String(PAGE_SIZE) })
  if (available !== undefined) query.set('available', String(available))
  const items = await request(`/books?${query}`, { signal })
  if (!Array.isArray(items) || items.length > PAGE_SIZE || !items.every(validBook)) {
    throw new ApiError(502, 'error.invalidCatalog')
  }
  return items
}

async function readCatalog(available, signal) {
  if (available !== undefined && typeof available !== 'boolean') {
    throw new ApiError(400, 'error.invalidFilter')
  }

  // Borrowing changes availability but never a title's position in the unfiltered ID order.
  const allBooks = []
  for (let page = 0; ; page += 1) {
    const items = await readBookPage(page, undefined, signal)
    for (const item of items) {
      if (allBooks.length && item.id <= allBooks.at(-1).id) throw new SnapshotChanged()
      allBooks.push(item)
    }
    if (items.length < PAGE_SIZE) break
  }
  if (available === undefined) return { allBooks, books: allBooks }

  const books = allBooks.filter((book) => book.available === available)
  // A change ahead of an offset may repeat or skip a title. Check each server page
  // against the same catalog used by the counters, including an empty terminal page.
  for (let offset = 0; offset <= books.length; offset += PAGE_SIZE) {
    const items = await readBookPage(offset / PAGE_SIZE, available, signal)
    const expectedLength = Math.min(PAGE_SIZE, books.length - offset)
    if (
      items.length !== expectedLength ||
      items.some((book, i) => book.id !== books[offset + i].id || book.available !== available)
    ) {
      throw new SnapshotChanged()
    }
  }
  return { allBooks, books }
}

export async function listBooks({ available, signal } = {}) {
  const { books } = await readConsistently(() => readCatalog(available, signal), signal)
  return books
}

export async function getBook(id, signal) {
  const book = await request(`/books/${encodeURIComponent(id)}`, { signal })
  if (!validBook(book) || book.id !== Number(id)) {
    throw new ApiError(502, 'error.invalidBook')
  }
  return book
}

export async function getLoans(userId, signal) {
  const loans = await request('/me/loans', { userId, signal })
  if (
    !Array.isArray(loans) ||
    !loans.every((loan) => validLoan(loan, userId)) ||
    new Set(loans.map((loan) => loan.id)).size !== loans.length ||
    new Set(loans.map((loan) => loan.bookId)).size !== loans.length
  ) {
    throw new ApiError(502, 'error.invalidLoans')
  }
  return loans
}

export function getLibraryView(userId, available, signal) {
  return readConsistently(async () => {
    const before = await getLoans(userId, signal)
    const { allBooks, books } = await readCatalog(available, signal)
    const loans = await getLoans(userId, signal)
    const byId = new Map(allBooks.map((book) => [book.id, book]))
    if (loans.length !== before.length) throw new SnapshotChanged()
    const hasConflict = loans.some((loan, i) => {
      const book = byId.get(loan.bookId)
      return loan.id !== before[i].id || !book || book.available || book.title !== loan.bookTitle
    })
    if (hasConflict) throw new SnapshotChanged()

    return {
      books,
      loans,
      totalBooks: allBooks.length,
      availableBooks: allBooks.filter((book) => book.available).length,
    }
  }, signal)
}

export function getBookForReader(bookId, userId, signal) {
  async function readDetail() {
    const [book, loans] = await Promise.all([getBook(bookId, signal), getLoans(userId, signal)])
    const loan = loans.find((item) => item.bookId === book.id)
    if (loan && (book.available || book.title !== loan.bookTitle)) {
      throw new SnapshotChanged()
    }
    return { book, loan }
  }

  return readConsistently(async () => {
    const before = await readDetail()
    const after = await readDetail()
    if (before.book.available !== after.book.available || before.loan?.id !== after.loan?.id) {
      throw new SnapshotChanged()
    }
    return after
  }, signal)
}

export async function borrowBook(userId, bookId) {
  const loan = await request('/loans', { method: 'POST', userId, body: { bookId } })
  if (!validLoan(loan, userId) || loan.bookId !== bookId) {
    throw new ApiError(502, 'error.invalidBorrow')
  }
  return loan
}

export function returnLoan(userId, loanId) {
  return request(`/loans/${encodeURIComponent(loanId)}/return`, { method: 'POST', userId })
}
