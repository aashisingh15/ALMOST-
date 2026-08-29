export default function ConditionPanel({
  scenarios,
  scenarioId,
  onScenario,
  intensities,
  intensityId,
  onIntensity,
  status,
  searching,
  onStart,
  onStop,
}) {
  return (
    <aside className="panel condition-panel">
      <div className="panel-head">
        <span className="panel-kicker">Target</span>
        <h2>Search conditions</h2>
      </div>

      <p className="panel-label">Bug scenario</p>
      <div className="scenario-list">
        {scenarios.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`scenario-card ${scenarioId === s.id ? 'is-active' : ''}`}
            onClick={() => onScenario(s.id)}
            disabled={searching}
          >
            <div className="scenario-top">
              <span>{s.code}</span>
              <span className="scenario-target">{s.target}</span>
            </div>
            <strong>{s.name}</strong>
            <p>{s.description}</p>
          </button>
        ))}
      </div>

      <p className="panel-label">Search intensity</p>
      <div className="intensity-row">
        {intensities.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`intensity-btn ${intensityId === item.id ? 'is-active' : ''}`}
            onClick={() => onIntensity(item.id)}
            disabled={searching}
          >
            <span>{item.label}</span>
            <small>{item.hint}</small>
          </button>
        ))}
      </div>

      {searching ? (
        <button type="button" className="start-btn stop" onClick={onStop}>
          STOP SEARCH
        </button>
      ) : (
        <button type="button" className="start-btn" onClick={onStart}>
          START SEARCH
        </button>
      )}

      <p className="condition-footnote">
        {status === 'idle'
          ? 'Mock engine — no backend. Combinations are simulated locally.'
          : status === 'failed'
            ? 'Failure locked. Start again to re-explore this or another scenario.'
            : 'Mutating four dimensions. Do not change scenario while scanning.'}
      </p>
    </aside>
  )
}
