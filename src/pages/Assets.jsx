import React, { useMemo, useState } from 'react'
import Icon, { AccountAvatar } from '../icons'
import {
  ACCOUNT_TYPES,
  GROUP_LABEL,
  money,
  typeOf,
  useStore,
} from '../store'
import { BottomSheet } from '../components/BottomSheet'

function AccountSheet({ account, open, onClose, onToast }) {
  const { addAccount, updateAccount, setAccountBalance, deleteAccount, accountBalance } =
    useStore()
  const editing = !!account
  const [name, setName] = useState(account?.name || '')
  const [type, setType] = useState(account?.type || 'cash')
  const [balance, setBalance] = useState(
    account ? String(accountBalance(account.id)) : '',
  )

  const submit = () => {
    if (!name.trim()) {
      onToast('请填写账户名称')
      return
    }
    const value = Number(balance || 0)
    if (editing) {
      updateAccount(account.id, { name: name.trim(), type })
      setAccountBalance(account.id, value)
      onToast('账户已更新')
    } else {
      addAccount({ name: name.trim(), type, initial: value })
      onToast('账户已添加')
    }
    onClose()
  }

  const remove = () => {
    if (!account) return
    const ok = deleteAccount(account.id)
    if (!ok) {
      onToast('该账户下已有流水，无法删除')
      return
    }
    onToast('账户已删除')
    onClose()
  }

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={editing ? '编辑账户' : '添加账户'}
      footer={
        <button className="primary-btn" onClick={submit}>
          {editing ? '保存' : '添加'}
        </button>
      }
    >
      <label className="form-field">
        <span>账户名称</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="如：招商银行储蓄卡"
          maxLength={16}
        />
      </label>

      <div className="form-field">
        <span>账户类型</span>
        <div className="type-grid">
          {ACCOUNT_TYPES.map((t) => (
            <button
              key={t.id}
              className={`type-chip ${type === t.id ? 'on' : ''}`}
              onClick={() => setType(t.id)}
            >
              <span
                className="type-dot"
                style={{ background: `${t.color}1A`, color: t.color }}
              >
                {t.char}
              </span>
              {t.name}
            </button>
          ))}
        </div>
      </div>

      <label className="form-field">
        <span>{editing ? '当前余额' : '初始余额'}</span>
        <div className="amount-input">
          <em>¥</em>
          <input
            type="number"
            inputMode="decimal"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            placeholder="0.00"
          />
        </div>
      </label>

      {editing && (
        <button className="danger-btn" onClick={remove}>
          <Icon name="trash" size={16} />
          删除账户
        </button>
      )}
    </BottomSheet>
  )
}

export default function Assets({ onToast }) {
  const { accounts, accountBalance } = useStore()
  const [sheet, setSheet] = useState(null)

  const groups = useMemo(() => {
    const map = {}
    accounts.forEach((a) => {
      const g = typeOf(a.type).group
      if (!map[g]) map[g] = []
      map[g].push(a)
    })
    return Object.entries(map)
  }, [accounts])

  const values = accounts.map((a) => ({
    acc: a,
    group: typeOf(a.type).group,
    balance: accountBalance(a.id),
  }))

  const total = values.reduce((s, v) => s + v.balance, 0)
  const debt = values.reduce(
    (s, v) => s + (v.group === 'credit' ? Math.min(v.balance, 0) : 0),
    0,
  )
  const net = total
  const assets = total - debt

  const dist = [
    {
      label: '资金',
      color: '#F0B23A',
      value: values
        .filter((v) => v.group === 'cash')
        .reduce((s, v) => s + Math.max(v.balance, 0), 0),
    },
    {
      label: '投资',
      color: '#3FBFA8',
      value: values
        .filter((v) => v.group === 'invest')
        .reduce((s, v) => s + Math.max(v.balance, 0), 0),
    },
    {
      label: '负债',
      color: '#E5534B',
      value: Math.abs(debt),
    },
  ]
  const distTotal = dist.reduce((s, d) => s + d.value, 0) || 1

  return (
    <div className="screen assets">
      <header className="page-head">
        <h1>资产</h1>
        <button
          className="icon-btn"
          onClick={() => setSheet({ mode: 'new' })}
          aria-label="添加账户"
        >
          <Icon name="plus" size={19} />
        </button>
      </header>

      <section className="asset-hero">
        <div className="hero-label">
          <span className="dot-mark amber">
            <Icon name="layers" size={12} />
          </span>
          净资产
        </div>
        <div className="hero-amount">
          <span className="cur">¥</span>
          {money(net)}
        </div>
        <div className="hero-sub">
          <span>
            总资产<b>¥{money(assets)}</b>
          </span>
          <span>
            总负债<b className={debt < 0 ? 'neg' : ''}>¥{money(Math.abs(debt))}</b>
          </span>
        </div>
        <div className="dist-bar">
          {dist.map((d) => (
            <i
              key={d.label}
              style={{
                width: `${(d.value / distTotal) * 100}%`,
                background: d.color,
              }}
            />
          ))}
        </div>
        <div className="dist-legend">
          {dist
            .filter((d) => d.value > 0)
            .map((d) => (
              <span key={d.label}>
                <i style={{ background: d.color }} />
                {d.label}
              </span>
            ))}
        </div>
      </section>

      {accounts.length === 0 && (
        <div className="empty">
          <div className="empty-art">
            <Icon name="wallet" size={28} strokeWidth={1.4} />
          </div>
          <p>还没有账户</p>
          <span className="empty-hint">添加现金、银行卡或支付宝账户</span>
        </div>
      )}

      {groups.map(([group, list]) => {
        const groupTotal = list.reduce((s, a) => s + accountBalance(a.id), 0)
        return (
          <section key={group} className="asset-group">
            <div className="group-head">
              <span>{GROUP_LABEL[group]}</span>
              <em>¥{money(groupTotal)}</em>
            </div>
            <div className="rows">
              {list.map((a) => {
                const bal = accountBalance(a.id)
                return (
                  <button
                    key={a.id}
                    className="row"
                    onClick={() => setSheet({ mode: 'edit', account: a })}
                  >
                    <AccountAvatar account={a} size={40} />
                    <span className="row-main">
                      <span className="row-name">{a.name}</span>
                      {typeOf(a.type).name !== a.name && (
                        <span className="row-sub">{typeOf(a.type).name}</span>
                      )}
                    </span>
                    <span
                      className={`row-amt ${bal < 0 ? 'neg' : ''}`}
                    >
                      ¥{money(bal)}
                    </span>
                    <Icon
                      name="chevronRight"
                      size={15}
                      className="row-chev"
                    />
                  </button>
                )
              })}
            </div>
          </section>
        )
      })}

      <button
        className="add-account"
        onClick={() => setSheet({ mode: 'new' })}
      >
        <Icon name="plus" size={16} />
        添加账户
      </button>

      {sheet && (
        <AccountSheet
          key={sheet.account?.id || 'new'}
          open
          account={sheet.account}
          onClose={() => setSheet(null)}
          onToast={onToast}
        />
      )}
    </div>
  )
}
