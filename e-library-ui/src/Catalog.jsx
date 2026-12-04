import React from 'react'
import { Book, BookOpen, BookOpenCheck, Check, RotateCcw, SearchX, UserRound } from 'lucide-react'
import { useI18n } from './i18n/Language'
import { bookTone, localizeBook } from './i18n/books'

export function Cover({ book }) {
  const { locale } = useI18n()
  const tone = bookTone(book)
  const text = localizeBook(book, locale)
  return (
    <span className={'book-cover cover-' + tone} aria-hidden="true">
      <span className="cover-lettering">
        <BookOpen aria-hidden="true" />
        <b>{text.title}</b>
        <small>{text.author}</small>
      </span>
    </span>
  )
}

export function Availability({ available }) {
  const { t } = useI18n()
  return (
    <span className={'availability ' + (available ? 'available' : 'on-loan')}>
      <i aria-hidden="true" />
      {t(available ? 'book.available' : 'book.onLoan')}
    </span>
  )
}

export function EmptyState({ isLoans, searching, filtered, goCatalog, reset }) {
  const { t } = useI18n()
  const Icon = searching ? SearchX : isLoans ? BookOpenCheck : BookOpen
  const heading = searching
    ? 'book.noMatches'
    : isLoans
      ? 'book.noLoans'
      : filtered
        ? 'book.noFilteredBooks'
        : 'book.emptyCatalog'
  return (
    <div className="empty-state">
      <Icon size={32} strokeWidth={1.35} />
      <h3>{t(heading)}</h3>
      {searching || filtered ? (
        <button className="text-button" onClick={reset}>
          {t(isLoans ? 'book.clearSearch' : 'book.clearFilters')}
        </button>
      ) : (
        isLoans && (
          <button className="button primary" onClick={goCatalog}>
            {t('book.browse')}
          </button>
        )
      )}
    </div>
  )
}

export function Catalog({ books, loans, layout, openBook, busy, borrow, giveBack }) {
  const { locale, t } = useI18n()
  const byBook = new Map(loans.map((loan) => [loan.bookId, loan]))
  return (
    <div className={'catalog catalog-' + layout}>
      {books.map((book) => {
        const loan = byBook.get(book.id)
        const tone = bookTone(book)
        const text = localizeBook(book, locale)
        return (
          <article className="book-card" key={book.id}>
            <button
              type="button"
              className={'cover-stage stage-' + tone}
              onClick={(event) => openBook(book.id, event.currentTarget)}
              aria-label={t('book.viewDetailsFor', { title: text.title })}
            >
              <span className="stage-oval" aria-hidden="true" />
              <Cover book={book} />
            </button>
            <div className="card-info">
              <div className="card-status">
                <Availability available={book.available} />
                {loan && (
                  <span className="own-loan">
                    <Check size={12} />
                    {t('book.ownLoan')}
                  </span>
                )}
              </div>
              <h3>
                <button onClick={(event) => openBook(book.id, event.currentTarget)}>
                  {text.title}
                </button>
              </h3>
              <div className="author">
                <UserRound size={14} aria-hidden="true" />
                {text.author}
              </div>
              <div className="card-actions">
                <button
                  className="button details-button"
                  onClick={(event) => openBook(book.id, event.currentTarget)}
                >
                  <BookOpen size={15} />
                  {t('book.viewDetails')}
                </button>
                {loan ? (
                  <button
                    className="button action-button"
                    disabled={busy}
                    onClick={() => giveBack(loan, book)}
                  >
                    <RotateCcw size={14} />
                    {t('book.return')}
                  </button>
                ) : (
                  book.available && (
                    <button className="button primary" disabled={busy} onClick={() => borrow(book)}>
                      <Book size={14} />
                      {t('book.borrow')}
                    </button>
                  )
                )}
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export function LoanList({ loans, books, openBook, giveBack, busy }) {
  const { locale, t } = useI18n()
  const dateFormat = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const catalog = new Map(books.map((book) => [book.id, book]))
  return (
    <div className="loan-list">
      {loans.map((loan) => {
        const book = catalog.get(loan.bookId) ?? {
          id: loan.bookId,
          title: loan.bookTitle,
          author: '',
        }
        const text = localizeBook(book, locale)
        return (
          <article className="loan-row" key={loan.id}>
            <button
              className={'loan-cover stage-' + bookTone(book)}
              onClick={(event) => openBook(book.id, event.currentTarget)}
              aria-label={t('book.viewDetailsFor', { title: text.title })}
            >
              <Cover book={book} />
            </button>
            <div className="loan-info">
              <h3>
                <button onClick={(event) => openBook(book.id, event.currentTarget)}>
                  {text.title}
                </button>
              </h3>
              <div className="author">{text.author}</div>
              <p>
                {t('book.borrowedOn')}{' '}
                <time dateTime={loan.borrowedAt}>
                  {dateFormat.format(new Date(loan.borrowedAt))}
                </time>
              </p>
            </div>
            <button
              className="button action-button"
              disabled={busy}
              onClick={() => giveBack(loan, book)}
            >
              <RotateCcw size={15} />
              {t('book.returnBook')}
            </button>
          </article>
        )
      })}
    </div>
  )
}
