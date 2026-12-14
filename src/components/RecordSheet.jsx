import React, { useEffect, useState } from 'react'
import Icon from '../icons'
import { catsOf, pad, todayISO, useStore } from '../store'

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

  // 键盘弹起时收缩面板，避免遮挡输入框与完成按钮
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

  const onAmount = (e) => {
    const raw = e.target.value.replace(/[^\d.]/g, '')
    const [wholeRaw, ...rest] = raw.split('.')
    const whole = wholeRaw.replace(/^0+(?=\d)/, '').slice(0, 7)
    const dec = rest.join('').slice(0, 2)
    setAmount(rest.length ? `${whole}.${dec}` : whole)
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
              <input
                type="text"
                inputMode="decimal"
                enterKeyHint="done"
                autoComplete="off"
                value={amount}
                onChange={onAmount}
                onKeyDown={(e) => e.key === 'Enter' && save()}
                placeholder="0.00"
                aria-label="金额"
                style={{ width: `${Math.max(amount.length, 4) + 0.6}ch` }}
              />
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
                autoComplete="off"
                aria-label="备注"
                style={{ width: `${Math.max(note.length, 4)}ch` }}
              />
            </div>
          </div>
        </div>

        <div className="quick-foot">
          <button className="save-btn" disabled={!valid} onClick={save}>
            完成
          </button>
        </div>
      </div>
    </div>
  )
}
