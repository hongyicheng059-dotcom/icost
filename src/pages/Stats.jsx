import React, { useMemo, useState } from 'react'
import Icon from '../icons'
import {
  catOf,
  money,
  monthLabel,
  shiftMonth,
  useStore,
} from '../store'

const R = 54
const C = 2 * Math.PI * R

function Donut({ data, total, tone }) {
  let offset = 0
  const visible = data.filter((d) => d.value > 0)
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 160 160" className="donut">
        <circle
          cx="80"
          cy="80"
          r={R}
          fill="none"
          stroke="var(--line)"
          strokeWidth="20"
        />
        {visible.map((d) => {
          const ratio = d.value / total
          const len = Math.max(ratio * C - 3, 2)
          const el = (
            <circle
              key={d.id}
              cx="80"
              cy="80"
              r={R}
              fill="none"
              stroke={d.color}
              strokeWidth="20"
              strokeLinecap="round"
              strokeDasharray={`${len} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
              className="donut-seg"
            />
          )
          offset += ratio * C
          return el
        })}
      </svg>
      <div className="donut-center">
        <span className={`donut-label ${tone}`}>
          {tone === 'expense' ? '总支出' : '总收入'}
        </span>
        <strong>¥{money(total)}</strong>
        <em>{visible.length} 个分类</em>
      </div>
    </div>
  )
}

export default function Stats() {
  const { records } = useStore()
  const now = new Date()
  const [month, setMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
  )
  const [type, setType] = useState('expense')

  const list = useMemo(
    () =>
      records.filter(
        (r) => r.date.startsWith(month) && r.type === type,
      ),
    [records, month, type],
  )

  const total = list.reduce((s, r) => s + r.amount, 0)

  const byCat = useMemo(() => {
    const map = new Map()
    list.forEach((r) => {
      const cat = catOf(type, r.categoryId)
      const prev = map.get(cat.id) || {
        id: cat.id,
        name: cat.name,
        color: cat.color,
        icon: cat.icon,
        value: 0,
        count: 0,
      }
      prev.value += r.amount
      prev.count += 1
      map.set(cat.id, prev)
    })
    return [...map.values()].sort((a, b) => b.value - a.value)
  }, [list, type])

  const maxValue = byCat[0]?.value || 1

  const trend = useMemo(() => {
    const arr = []
    for (let i = 5; i >= 0; i -= 1) {
      const m = shiftMonth(month, -i)
      const sum = records
        .filter((r) => r.date.startsWith(m) && r.type === type)
        .reduce((s, r) => s + r.amount, 0)
      arr.push({ month: m, value: sum })
    }
    return arr
  }, [records, month, type])

  const maxTrend = Math.max(...trend.map((t) => t.value), 1)
  const avg =
    trend.reduce((s, t) => s + t.value, 0) /
    Math.max(trend.filter((t) => t.value > 0).length, 1)

  return (
    <div className="screen stats">
      <header className="page-head">
        <h1>统计</h1>
      </header>

      <div className="stats-toolbar">
        <div className="seg">
          <button
            className={type === 'expense' ? 'on' : ''}
            onClick={() => setType('expense')}
          >
            支出
          </button>
          <button
            className={type === 'income' ? 'on' : ''}
            onClick={() => setType('income')}
          >
            收入
          </button>
        </div>
        <div className="month-nav">
          <button
            className="nav-round"
            onClick={() => setMonth(shiftMonth(month, -1))}
            aria-label="上个月"
          >
            <Icon name="chevronLeft" size={14} />
          </button>
          <span>{monthLabel(month)}</span>
          <button
            className="nav-round"
            onClick={() => setMonth(shiftMonth(month, 1))}
            aria-label="下个月"
          >
            <Icon name="chevronRight" size={14} />
          </button>
        </div>
      </div>

      <section className="chart-card donut-card">
        <Donut data={byCat} total={total} tone={type} />
        {byCat.length === 0 && (
          <p className="chart-empty">本月暂无{type === 'expense' ? '支出' : '收入'}数据</p>
        )}
      </section>

      {byCat.length > 0 && (
        <section className="rank-card">
          <div className="card-head">
            <h2>分类排行</h2>
            <span>{byCat.length} 类</span>
          </div>
          <div className="rank-list">
            {byCat.map((c, i) => (
              <div className="rank-row" key={c.id}>
                <span className="rank-no">{i + 1}</span>
                <span
                  className="rank-dot"
                  style={{ background: c.color }}
                />
                <span className="rank-main">
                  <span className="rank-top">
                    <b>{c.name}</b>
                    <em>
                      {((c.value / total) * 100).toFixed(1)}%
                      <strong>¥{money(c.value)}</strong>
                    </em>
                  </span>
                  <span className="rank-bar">
                    <i
                      style={{
                        width: `${(c.value / maxValue) * 100}%`,
                        background: c.color,
                      }}
                    />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="chart-card">
        <div className="card-head">
          <h2>近半年趋势</h2>
          <span>月均 ¥{money(avg)}</span>
        </div>
        <div className="bars">
          {trend.map((t) => (
            <div className="bar-col" key={t.month}>
              <span className="bar-value">
                {t.value > 0 ? compact(t.value) : ''}
              </span>
              <div className="bar-track">
                <div
                  className={`bar-fill ${type}`}
                  style={{
                    height: `${Math.max((t.value / maxTrend) * 100, 3)}%`,
                  }}
                />
              </div>
              <span className="bar-label">
                {Number(t.month.slice(5, 7))}月
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function compact(n) {
  if (n >= 10000) return `${(n / 10000).toFixed(1)}w`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(Math.round(n))
}
