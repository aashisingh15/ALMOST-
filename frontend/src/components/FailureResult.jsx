export default function FailureResult({ visible, scenario, recipe, copied, onCopy, confidence })  {
  if (!visible || !recipe) {
    return (
      <section className="panel result-panel is-empty">
        <span className="panel-kicker">Result</span>
        <h2>No failure locked yet</h2>
        <p>Start a search. When ALMOST observes PASS → FAIL, the minimized recipe appears here.</p>
      </section>
    )
  }

  return (
    <section className="panel result-panel is-visible">
      <div className="result-tags">
        <span className="tech-label">CONDITION DISCOVERED</span>
        <span className="tech-label">BOUNDARY DETECTED</span>
        <span className="tech-label">CONFIDENCE {confidence.toFixed(1)}%</span>
      </div>

      <div className="panel-head">
        <span className="panel-kicker fail-text">Failure discovered</span>
        <h2>{recipe.headline}</h2>
      </div>
      <p className="result-target">
        Target <strong>{scenario.target}</strong> · scenario <strong>{scenario.name}</strong>
      </p>

      <div className="recipe">
        <div className="recipe-head">
          <h3>Reproducible failure recipe</h3>
          <button type="button" className={`copy-btn ${copied ? 'is-copied' : ''}`} onClick={onCopy}>
            {copied ? 'COPIED' : 'COPY RECIPE'}
          </button>
        </div>

        <dl className="recipe-grid">
          <div>
            <dt>Failure condition</dt>
            <dd><code>{recipe.headline}</code></dd>
          </div>
          <div>
            <dt>Trigger / delay</dt>
            <dd><code>{recipe.delayMs}ms timing jitter</code></dd>
          </div>
          <div>
            <dt>Input / parameters</dt>
            <dd><code>{recipe.input}</code></dd>
          </div>
          <div>
            <dt>Execution order</dt>
            <dd><code>{recipe.order.join(' → ')}</code></dd>
          </div>
          <div>
            <dt>Environment / load</dt>
            <dd><code>{recipe.load}</code></dd>
          </div>
          <div>
            <dt>Suggested explanation</dt>
            <dd>
              <code>
                Narrow PASS→FAIL window after {recipe.minimizedFrom} combinations. Replay this tuple.
              </code>
            </dd>
          </div>
        </dl>

        <p className="recipe-note">
          Minimized from {recipe.minimizedFrom} failing combinations. Replay this tuple to reproduce the intermittent FAIL.
        </p>
      </div>
    </section>
  )
}
