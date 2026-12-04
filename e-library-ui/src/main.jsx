import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/dm-serif-text/latin-400.css'
import App from './App'
import { LanguageProvider } from './i18n/Language'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
)
