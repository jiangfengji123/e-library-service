import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, borrowBook, getLibraryView, returnLoan } from './api.js'
import { subscribeToResume } from './subscribeToResume.js'

const initialView = {
  books: [],
  loans: [],
  totalBooks: null,
  availableBooks: null,
  loading: true,
  error: null,
}

function matchesContext(view, userId, filter, page) {
  return view.userId === userId && view.filter === filter && view.page === page
}

export function useLibrary(userId, filter, page) {
  const [view, setView] = useState(initialView)
  const [busy, setBusy] = useState(false)
  const refreshCurrent = useRef(null)
  const mutationPending = useRef(false)

  useEffect(() => {
    let controller

    async function refresh(expectedUserId = userId) {
      if (expectedUserId !== userId) return
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      setView((previous) => ({
        ...(matchesContext(previous, userId, filter, page) ? previous : initialView),
        userId,
        filter,
        page,
        loading: true,
        error: null,
      }))

      try {
        const available = filter === 'all' ? undefined : filter === 'available'
        const snapshot = await getLibraryView(userId, available, signal)
        if (signal.aborted) return

        setView({
          userId,
          filter,
          page,
          ...snapshot,
          loading: false,
          error: null,
        })
        return snapshot.loans
      } catch (error) {
        if (!signal.aborted) setView((previous) => ({ ...previous, loading: false, error }))
      }
    }

    refreshCurrent.current = refresh
    refresh()
    const unsubscribe = subscribeToResume(() => {
      if (!mutationPending.current) refresh()
    })
    return () => {
      unsubscribe()
      controller?.abort()
      refreshCurrent.current = null
    }
  }, [userId, filter, page])

  const reload = useCallback(() => refreshCurrent.current?.(), [])

  async function mutate(action) {
    if (mutationPending.current) throw new ApiError(undefined, 'error.actionPending')
    mutationPending.current = true
    setBusy(true)
    try {
      const result = await action()
      const loans = await refreshCurrent.current?.(userId)
      return { result, loans }
    } catch (error) {
      if (error.status === 409 || error.status === 0 || error.status >= 500) await reload()
      throw error
    } finally {
      mutationPending.current = false
      setBusy(false)
    }
  }

  const current = matchesContext(view, userId, filter, page) ? view : initialView
  return {
    books: current.books,
    loans: current.loans,
    totalBooks: current.totalBooks,
    availableBooks: current.availableBooks,
    loading: current.loading,
    error: current.error,
    reload,
    busy,
    borrow: async (bookId) => (await mutate(() => borrowBook(userId, bookId))).result,
    giveBack: async (loanId) => (await mutate(() => returnLoan(userId, loanId))).loans,
  }
}
