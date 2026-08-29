import MetricCards from './MetricCards.jsx'
import { PHASE_COPY } from '../searchPhases.js'

const ENGINE_COPY = {
  idle: 'ONLINE',
  scanning: 'LIVE',
  minimizing: 'LIVE',
  failed: 'LOCKED',
}

export default function SearchProgress({
  status,
  progress,
  tests,
  failures,
  budget,
  confidence,
  depth,
  phase,
}) {
  const phaseMeta = PHASE_COPY[phase] ?? PHASE_COPY.idle

  return (
    <section className="panel progress-panel">
      <div className="progress-top">
        <div>
          <span className="panel-kicker">System status</span>
          <h2>{phaseMeta.headline}</h2>
          <p className="phase-line">&gt; {phaseMeta.line}</p>
        </div>
        <div className="progress-pct">
          <span key={progress} className="count-up">{progress}</span>
          <small>%</small>
        </div>
      </div>

      <div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-bar ${status}`} style={{ width: `${progress}%` }} />
        <div className="progress-scan" />
      </div>

      <p className="engine-strip">
        ENGINE <strong className={`status-word status-${status}`}>{ENGINE_COPY[status]}</strong>
        <span className="dot-sep" />
        {phaseMeta.banner}
      </p>

      <MetricCards
        tests={tests}
        failures={failures}
        confidence={confidence}
        budget={budget}
        depth={depth}
        status={status}
      />
    </section>
  )
}
