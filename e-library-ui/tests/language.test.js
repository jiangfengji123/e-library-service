import assert from 'node:assert/strict'
import test from 'node:test'
import { bookDescriptionLanguage, localizeBook, matchesBook } from '../src/i18n/books.js'
import { languages, messages, translate } from '../src/i18n/messages.js'

test('every locale supplies every message, including dynamic loan and error text', () => {
  const keys = Object.keys(messages.en).sort()
  const params = {
    reader: 'FengJi',
    title: 'Test',
    count: 1,
    id: 7,
    activeId: 9,
    status: 418,
    detail: 'detail',
  }
  for (const locale of Object.keys(languages)) {
    assert.deepEqual(Object.keys(messages[locale]).sort(), keys)
    for (const key of keys) {
      const text = translate(locale, key, params)
      assert.ok(text && text !== key && !text.includes('undefined'), `${locale} ${key}`)
    }
    const renewal = translate(locale, 'notice.returnReplaced', params)
    for (const value of ['FengJi', 'Test', '#7', '#9']) assert.ok(renewal.includes(value))
  }
  assert.equal(translate('en', 'shell.resultCount', { count: 1 }), '1 book')
  assert.equal(translate('en', 'shell.resultCount', { count: 2 }), '2 books')
})

const books = [
  {
    id: 1, title: '초수명시대의 평생소득 만들기', author: '정나라',
    description: 'How to plan a lifetime income using pensions, insurance and investments in an age of longer lives.',
  },
  {
    id: 2, title: '세금을 알아야 연금이 보인다', author: '김동엽, 이동근',
    description: 'A guide to Korean taxes on pension contributions, investment earnings, withdrawals and inheritance.',
  },
  {
    id: 3, title: '내 퇴직연금의 기본값을 정하다: 퇴직연금 디폴트옵션', author: '김동엽, 오은미',
    description: 'An introduction to default investment options in Korean retirement pension plans.',
  },
]

test('catalog titles are searchable in Korean and all display languages without changing API data', () => {
  for (const fixture of books) {
    const book = Object.freeze({ ...fixture, available: false })
    assert.ok(matchesBook(book, book.title))
    assert.ok(matchesBook(book, book.author))
    const titles = new Set([book.title])
    for (const locale of Object.keys(languages)) {
      const displayed = localizeBook(book, locale)
      titles.add(displayed.title)
      assert.ok(matchesBook(book, displayed.title.toUpperCase()))
      assert.equal(displayed.author, book.author)
      assert.equal(displayed.id, book.id)
      assert.equal(displayed.available, false)
      assert.equal(bookDescriptionLanguage(book, locale), locale)
      assert.equal(displayed.description === book.description, locale === 'en')
    }
    assert.equal(titles.size, 4)
    assert.equal(matchesBook(book, 'unrelated title'), false)
  }
})

test('edited descriptions and unrecognized editions keep the metadata returned by the API', () => {
  const book = books[0]
  const edited = { ...book, description: 'Updated catalog note' }
  assert.equal(localizeBook(edited, 'zh-TW').description, edited.description)
  assert.equal(bookDescriptionLanguage(edited, 'zh-CN'), '')
  const other = { ...book, author: 'Another author' }
  assert.deepEqual(localizeBook(other, 'zh-CN'), other)
})
