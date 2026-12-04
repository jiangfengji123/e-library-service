const demoEditions = [
  {
    id: 1,
    title: '초수명시대의 평생소득 만들기',
    author: '정나라',
    tone: 'moss',
    en: {
      title: 'Planning Lifetime Income in an Age of Longevity',
      description: 'How to plan a lifetime income using pensions, insurance and investments in an age of longer lives.',
    },
    'zh-CN': {
      title: '长寿时代的终身收入规划',
      description: '结合养老金、保险和投资，为更长的人生规划终身收入。',
    },
    'zh-TW': {
      title: '長壽時代的終身收入規劃',
      description: '結合退休金、保險與投資，為更長的人生規劃終身收入。',
    },
  },
  {
    id: 2,
    title: '세금을 알아야 연금이 보인다',
    author: '김동엽, 이동근',
    tone: 'clay',
    en: {
      title: 'Understanding Taxes on Korean Pensions',
      description: 'A guide to Korean taxes on pension contributions, investment earnings, withdrawals and inheritance.',
    },
    'zh-CN': {
      title: '读懂税收，弄懂养老金',
      description: '介绍韩国养老金在缴费、投资收益、领取和继承环节的税务规定。',
    },
    'zh-TW': {
      title: '讀懂稅收，弄懂退休金',
      description: '介紹韓國退休金在提繳、投資收益、提領及繼承各階段的稅務規定。',
    },
  },
  {
    id: 3,
    title: '내 퇴직연금의 기본값을 정하다: 퇴직연금 디폴트옵션',
    author: '김동엽, 오은미',
    tone: 'olive',
    en: {
      title: 'Choosing Default Investments for Retirement Pensions',
      description: 'An introduction to default investment options in Korean retirement pension plans.',
    },
    'zh-CN': {
      title: '为退休养老金选择默认投资方案',
      description: '介绍韩国退休养老金计划中的默认投资方案。',
    },
    'zh-TW': {
      title: '為退休金選擇預設投資方案',
      description: '介紹韓國退休金計畫中的預設投資方案。',
    },
  },
]

function findEdition(book) {
  return demoEditions.find(
    (entry) =>
      (book.id == null || entry.id === book.id) &&
      entry.title === book.title &&
      entry.author === book.author,
  )
}

export function bookTone(book) {
  return findEdition(book)?.tone ?? 'slate'
}

export function bookDescriptionLanguage(book, locale) {
  const edition = findEdition(book)
  if (edition && book.description === edition.en.description) return locale
  return book.language ?? ''
}

export function localizeBook(book, locale) {
  const edition = findEdition(book)
  const translation = edition?.[locale]
  if (!translation) return book
  return {
    ...book,
    title: translation.title,
    ...(book.description === edition.en.description ? { description: translation.description } : {}),
  }
}

export function matchesBook(book, query) {
  const needle = query.trim().normalize().toLowerCase()
  if (!needle) return true
  const includes = (text) => text?.normalize().toLowerCase().includes(needle)
  if (includes(book.title) || includes(book.author)) return true
  const edition = findEdition(book)
  return !!edition && ['en', 'zh-CN', 'zh-TW'].some((locale) => includes(edition[locale].title))
}
