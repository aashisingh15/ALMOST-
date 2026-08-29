export default function FloatingDiagnosticCard({ tag, title, sub, tone = 'magenta', delay = '0s' }) {
  return (
    <article className={`float-card tone-${tone}`} style={{ animationDelay: delay }}>
      <span>{tag}</span>
      <strong>{title}</strong>
      <small>{sub}</small>
    </article>
  )
}
