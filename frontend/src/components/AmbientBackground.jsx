const PARTICLES = [
  { x: 8, y: 18, s: 2, d: '18s', delay: '0s', c: 'cyan' },
  { x: 22, y: 72, s: 3, d: '22s', delay: '2s', c: 'violet' },
  { x: 41, y: 28, s: 2, d: '16s', delay: '1s', c: 'magenta' },
  { x: 58, y: 81, s: 2, d: '24s', delay: '4s', c: 'blue' },
  { x: 73, y: 14, s: 3, d: '19s', delay: '0.5s', c: 'pink' },
  { x: 86, y: 54, s: 2, d: '21s', delay: '3s', c: 'green' },
  { x: 14, y: 48, s: 2, d: '17s', delay: '1.5s', c: 'blue' },
  { x: 33, y: 90, s: 2, d: '20s', delay: '2.5s', c: 'cyan' },
  { x: 67, y: 38, s: 2, d: '15s', delay: '0.8s', c: 'violet' },
  { x: 91, y: 22, s: 3, d: '23s', delay: '3.2s', c: 'amber' },
  { x: 49, y: 61, s: 2, d: '18s', delay: '1.8s', c: 'pink' },
  { x: 5, y: 85, s: 2, d: '26s', delay: '2.2s', c: 'green' },
]

export default function AmbientBackground({ searching, failed }) {
  return (
    <div
      className={`ambient ${searching ? 'is-searching' : ''} ${failed ? 'is-failed' : ''}`}
      aria-hidden="true"
    >
      <div className="bg-grid" />
      <div className="bg-orbs">
        <span className="orb orb-cyan" />
        <span className="orb orb-violet" />
        <span className="orb orb-magenta" />
        <span className="orb orb-green" />
      </div>
      <div className="bg-scan" />
      <div className="bg-dots" />
      <div className="bg-noise" />
      <div className="particles">
        {PARTICLES.map((p, i) => (
          <span
            key={i}
            className={`particle particle-${p.c}`}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              width: p.s,
              height: p.s,
              animationDuration: p.d,
              animationDelay: p.delay,
            }}
          />
        ))}
      </div>
    </div>
  )
}
