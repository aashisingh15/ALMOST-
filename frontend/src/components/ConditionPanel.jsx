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
  const selected = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]

  return (
    <aside className="panel condition-panel" id="search">
      <div className="panel-head">
        <span className="panel-kicker">Failure search</span>
        <h2>Search failure space</h2>
      </div>

      <p className="panel-label">Test / scenario</p>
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

      <p className="panel-label">Environment</p>
      <div className="env-readout">
        <span className="tech-label">TARGET</span>
        <code>{selected.target}</code>
        <span className="tech-label">PARAMS</span>
        <span className="param-pills">
          <em>input</em>
          <em>timing</em>
          <em>order</em>
          <em>load</em>
        </span>
      </div>

      <p className="panel-label">Search depth</p>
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
          SEARCH FAILURE SPACE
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
