const NAV = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'search', label: 'Failure Search' },
  { id: 'analysis', label: 'Analysis' },
  { id: 'history', label: 'History' },
]

export default function DashboardHeader({ status, tests, failures, section, onNavigate }) {
  const label =
    status === 'scanning'
      ? 'SCANNING'
      : status === 'minimizing'
        ? 'MINIMIZING'
        : status === 'failed'
          ? 'FAIL LOCKED'
          : 'STANDBY'

  return (
    <header className="header">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">A</span>
        <div>
          <div className="brand-title">ALMOST</div>
          <div className="brand-sub">Intelligent Failure Search Engine</div>
        </div>
      </div>

      <nav className="nav-links" aria-label="Primary">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-link ${section === item.id ? 'is-active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <div className="header-meta">
        <div className="meta-chip">
          <span>BUILD</span>
          <strong>001</strong>
        </div>

        <div className="meta-chip">
          <span>TESTS</span>
          <strong key={`t-${tests}`} className="count-up">{tests}</strong>
        </div>

        <div className="meta-chip">
          <span>FAILS</span>
          <strong
            key={`f-${failures}`}
            className={`count-up ${failures > 0 ? 'fail-text' : ''}`}
          >
            {failures}
          </strong>
        </div>

        <div className={`status-pill status-${status}`}>
          <span className="status-dot" />
          {label}
        </div>

        <a
          className="figma-link"
          href="https://www.figma.com/design/qVRWUJ9LlGcMxrwRlcybaO/ALMOST-%E2%80%94-Real-Developer-UI?node-id=0-1"
          target="_blank"
          rel="noopener noreferrer"
        >
          FIGMA ↗
        </a>
      </div>
    </header>
  )
}

