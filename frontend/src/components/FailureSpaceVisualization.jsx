import { useCallback, useEffect, useRef, useState } from 'react'
import { PHASE_COPY } from '../searchPhases.js'
import './FailureSpaceVisualization.css'

const PASS_COLORS = ['#39ff9c', '#22e9ff', '#4d8dff']
const ALMOST_COLORS = ['#a855f7', '#e879f9', '#c084fc', '#ff4d9d']
const FAIL_COLORS = ['#ff4d6d', '#ff4d9d', '#ffb020']
const LINK_CAP = 72
const NODE_COUNT = 52
const MOTE_COUNT = 64

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function createNodes(rand) {
  const specs = [
    { kind: 'pass', n: 16, cx: 0.18, cy: 0.52, sx: 0.11, sy: 0.3 },
    { kind: 'almost', n: 20, cx: 0.5, cy: 0.5, sx: 0.13, sy: 0.32 },
    { kind: 'fail', n: 12, cx: 0.82, cy: 0.52, sx: 0.11, sy: 0.3 },
    { kind: 'warn', n: 4, cx: 0.66, cy: 0.48, sx: 0.05, sy: 0.18 },
  ]
  const palette = { pass: PASS_COLORS, almost: ALMOST_COLORS, fail: FAIL_COLORS, warn: ['#ffb020', '#ff4d6d'] }
  const nodes = []
  let i = 0
  for (const spec of specs) {
    for (let k = 0; k < spec.n; k += 1) {
      const color = palette[spec.kind][Math.floor(rand() * palette[spec.kind].length)]
      nodes.push({
        id: i,
        kind: spec.kind === 'warn' ? 'fail' : spec.kind,
        warn: spec.kind === 'warn',
        hx: spec.cx + (rand() - 0.5) * spec.sx * 2,
        hy: spec.cy + (rand() - 0.5) * spec.sy * 2,
        ox: 0.012 + rand() * 0.028,
        oy: 0.01 + rand() * 0.024,
        phase: rand() * Math.PI * 2,
        freq: 0.18 + rand() * 0.35,
        size: spec.kind === 'almost' && k === 0 ? 5.4 : 1.6 + rand() * 1.8,
        color,
        pulse: 0.55 + rand() * 0.45,
        core: spec.kind === 'almost' && k === 0,
        x: 0,
        y: 0,
        mx: 0,
        my: 0,
      })
      i += 1
    }
  }
  return nodes
}

function createMotes(rand) {
  const motes = []
  for (let i = 0; i < MOTE_COUNT; i += 1) {
    const roll = rand()
    const kind = roll < 0.32 ? 'pass' : roll > 0.74 ? 'fail' : 'almost'
    motes.push({
      kind,
      hx: kind === 'pass' ? 0.12 + rand() * 0.2 : kind === 'fail' ? 0.7 + rand() * 0.22 : 0.38 + rand() * 0.24,
      hy: 0.16 + rand() * 0.7,
      vx: (rand() - 0.5) * 0.00045,
      vy: (rand() - 0.5) * 0.0004,
      size: 0.5 + rand() * 0.9,
      phase: rand() * Math.PI * 2,
    })
  }
  return motes
}

function statusCopy(status, phase) {
  if (PHASE_COPY[phase]?.banner) return PHASE_COPY[phase].banner
  if (status === 'scanning') return 'SCANNING FAILURE SPACE...'
  if (status === 'minimizing') return 'CONVERGING ON ALMOST...'
  if (status === 'failed') return 'BOUNDARY DETECTED'
  return 'READY TO SEARCH'
}

function analysisCopy(status) {
  if (status === 'scanning') return 'PROBING'
  if (status === 'minimizing') return 'MINIMIZING'
  if (status === 'failed') return 'LOCKED'
  return 'STANDBY'
}

export default function FailureSpaceVisualization({
  status = 'idle',
  progress = 0,
  confidence = 0,
  tests = 0,
  recipe = null,
  scenario = null,
  activeDimension = null,
  phase = 'idle',
}) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const nodesRef = useRef(createNodes(mulberry32(1001)))
  const motesRef = useRef(createMotes(mulberry32(77)))
  const packetsRef = useRef([])
  const mouseRef = useRef({ x: 0.5, y: 0.5, inside: false })
  const stateRef = useRef({ status, progress, confidence, tests, recipe, scenario, activeDimension })
  const hoverRef = useRef(-1)
  const [tip, setTip] = useState(null)

  stateRef.current = { status, progress, confidence, tests, recipe, scenario, activeDimension, phase }

  const paint = useCallback((t, reduced) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = canvas._dpr || 1
    const w = canvas.width / dpr
    const h = canvas.height / dpr
    if (w < 8 || h < 8) return

    const { status: st, progress: pct } = stateRef.current
    const searching = st === 'scanning' || st === 'minimizing'
    const locked = st === 'failed'
    const mouse = mouseRef.current
    const nodes = nodesRef.current
    const time = reduced ? 0 : t * 0.001
    const energy = searching ? 1.65 : locked ? 1.2 : 1
    const parallax = mouse.inside ? 10 : 0

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = '#05070f'
    ctx.fillRect(0, 0, w, h)

    const px = (mouse.x - 0.5) * parallax
    const py = (mouse.y - 0.5) * parallax

    const glow = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    glow(w * 0.18 + px, h * 0.5 + py, h * 0.42, 'rgba(57,255,156,0.16)')
    glow(w * 0.5 + px * 0.6, h * 0.5 + py * 0.6, h * 0.5, locked || searching ? 'rgba(232,121,249,0.28)' : 'rgba(168,85,247,0.16)')
    glow(w * 0.82 + px, h * 0.5 + py, h * 0.38, 'rgba(255,77,109,0.16)')

    ctx.save()
    ctx.strokeStyle = 'rgba(34,233,255,0.05)'
    ctx.lineWidth = 1
    const step = 28
    const drift = reduced ? 0 : (time * 14) % step
    for (let x = -step + drift + px * 0.15; x <= w; x += step) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = -step + drift * 0.55 + py * 0.15; y <= h; y += step) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    ctx.restore()

    const motes = motesRef.current
    for (const m of motes) {
      if (!reduced) {
        m.hx += m.vx * energy
        m.hy += m.vy * energy
        if (searching && m.kind === 'pass' && m.hx < 0.48) m.hx += 0.00012
        if (searching && m.kind === 'fail' && m.hx > 0.52) m.hx -= 0.00008
        if (m.hx < 0.05 || m.hx > 0.95) m.vx *= -1
        if (m.hy < 0.1 || m.hy > 0.9) m.vy *= -1
      }
      const mx = m.hx * w + px * 0.3
      const my = m.hy * h + py * 0.3
      ctx.beginPath()
      ctx.fillStyle = m.kind === 'pass' ? '#39ff9c' : m.kind === 'fail' ? '#ff4d6d' : '#e879f9'
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(time * 1.4 + m.phase)
      ctx.arc(mx, my, m.size, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    for (const n of nodes) {
      const ox = Math.cos(time * n.freq + n.phase) * n.ox
      const oy = Math.sin(time * n.freq * 0.86 + n.phase) * n.oy
      n.x = (n.hx + ox) * w + px * (n.kind === 'almost' ? 0.45 : 0.9)
      n.y = (n.hy + oy) * h + py * (n.kind === 'almost' ? 0.45 : 0.9)
      if (searching && n.kind === 'almost') {
        n.x += Math.sin(time * 1.4 + n.phase) * 3
      }
      if (locked && n.kind === 'almost') {
        n.x += (w * 0.5 - n.x) * 0.04
        n.y += (h * 0.5 - n.y) * 0.04
      }
      if (mouse.inside) {
        const dx = n.x - mouse.x * w
        const dy = n.y - mouse.y * h
        const d2 = dx * dx + dy * dy
        if (d2 < 6400 && d2 > 4) {
          const f = (80 - Math.sqrt(d2)) / 80
          n.x += dx * 0.035 * f
          n.y += dy * 0.035 * f
        }
      }
    }

    const thresh = searching ? 78 : locked ? 70 : 54
    let links = 0
    const drawn = []
    ctx.lineWidth = 1
    for (let a = 0; a < nodes.length && links < LINK_CAP; a += 1) {
      for (let b = a + 1; b < nodes.length && links < LINK_CAP; b += 1) {
        const na = nodes[a]
        const nb = nodes[b]
        const dx = na.x - nb.x
        const dy = na.y - nb.y
        const d = Math.hypot(dx, dy)
        if (d > thresh || d < 8) continue
        const adjacent =
          na.kind === nb.kind ||
          (na.kind === 'pass' && nb.kind === 'almost') ||
          (na.kind === 'almost' && nb.kind === 'fail') ||
          (na.kind === 'fail' && nb.kind === 'almost')
        if (!adjacent) continue
        const alpha = (1 - d / thresh) * (searching ? 0.55 : locked ? 0.48 : 0.22)
        const hoverBoost = hoverRef.current === a || hoverRef.current === b ? 0.35 : 0
        ctx.strokeStyle =
          na.kind === 'almost' || nb.kind === 'almost'
            ? `rgba(232,121,249,${alpha + hoverBoost})`
            : na.kind === 'fail' || nb.kind === 'fail'
              ? `rgba(255,77,109,${alpha + hoverBoost})`
              : `rgba(57,255,156,${alpha + hoverBoost})`
        ctx.beginPath()
        ctx.moveTo(na.x, na.y)
        ctx.lineTo(nb.x, nb.y)
        ctx.stroke()
        drawn.push([na, nb])
        links += 1
      }
    }

    const packets = packetsRef.current
    if (!reduced && drawn.length && packets.length < 12 && Math.random() < 0.035) {
      const pair = drawn[Math.floor(Math.random() * drawn.length)]
      packets.push({ a: pair[0].id, b: pair[1].id, t: 0, speed: 0.01 + Math.random() * 0.016 })
    }
    for (let i = packets.length - 1; i >= 0; i -= 1) {
      const pk = packets[i]
      if (!reduced) pk.t += pk.speed * energy
      if (pk.t >= 1) {
        packets.splice(i, 1)
        continue
      }
      const na = nodes.find((n) => n.id === pk.a)
      const nb = nodes.find((n) => n.id === pk.b)
      if (!na || !nb) continue
      const x = na.x + (nb.x - na.x) * pk.t
      const y = na.y + (nb.y - na.y) * pk.t
      ctx.beginPath()
      ctx.fillStyle = '#22e9ff'
      ctx.shadowColor = '#e879f9'
      ctx.shadowBlur = 10
      ctx.arc(x, y, 2.1, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    if (searching || locked) {
      const core = nodes.find((n) => n.core) || nodes[16]
      const pass = nodes.find((n) => n.kind === 'pass')
      const fail = nodes.find((n) => n.kind === 'fail')
      if (pass && core && fail) {
        ctx.save()
        ctx.strokeStyle = locked ? 'rgba(232,121,249,0.85)' : 'rgba(77,141,255,0.45)'
        ctx.lineWidth = locked ? 1.8 : 1.2
        ctx.setLineDash([7, 6])
        ctx.lineDashOffset = reduced ? 0 : -time * 48
        ctx.beginPath()
        ctx.moveTo(pass.x, pass.y)
        ctx.quadraticCurveTo(core.x, pass.y * 0.4 + core.y * 0.6, core.x, core.y)
        ctx.quadraticCurveTo(core.x * 0.4 + fail.x * 0.6, fail.y, fail.x, fail.y)
        ctx.stroke()
        ctx.restore()
      }
    }

    const core = nodes.find((n) => n.core)
    if (core) {
      const pulse = 18 + Math.sin(time * 2.2) * 6 + (locked ? 10 : searching ? 4 : 0)
      glow(core.x, core.y, pulse * 4.2, locked ? 'rgba(255,77,157,0.28)' : 'rgba(168,85,247,0.22)')
      ctx.beginPath()
      ctx.strokeStyle = `rgba(232,121,249,${0.35 + (locked ? 0.4 : 0)})`
      ctx.lineWidth = 1.4
      ctx.arc(core.x, core.y, pulse + 8, 0, Math.PI * 2)
      ctx.stroke()
      for (let i = 0; i < (locked ? 3 : 2); i += 1) {
        const ring = 22 + i * 16 + (time * 36 + i * 24) % 78
        ctx.beginPath()
        ctx.strokeStyle = `rgba(255,77,157,${Math.max(0, 0.5 - ring / 150)})`
        ctx.arc(core.x, core.y, ring, 0, Math.PI * 2)
        ctx.stroke()
      }
      const pulseBeat = Math.floor(time * 0.35)
      if (pulseBeat % 2 === 0) {
        const sig = nodes.find((n) => n.kind === 'pass')
        if (sig) {
          const sr = 8 + (time * 50) % 40
          ctx.beginPath()
          ctx.strokeStyle = `rgba(57,255,156,${Math.max(0, 0.35 - sr / 80)})`
          ctx.arc(sig.x, sig.y, sr, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }

    for (const n of nodes) {
      const lit = 0.55 + 0.45 * Math.sin(time * (0.7 + n.freq) + n.phase)
      const r = n.size * (n.core ? 1.15 + Math.sin(time * 2) * 0.12 : 1)
      const hover = hoverRef.current === n.id
      ctx.beginPath()
      ctx.fillStyle = n.color
      ctx.globalAlpha = Math.min(1, n.pulse * lit + (hover ? 0.35 : 0))
      ctx.shadowColor = n.color
      ctx.shadowBlur = hover || n.core ? 16 : 8
      ctx.arc(n.x, n.y, hover ? r + 1.4 : r, 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
    }

    if (searching) {
      const beamX = ((time * 0.22 + pct / 140) % 1.15) * w
      const grad = ctx.createLinearGradient(beamX - 40, 0, beamX + 40, 0)
      grad.addColorStop(0, 'rgba(34,233,255,0)')
      grad.addColorStop(0.5, 'rgba(232,121,249,0.18)')
      grad.addColorStop(1, 'rgba(255,77,157,0)')
      ctx.fillStyle = grad
      ctx.fillRect(beamX - 48, 0, 96, h)
    }

    ctx.save()
    ctx.font = '600 11px JetBrains Mono, monospace'
    ctx.letterSpacing = '3px'
    ctx.fillStyle = 'rgba(57,255,156,0.8)'
    ctx.fillText('PASS', w * 0.12, 28)
    ctx.fillStyle = 'rgba(232,121,249,0.95)'
    ctx.fillText('ALMOST', w * 0.5 - 28, 28)
    ctx.fillStyle = 'rgba(255,77,109,0.85)'
    ctx.fillText('FAIL', w * 0.82, 28)
    ctx.restore()
  }, [])

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let alive = true
    let visible = true
    const start = performance.now()

    const fit = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas._dpr = dpr
      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
    }

    const tick = (now) => {
      if (!alive) return
      if (visible) paint(now - start, reduced)
      if (!reduced) raf = requestAnimationFrame(tick)
    }

    fit()
    paint(0, reduced)
    if (!reduced) raf = requestAnimationFrame(tick)

    const ro = new ResizeObserver(() => {
      fit()
      if (reduced) paint(0, true)
    })
    ro.observe(wrap)

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible && !reduced && alive) {
          cancelAnimationFrame(raf)
          raf = requestAnimationFrame(tick)
        }
      },
      { threshold: 0.08 },
    )
    io.observe(wrap)

    const onMove = (e) => {
      const rect = wrap.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height
      mouseRef.current = { x, y, inside: true }
      const w = rect.width
      const h = rect.height
      const mx = x * w
      const my = y * h
      let best = -1
      let bestD = 18
      for (const n of nodesRef.current) {
        const d = Math.hypot(n.x - mx, n.y - my)
        if (d < bestD) {
          bestD = d
          best = n.id
        }
      }
      hoverRef.current = best
      const node = nodesRef.current[best]
      if (!node) {
        setTip((prev) => (prev ? null : prev))
        return
      }
      const { recipe: rec, scenario: scn, activeDimension: dim } = stateRef.current
      const region = node.kind.toUpperCase()
      let detail = 'Stable test condition'
      if (node.kind === 'almost') {
        detail = rec
          ? `${rec.delayMs}ms window · ${rec.order?.[0] ?? 'boundary'}`
          : 'Hidden conditions discovered here'
      } else if (node.kind === 'fail') {
        detail = rec ? rec.headline : 'Unstable / failing region'
      }
      setTip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        region,
        title: node.core ? 'ALMOST CORE' : `${region} NODE`,
        detail,
        extra: scn ? `${scn.code} · ${dim ? dim.toUpperCase() : 'FIELD'}` : 'PARAMETER FIELD',
      })
    }

    const onLeave = () => {
      mouseRef.current = { x: 0.5, y: 0.5, inside: false }
      hoverRef.current = -1
      setTip(null)
    }

    wrap.addEventListener('pointermove', onMove)
    wrap.addEventListener('pointerleave', onLeave)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onMotion = () => {
      cancelAnimationFrame(raf)
      if (!mq.matches) raf = requestAnimationFrame(tick)
      else paint(0, true)
    }
    mq.addEventListener('change', onMotion)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      wrap.removeEventListener('pointermove', onMove)
      wrap.removeEventListener('pointerleave', onLeave)
      mq.removeEventListener('change', onMotion)
    }
  }, [paint])

  const searching = status === 'scanning' || status === 'minimizing'
  const failProb = status === 'idle' ? 12 : Math.max(12, confidence)

  return (
    <div
      className={`fsv ${searching ? 'is-live' : ''} ${status === 'failed' ? 'is-locked' : ''}`}
      ref={wrapRef}
      role="img"
      aria-label="Live visualization of ALMOST searching the hidden space between PASS and FAIL"
    >
      <canvas ref={canvasRef} className="fsv-canvas" />

      <div className="fsv-hud fsv-hud-tl">
        <span className="fsv-dot" />
        SEARCH SPACE
      </div>
      <div className="fsv-hud fsv-hud-tr">
        <span className="fsv-dot amber" />
        PARAMETER FIELD
      </div>
      <div className="fsv-hud fsv-hud-bl">
        ACTIVE NODES
        <strong>{String(Math.max(NODE_COUNT, tests)).padStart(3, '0')}</strong>
      </div>
      <div className="fsv-hud fsv-hud-br">
        SEARCH CONFIDENCE        
        <strong>{failProb}%</strong>
      </div>
      <div className="fsv-hud fsv-hud-ml">
        BOUNDARY
        <em>{status === 'failed' ? 'LOCKED' : searching ? 'SWEEPING' : 'LATENT'}</em>
      </div>
      <div className="fsv-hud fsv-hud-mr">
        ANALYSIS STATUS
        <strong className={`fsv-state is-${status}`}>{analysisCopy(status)}</strong>
      </div>

      <div className="fsv-banner">
        <span className="fsv-banner-label">{statusCopy(status, phase)}</span>
        {status === 'failed' ? (
          <span className="fsv-conf">CONFIDENCE {confidence}%</span>
        ) : searching ? (
          <span className="fsv-conf dim">{progress}% EXPLORED</span>
        ) : null}
      </div>

      <p className="fsv-story">
        TEST CONDITIONS → SEARCH SPACE → PASS / FAIL EXPLORATION → HIDDEN BOUNDARY → ALMOST
      </p>

      {tip ? (
        <div className="fsv-tip" style={{ left: tip.x, top: tip.y }} role="tooltip">
          <span>{tip.title}</span>
          <strong>{tip.detail}</strong>
          <small>{tip.extra}</small>
        </div>
      ) : null}
    </div>
  )
}
