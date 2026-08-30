import { useState } from 'react'

export default function ConditionPanel({
  targetUrl,
  onTargetUrl,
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
  const selected =
    scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]

  const [urlError, setUrlError] = useState('')

  const handleUrlChange = (e) => {
    const value = e.target.value

    onTargetUrl(value)
    setUrlError('')
  }

  const handleStart = () => {
    const value = targetUrl?.trim()

    if (!value) {
      setUrlError('Enter an application URL first')
      return
    }

    let finalUrl = value

    // Allow users to type example.com instead of forcing https://
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = `https://${finalUrl}`
      onTargetUrl(finalUrl)
    }

    try {
      const url = new URL(finalUrl)

      if (!['http:', 'https:'].includes(url.protocol)) {
        setUrlError('Use an HTTP or HTTPS URL')
        return
      }

      setUrlError('')
      onStart()
    } catch {
      setUrlError('Enter a valid application URL')
    }
  }

  return (
    <aside className="panel condition-panel" id="search">

      <div className="panel-head">
        <span className="panel-kicker">Failure search</span>
        <h2>Search failure space</h2>
      </div>

      {/* APPLICATION URL */}
      <div className="url-section">

        <div className="url-label-row">
          <p className="panel-label">Application URL</p>
          <span className="url-required">REQUIRED</span>
        </div>

        <div className={`url-input-wrap ${urlError ? 'has-error' : ''}`}>

          <span className="url-icon">↗</span>

          <input
            type="text"
            value={targetUrl || ''}
            onChange={handleUrlChange}
            placeholder="https://your-application.com"
            disabled={searching}
            autoComplete="url"
            spellCheck="false"
            aria-label="Application URL"
          />

          {targetUrl && !searching && (
            <button
              type="button"
              className="url-clear"
              onClick={() => {
                onTargetUrl('')
                setUrlError('')
              }}
              aria-label="Clear application URL"
            >
              ×
            </button>
          )}

        </div>

        {urlError ? (
          <p className="url-error">{urlError}</p>
        ) : (
          <p className="url-help">
            Enter the application endpoint ALMOST should test.
          </p>
        )}

      </div>

      {/* SCENARIO */}
      <p className="panel-label">Test / scenario</p>

      <div className="scenario-list">
        {scenarios.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`scenario-card ${
              scenarioId === s.id ? 'is-active' : ''
            }`}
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

      {/* ENVIRONMENT */}
      <p className="panel-label">Environment</p>

      <div className="env-readout">
        <span className="tech-label">TARGET</span>

        <code>
          {targetUrl || selected.target}
        </code>

        <span className="tech-label">PARAMS</span>

        <span className="param-pills">
          <em>input</em>
          <em>timing</em>
          <em>order</em>
          <em>load</em>
        </span>
      </div>

      {/* SEARCH DEPTH */}
      <p className="panel-label">Search depth</p>

      <div className="intensity-row">
        {intensities.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`intensity-btn ${
              intensityId === item.id ? 'is-active' : ''
            }`}
            onClick={() => onIntensity(item.id)}
            disabled={searching}
          >
            <span>{item.label}</span>
            <small>{item.hint}</small>
          </button>
        ))}
      </div>

      {/* START / STOP */}
      {searching ? (
        <button
          type="button"
          className="start-btn stop"
          onClick={onStop}
        >
          STOP SEARCH
        </button>
      ) : (
        <button
          type="button"
          className="start-btn"
          onClick={handleStart}
        >
          SEARCH FAILURE SPACE
        </button>
      )}

      <p className="condition-footnote">
        {status === 'idle'
          ? 'Enter an application URL, select a scenario and start the search.'
          : status === 'failed'
            ? 'Failure locked. Start again to re-explore this or another scenario.'
            : 'Mutating four dimensions. Do not change scenario while scanning.'}
      </p>

    </aside>
  )
}