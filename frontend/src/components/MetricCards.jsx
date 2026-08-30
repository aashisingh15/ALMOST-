import { useEffect, useRef, useState } from 'react'

function useCountUp(value) {
  const [shown, setShown] = useState(value)
  const fromRef = useRef(value)
  const rafRef = useRef(0)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduced || value === fromRef.current) {
      setShown(value)
      fromRef.current = value
      return undefined
    }
    const from = fromRef.current
    const start = performance.now()
    const dur = Math.min(420, 80 + Math.abs(value - from) * 4)
    const tick = (now) => {
      const t = Math.min(1, (now - start) / dur)
      const eased = 1 - (1 - t) * (1 - t)
      setShown(from + (value - from) * eased)
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
      else fromRef.current = value
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [value])

  return shown
}

function formatInt(n) {
  return Math.round(n).toLocaleString('en-US')
}

export default function MetricCards({ tests, failures, confidence, budget, depth, status }) {
  const testsN = useCountUp(tests)
  const failN = useCountUp(failures)
  const confN = useCountUp(confidence)
  const searching = status === 'scanning' || status === 'minimizing'

  const cards = [
    {
      id: 'explored',
      kicker: 'CONDITIONS EXPLORED',
      value: formatInt(testsN),
      hint: 'backend scenarios explored',
      tone: 'cyan',
      live: searching,
    },
    {
      id: 'fails',
      kicker: 'FAILURES DETECTED',
      value: formatInt(failN),
      hint: failures ? 'intermittent hit locked in' : 'none in this pass yet',
      tone: 'fail',
      live: failures > 0,
    },
    {
      id: 'conf',
      kicker: 'CONFIDENCE',
      value: `${confN.toFixed(1)}%`,
      hint: status === 'failed' ? 'boundary lock' : 'boundary estimate',
      tone: 'magenta',
      live: searching || status === 'failed',
    },
    {
      id: 'depth',
      kicker: 'SEARCH DEPTH',
      value: `${depth} LEVELS`,
      hint: 'intensity from selected profile',
      tone: 'violet',
      live: searching,
    },
  ]

  return (
    <div className="metric-row metric-row-v2">
      {cards.map((card) => (
        <article key={card.id} className={`metric-card tone-${card.tone} ${card.live ? 'is-live' : ''}`}>
          <span className="metric-accent" />
          <div className="metric-card-top">
            <span className={`metric-led ${card.live ? 'on' : ''}`} />
            <span>{card.kicker}</span>
          </div>
          <strong>{card.value}</strong>
          <small>{card.hint}</small>
        </article>
      ))}
    </div>
  )
}
