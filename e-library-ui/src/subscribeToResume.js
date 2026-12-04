export function subscribeToResume(callback) {
  let timer

  function schedule() {
    clearTimeout(timer)
    // Returning to a tab can fire both visibilitychange and focus.
    if (document.visibilityState === 'visible') {
      timer = setTimeout(() => {
        if (document.visibilityState === 'visible') callback()
      }, 75)
    }
  }

  window.addEventListener('focus', schedule)
  document.addEventListener('visibilitychange', schedule)
  return () => {
    clearTimeout(timer)
    window.removeEventListener('focus', schedule)
    document.removeEventListener('visibilitychange', schedule)
  }
}
