import React, { useMemo, useState } from 'react'
import Icon, { CatIcon } from '../icons'
import {
  catOf,
  money,
  monthLabel,
  shiftMonth,
  todayISO,
  useStore,
} from '../store'

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

function isoOf(y, m, d) {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function short(n) {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(Math.round(n))
}

export default function CalendarPage({ onClose, onEdit }) {
  const { records } = useStore()
  const now = new Date()
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  )
  const [selected, setSelected] = useState(todayISO())

  const [y, m] = month.split('-').map(Number)
  const firstWeekday = new Date(y, m - 1, 1).getDay()
  const daysInMonth = new Date(y, m, 0).getDate()

  const dayMap = useMemo(() => {
    const map = new Map()
    records.forEach((r) => {
      if (!r.date.startsWith(month)) return
      if (r.type === 'transfer') return
      const cur = map.get(r.date) || { expense: 0, income: 0 }
      cur[r.type] += r.amount
      map.set(r.date, cur)
    })
    return map
  }, [records, month])

  const monthRecords = useMemo(
    () => records.filter((r) => r.date.startsWith(month)),
    [records, month],
  )
  const mExpense = monthRecords.reduce(
    (s, r) => (r.type === 'expense' ? s + r.amount : s),
    0,
  )
  const mIncome = monthRecords.reduce(
    (s, r) => (r.type === 'income' ? s + r.amount : s),
    0,
  )

  const dayRecords = useMemo(
    () => records.filter((r) => r.date === selected),
    [records, selected],
  )

  const changeMonth = (delta) => {
    const next = shiftMonth(month, delta)
    setMonth(next)
    setSelected(`${next}-01`)
  }

  const cells = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d)

  return (
    <div className="page-overlay calendar-page">
      <header className="page-head overlay-head">
        <button className="icon-btn" onClick={onClose} aria-label="返回">
          <Icon name="chevronLeft" size={19} />
        </button>
        <h1>收支日历</h1>
        <button
          className="soft-chip"
          onClick={() => {
            const t = todayISO()
            setMonth(t.slice(0, 7))
            setSelected(t)
          }}
        >
          今天
        </button>
      </header>

      <div className="month-row cal-month">
        <span className="month-title">{monthLabel(month)}</span>
        <button className="nav-round" onClick={() => changeMonth(-1)} aria-label="上个月">
          <Icon name="chevronLeft" size={15} />
        </button>
        <button className="nav-round" onClick={() => changeMonth(1)} aria-label="下个月">
          <Icon name="chevronRight" size={15} />
        </button>
        <span className="cal-totals ml-auto">
          支 <b className="expense">¥{money(mExpense)}</b> 收{' '}
          <b className="income">¥{money(mIncome)}</b>
        </span>
      </div>

      <section className="calendar">
        <div className="cal-week">
          {WEEK.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <div className="cal-grid">
          {cells.map((d, i) => {
            if (!d) return <span key={`b${i}`} className="cal-cell blank" />
            const iso = isoOf(y, m, d)
            const info = dayMap.get(iso)
            const isToday = iso === todayISO()
            return (
              <button
                key={iso}
                className={`cal-cell ${selected === iso ? 'on' : ''} ${
                  isToday ? 'today' : ''
                } ${info ? 'has' : ''}`}
                onClick={() => setSelected(iso)}
              >
                <span className="cal-day">{d}</span>
                {info?.expense > 0 && (
                  <span className="cal-amt expense">-{short(info.expense)}</span>
                )}
                {info?.income > 0 && (
                  <span className="cal-amt income">+{short(info.income)}</span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      <div className="cal-detail-head">
        <span>
          {Number(selected.slice(5, 7))}月{Number(selected.slice(8, 10))}日
        </span>
        <em>{dayRecords.length} 笔</em>
      </div>

      {dayRecords.length === 0 ? (
        <div className="empty small">
          <p>这天没有记录</p>
        </div>
      ) : (
        <div className="rows">
          {dayRecords.map((r) => {
            const cat =
              r.type === 'transfer' ? null : catOf(r.type, r.categoryId)
            return (
              <button key={r.id} className="row" onClick={() => onEdit(r)}>
                {cat ? (
                  <CatIcon cat={cat} size={40} />
                ) : (
                  <span
                    className="cat-icon"
                    style={{ background: 'var(--surface-2)', color: 'var(--ink-2)' }}
                  >
                    <Icon name="swap" size={18} />
                  </span>
                )}
                <span className="row-main">
                  <span className="row-name">{r.note || cat?.name || '转账'}</span>
                  <span className="row-sub">{r.time}</span>
                </span>
                <span
                  className={`row-amt ${
                    r.type === 'income' ? 'income' : r.type === 'transfer' ? 'muted' : ''
                  }`}
                >
                  {r.type === 'expense' ? '-' : r.type === 'income' ? '+' : ''}¥
                  {money(r.amount)}
                </span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
