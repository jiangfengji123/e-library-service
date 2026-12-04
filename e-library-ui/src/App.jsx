import React, { useEffect, useRef, useState } from 'react'
import {
  BookMarked,
  BookOpen,
  BookOpenCheck,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Grid2X2,
  LibraryBig,
  List,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'
import { Catalog, EmptyState, LoanList } from './Catalog'
import BookDialog from './BookDialog'
import { useLibrary } from './useLibrary'
import { formatApiError } from './api'
import { LanguagePicker, useI18n } from './i18n/Language'
import { localizeBook, matchesBook } from './i18n/books'

const users = { fengji: 'FengJi', bob: 'Bob' }
const readerKey = 'folio.reader'
const filters = ['all', 'available', 'borrowed']
const currentPage = () => (window.location.hash === '#/loans' ? 'loans' : 'catalog')

function ReaderPicker({ id, select, busy }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const trigger = useRef(null)
  useEffect(() => {
    if (!open) return
    const closeOutside = (e) => {
      if (!box.current?.contains(e.target)) setOpen(false)
    }
    const key = (e) => {
      if (e.key === 'Escape') {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('keydown', key)
    }
  }, [open])
  return (
    <div
      className="reader-picker"
      ref={box}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <button
        className="reader-trigger"
        disabled={busy}
        ref={trigger}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="reader-choices"
        aria-label={t('shell.switchReader', { reader: users[id] })}
      >
        <span className={'avatar avatar-' + id}>{users[id][0]}</span>
        <span className="reader-label">
          <small>{t('shell.reader')}</small>
          <strong>{users[id]}</strong>
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="reader-menu" id="reader-choices">
          <p>{t('shell.readerMenu')}</p>
          {Object.entries(users).map(([key, name]) => (
            <button
              key={key}
              onClick={() => {
                select(key)
                setOpen(false)
                trigger.current?.focus()
              }}
              aria-pressed={key === id}
            >
              <span className={'avatar avatar-' + key}>{name[0]}</span>
              <strong>{name}</strong>
              {key === id && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function Hero({ isLoans, name, lib }) {
  const { t } = useI18n()
  return (
    <section className="hero" aria-labelledby="page-title">
      <div className="hero-visual" aria-hidden="true" />
      <div className="hero-copy">
        <h1 id="page-title">{t(isLoans ? 'shell.loans' : 'shell.catalogTitle')}</h1>
        <p>{isLoans ? t('shell.loansIntro', { reader: name }) : t('shell.catalogIntro')}</p>
        <div className="hero-stats">
          <span>
            <LibraryBig />
            {t('shell.totalStat', { count: lib.totalBooks ?? '—' })}
          </span>
          <i />
          <span>
            <BookOpenCheck />
            {t('shell.availableStat', { count: lib.availableBooks ?? '—' })}
          </span>
          {isLoans && (
            <>
              <i />
              <span>
                <Bookmark />
                {t('shell.loanStat', {
                  count: lib.totalBooks == null || lib.error ? '—' : lib.loans.length,
                })}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function initialReader() {
  try {
    const saved = sessionStorage.getItem(readerKey) ?? localStorage.getItem(readerKey)
    return saved === 'bob' ? 'bob' : 'fengji'
  } catch {
    return 'fengji'
  }
}

function returnNotice(loan, currentLoans) {
  const id = loan.id
  if (!currentLoans) return { key: 'notice.returnUnverified', id }
  const active = currentLoans.find((item) => item.bookId === loan.bookId)
  if (!active) return { key: 'notice.returned', id }
  if (active.id === id) return { key: 'notice.returnListed', id }
  return { key: 'notice.returnReplaced', id, activeId: active.id }
}

function formatNotice(notice, locale, t) {
  if (!notice) return ''
  return t(notice.key, {
    reader: users[notice.userId],
    title: localizeBook(notice.book, locale).title,
    id: notice.id,
    activeId: notice.activeId,
    detail: notice.error ? formatApiError(notice.error, t) : '',
  })
}

export default function App() {
  const { locale, t } = useI18n()
  const [page, setPage] = useState(currentPage)
  const [user, setUser] = useState(initialReader)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [layout, setLayout] = useState('grid')
  const [selectedBook, setSelectedBook] = useState(null)
  const bookId = selectedBook?.id
  const [notice, setNotice] = useState(null)
  const isLoans = page === 'loans'
  const lib = useLibrary(user, isLoans ? 'all' : filter, page)
  useEffect(() => {
    try {
      sessionStorage.setItem(readerKey, user)
      if (localStorage.getItem(readerKey)?.toLowerCase() === 'alice') {
        localStorage.setItem(readerKey, 'fengji')
      }
    } catch {
      /* The selected reader also lives in this tab's React state. */
    }
  }, [user])

  useEffect(() => {
    const sync = () => {
      setPage(currentPage())
      setSelectedBook(null)
      setQuery('')
      setNotice(null)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    if (!notice || bookId != null) return
    const timer = setTimeout(() => setNotice(null), notice.error ? 10000 : 4800)
    return () => clearTimeout(timer)
  }, [notice, bookId])

  function changeUser(next) {
    setNotice(null)
    setSelectedBook(null)
    setUser(next)
    try {
      localStorage.setItem(readerKey, next)
    } catch {
      /* Storage is optional. */
    }
  }
  function openBook(id, trigger) {
    setSelectedBook({ id, opener: trigger })
    setNotice(null)
  }
  async function changeLoan(book, loan) {
    setNotice(null)
    const context = { book, userId: user }
    try {
      if (loan) {
        const currentLoans = await lib.giveBack(loan.id)
        setNotice({ ...context, ...returnNotice(loan, currentLoans) })
      } else {
        await lib.borrow(book.id)
        setNotice({ ...context, key: 'notice.borrowed' })
      }
      return true
    } catch (error) {
      const uncertain = error.status === 0 || error.status >= 500
      const key = loan
        ? uncertain
          ? 'notice.returnUncertain'
          : 'notice.returnFailed'
        : uncertain
          ? 'notice.borrowUncertain'
          : 'notice.borrowFailed'
      setNotice({ ...context, key, error })
      return false
    }
  }
  const borrow = (book) => changeLoan(book)
  const giveBack = (loan, book) => changeLoan(book, loan)
  const searchText = query.trim()
  const filteredBooks = lib.books.filter((book) => matchesBook(book, searchText))
  const booksById = new Map(lib.books.map((book) => [book.id, book]))
  const filteredLoans = lib.loans.filter((loan) =>
    matchesBook(booksById.get(loan.bookId) ?? { title: loan.bookTitle, author: '' }, searchText),
  )
  const noticeText = formatNotice(notice, locale, t)
  const visibleCount = isLoans ? filteredLoans.length : filteredBooks.length

  return (
    <>
      <a
        className="skip-link"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content').focus()
        }}
      >
        {t('shell.skip')}
      </a>
      <header className="topbar">
        <div className="bar-inner">
          <a href="#/catalog" className="brand" aria-label={t('shell.brandLink')}>
            <span className="brand-mark">
              <BookOpen size={23} strokeWidth={1.65} />
            </span>
            <span className="wordmark">{t('shell.title')}</span>
          </a>
          <nav className="main-nav" aria-label={t('shell.nav')}>
            <a
              href="#/catalog"
              className={!isLoans ? 'active' : ''}
              aria-current={!isLoans ? 'page' : undefined}
            >
              <LibraryBig />
              {t('shell.catalog')}
            </a>
            <a
              href="#/loans"
              className={isLoans ? 'active' : ''}
              aria-current={isLoans ? 'page' : undefined}
            >
              <Bookmark />
              {t('shell.loans')}
              {lib.totalBooks != null && <span className="nav-count">{lib.loans.length}</span>}
            </a>
          </nav>
          <div className="header-actions">
            <LanguagePicker />
            <ReaderPicker id={user} select={changeUser} busy={lib.busy} />
          </div>
        </div>
      </header>
      <main className="shell">
        <Hero isLoans={isLoans} name={users[user]} lib={lib} />
        <section
          className="collection"
          id="content"
          tabIndex="-1"
          aria-labelledby="collection-title"
        >
          <div className="section-heading">
            <div className="section-title">
              <span className="heading-icon">{isLoans ? <BookMarked /> : <LibraryBig />}</span>
              <h2 id="collection-title">
                {t(isLoans ? 'shell.loansSection' : 'shell.catalogSection')}
              </h2>
            </div>
            <label className="search-field">
              <Search size={17} aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('shell.search')}
                aria-label={t('shell.search')}
              />
            </label>
          </div>
          <div className="toolbar">
            {isLoans ? (
              <span className="loan-filter">
                <Bookmark size={15} />
                {t('shell.currentLoans')}
              </span>
            ) : (
              <div className="filters" role="group" aria-label={t('shell.filterGroup')}>
                {filters.map((val) => (
                  <button
                    key={val}
                    className={filter === val ? 'selected' : ''}
                    aria-pressed={filter === val}
                    onClick={() => setFilter(val)}
                  >
                    {t('shell.' + val)}
                  </button>
                ))}
              </div>
            )}
            <div className="toolbar-end">
              {!lib.error && (
                <span className="result-count" aria-live="polite">
                  {lib.loading && !visibleCount
                    ? t('shell.reading')
                    : t('shell.resultCount', { count: visibleCount })}
                </span>
              )}
              {!isLoans && (
                <div className="views" role="group" aria-label={t('shell.layout')}>
                  <button
                    aria-label={t('shell.grid')}
                    title={t('shell.grid')}
                    aria-pressed={layout === 'grid'}
                    onClick={() => setLayout('grid')}
                  >
                    <Grid2X2 size={15} />
                  </button>
                  <button
                    aria-label={t('shell.list')}
                    title={t('shell.list')}
                    aria-pressed={layout === 'list'}
                    onClick={() => setLayout('list')}
                  >
                    <List size={16} />
                  </button>
                </div>
              )}
              <button
                className="refresh"
                aria-label={t('shell.refresh')}
                title={t('shell.refresh')}
                onClick={lib.reload}
                disabled={lib.busy || lib.loading}
              >
                <RefreshCw size={15} />
              </button>
            </div>
          </div>
          {lib.error ? (
            <div className="error-panel" role="alert">
              <CircleAlert size={22} />
              <p>{formatApiError(lib.error, t)}</p>
              <button className="button" onClick={lib.reload}>
                {t('shell.reload')}
              </button>
            </div>
          ) : lib.loading && !visibleCount ? (
            <div className="loading-state" role="status">
              {t('shell.loading')}
            </div>
          ) : !visibleCount ? (
            <EmptyState
              isLoans={isLoans}
              searching={!!searchText}
              filtered={!isLoans && filter !== 'all'}
              goCatalog={() => {
                setFilter('all')
                location.hash = '/catalog'
              }}
              reset={() => {
                setQuery('')
                if (!isLoans) setFilter('all')
              }}
            />
          ) : isLoans ? (
            <LoanList
              loans={filteredLoans}
              books={lib.books}
              openBook={openBook}
              giveBack={giveBack}
              busy={lib.busy}
            />
          ) : (
            <Catalog
              books={filteredBooks}
              loans={lib.loans}
              layout={layout}
              openBook={openBook}
              borrow={borrow}
              giveBack={giveBack}
              busy={lib.busy}
            />
          )}
        </section>
      </main>
      {bookId != null && (
        <BookDialog
          key={user + '-' + bookId}
          id={bookId}
          userId={user}
          userName={users[user]}
          opener={selectedBook.opener}
          onClose={() => setSelectedBook(null)}
          busy={lib.busy}
          borrow={borrow}
          giveBack={giveBack}
          actionError={
            notice?.error && notice.book.id === bookId && notice.userId === user ? noticeText : ''
          }
        />
      )}
      {notice?.userId === user && bookId == null && (
        <div
          className={'toast ' + (notice.error ? 'toast-error' : '')}
          role={notice.error ? 'alert' : 'status'}
        >
          {notice.error ? <CircleAlert size={19} /> : <CheckCircle2 size={19} />}
          <span>{noticeText}</span>
          <button
            className="icon-button"
            aria-label={t('shell.dismiss')}
            onClick={() => setNotice(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}
    </>
  )
}
