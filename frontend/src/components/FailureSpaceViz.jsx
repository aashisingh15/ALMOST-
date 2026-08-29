```jsx
const NODES = [
  { id: 'p1', x: 48, y: 52, kind: 'pass', r: 5 },
  { id: 'p2', x: 78, y: 118, kind: 'pass', r: 4 },
  { id: 'p3', x: 92, y: 188, kind: 'pass', r: 5 },
  { id: 'a1', x: 210, y: 42, kind: 'almost', r: 6 },
  { id: 'a0', x: 236, y: 128, kind: 'almost', r: 14 },
  { id: 'a2', x: 188, y: 206, kind: 'almost', r: 6 },
  { id: 'f1', x: 372, y: 58, kind: 'fail', r: 5 },
  { id: 'f2', x: 398, y: 142, kind: 'fail', r: 6 },
  { id: 'f3', x: 348, y: 214, kind: 'fail', r: 4 },
]

const LINKS = [
  ['p1', 'a1'],
  ['p2', 'a0'],
  ['p3', 'a2'],
  ['a1', 'a0'],
  ['a2', 'a0'],
  ['a0', 'f2'],
  ['a1', 'f1'],
  ['a2', 'f3'],
]

function FailureExplanation({ status }) {
  if (status === 'scanning') {
    return (
      <div className="failure-explanation searching-state">
        <div className="failure-status">
          <span className="status-pulse" />
          SEARCHING
        </div>

        <h3>Exploring failure boundary</h3>

        <p className="failure-description">
          ALMOST is probing timing, execution order, input, and load
          combinations to locate an intermittent failure.
        </p>

        <div className="search-metrics">
          <div>
            <span>MODE</span>
            <strong>EXPLORE</strong>
          </div>

          <div>
            <span>DIMENSION</span>
            <strong>4D</strong>
          </div>

          <div>
            <span>STATE</span>
            <strong>SEARCHING...</strong>
          </div>
        </div>
      </div>
    )
  }

  if (status === 'minimizing') {
    return (
      <div className="failure-explanation minimizing-state">
        <div className="failure-status">
          <span className="status-pulse" />
          MINIMIZING
        </div>

        <h3>Reducing failure condition</h3>

        <p className="failure-description">
          A failure boundary has been detected. ALMOST is removing
          unnecessary conditions while preserving the failure.
        </p>

        <div className="minimize-track">
          <div className="minimize-row">
            <span>DELAY</span>
            <strong>173ms → 171ms → 173ms</strong>
          </div>

          <div className="minimize-row">
            <span>ORDER</span>
            <strong>A-C-B → A-B-C → A-C-B</strong>
          </div>

          <div className="minimal-result">
            ✓ MINIMAL CONDITION FOUND
          </div>
        </div>
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <div className="failure-explanation failed-state">
        <div className="failure-status failure-found">
          <span>⚡</span>
          FAILURE CONDITION FOUND
        </div>

        <div className="failure-target">
          <span>TARGET</span>
          <strong>bank_transfer()</strong>
        </div>

        <div className="bug-block">
          <span>BUG</span>
          <strong>Race condition in transaction ordering</strong>
        </div>

        <div className="trigger-section">
          <span className="section-label">TRIGGER CONDITION</span>

          <div className="trigger-grid">
            <div>
              <span>DELAY</span>
              <strong>173 ms</strong>
            </div>

            <div>
              <span>ORDER</span>
              <strong>A → C → B</strong>
            </div>

            <div>
              <span>LOAD</span>
              <strong>64 writers</strong>
            </div>
          </div>
        </div>

        <div className="result-line">
          <span>RESULT</span>
          <strong>
            PASS → PASS → <em>✕ FAIL</em>
          </strong>
        </div>

        <div className="why-block">
          <span>WHY IT FAILS</span>
          <p>
            Concurrent operations reach shared state in an unsafe
            execution order, exposing the race condition.
          </p>
        </div>

        <div className="recipe-block">
          <span>REPRODUCIBLE RECIPE</span>

          <div className="recipe-code">
            <code>delay_ms = 173</code>
            <code>execution_order = A-C-B</code>
            <code>repeat = 10</code>
          </div>
        </div>

        <button className="rerun-button">
          RUN RECIPE AGAIN
          <span>↗</span>
        </button>
      </div>
    )
  }

  return (
    <div className="failure-explanation standby-state">
      <div className="failure-status">
        <span>◌</span>
        STANDBY
      </div>

      <h3>Failure explanation</h3>

      <p className="failure-description">
        Start a search to discover the exact conditions behind an
        intermittent failure.
      </p>
    </div>
  )
}

export default function FailureSpaceViz({
  status,
  activeDimension,
  levels,
}) {
  const searching = status === 'scanning' || status === 'minimizing'

  const nodeMap = Object.fromEntries(
    NODES.map((n) => [n.id, n])
  )

  const heat = Math.round(
    ((levels?.timing ?? 0) + (levels?.order ?? 0)) / 2
  )

  return (
    <section
      className={`
        panel
        landscape-panel
        ${searching ? 'is-live' : ''}
        ${status === 'failed' ? 'has-fail' : ''}
      `}
    >
      <div className="panel-head landscape-head">
        <div>
          <span className="panel-kicker">
            Failure explanation
          </span>

          <h2>
            {status === 'failed'
              ? 'Failure condition discovered'
              : 'Condition landscape — PASS → ALMOST → FAIL'}
          </h2>
        </div>

        <div className="legend">
          <span className="leg pass">PASS</span>
          <span className="leg almost">ALMOST</span>
          <span className="leg fail">FAIL</span>
        </div>
      </div>

      <div className="failure-layout">

        {/* LEFT — ACTUAL ANSWER */}
        <FailureExplanation status={status} />

        {/* RIGHT — SEARCH VISUALIZATION */}
        <div className="landscape-frame">
          <div className="landscape-scan" />

          <svg
            className="landscape-svg"
            viewBox="0 0 460 256"
            role="img"
            aria-label="Parameter landscape of pass, almost, and fail regions"
          >
            <defs>
              <radialGradient
                id="passGlow"
                cx="18%"
                cy="50%"
                r="42%"
              >
                <stop
                  offset="0%"
                  stopColor="rgba(57,255,156,0.28)"
                />
                <stop
                  offset="100%"
                  stopColor="rgba(57,255,156,0)"
                />
              </radialGradient>

              <radialGradient
                id="almostGlow"
                cx="52%"
                cy="50%"
                r="38%"
              >
                <stop
                  offset="0%"
                  stopColor="rgba(217,70,239,0.38)"
                />
                <stop
                  offset="100%"
                  stopColor="rgba(139,92,246,0)"
                />
              </radialGradient>

              <radialGradient
                id="failGlow"
                cx="84%"
                cy="50%"
                r="36%"
              >
                <stop
                  offset="0%"
                  stopColor="rgba(255,77,109,0.28)"
                />
                <stop
                  offset="100%"
                  stopColor="rgba(255,77,109,0)"
                />
              </radialGradient>

              <linearGradient
                id="linkGrad"
                x1="0"
                y1="0"
                x2="1"
                y2="0"
              >
                <stop
                  offset="0%"
                  stopColor="#39ff9c"
                />
                <stop
                  offset="50%"
                  stopColor="#d946ef"
                />
                <stop
                  offset="100%"
                  stopColor="#ff4d6d"
                />
              </linearGradient>
            </defs>

            <rect
              x="0"
              y="0"
              width="460"
              height="256"
              fill="url(#passGlow)"
            />

            <rect
              x="0"
              y="0"
              width="460"
              height="256"
              fill="url(#almostGlow)"
            />

            <rect
              x="0"
              y="0"
              width="460"
              height="256"
              fill="url(#failGlow)"
            />

            {LINKS.map(([a, b]) => {
              const n1 = nodeMap[a]
              const n2 = nodeMap[b]

              return (
                <line
                  key={`${a}-${b}`}
                  className="viz-link"
                  x1={n1.x}
                  y1={n1.y}
                  x2={n2.x}
                  y2={n2.y}
                  stroke="url(#linkGrad)"
                />
              )
            })}

            <circle
              className="probe-dot"
              cx="48"
              cy="52"
              r="3.5"
            />

            {NODES.map((n) => (
              <g
                key={n.id}
                className={`
                  viz-node
                  kind-${n.kind}
                  ${n.id === 'a0' ? 'is-core' : ''}
                `}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r + 8}
                  className="node-halo"
                />

                <circle
                  cx={n.x}
                  cy={n.y}
                  r={n.r}
                  className="node-core"
                />
              </g>
            ))}

            <text
              x="236"
              y="132"
              textAnchor="middle"
              className="core-label"
            >
              ALMOST
            </text>
          </svg>

          <div className="landscape-meta">
            <span className="tech-label">
              BOUNDARY LAYER
            </span>

            <span className="tech-label">
              DIM{' '}
              {activeDimension
                ? activeDimension.toUpperCase()
                : 'STANDBY'}
            </span>

            <span className="tech-label">
              HEAT {heat}%
            </span>
          </div>
        </div>

      </div>
    </section>
  )
}
```
