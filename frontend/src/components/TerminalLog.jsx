import { useEffect, useRef } from 'react'
import { PHASE_COPY } from '../searchPhases.js'

export default function TerminalLog({ logs, phase, tests, budget, status }) {
  const bodyRef = useRef(null)
  const searching = status === 'scanning' || status === 'minimizing'
  const phaseLine = PHASE_COPY[phase]?.line ?? PHASE_COPY.idle.line

  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    el.scrollTop = 0
  }, [logs, phase])

  const extra =
    searching && tests > 0
      ? `evaluating condition ${tests}/${budget}`
      : null

  return (
    <section className={`panel terminal-panel ${searching ? 'is-live' : ''}`}>
      <div className="term-head">
        <span className={`term-led ${searching || status === 'failed' ? 'on' : ''}`} />
        <span>ALMOST ENGINE // LIVE</span>
        <span className="console-cursor">{searching ? 'SCAN' : status === 'failed' ? 'LOCK' : 'IDLE'}</span>
      </div>
      <div className="term-body" ref={bodyRef}>
        <p className="term-line">
          <span className="term-prompt">&gt;</span> {phaseLine}
        </p>
        {extra ? (
          <p className="term-line accent">
            <span className="term-prompt">&gt;</span> {extra}
          </p>
        ) : null}
        {[...logs].slice(-8).reverse().map((line, i) => (
          <p key={`${line.t}-${i}`} className={`term-line kind-${line.kind}`}>
            <span className="term-prompt">&gt;</span> {line.text}
          </p>
        ))}
        <p className="term-line cursor-row">
          <span className="term-prompt">&gt;</span>
          <span className="term-blink" />
        </p>
      </div>
    </section>
  )
}
