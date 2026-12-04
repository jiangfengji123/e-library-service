import React, { createContext, useContext, useEffect, useState } from 'react'
import { ChevronDown, Globe2 } from 'lucide-react'
import { defaultLocale, languages, translate } from './messages'

const LanguageContext = createContext(null)
const languageKey = 'folio.language'

function supported(value) {
  return Object.hasOwn(languages, value)
}

function savedLocale() {
  try {
    const saved = localStorage.getItem(languageKey)
    if (supported(saved)) return saved
  } catch {
    // Language switching still works when browser storage is unavailable.
  }
  return defaultLocale
}

export function LanguageProvider({ children }) {
  const [locale, setLocale] = useState(savedLocale)
  const t = (key, params) => translate(locale, key, params)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = translate(locale, 'shell.title')
  }, [locale])

  useEffect(() => {
    function syncPreference(event) {
      if (event.key === languageKey || event.key === null) setLocale(savedLocale())
    }
    window.addEventListener('storage', syncPreference)
    return () => window.removeEventListener('storage', syncPreference)
  }, [])

  function selectLocale(next) {
    if (!supported(next)) return
    setLocale(next)
    try {
      localStorage.setItem(languageKey, next)
    } catch {
      // The current page keeps the selected language in memory.
    }
  }

  return (
    <LanguageContext.Provider value={{ locale, t, selectLocale }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useI18n() {
  return useContext(LanguageContext)
}

export function LanguagePicker() {
  const { locale, selectLocale, t } = useI18n()
  return (
    <label className="language-picker">
      <Globe2 size={16} aria-hidden="true" />
      <select
        aria-label={t('shell.language')}
        value={locale}
        onChange={(event) => selectLocale(event.target.value)}
      >
        {Object.entries(languages).map(([value, label]) => (
          <option key={value} value={value} lang={value}>
            {label}
          </option>
        ))}
      </select>
      <ChevronDown size={13} aria-hidden="true" />
    </label>
  )
}
