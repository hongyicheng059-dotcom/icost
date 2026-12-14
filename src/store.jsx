import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

/* ---------------- 分类与账户类型 ---------------- */

export const EXPENSE_CATS = [
  { id: 'food', name: '餐饮', icon: 'utensils', color: '#F0A23C' },
  { id: 'traffic', name: '交通', icon: 'bus', color: '#5B8DEF' },
  { id: 'shopping', name: '购物', icon: 'bag', color: '#E8779B' },
  { id: 'fun', name: '娱乐', icon: 'music', color: '#8B7CF6' },
  { id: 'home', name: '居住', icon: 'home', color: '#3FBFA8' },
  { id: 'medical', name: '医疗', icon: 'pill', color: '#E5534B' },
  { id: 'study', name: '教育', icon: 'book', color: '#5C7CFA' },
  { id: 'phone', name: '通讯', icon: 'phone', color: '#35B6D8' },
  { id: 'social', name: '人情', icon: 'gift', color: '#F0854B' },
  { id: 'other', name: '其他', icon: 'dots', color: '#9AA0A6' },
]

export const INCOME_CATS = [
  { id: 'salary', name: '工资', icon: 'wallet', color: '#2AA06A' },
  { id: 'bonus', name: '奖金', icon: 'award', color: '#3FBFA8' },
  { id: 'parttime', name: '兼职', icon: 'briefcase', color: '#5B8DEF' },
  { id: 'invest', name: '投资', icon: 'trending', color: '#F0B23A' },
  { id: 'redpack', name: '红包', icon: 'envelope', color: '#E8779B' },
  { id: 'refund', name: '退款', icon: 'refund', color: '#8B7CF6' },
  { id: 'other', name: '其他', icon: 'dots', color: '#9AA0A6' },
]

export const ACCOUNT_TYPES = [
  { id: 'cash', name: '现金', char: '现', color: '#2AA06A', group: 'cash' },
  { id: 'bank', name: '储蓄卡', char: '卡', color: '#3C78F0', group: 'cash' },
  { id: 'alipay', name: '支付宝', char: '支', color: '#1677FF', group: 'cash' },
  { id: 'wechat', name: '微信钱包', char: '微', color: '#07C160', group: 'cash' },
  { id: 'credit', name: '信用卡', char: '信', color: '#7C5CFF', group: 'credit' },
  { id: 'invest', name: '投资账户', char: '投', color: '#F0B23A', group: 'invest' },
]

export const GROUP_LABEL = {
  cash: '资金账户',
  credit: '信用账户',
  invest: '投资账户',
}

export function typeOf(id) {
  return ACCOUNT_TYPES.find((t) => t.id === id) || ACCOUNT_TYPES[0]
}

export function catsOf(type) {
  return type === 'income' ? INCOME_CATS : EXPENSE_CATS
}

export function catOf(type, id) {
  const list = catsOf(type)
  return list.find((c) => c.id === id) || list[list.length - 1]
}

/* ---------------- 小工具 ---------------- */

export const uid = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)

export const pad = (n) => String(n).padStart(2, '0')

export const round2 = (n) => Math.round((Number(n) || 0) * 100) / 100

export const money = (n) =>
  (Number(n) || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

export const dateISO = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

export const todayISO = () => dateISO(new Date())

export const monthOf = (iso) => (iso || '').slice(0, 7)

export const shiftMonth = (month, delta) => {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

export const monthLabel = (month) => {
  const [y, m] = month.split('-')
  return `${y}年${Number(m)}月`
}

const WD = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export const weekdayOf = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return WD[new Date(y, m - 1, d).getDay()]
}

/* ---------------- 示例数据 ---------------- */

function daysAgoISO(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return dateISO(d)
}

function monthsAgoISO(m, day) {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() - m, day)
  return dateISO(d)
}

function thisMonthDay(day) {
  const now = new Date()
  const maxDay = now.getDate()
  return dateISO(
    new Date(now.getFullYear(), now.getMonth(), Math.min(day, maxDay)),
  )
}

function seed() {
  const bookId = 'default'
  const accounts = [
    { id: 'a-cash', bookId, name: '现金', type: 'cash', initial: 500 },
    { id: 'a-alipay', bookId, name: '支付宝', type: 'alipay', initial: 12800 },
    { id: 'a-wechat', bookId, name: '微信钱包', type: 'wechat', initial: 2600 },
    {
      id: 'a-bank',
      bookId,
      name: '招商银行储蓄卡',
      type: 'bank',
      initial: 28600,
    },
    { id: 'a-credit', bookId, name: '信用卡', type: 'credit', initial: -1240 },
  ]

  const records = []
  let t = Date.now()
  const add = (r) => {
    records.push({
      id: uid(),
      bookId,
      type: 'expense',
      note: '',
      createdAt: (t -= 60 * 1000),
      ...r,
    })
  }

  // 本月
  add({ type: 'expense', amount: 24, categoryId: 'food', accountId: 'a-alipay', date: thisMonthDay(5), time: '08:42', note: '燕麦拿铁' })
  add({ type: 'income', amount: 12000, categoryId: 'salary', accountId: 'a-bank', date: thisMonthDay(5), time: '10:00', note: '12月工资' })
  add({ type: 'expense', amount: 6, categoryId: 'traffic', accountId: 'a-alipay', date: daysAgoISO(0), time: '09:12', note: '地铁通勤' })
  add({ type: 'expense', amount: 38.5, categoryId: 'food', accountId: 'a-wechat', date: daysAgoISO(1), time: '12:31', note: '午饭外卖' })
  add({ type: 'expense', amount: 129, categoryId: 'shopping', accountId: 'a-alipay', date: daysAgoISO(1), time: '19:05', note: '日用品补货' })
  add({ type: 'expense', amount: 26, categoryId: 'food', accountId: 'a-alipay', date: daysAgoISO(2), time: '12:20', note: '公司楼下快餐' })
  add({ type: 'expense', amount: 76, categoryId: 'fun', accountId: 'a-wechat', date: daysAgoISO(2), time: '20:40', note: '电影票' })
  add({ type: 'expense', amount: 34, categoryId: 'traffic', accountId: 'a-alipay', date: daysAgoISO(3), time: '22:15', note: '打车回家' })
  add({ type: 'expense', amount: 12, categoryId: 'food', accountId: 'a-cash', date: daysAgoISO(3), time: '08:05', note: '早餐' })
  add({ type: 'expense', amount: 299, categoryId: 'shopping', accountId: 'a-credit', date: daysAgoISO(5), time: '16:22', note: '优衣库' })
  add({ type: 'expense', amount: 2800, categoryId: 'home', accountId: 'a-bank', date: daysAgoISO(6), time: '09:30', note: '12月房租' })
  add({ type: 'expense', amount: 156, categoryId: 'home', accountId: 'a-alipay', date: daysAgoISO(6), time: '10:02', note: '水电燃气' })
  add({ type: 'expense', amount: 100, categoryId: 'phone', accountId: 'a-alipay', date: daysAgoISO(8), time: '11:40', note: '话费充值' })
  add({ type: 'expense', amount: 45, categoryId: 'medical', accountId: 'a-wechat', date: daysAgoISO(10), time: '18:26', note: '感冒药' })
  add({ type: 'expense', amount: 59, categoryId: 'study', accountId: 'a-alipay', date: daysAgoISO(12), time: '21:08', note: '电子书' })
  add({ type: 'income', amount: 1500, categoryId: 'parttime', accountId: 'a-alipay', date: daysAgoISO(13), time: '15:00', note: '周末兼职' })
  add({ type: 'expense', amount: 168, categoryId: 'food', accountId: 'a-wechat', date: daysAgoISO(16), time: '17:33', note: '超市采购' })
  add({ type: 'expense', amount: 200, categoryId: 'social', accountId: 'a-wechat', date: daysAgoISO(20), time: '12:00', note: '朋友生日红包' })
  add({ type: 'expense', amount: 320, categoryId: 'traffic', accountId: 'a-alipay', date: daysAgoISO(24), time: '09:20', note: '高铁票' })
  add({ type: 'expense', amount: 88, categoryId: 'fun', accountId: 'a-credit', date: daysAgoISO(27), time: '14:10', note: '展览门票' })

  // 历史月份（用于趋势图）
  const history = [
    [1, 1180, 320, 2760, 240],
    [2, 1460, 260, 2760, 380],
    [3, 980, 410, 2760, 190],
    [4, 1320, 380, 2760, 520],
    [5, 1620, 290, 2760, 300],
  ]
  history.forEach(([m, food, shop, rent, fun], i) => {
    add({ type: 'expense', amount: food, categoryId: 'food', accountId: 'a-alipay', date: monthsAgoISO(m, 8), time: '12:00' })
    add({ type: 'expense', amount: shop, categoryId: 'shopping', accountId: 'a-credit', date: monthsAgoISO(m, 12), time: '16:00' })
    add({ type: 'expense', amount: rent, categoryId: 'home', accountId: 'a-bank', date: monthsAgoISO(m, 6), time: '09:00' })
    add({ type: 'expense', amount: fun, categoryId: 'fun', accountId: 'a-wechat', date: monthsAgoISO(m, 20), time: '20:00' })
    add({ type: 'income', amount: 12000, categoryId: 'salary', accountId: 'a-bank', date: monthsAgoISO(m, 10), time: '10:00' })
  })

  return {
    version: 1,
    theme: 'light',
    books: [{ id: 'default', name: '默认账本' }],
    activeBookId: 'default',
    accounts,
    records,
  }
}

/* ---------------- 数据仓库 ---------------- */

const KEY = 'icost:data:v1'

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return seed()
    const data = JSON.parse(raw)
    if (!data.books || !data.records || !data.accounts) return seed()
    return data
  } catch (e) {
    return seed()
  }
}

const StoreCtx = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
    } catch (e) {}
  }, [state])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme || 'light'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', state.theme === 'dark' ? '#111113' : '#F2F2F4')
  }, [state.theme])

  const activeBooks = state.books
  const activeBookId = state.activeBookId

  const records = useMemo(
    () =>
      state.records
        .filter((r) => r.bookId === activeBookId)
        .sort(
          (a, b) =>
            (a.date < b.date ? 1 : a.date > b.date ? -1 : 0) ||
            (a.time < b.time ? 1 : a.time > b.time ? -1 : 0) ||
            b.createdAt - a.createdAt,
        ),
    [state.records, activeBookId],
  )

  const accounts = useMemo(
    () => state.accounts.filter((a) => a.bookId === activeBookId),
    [state.accounts, activeBookId],
  )

  const accountBalance = (id) => {
    const acc = state.accounts.find((a) => a.id === id)
    if (!acc) return 0
    let sum = acc.initial || 0
    for (const r of state.records) {
      if (r.bookId !== acc.bookId) continue
      if (r.type === 'expense' && r.accountId === id) sum -= r.amount
      else if (r.type === 'income' && r.accountId === id) sum += r.amount
      else if (r.type === 'transfer') {
        if (r.accountId === id) sum -= r.amount
        if (r.toAccountId === id) sum += r.amount
      }
    }
    return round2(sum)
  }

  const actions = {
    addRecord(rec) {
      const record = {
        id: uid(),
        bookId: activeBookId,
        note: '',
        createdAt: Date.now(),
        ...rec,
      }
      setState((s) => ({ ...s, records: [...s.records, record] }))
      return record
    },
    updateRecord(id, patch) {
      setState((s) => ({
        ...s,
        records: s.records.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }))
    },
    deleteRecord(id) {
      setState((s) => ({
        ...s,
        records: s.records.filter((r) => r.id !== id),
      }))
    },
    addAccount(acc) {
      const account = {
        id: uid(),
        bookId: activeBookId,
        initial: 0,
        ...acc,
      }
      setState((s) => ({ ...s, accounts: [...s.accounts, account] }))
      return account
    },
    updateAccount(id, patch) {
      setState((s) => ({
        ...s,
        accounts: s.accounts.map((a) => (a.id === id ? { ...a, ...patch } : a)),
      }))
    },
    setAccountBalance(id, balance) {
      const current = accountBalance(id)
      setState((s) => ({
        ...s,
        accounts: s.accounts.map((a) =>
          a.id === id
            ? { ...a, initial: round2((a.initial || 0) + (balance - current)) }
            : a,
        ),
      }))
    },
    deleteAccount(id) {
      const used = state.records.some(
        (r) => r.accountId === id || r.toAccountId === id,
      )
      if (used) return false
      setState((s) => ({
        ...s,
        accounts: s.accounts.filter((a) => a.id !== id),
      }))
      return true
    },
    addBook(name) {
      const book = { id: uid(), name }
      setState((s) => ({
        ...s,
        books: [...s.books, book],
        activeBookId: book.id,
      }))
      return book
    },
    setActiveBook(id) {
      setState((s) => ({ ...s, activeBookId: id }))
    },
    toggleTheme() {
      setState((s) => ({
        ...s,
        theme: s.theme === 'dark' ? 'light' : 'dark',
      }))
    },
    restoreDemo() {
      setState((s) => ({ ...seed(), theme: s.theme }))
    },
    clearAll() {
      setState((s) => ({
        ...s,
        records: [],
        accounts: [],
      }))
    },
  }

  const value = {
    state,
    records,
    accounts,
    books: activeBooks,
    activeBookId,
    activeBook:
      activeBooks.find((b) => b.id === activeBookId) || activeBooks[0],
    accountBalance,
    ...actions,
  }

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
