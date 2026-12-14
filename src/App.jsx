import React, { useEffect, useRef, useState } from 'react'
import Icon from './icons'
import { useStore } from './store'
import TabBar from './components/TabBar'
import RecordSheet from './components/RecordSheet'
import { BottomSheet, MenuItem } from './components/BottomSheet'
import Ledger from './pages/Ledger'
import Assets from './pages/Assets'
import Stats from './pages/Stats'
import CalendarPage from './pages/CalendarPage'

function currentMonth() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

function BookSheet({ open, onClose, onToast }) {
  const { books, activeBookId, setActiveBook, addBook } = useStore()
  const [name, setName] = useState('')

  const create = () => {
    const n = name.trim()
    if (!n) return
    addBook(n)
    setName('')
    onToast('已创建账本')
    onClose()
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="切换账本">
      <div className="book-list">
        {books.map((b) => (
          <button
            key={b.id}
            className={`book-item ${b.id === activeBookId ? 'on' : ''}`}
            onClick={() => {
              setActiveBook(b.id)
              onClose()
            }}
          >
            <span className="book-icon">
              <Icon name="book" size={17} />
            </span>
            <span>{b.name}</span>
            {b.id === activeBookId && (
              <Icon name="check" size={17} className="book-check" />
            )}
          </button>
        ))}
      </div>
      <div className="book-new">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="新账本名称，如：旅行账本"
          maxLength={12}
          onKeyDown={(e) => e.key === 'Enter' && create()}
        />
        <button onClick={create} disabled={!name.trim()}>
          新建
        </button>
      </div>
      <p className="sheet-note">不同账本的流水与账户相互独立。</p>
    </BottomSheet>
  )
}

function SettingsSheet({ open, onClose, onToast }) {
  const { state, toggleTheme, restoreDemo, clearAll } = useStore()

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const d = new Date()
    a.href = url
    a.download = `icost-backup-${d.getFullYear()}${String(
      d.getMonth() + 1,
    ).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}.json`
    a.click()
    URL.revokeObjectURL(url)
    onToast('已导出备份文件')
  }

  return (
    <BottomSheet open={open} onClose={onClose} title="设置">
      <div className="setting-row">
        <span className="setting-label">
          <span className="menu-icon">
            <Icon name={state.theme === 'dark' ? 'moon' : 'sun'} size={18} />
          </span>
          深色模式
        </span>
        <button
          className={`switch ${state.theme === 'dark' ? 'on' : ''}`}
          onClick={toggleTheme}
          aria-label="切换深色模式"
        >
          <i />
        </button>
      </div>

      <div className="group-title">数据</div>
      <MenuItem
        icon="download"
        label="导出数据"
        desc="保存为 JSON 备份文件"
        onClick={exportData}
      />
      <MenuItem
        icon="repeat"
        label="恢复示例数据"
        desc="用一组演示流水覆盖当前数据"
        onClick={() => {
          if (window.confirm('恢复示例数据会覆盖当前所有记录，确定吗？')) {
            restoreDemo()
            onToast('示例数据已恢复')
            onClose()
          }
        }}
      />
      <MenuItem
        icon="trash"
        label="清空全部数据"
        desc="删除所有流水与账户"
        danger
        onClick={() => {
          if (window.confirm('确定清空全部记账数据？此操作不可撤销。')) {
            clearAll()
            onToast('数据已清空')
            onClose()
          }
        }}
      />

      <div className="group-title">关于</div>
      <div className="about-card">
        <span className="about-logo">iC</span>
        <div>
          <b>iCost · 网页版</b>
          <p>v1.0.0 · 数据仅保存在本机浏览器</p>
        </div>
      </div>
    </BottomSheet>
  )
}

export default function App() {
  const [tab, setTab] = useState('ledger')
  const [month, setMonth] = useState(currentMonth)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [recordOpen, setRecordOpen] = useState(false)
  const [draft, setDraft] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [booksOpen, setBooksOpen] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)

  const showToast = (msg) => {
    setToast(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setToast(''), 1800)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  const openNew = () => {
    setDraft(null)
    setRecordOpen(true)
  }
  const openEdit = (r) => {
    setDraft(r)
    setRecordOpen(true)
  }

  return (
    <div className="app">
      {tab === 'ledger' && (
        <Ledger
          key="ledger"
          month={month}
          setMonth={setMonth}
          onCalendar={() => setCalendarOpen(true)}
          onEdit={openEdit}
          onMenu={() => setMenuOpen(true)}
          onBooks={() => setBooksOpen(true)}
          onSettings={() => setSettingsOpen(true)}
        />
      )}
      {tab === 'assets' && <Assets key="assets" onToast={showToast} />}
      {tab === 'stats' && <Stats key="stats" />}

      {tab === 'ledger' && (
        <button className="fab" onClick={openNew} aria-label="记一笔">
          <Icon name="plus" size={26} strokeWidth={2.2} />
        </button>
      )}

      <TabBar value={tab} onChange={setTab} />

      {recordOpen && (
        <RecordSheet
          key={draft?.id || 'new'}
          record={draft}
          onClose={() => setRecordOpen(false)}
          onSaved={showToast}
          onDeleted={showToast}
          onError={showToast}
        />
      )}

      {calendarOpen && (
        <CalendarPage
          onClose={() => setCalendarOpen(false)}
          onEdit={openEdit}
        />
      )}

      <BookSheet
        open={booksOpen}
        onClose={() => setBooksOpen(false)}
        onToast={showToast}
      />
      <SettingsSheet
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onToast={showToast}
      />
      <BottomSheet
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="快捷操作"
      >
        <MenuItem
          icon="plus"
          label="记一笔"
          desc="记录一笔新的收入或支出"
          onClick={() => {
            setMenuOpen(false)
            openNew()
          }}
        />
        <MenuItem
          icon="calendar"
          label="收支日历"
          desc="按天查看收支情况"
          onClick={() => {
            setMenuOpen(false)
            setCalendarOpen(true)
          }}
        />
        <MenuItem
          icon="book"
          label="切换账本"
          desc="管理不同场景的账本"
          onClick={() => {
            setMenuOpen(false)
            setBooksOpen(true)
          }}
        />
        <MenuItem
          icon="info"
          label="设置"
          onClick={() => {
            setMenuOpen(false)
            setSettingsOpen(true)
          }}
        />
      </BottomSheet>

      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
