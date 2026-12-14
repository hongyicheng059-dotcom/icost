import React from 'react'
import Icon from '../icons'

export function BottomSheet({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="overlay">
      <div className="scrim" onClick={onClose} />
      <div className="sheet bottom-sheet" role="dialog" aria-label={title}>
        <div className="sheet-grabber" />
        <header className="sheet-head">
          <h3>{title}</h3>
          <button className="icon-btn ghost" onClick={onClose} aria-label="关闭">
            <Icon name="x" size={18} />
          </button>
        </header>
        <div className="sheet-content">{children}</div>
        {footer && <div className="sheet-footer">{footer}</div>}
      </div>
    </div>
  )
}

export function MenuItem({ icon, label, desc, onClick, danger, right }) {
  return (
    <button className={`menu-item ${danger ? 'danger' : ''}`} onClick={onClick}>
      <span className="menu-icon">
        <Icon name={icon} size={18} />
      </span>
      <span className="menu-text">
        <span className="menu-label">{label}</span>
        {desc && <span className="menu-desc">{desc}</span>}
      </span>
      {right || (onClick ? <Icon name="chevronRight" size={16} /> : null)}
    </button>
  )
}
