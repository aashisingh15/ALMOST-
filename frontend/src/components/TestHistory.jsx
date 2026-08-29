export default function TestHistory({ entries }) {
  return (
    <section className="panel history-panel" id="history">
      <div className="panel-head">
        <span className="panel-kicker">Log</span>
        <h2>Test / search history</h2>
      </div>

      <div className="history-list">
        {entries.map((entry) => (
          <article key={entry.id} className={`history-row outcome-${entry.outcome.toLowerCase()}`}>
            <time>{entry.at}</time>
            <div>
              <strong>{entry.scenario}</strong>
              <p>{entry.recipeSummary}</p>
            </div>
            <span className="history-meta">{entry.intensity} · {entry.tests} tests</span>
            <span className={`badge badge-${entry.outcome.toLowerCase()}`}>{entry.outcome}</span>
          </article>
        ))}
      </div>
    </section>
  )
}
