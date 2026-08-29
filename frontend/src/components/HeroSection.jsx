import HeroField from './HeroField.jsx'
import FloatingDiagnosticCard from './FloatingDiagnosticCard.jsx'

function diagnostics(status, tests, confidence, recipe, budget) {
  if (status === 'failed' && recipe) {
    return [
      { tag: '⚡ BOUNDARY DETECTED', title: `confidence ${confidence}%`, sub: `${recipe.delayMs}ms window`, tone: 'magenta', delay: '0s' },
      { tag: 'PARAMETER SHIFT', title: `timeout → +${recipe.delayMs}ms`, sub: recipe.order?.[0] ?? 'order lock', tone: 'cyan', delay: '-1.2s' },
      { tag: 'SEARCH STATUS', title: `${tests} / ${budget}`, sub: 'recipe minimized', tone: 'violet', delay: '-2.4s' },
    ]
  }
  if (status === 'scanning' || status === 'minimizing') {
    return [
      { tag: 'SEARCH STATUS', title: `${tests} / ${budget}`, sub: status === 'minimizing' ? 'minimizing set' : 'enumerating probes', tone: 'cyan', delay: '0s' },
      { tag: 'BOUNDARY', title: status === 'minimizing' ? 'candidate hit' : 'sweeping edge', sub: 'PASS ∩ FAIL layer', tone: 'magenta', delay: '-1.4s' },
      { tag: 'CONFIDENCE', title: `${confidence}%`, sub: 'live estimate', tone: 'violet', delay: '-2.6s' },
    ]
  }
  return [
    { tag: 'PROBE', title: 'delay window', sub: 'timing jitter latent', tone: 'cyan', delay: '0s' },
    { tag: 'BOUNDARY', title: 'PASS ∩ FAIL', sub: 'hidden condition layer', tone: 'magenta', delay: '-1.4s' },
    { tag: 'SIGNAL', title: 'race + load', sub: 'intermittent trigger', tone: 'violet', delay: '-2.6s' },
  ]
}

export default function HeroSection({ status, tests = 0, confidence = 0, recipe = null, budget = 96, progress = 0, phase = 'idle' }) {
  const cards = diagnostics(status, tests, confidence, recipe, budget)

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
        <p className="hero-story">
          TEST → SEARCH → EXPLORE → PASS → ALMOST → BOUNDARY DETECTED → FAILURE EXPLANATION
        </p>
      </div>

      <div className="hero-stage">
        <HeroField status={status} progress={progress} phase={phase} />
        <div className="float-cards hero-floats">
          {cards.map((card) => (
            <FloatingDiagnosticCard key={card.tag} {...card} />
          ))}
        </div>
      </div>
    </section>
  )
}
