import React, { useEffect, useState } from 'react'
import Icon from '../icons'
import { catsOf, money, pad, todayISO, useStore } from '../store'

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

  // 让全屏面板贴合系统键盘可视区域（不超过应用外壳高度）
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return undefined
    const appEl = document.querySelector('.app')
    const sync = () => {
      const max = appEl?.clientHeight || vv.height
      document.documentElement.style.setProperty(
        '--vvh',
        `${Math.min(vv.height, max)}px`,
      )
    }
    sync()
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    return () => {
      vv.removeEventListener('resize', sync)
      vv.removeEventListener('scroll', sync)
      document.documentElement.style.removeProperty('--vvh')
    }
  }, [])

  const amountNum = Number(amount || 0)
  const valid = amountNum > 0

  const press = (key) => {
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
      <div className="sheet quick-sheet" role="dialog" aria-label="记一笔">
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

        <div className="quick-body">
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
            <div className="amount-row">
              <span className="amount-cur">¥</span>
              <span
                className={`amount-value ${amount ? '' : 'placeholder'}`}
                aria-label={`金额 ${amount ? money(amountNum) : '0.00'}`}
              >
                {amount ? money(amountNum) : '0.00'}
              </span>
            </div>
            <div className="note-row">
              <span className="note-label">备注：</span>
              <input
                className="note-input"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && save()}
                maxLength={24}
                enterKeyHint="done"
                aria-label="备注"
                style={{ width: `${Math.max(note.length, 4)}ch` }}
              />
            </div>
          </div>
        </div>

        <div className="quick-foot">
          <div className="keypad">
            <div className="keys">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map(
                (k) => (
                  <button
                    key={k}
                    className="key"
                    onClick={() => press(k)}
                    aria-label={k}
                  >
                    {k}
                  </button>
                ),
              )}
              <button
                className="key"
                onClick={() => press('del')}
                aria-label="退格"
              >
                <Icon name="backspace" size={22} />
              </button>
            </div>
            <button className="key-ok" disabled={!valid} onClick={save}>
              完成
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
