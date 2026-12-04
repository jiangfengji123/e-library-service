export const errorMessages = {
  en: {
    'error.badRequest': 'Check the request details and try again.',
    'error.unauthorized': 'Select a valid demo reader and try again.',
    'error.apiNotFound': 'The library API could not be found. Check the /api proxy configuration.',
    'error.loanNotFound': 'This loan could not be found for the current reader.',
    'error.bookNotFound': 'This book could not be found.',
    'error.bookOnLoan':
      'Borrowing conflict (409). This book is on loan. Try again after it is returned.',
    'error.server': 'The library service could not process the request. Please try again later.',
    'error.proxy':
      'The proxy could not complete the request. Check its connection to the library service.',
    'error.unavailable':
      'The library service is unavailable. Make sure the backend is running and try again.',
    'error.httpStatus': ({ status }) =>
      `The library request failed (HTTP ${status}). Please try again later.`,
    'error.invalidJson':
      'The library service returned invalid data. Check the /api proxy configuration.',
    'error.network':
      'Could not reach the library service. Check your network and local server, then try again.',
    'error.snapshotChanged': 'Loan status changed while loading. Please reload.',
    'error.invalidCatalog': 'The library service returned an invalid catalog.',
    'error.invalidFilter': 'Availability must be true or false.',
    'error.invalidBook': 'The library service returned invalid book details.',
    'error.invalidLoans': 'The library service returned invalid loan records. Please reload.',
    'error.invalidBorrow':
      'The borrowing response was invalid. Refresh My Loans to check whether the book was borrowed.',
    'error.actionPending': 'Wait for the current loan action to finish.',
    'error.unknown': 'Something went wrong. Please try again.',
  },
  'zh-CN': {
    'error.badRequest': '请求参数有误，请检查后重试。',
    'error.unauthorized': '请选择有效的演示读者后重试。',
    'error.apiNotFound': '找不到图书接口，请检查 /api 代理配置。',
    'error.loanNotFound': '当前读者名下没有这笔借阅记录。',
    'error.bookNotFound': '未找到这本图书。',
    'error.bookOnLoan': '借阅冲突（409）。这本书已被借出，请在归还后再试。',
    'error.server': '图书服务处理请求时出错，请稍后重试。',
    'error.proxy': '代理未能完成请求，请检查它与图书服务的连接。',
    'error.unavailable': '暂时无法连接图书服务，请确认后端已启动后重试。',
    'error.httpStatus': ({ status }) => `图书服务请求失败（HTTP ${status}），请稍后重试。`,
    'error.invalidJson': '图书服务返回了无效的数据，请检查 /api 代理配置。',
    'error.network': '无法连接图书服务，请检查网络和本地服务后重试。',
    'error.snapshotChanged': '读取期间借阅状态发生了变化，请重新加载。',
    'error.invalidCatalog': '图书服务返回的目录格式有误。',
    'error.invalidFilter': '可借状态必须为 true 或 false。',
    'error.invalidBook': '图书服务返回的详情格式有误。',
    'error.invalidLoans': '图书服务返回的个人借阅记录有误，请重新加载。',
    'error.invalidBorrow': '借阅响应有误，请刷新“我的借阅”确认结果。',
    'error.actionPending': '请等待当前借还操作完成。',
    'error.unknown': '操作遇到问题，请重试。',
  },
  'zh-TW': {
    'error.badRequest': '請檢查請求參數後再試一次。',
    'error.unauthorized': '請選擇有效的示範讀者後再試一次。',
    'error.apiNotFound': '找不到圖書館 API，請檢查 /api 的代理設定。',
    'error.loanNotFound': '這位讀者沒有這筆借閱紀錄。',
    'error.bookNotFound': '找不到這本書。',
    'error.bookOnLoan': '借閱衝突（409）。這本書已借出，請等歸還後再試。',
    'error.server': '圖書館服務處理請求時發生錯誤，請稍後再試。',
    'error.proxy': '代理伺服器無法完成請求，請檢查它與圖書館服務的連線。',
    'error.unavailable': '暫時無法連線至圖書館服務，請確認後端已啟動後再試一次。',
    'error.httpStatus': ({ status }) => `圖書館服務請求失敗（HTTP ${status}），請稍後再試。`,
    'error.invalidJson': '圖書館服務傳回的資料格式有誤，請檢查 /api 的代理設定。',
    'error.network': '無法連線至圖書館服務，請檢查網路和本機服務後再試一次。',
    'error.snapshotChanged': '載入期間借閱狀態已變更，請重新載入。',
    'error.invalidCatalog': '圖書館服務傳回的館藏目錄格式有誤。',
    'error.invalidFilter': '可借閱狀態必須為 true 或 false。',
    'error.invalidBook': '圖書館服務傳回的書籍詳細資料格式有誤。',
    'error.invalidLoans': '圖書館服務傳回的個人借閱紀錄有誤，請重新載入。',
    'error.invalidBorrow': '借閱回應有誤，請重新整理「我的借閱」以確認結果。',
    'error.actionPending': '請等目前的借還操作完成。',
    'error.unknown': '操作時發生問題，請再試一次。',
  },
}

export function formatApiError(error, t) {
  if (typeof error?.code === 'string' && Object.hasOwn(errorMessages.en, error.code)) {
    return t(error.code, error.params)
  }
  return t('error.unknown')
}
