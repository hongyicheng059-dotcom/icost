import React, { useEffect, useRef, useState } from 'react'
import Icon from '../icons'
import { catsOf, money, pad, todayISO, useStore } from '../store'

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0']

export default function RecordSheet({
  record,
  onClose,
  onSaved,
  onDeleted,
  onError,
}) {
  const { accounts, addRecord, updateRecord, deleteRecord } = useStore()
  const editing = !!record
  const [type, setType] = useState(
    record?.type === 'income' ? 'income' : 'expense',
  )
  const [amount, setAmount] = useState(record ? String(record.amount) : '')
  const [note, setNote] = useState(record?.note || '')
  // amount：内嵌数字键盘；note：系统文字键盘
  const [mode, setMode] = useState('amount')
  const [keyboardOpen, setKeyboardOpen] = useState(false)
  const noteRef = useRef(null)
  const sheetRef = useRef(null)
  const bodyRef = useRef(null)

  // 跟随可视视口收缩/上移，避免键盘遮挡；同时锁定背景滚动
  useEffect(() => {
    const vv = window.visualViewport
    const root = document.documentElement
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const sync = () => {
      if (!vv) return
      const h = vv.height
      const t = vv.offsetTop
      // CSS 变量兜底 + 内联样式，确保 iOS 一定按可视视口排版
      root.style.setProperty('--vvh', `${h}px`)
      root.style.setProperty('--vvt', `${t}px`)
      // 移动端：内联尺寸锁定可视视口；桌面端交给 CSS 媒体查询保持手机壳
      const mobile = window.matchMedia('(max-width: 559.9px)').matches
      if (sheetRef.current) {
        if (mobile) {
          sheetRef.current.style.height = `${h}px`
          sheetRef.current.style.top = `${t}px`
        } else {
          sheetRef.current.style.removeProperty('height')
          sheetRef.current.style.removeProperty('top')
        }
      }
      setKeyboardOpen(mobile && h < window.innerHeight - 80)
    }
    sync()
    vv?.addEventListener('resize', sync)
    vv?.addEventListener('scroll', sync)

    return () => {
      vv?.removeEventListener('resize', sync)
      vv?.removeEventListener('scroll', sync)
      root.style.removeProperty('--vvh')
      root.style.removeProperty('--vvt')
      if (sheetRef.current) {
        sheetRef.current.style.removeProperty('height')
        sheetRef.current.style.removeProperty('top')
      }
      document.body.style.overflow = prevOverflow
    }
  }, [])

  // 备注聚焦期间持续校验：若备注行贴近/超出可视区底部，则内部上滚（留 16px）
  useEffect(() => {
    if (mode !== 'note') return undefined
    const vv = window.visualViewport
    let raf = 0
    let start = 0

    const ensure = () => {
      const box = bodyRef.current
      const target = noteRef.current
      if (!box || !target) return
      const nr = target.getBoundingClientRect()
      const br = box.getBoundingClientRect()
      const gap = 16
      if (nr.bottom > br.bottom - gap) {
        box.scrollTop += Math.ceil(nr.bottom - (br.bottom - gap))
      } else if (nr.top < br.top + 8) {
        box.scrollTop -= Math.ceil(br.top + 8 - nr.top)
      }
    }

    const tick = (ts) => {
      if (!start) start = ts
      ensure()
      if (ts - start < 700) raf = requestAnimationFrame(tick)
    }
    const onResize = () => requestAnimationFrame(ensure)

    raf = requestAnimationFrame(tick)
    vv?.addEventListener('resize', onResize)
    vv?.addEventListener('scroll', onResize)
    return () => {
      cancelAnimationFrame(raf)
      vv?.removeEventListener('resize', onResize)
      vv?.removeEventListener('scroll', onResize)
    }
  }, [mode])

  const amountNum = Number(amount || 0)
  const valid = amountNum > 0
  const display = amount ? money(amountNum) : '0.00'
  // 中文按 1em、其它字符按 0.62em 估算备注宽度，避免文字被裁切
  const noteWidth = Array.from(note).reduce(
    (w, c) => w + (/[\u2e80-\u9fff\uff00-\uffef]/.test(c) ? 1 : 0.62),
    0,
  )

  const press = (key) => {
    if (mode !== 'amount') setMode('amount')
    if (key === 'del') {
      setAmount((a) => a.slice(0, -1))
      return
    }
    if (key === '.') {
      if (!amount.includes('.')) setAmount((a) => (a ? a + '.' : '0.'))
      return
    }
    if (amount.includes('.') && amount.split('.')[1].length >= 2) return
    if (amount.replace('.', '').length >= 9) return
    setAmount((a) => (a === '0' ? key : a + key))
  }

  const focusAmount = () => {
    if (document.activeElement === noteRef.current) noteRef.current.blur()
    setMode('amount')
    if (bodyRef.current) bodyRef.current.scrollTop = 0
  }

  const focusNote = () => {
    setMode('note')
    requestAnimationFrame(() => noteRef.current?.focus())
  }

  const save = () => {
    if (!valid) {
      onError?.('请输入金额')
      return
    }
    const now = new Date()
    const payload = {
      type,
      amount: Math.round(amountNum * 100) / 100,
      date: record?.date || todayISO(),
      time: record?.time || `${pad(now.getHours())}:${pad(now.getMinutes())}`,
      note: note.trim(),
      categoryId:
        record?.type === type && record?.categoryId
          ? record.categoryId
          : catsOf(type)[0].id,
      accountId: record?.accountId || accounts[0]?.id || '',
    }
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur()
    }
    if (editing) {
      updateRecord(record.id, payload)
      onSaved?.('已保存修改')
    } else {
      addRecord(payload)
      onSaved?.('已记一笔')
    }
    onClose()
  }

  const remove = () => {
    deleteRecord(record.id)
    onDeleted?.('已删除这笔记录')
    onClose()
  }

  return (
    <div className="overlay">
      <div className="scrim" onClick={onClose} />
      <div
        className={`sheet quick-sheet ${keyboardOpen ? 'keyboard-open' : ''}`}
        role="dialog"
        aria-label="记一笔"
        ref={sheetRef}
      >
        <header className="quick-head">
          <button
            className="icon-btn ghost"
            onClick={onClose}
            aria-label="关闭"
          >
            <Icon name="x" size={20} />
          </button>
          {editing && (
            <button className="text-btn danger" onClick={remove}>
              删除
            </button>
          )}
        </header>

        <div className="quick-body" ref={bodyRef}>
          <div className="quick-center">
            <div className="type-toggle" role="group" aria-label="收支类型">
              <span className={`thumb ${type === 'income' ? 'right' : ''}`} />
              {[
                ['expense', '支出'],
                ['income', '收入'],
              ].map(([key, label]) => (
                <button
                  key={key}
                  className={type === key ? 'on' : ''}
                  onClick={() => setType(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="amount-block">
              <div className="amount-row" onClick={focusAmount}>
                <span className="amount-cur">¥</span>
                <input
                  className={`amount-display ${amount ? '' : 'placeholder'}`}
                  type="text"
                  inputMode="none"
                  readOnly
                  value={display}
                  aria-label={`金额 ${display}`}
                  style={{ width: `${Math.max(display.length, 4) + 0.6}ch` }}
                />
              </div>

              <div
                className={`note-row ${mode === 'note' ? 'active' : ''}`}
                onClick={focusNote}
              >
                <span className="note-label">备注：</span>
                <input
                  ref={noteRef}
                  className="note-input"
                  type="text"
                  inputMode="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  onFocus={() => setMode('note')}
                  onBlur={() => setMode('amount')}
                  onKeyDown={(e) => e.key === 'Enter' && save()}
                  maxLength={24}
                  enterKeyHint="done"
                  autoComplete="off"
                  aria-label="备注"
                  style={{ width: `${Math.max(noteWidth, 4) + 0.4}em` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className={`quick-foot ${mode}`}>
          {mode === 'amount' && (
            <div className="keys">
              {KEYS.map((k) => (
                <button
                  key={k}
                  className="key"
                  onClick={() => press(k)}
                  aria-label={k}
                >
                  {k}
                </button>
              ))}
              <button
                className="key"
                onClick={() => press('del')}
                aria-label="退格"
              >
                <Icon name="backspace" size={22} />
              </button>
            </div>
          )}
          <button className="save-btn" disabled={!valid} onClick={save}>
            完成
          </button>
        </div>
      </div>
    </div>
  )
}
