import React from 'react'
import Icon from '../icons'

const TABS = [
  { id: 'ledger', label: '账本', icon: 'book' },
  { id: 'assets', label: '资产', icon: 'layers' },
  { id: 'stats', label: '统计', icon: 'chart' },
]

export default function TabBar({ value, onChange }) {
  return (
    <nav className="tabbar" aria-label="主导航">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`tab ${value === t.id ? 'on' : ''}`}
          onClick={() => onChange(t.id)}
          aria-current={value === t.id}
        >
          <Icon name={t.icon} size={22} strokeWidth={value === t.id ? 2 : 1.8} />
          <span>{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
