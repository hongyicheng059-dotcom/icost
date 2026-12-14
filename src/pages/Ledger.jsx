import React, { useMemo, useRef, useState } from 'react'
import Icon, { CatIcon } from '../icons'
import {
  catOf,
  money,
  monthLabel,
  shiftMonth,
  todayISO,
  useStore,
  weekdayOf,
} from '../store'

function sumOf(list, type) {
  return list.reduce((s, r) => (r.type === type ? s + r.amount : s), 0)
}

export default function Ledger({
  month,
  setMonth,
  onCalendar,
  onEdit,
  onMenu,
  onBooks,
  onSettings,
}) {
  const { records, accounts, activeBook } = useStore()
  const [slide, setSlide] = useState(0)
  const touchX = useRef(null)

  const monthRecords = useMemo(
    () => records.filter((r) => r.date.startsWith(month)),
    [records, month],
  )

  const expense = sumOf(monthRecords, 'expense')
  const income = sumOf(monthRecords, 'income')
  const balance = income - expense

  const groups = useMemo(() => {
    const map = new Map()
    monthRecords.forEach((r) => {
      if (!map.has(r.date)) map.set(r.date, [])
      map.get(r.date).push(r)
    })
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1))
  }, [monthRecords])

  const slides = [
    {
      key: 'expense',
      label: '总支出',
      value: expense,
      tone: 'expense',
      icon: 'arrowUpRight',
      extras: [
        ['总收入', income],
        ['月结余', balance],
      ],
    },
    {
      key: 'income',
      label: '总收入',
      value: income,
      tone: 'income',
      icon: 'arrowDownLeft',
      extras: [
        ['总支出', expense],
        ['月结余', balance],
      ],
    },
    {
      key: 'balance',
      label: '月结余',
      value: balance,
      tone: balance >= 0 ? 'income' : 'expense',
      icon: 'coins',
      extras: [
        ['总收入', income],
        ['总支出', expense],
      ],
    },
  ]
  const current = slides[slide]

  const [y, m] = month.split('-')
  const goMonth = (delta) => setMonth(shiftMonth(month, delta))

  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX
  }
  const onTouchEnd = (e) => {
    if (touchX.current == null) return
    const dx = e.changedTouches[0].clientX - touchX.current
    if (Math.abs(dx) > 45) {
      setSlide((s) =>
        Math.min(2, Math.max(0, s + (dx < 0 ? 1 : -1))),
      )
    }
    touchX.current = null
  }

  const dayTotal = (list, type) =>
    list.reduce((s, r) => (r.type === type ? s + r.amount : s), 0)

  return (
    <div className="screen ledger">
      <header className="topbar">
        <button className="icon-btn" onClick={onBooks} aria-label="切换账本">
          <Icon name="swap" size={19} />
        </button>
        <div className="topbar-right">
          <button className="icon-btn" onClick={onMenu} aria-label="快捷菜单">
            <Icon name="dots" size={18} />
          </button>
          <button
            className="icon-btn avatar-btn"
            onClick={onSettings}
            aria-label="设置"
          >
            <Icon name="user" size={19} />
          </button>
        </div>
      </header>

      <h1 className="book-title">{activeBook?.name || '默认账本'}</h1>

      <div className="month-row">
        <span className="month-title">{monthLabel(month)}</span>
        <button
          className="nav-round"
          onClick={() => goMonth(-1)}
          aria-label="上个月"
        >
          <Icon name="chevronLeft" size={15} />
        </button>
        <button
          className="nav-round"
          onClick={() => goMonth(1)}
          aria-label="下个月"
        >
          <Icon name="chevronRight" size={15} />
        </button>
        <button className="soft-chip ml-auto" onClick={onCalendar}>
          <Icon name="calendar" size={13} />
          收支日历
        </button>
      </div>

      <section
        className="summary"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className={`summary-label ${current.tone}`}>
          <span className="dot-mark">
            <Icon name={current.icon} size={12} strokeWidth={2.2} />
          </span>
          {current.label}
          <Icon name="swap" size={12} className="swap-hint" />
        </div>
        <div className="summary-amount" key={current.key}>
          <span className="cur">¥</span>
          {money(current.value)}
        </div>
        <div className="summary-sub">
          {current.extras.map(([label, value]) => (
            <span key={label}>
              {label}
              <b className={value < 0 ? 'neg' : ''}>¥{money(value)}</b>
            </span>
          ))}
        </div>
        <div className="dots">
          {slides.map((s, i) => (
            <button
              key={s.key}
              className={`dot ${i === slide ? 'on' : ''}`}
              onClick={() => setSlide(i)}
              aria-label={s.label}
            />
          ))}
        </div>
      </section>

      {groups.length === 0 ? (
        <div className="empty">
          <div className="empty-art">
            <Icon name="receipt" size={30} strokeWidth={1.4} />
          </div>
          <p>本月暂无数据</p>
          <span className="empty-hint">点击右下角 + 记下第一笔</span>
        </div>
      ) : (
        <div className="txn-list">
          {groups.map(([date, list]) => {
            const dExpense = dayTotal(list, 'expense')
            const dIncome = dayTotal(list, 'income')
            return (
              <section key={date} className="day-group">
                <div className="day-head">
                  <span>
                    {Number(date.slice(5, 7))}月{Number(date.slice(8, 10))}日
                    <em>{weekdayOf(date)}</em>
                    {date === todayISO() && <i className="today-tag">今天</i>}
                  </span>
                  <span className="day-total">
                    {dExpense > 0 && <b className="expense">支 ¥{money(dExpense)}</b>}
                    {dIncome > 0 && <b className="income">收 ¥{money(dIncome)}</b>}
                  </span>
                </div>
                <div className="rows">
                  {list.map((r) => {
                    if (r.type === 'transfer') {
                      return (
                        <button
                          key={r.id}
                          className="row"
                          onClick={() => onEdit(r)}
                        >
                          <span
                            className="cat-icon"
                            style={{
                              background: 'var(--surface-2)',
                              color: 'var(--ink-2)',
                            }}
                          >
                            <Icon name="swap" size={19} />
                          </span>
                          <span className="row-main">
                            <span className="row-name">
                              转账
                              <em className="row-tag">不计收支</em>
                            </span>
                            <span className="row-sub">
                              {r.note || '账户之间转账'} · {r.time}
                            </span>
                          </span>
                          <span className="row-amt muted">
                            ¥{money(r.amount)}
                          </span>
                        </button>
                      )
                    }
                    const cat = catOf(r.type, r.categoryId)
                    return (
                      <button
                        key={r.id}
                        className="row"
                        onClick={() => onEdit(r)}
                      >
                        <CatIcon cat={cat} size={40} />
                        <span className="row-main">
                          <span className="row-name">
                            {r.note || cat.name}
                          </span>
                          <span className="row-sub">
                            {r.note
                              ? `${cat.name} · ${r.time}`
                              : `${
                                  accounts.find((a) => a.id === r.accountId)
                                    ?.name || cat.name
                                } · ${r.time}`}
                          </span>
                        </span>
                        <span
                          className={`row-amt ${
                            r.type === 'income' ? 'income' : ''
                          }`}
                        >
                          {r.type === 'income' ? '+' : '-'}¥{money(r.amount)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <div className="list-end">
        {groups.length > 0 && `共 ${monthRecords.length} 笔 · 已到底`}
      </div>
    </div>
  )
}
