const STATUS_COPY = {
  idle: 'Standby — waiting for START SEARCH',
  scanning: 'Enumerating mutations across four dimensions',
  minimizing: 'Failure hit — shrinking to a reproducible recipe',
  failed: 'Intermittent FAIL reproduced and locked',
}

export default function SearchProgress({ status, progress, tests, failures, budget }) {
  return (
    <section className="panel progress-panel">
      <div className="progress-top">
        <div>
          <span className="panel-kicker">Live search</span>
          <h2>{STATUS_COPY[status] ?? STATUS_COPY.idle}</h2>
        </div>
        <div className="progress-pct">{progress}%</div>
      </div>

      <div className="progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className={`progress-bar ${status}`} style={{ width: `${progress}%` }} />
        <div className="progress-scan" />
      </div>

      <div className="metric-row">
        <article className="metric">
          <span>Tests run</span>
          <strong className="count-up">{tests}</strong>
          <small>of {budget} budget</small>
        </article>
        <article className="metric">
          <span>Failures found</span>
          <strong className={failures > 0 ? 'fail-text' : ''}>{failures}</strong>
          <small>{failures ? 'intermittent hit' : 'none yet'}</small>
        </article>
        <article className="metric">
          <span>Search status</span>
          <strong className={`status-word status-${status}`}>{status.toUpperCase()}</strong>
          <small>engine state</small>
        </article>
      </div>
    </section>
  )
}
