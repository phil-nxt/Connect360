import { useState } from 'react'
import { Knowledge } from '../pages/Knowledge'

export function AskDgsWidget() {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button className="askdgs-fab" onClick={() => setOpen((o) => !o)} aria-label="Open Ask DGS">
        {open ? '✕' : '❔'}
      </button>

      {open && (
        <div className="askdgs-panel">
          <div className="askdgs-panel-header">
            <b>Ask DGS</b>
            <button className="btn btn-ghost" style={{ padding: '4px 10px' }} onClick={() => setOpen(false)}>
              ✕
            </button>
          </div>
          <div className="askdgs-panel-body">
            <Knowledge />
          </div>
        </div>
      )}
    </>
  )
}
