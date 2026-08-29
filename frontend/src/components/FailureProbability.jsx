import { boundaryT } from '../searchPhases.js'

export default function FailureProbability({ status, progress, confidence, phase }) {
  const t = boundaryT(status, progress)
  const x = 24 + t * 352
  const y = 118 - Math.sin(t * Math.PI) * 72 - t * 28
  const searching = status === 'scanning' || status === 'minimizing'
  const demo = status === 'idle'

  return (
    <section className={`panel prob-panel ${searching ? 'is-live' : ''} ${status === 'failed' ? 'is-locked' : ''}`}>
      <div className="panel-head">
        <span className="panel-kicker">FAILURE PROBABILITY</span>
        <h2>How failure likelihood rises across conditions</h2>
      </div>
      <p className="prob-note">
        {demo
          ? 'Illustrative curve — shape is conceptual until a search runs. Marker uses live progress once scanning starts.'
          : `Live marker from search phase (${phase}) · confidence ${confidence}%`}
      </p>

      <svg className="prob-svg" viewBox="0 0 400 160" role="img" aria-label="Failure probability across PASS, ALMOST, and FAIL">
        <defs>
          <linearGradient id="probStroke" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#39ff9c" />
            <stop offset="42%" stopColor="#22e9ff" />
            <stop offset="58%" stopColor="#e879f9" />
            <stop offset="100%" stopColor="#ff4d6d" />
          </linearGradient>
          <filter id="probGlow">
            <feGaussianBlur stdDeviation="2.2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <text x="24" y="18" className="prob-axis">low probability</text>
        <path
          className="prob-line"
          filter="url(#probGlow)"
          d="M20 128 C 70 126, 110 122, 150 96 S 210 36, 248 44 S 310 88, 380 22"
        />
        <line className="prob-region" x1="150" y1="8" x2="150" y2="142" />
        <line className="prob-region" x1="270" y1="8" x2="270" y2="142" />
        <circle className="prob-marker" cx={x} cy={Math.max(22, Math.min(128, y))} r="6" />
        <text x="48" y="154" className="prob-lab pass">PASS</text>
        <text x="186" y="154" className="prob-lab almost">ALMOST</text>
        <text x="332" y="154" className="prob-lab fail">FAIL</text>
        <text x="168" y="20" className="prob-lab almost">BOUNDARY REGION</text>
      </svg>
    </section>
  )
}
