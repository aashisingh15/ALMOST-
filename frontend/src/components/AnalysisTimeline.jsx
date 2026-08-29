import { TIMELINE_STEPS, stepStatus } from '../searchPhases.js'

export default function AnalysisTimeline({ phase }) {
  return (
    <section className="panel timeline-panel">
      <div className="panel-head">
        <span className="panel-kicker">AI ANALYSIS</span>
        <h2>Search story</h2>
      </div>
      <ol className="timeline">
        {TIMELINE_STEPS.map((step, i) => {
          const st = stepStatus(phase, step)
          return (
            <li key={step.id} className={`timeline-step is-${st}`}>
              <span className="timeline-mark" aria-hidden="true">
                {st === 'done' ? '✓' : st === 'current' ? '◉' : '○'}
              </span>
              <span className="timeline-label">{step.label}</span>
              {i < TIMELINE_STEPS.length - 1 ? <span className="timeline-rail" /> : null}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
