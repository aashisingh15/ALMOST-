const STATUS_COPY = {
  idle: 'Standby — waiting for SEARCH FAILURE SPACE',
  scanning: 'Enumerating mutations across four dimensions',
  minimizing: 'Failure hit — shrinking to a reproducible recipe',
  failed: 'Intermittent FAIL reproduced and locked',
}

const ENGINE_COPY = {
  idle: 'ONLINE',
  scanning: 'LIVE',
  minimizing: 'LIVE',
  failed: 'LOCKED',
}

const ANALYSIS_COPY = {
  idle: 'STANDBY',
  scanning: 'PROBING',
  minimizing: 'MINIMIZING',
  failed: 'LOCKED',
}

export default function SearchProgress({ status, progress, tests, failures, budget, confidence }) {
  return (
    <section className="panel progress-panel">
      <div className="progress-top">
        <div>
          <span className="panel-kicker">System status</span>
          <h2>{STATUS_COPY[status] ?? STATUS_COPY.idle}</h2>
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

      <div className="metric-row">
        <article className="metric">
          <span>Engine status</span>
          <strong className={`status-word status-${status}`}>{ENGINE_COPY[status]}</strong>
          <small>core runtime</small>
        </article>
        <article className="metric">
          <span>Analysis state</span>
          <strong className={`status-word status-${status}`}>{ANALYSIS_COPY[status]}</strong>
          <small>search phase</small>
        </article>
        <article className="metric">
          <span>Tests analyzed</span>
          <strong key={`tests-${tests}`} className="count-up">{tests}</strong>
          <small>of {budget} budget</small>
        </article>
        <article className="metric">
          <span>Failures detected</span>
          <strong key={`fail-${failures}`} className={failures > 0 ? 'fail-text' : ''}>{failures}</strong>
          <small>{failures ? 'intermittent hit' : 'none yet'}</small>
        </article>
        <article className="metric">
          <span>Confidence score</span>
          <strong key={`c-${confidence}`} className="count-up conf-text">{confidence}%</strong>
          <small>boundary lock</small>
        </article>
      </div>
    </section>
  )
}
