import React, { useState } from 'react'
import Icon, { AccountAvatar, CatIcon } from '../icons'
import { catsOf, money, pad, todayISO, useStore } from '../store'

function shortDate(iso) {
  const today = todayISO()
  if (iso === today) return '今天'
  const y = new Date()
  y.setDate(y.getDate() - 1)
  const yest = `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`
  if (iso === yest) return '昨天'
  const [, m, d] = iso.split('-')
  return `${Number(m)}月${Number(d)}日`
}

export default function RecordSheet({
  record,
  initialType = 'expense',
  onClose,
  onSaved,
  onDeleted,
  onError,
}) {
  const { accounts, addRecord, updateRecord, deleteRecord, accountBalance } =
    useStore()

  const editing = !!record
  const [type, setType] = useState(record?.type || initialType)
  const [amount, setAmount] = useState(
    record ? String(record.amount) : '',
  )
  const [categoryId, setCategoryId] = useState(
    record?.categoryId || catsOf(record?.type || initialType)[0].id,
  )
  const [accountId, setAccountId] = useState(
    record?.accountId || accounts[0]?.id || '',
  )
  const [toAccountId, setToAccountId] = useState(
    record?.toAccountId || accounts[1]?.id || accounts[0]?.id || '',
  )
  const [date, setDate] = useState(record?.date || todayISO())
  const [note, setNote] = useState(record?.note || '')

  const cats = catsOf(type)
  const amountNum = Number(amount || 0)
  const valid =
    amountNum > 0 &&
    (type === 'transfer'
      ? accountId && toAccountId && accountId !== toAccountId
      : accountId && categoryId)

  const switchType = (t) => {
    if (editing) return
    setType(t)
    if (t !== 'transfer') {
      setCategoryId(catsOf(t)[0].id)
    }
  }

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
      onError?.(
        type === 'transfer' ? '请选择不同的转出与转入账户' : '请填写金额和账户',
      )
      return
    }
    const now = new Date()
    const time =
      date === todayISO()
        ? `${pad(now.getHours())}:${pad(now.getMinutes())}`
        : record?.time || '12:00'
    const payload = {
      type,
      amount: Math.round(amountNum * 100) / 100,
      date,
      time,
      note: note.trim(),
      accountId,
    }
    if (type === 'transfer') payload.toAccountId = toAccountId
    else payload.categoryId = categoryId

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
      <div className="sheet record-sheet" role="dialog" aria-label="记账">
        <div className="rec-head">
          <button className="icon-btn ghost" onClick={onClose} aria-label="关闭">
            <Icon name="x" size={19} />
          </button>
          <div className={`seg ${editing ? 'disabled' : ''}`}>
            {[
              ['expense', '支出'],
              ['income', '收入'],
              ['transfer', '转账'],
            ].map(([k, label]) => (
              <button
                key={k}
                className={type === k ? 'on' : ''}
                onClick={() => switchType(k)}
              >
                {label}
              </button>
            ))}
          </div>
          {editing ? (
            <button className="text-btn danger" onClick={remove}>
              删除
            </button>
          ) : (
            <span className="head-holder" />
          )}
        </div>

        <div className="rec-body">
          <div className="rec-amount">
            <span className="cur">¥</span>
            <span className={amount ? '' : 'placeholder'}>
              {amount ? money(amountNum) : '0.00'}
            </span>
          </div>

          {type === 'transfer' ? (
            <div className="transfer-panel">
              <div className="transfer-tip">
                <Icon name="swap" size={14} />
                账户之间转账不计入收支
              </div>
              <div className="field">
                <span className="field-label">转出账户</span>
                <div className="chips">
                  {accounts.map((a) => (
                    <button
                      key={a.id}
                      className={`chip ${accountId === a.id ? 'on' : ''}`}
                      onClick={() => setAccountId(a.id)}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="field-label">转入账户</span>
                <div className="chips">
                  {accounts.map((a) => (
                    <button
                      key={a.id}
                      className={`chip ${toAccountId === a.id ? 'on' : ''}`}
                      onClick={() => setToAccountId(a.id)}
                    >
                      {a.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="cat-grid">
              {cats.map((c) => (
                <button
                  key={c.id}
                  className={`cat ${categoryId === c.id ? 'on' : ''}`}
                  onClick={() => setCategoryId(c.id)}
                >
                  <CatIcon cat={c} size={46} iconSize={21} />
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rec-foot">
          {type !== 'transfer' && (
            <div className="chips acc-chips">
              {accounts.map((a) => (
                <button
                  key={a.id}
                  className={`chip account ${accountId === a.id ? 'on' : ''}`}
                  onClick={() => setAccountId(a.id)}
                >
                  <AccountAvatar account={a} size={20} />
                  <span>{a.name}</span>
                  <em>¥{money(accountBalance(a.id))}</em>
                </button>
              ))}
            </div>
          )}

          <div className="meta-row">
            <div className="note-field">
              <Icon name="edit" size={14} />
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="添加备注…"
                maxLength={24}
              />
            </div>
            <label className="date-chip">
              <Icon name="calendar" size={14} />
              <span>{shortDate(date)}</span>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value || todayISO())}
              />
            </label>
          </div>

          <div className="keypad">
            <div className="keys">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'].map(
                (k) => (
                  <button key={k} className="key" onClick={() => press(k)}>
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
