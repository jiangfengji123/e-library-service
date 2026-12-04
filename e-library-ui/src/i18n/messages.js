import { bookMessages } from './bookMessages.js'
import { errorMessages } from './errorMessages.js'
import { shellMessages } from './shellMessages.js'

export const languages = {
  en: 'English',
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
}
export const defaultLocale = 'zh-CN'
export const messages = Object.fromEntries(
  Object.keys(languages).map((locale) => [
    locale,
    { ...shellMessages[locale], ...bookMessages[locale], ...errorMessages[locale] },
  ]),
)

export function translate(locale, key, params = {}) {
  const value = messages[locale]?.[key] ?? messages[defaultLocale][key]
  return typeof value === 'function' ? value(params) : (value ?? key)
}
