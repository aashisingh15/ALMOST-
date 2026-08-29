const FLOATING = [
  { tag: 'PROBE', title: 'delay 31ms', sub: 'timing jitter window', tone: 'cyan' },
  { tag: 'BOUNDARY', title: 'PASS ∩ FAIL', sub: 'hidden condition layer', tone: 'magenta' },
  { tag: 'SIGNAL', title: 'race + load', sub: 'intermittent trigger', tone: 'violet' },
]

export default function HeroSection({ status }) {
  const marker =
    status === 'failed' ? 'fail' : status === 'minimizing' ? 'almost' : status === 'scanning' ? 'scan' : 'almost'

  return (
    <section className="hero" id="dashboard">
      <div className="hero-copy-col">
        <p className="hero-kicker">ALMOST / 001 — INTELLIGENT FAILURE SEARCH</p>
        <h1 className="hero-wordmark">ALMOST</h1>
        <p className="hero-tagline">Intelligent Failure Search Engine</p>
        <p className="hero-copy">
          ALMOST searches the hidden conditions between PASS and FAIL. It mutates inputs, timing,
          execution order, and load to discover the narrow windows where intermittent bugs live —
          then minimizes them into a reproducible failure recipe.
        </p>
      </div>

      <div className="hero-stage">
        <div className="spectrum" aria-hidden="true">
          <div className="spectrum-track">
            <span className="spectrum-zone pass">PASS</span>
            <span className="spectrum-zone almost">ALMOST</span>
            <span className="spectrum-zone fail">FAIL</span>
            <span className={`spectrum-marker marker-${marker}`} />
          </div>
          <svg className="spectrum-links" viewBox="0 0 400 64" preserveAspectRatio="none">
            <path className="link-path" d="M40 32 C 120 8, 160 56, 200 32 C 240 8, 280 56, 360 32" />
            <circle className="node pass-node" cx="40" cy="32" r="6" />
            <circle className="node almost-node" cx="200" cy="32" r="10" />
            <circle className="node fail-node" cx="360" cy="32" r="6" />
          </svg>
        </div>

        <div className="float-cards">
          {FLOATING.map((card) => (
            <article key={card.tag} className={`float-card tone-${card.tone}`}>
              <span>{card.tag}</span>
              <strong>{card.title}</strong>
              <small>{card.sub}</small>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
