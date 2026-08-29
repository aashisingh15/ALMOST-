const DIMENSIONS = [
  { id: 'input', label: 'Input Mutation', short: 'INPUT' },
  { id: 'timing', label: 'Timing Jitter', short: 'TIMING' },
  { id: 'order', label: 'Order Permutation', short: 'ORDER' },
  { id: 'load', label: 'Load Pressure', short: 'LOAD' },
]

export default function EngineScanner({ status, activeDimension, levels, logs, tests }) {
  const searching = status === 'scanning' || status === 'minimizing'

  return (
    <section className={`panel engine ${searching ? 'is-live' : ''} ${status === 'failed' ? 'has-fail' : ''}`} id="analysis">
      <div className="panel-head">
        <span className="panel-kicker">Analysis</span>
        <h2>Four-dimension search space</h2>
      </div>

      <div className="engine-grid">
        <div className="radar" aria-hidden="true">
          <div className="radar-ring ring-a" />
          <div className="radar-ring ring-b" />
          <div className="radar-sweep" />
          <div className="radar-core">
            <span>ALMOST</span>
            <strong>{String(tests).padStart(4, '0')}</strong>
            <small>{status === 'failed' ? 'LOCKED' : searching ? 'PROBE' : 'IDLE'}</small>
          </div>
        </div>

        <div className="dimension-grid">
          {DIMENSIONS.map((dim) => {
            const level = Math.min(100, Math.round(levels[dim.id] ?? 0))
            const active = activeDimension === dim.id
            return (
              <article
                key={dim.id}
                className={`dimension-card ${active ? 'is-active' : ''}`}
              >
                <div className="dimension-head">
                  <span>{dim.short}</span>
                  <em>{active ? 'LIVE' : 'IDLE'}</em>
                </div>
                <h3>{dim.label}</h3>
                <div className="dimension-meter">
                  <div className="dimension-fill" style={{ width: `${level}%` }} />
                </div>
                <div className="dimension-meta">
                  <span>coverage</span>
                  <span>{level}%</span>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      <div className="console">
        <div className="console-head">
          <span>Live activity</span>
          <span className="console-cursor">{searching ? 'RECEIVING' : 'BUFFER'}</span>
        </div>
        <div className="console-body">
          {[...logs].reverse().map((line, i) => (
            <p key={`${line.t}-${i}`} className={`log log-${line.kind}`}>
              <span className="log-time">{line.t}</span>
              <span className="log-kind">{line.kind.toUpperCase()}</span>
              <span>{line.text}</span>
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}
