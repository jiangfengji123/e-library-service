import React, { useEffect, useRef, useState } from 'react'
import { Book, RefreshCw, RotateCcw, X } from 'lucide-react'
import { formatApiError, getBookForReader } from './api'
import { Availability, Cover } from './Catalog'
import { useI18n } from './i18n/Language'
import { bookTone, bookDescriptionLanguage, localizeBook } from './i18n/books'
import { subscribeToResume } from './subscribeToResume'

export default function BookDialog({
  id,
  userId,
  userName,
  opener,
  onClose,
  busy,
  borrow,
  giveBack,
  actionError,
}) {
  const { locale, t } = useI18n()
  const dialog = useRef(null)
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0)
  const { book, loan } = detail ?? {}
  const text = book && localizeBook(book, locale)

  useEffect(() => {
    const el = dialog.current
    const trigger = opener ?? document.activeElement
    el.showModal()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
      el.close()
      if (trigger?.isConnected && trigger !== document.body && !trigger.matches(':disabled')) {
        trigger.focus({ preventScroll: true })
        if (document.activeElement === trigger) return
      }
      document.getElementById('content')?.focus()
    }
  }, [opener])
  useEffect(() => subscribeToResume(() => setVersion((v) => v + 1)), [])
  useEffect(() => {
    const controller = new AbortController()
    setDetail(null)
    setError(null)
    getBookForReader(id, userId, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDetail(result)
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e)
      })
    return () => controller.abort()
  }, [id, userId, version])

  async function act() {
    const succeeded = loan ? await giveBack(loan, book) : await borrow(book)
    if (succeeded) onClose()
    else setVersion((v) => v + 1)
  }

  return (
    <dialog
      ref={dialog}
      className="book-dialog"
      aria-labelledby="detail-title"
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <section className="dialog-inner">
        <button
          className="icon-button dialog-close"
          aria-label={t('book.closeDetails')}
          onClick={onClose}
          disabled={busy}
        >
          <X size={20} />
        </button>
        {book && (
          <div className={'dialog-art stage-' + bookTone(book)}>
            <Cover book={book} />
          </div>
        )}
        <div className="dialog-info">
          <div className="dialog-kicker">
            <Book size={14} />
            {t('book.details')}
          </div>
          <h2 id="detail-title">{text?.title ?? t('book.details')}</h2>
          {book && (
            <>
              <p className="author">{text.author}</p>
              <Availability available={book.available} />
              <div className="borrower">
                <span>{t('book.borrower')}</span>
                <strong>
                  {book.available ? t('book.noBorrower') : loan ? userName : t('book.otherReader')}
                </strong>
              </div>
              {text.title !== book.title && (
                <p className="original-title">
                  {t('book.originalTitle')} · <span lang="ko">{book.title}</span>
                </p>
              )}
              <div className="description">
                <h3>{t('book.synopsis')}</h3>
                <p lang={bookDescriptionLanguage(book, locale)}>{text.description}</p>
              </div>
              <div className="reader-note">
                {t('book.actingAs')} <strong>{userName}</strong>
              </div>
            </>
          )}
          {error && (
            <div role="alert" className="dialog-error">
              {formatApiError(error, t)}{' '}
              <button className="text-button" onClick={() => setVersion((v) => v + 1)}>
                {t('book.retry')}
              </button>
            </div>
          )}
          {actionError && (
            <p className="dialog-error" role="alert">
              {typeof actionError === 'string' ? actionError : formatApiError(actionError, t)}
            </p>
          )}
          {!book && !error && <p role="status">{t('book.loading')}</p>}
          {book && (
            <button
              className="button primary detail-action"
              disabled={busy || !!error}
              onClick={act}
            >
              {loan ? (
                <RotateCcw size={16} />
              ) : book.available ? (
                <Book size={16} />
              ) : (
                <RefreshCw size={16} />
              )}
              {t(
                busy
                  ? 'book.working'
                  : loan
                    ? 'book.returnBook'
                    : book.available
                      ? 'book.borrowBook'
                      : 'book.tryBorrow',
              )}
            </button>
          )}
        </div>
      </section>
    </dialog>
  )
}
