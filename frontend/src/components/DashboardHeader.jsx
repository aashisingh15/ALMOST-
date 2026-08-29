export default function DashboardHeader({ status, tests, failures }) {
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
        <span className="brand-mark">A</span>
        <div>
          <div className="brand-title">ALMOST</div>
          <div className="brand-sub">Intelligent failure search</div>
        </div>
      </div>

      <div className="header-meta">
        <div className="meta-chip">
          <span>BUILD</span>
          <strong>001</strong>
        </div>
        <div className="meta-chip">
          <span>TESTS</span>
          <strong>{tests}</strong>
        </div>
        <div className="meta-chip">
          <span>FAILS</span>
          <strong className={failures > 0 ? 'fail-text' : ''}>{failures}</strong>
        </div>
        <div className={`status-pill status-${status}`}>
          <span className="status-dot" />
          {label}
        </div>
      </div>
    </header>
  )
}
