import { useCallback, useEffect, useRef } from 'react'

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

function makeParticles(rand, n) {
  const items = []
  for (let i = 0; i < n; i += 1) {
    const roll = rand()
    let kind = 'almost'
    let hx = 0.5 + (rand() - 0.5) * 0.22
    if (roll < 0.28) {
      kind = 'pass'
      hx = 0.14 + rand() * 0.18
    } else if (roll > 0.78) {
      kind = 'fail'
      hx = 0.74 + rand() * 0.18
    }
    const colors = {
      pass: ['#39ff9c', '#22e9ff', '#4d8dff'],
      almost: ['#a855f7', '#e879f9', '#ff4d9d', '#c084fc'],
      fail: ['#ff4d6d', '#ff4d9d', '#ffb020'],
    }
    const pal = colors[kind]
    items.push({
      kind,
      hx,
      hy: 0.18 + rand() * 0.64,
      vx: (rand() - 0.5) * 0.00035,
      vy: (rand() - 0.5) * 0.0004,
      phase: rand() * Math.PI * 2,
      freq: 0.25 + rand() * 0.55,
      size: 0.7 + rand() * 1.6,
      color: pal[Math.floor(rand() * pal.length)],
      trail: 0,
      migrate: rand(),
    })
  }
  return items
}

export default function HeroField({ status, progress = 0, phase = 'idle' }) {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const particlesRef = useRef(makeParticles(mulberry32(2048), 180))
  const stateRef = useRef({ status, progress, phase })
  stateRef.current = { status, progress, phase }

  const paint = useCallback((t, reduced) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const dpr = canvas._dpr || 1
    const w = canvas.width / dpr
    const h = canvas.height / dpr
    if (w < 8 || h < 8) return

    const { status: st, progress: pct, phase: ph } = stateRef.current
    const searching = st === 'scanning' || st === 'minimizing'
    const locked = st === 'failed'
    const time = reduced ? 0 : t * 0.001
    const energy = searching ? 1.8 : locked ? 1.25 : 0.85

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)

    const bg = ctx.createLinearGradient(0, 0, w, h)
    bg.addColorStop(0, '#050814')
    bg.addColorStop(0.45, '#07061a')
    bg.addColorStop(1, '#0a0614')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, w, h)

    const glow = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }

    glow(w * 0.16, h * 0.5, h * 0.55, 'rgba(57,255,156,0.14)')
    glow(w * 0.5, h * 0.48, h * 0.62, locked ? 'rgba(255,77,157,0.28)' : 'rgba(168,85,247,0.22)')
    glow(w * 0.86, h * 0.5, h * 0.48, 'rgba(255,77,109,0.14)')

    ctx.save()
    ctx.strokeStyle = 'rgba(34,233,255,0.06)'
    ctx.lineWidth = 1
    const drift = (time * 12) % 28
    for (let x = -28 + drift; x < w; x += 28) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = -28 + drift * 0.6; y < h; y += 28) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }
    ctx.restore()

    const cx = w * 0.5
    const cy = h * 0.5
    const corePulse = 14 + Math.sin(time * 2.1) * 4 + (locked ? 8 : searching ? 4 : 0)

    ctx.save()
    ctx.strokeStyle = 'rgba(232,121,249,0.35)'
    ctx.lineWidth = 1.2
    for (let i = 0; i < 3; i += 1) {
      const ring = corePulse + 16 + i * 22 + (time * 28 + i * 18) % 70
      const alpha = Math.max(0, 0.45 - ring / 180)
      ctx.beginPath()
      ctx.strokeStyle = `rgba(232,121,249,${alpha})`
      ctx.arc(cx, cy, ring, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()

    glow(cx, cy, corePulse * 5.2, locked ? 'rgba(255,77,157,0.32)' : 'rgba(168,85,247,0.26)')

    const particles = particlesRef.current
    const pull = ph === 'almost' || ph === 'detect' || ph === 'refine' || locked ? 0.012 : 0

    for (const p of particles) {
      if (!reduced) {
        p.hx += p.vx * energy
        p.hy += p.vy * energy
        if (p.kind === 'pass' && searching && p.migrate > 0.55) p.hx += 0.00018 * energy
        if (p.kind === 'almost' && searching) p.hx += Math.sin(time + p.phase) * 0.00012
        if (p.kind === 'fail' && searching && p.migrate > 0.7) p.hx -= 0.0001
        if (locked && p.kind === 'almost') {
          p.hx += (0.5 - p.hx) * pull
          p.hy += (0.5 - p.hy) * pull
        }
        if (p.hx < 0.04 || p.hx > 0.96) p.vx *= -1
        if (p.hy < 0.08 || p.hy > 0.92) p.vy *= -1
        p.hx = Math.min(0.96, Math.max(0.04, p.hx))
        p.hy = Math.min(0.92, Math.max(0.08, p.hy))
      }
      p.x = p.hx * w + Math.cos(time * p.freq + p.phase) * 4
      p.y = p.hy * h + Math.sin(time * p.freq * 0.8 + p.phase) * 3.5
    }

    const thresh = searching ? 62 : 48
    let links = 0
    ctx.lineWidth = 0.8
    for (let a = 0; a < particles.length && links < 90; a += 6) {
      for (let b = a + 1; b < particles.length && links < 90; b += 1) {
        const pa = particles[a]
        const pb = particles[b]
        const d = Math.hypot(pa.x - pb.x, pa.y - pb.y)
        if (d > thresh || d < 6) continue
        const alpha = (1 - d / thresh) * 0.28
        ctx.strokeStyle =
          pa.kind === 'almost' || pb.kind === 'almost'
            ? `rgba(232,121,249,${alpha})`
            : pa.kind === 'fail'
              ? `rgba(255,77,109,${alpha})`
              : `rgba(57,255,156,${alpha})`
        ctx.beginPath()
        ctx.moveTo(pa.x, pa.y)
        ctx.lineTo(pb.x, pb.y)
        ctx.stroke()
        links += 1
      }
    }

    ctx.strokeStyle = locked ? 'rgba(232,121,249,0.7)' : 'rgba(77,141,255,0.35)'
    ctx.lineWidth = 1.3
    ctx.setLineDash([6, 7])
    ctx.lineDashOffset = reduced ? 0 : -time * 40
    ctx.beginPath()
    ctx.moveTo(w * 0.1, h * 0.52)
    ctx.bezierCurveTo(w * 0.28, h * 0.22, w * 0.38, h * 0.78, cx, cy)
    ctx.bezierCurveTo(w * 0.62, h * 0.22, w * 0.74, h * 0.78, w * 0.9, h * 0.52)
    ctx.stroke()
    ctx.setLineDash([])

    if (searching) {
      const tPos = (time * 0.18) % 1
      const bx = w * 0.1 + tPos * w * 0.8
      const by = h * 0.52 + Math.sin(tPos * Math.PI * 2) * h * 0.12
      ctx.beginPath()
      ctx.fillStyle = '#22e9ff'
      ctx.shadowColor = '#22e9ff'
      ctx.shadowBlur = 12
      ctx.arc(bx, by, 2.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    for (const p of particles) {
      const lit = 0.45 + 0.55 * Math.sin(time * (0.8 + p.freq) + p.phase)
      ctx.beginPath()
      ctx.fillStyle = p.color
      ctx.globalAlpha = Math.min(1, 0.35 + lit * 0.65)
      ctx.shadowColor = p.color
      ctx.shadowBlur = 8
      ctx.arc(p.x, p.y, p.size * (p.kind === 'almost' ? 1.15 : 1), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.shadowBlur = 0
    }

    ctx.beginPath()
    ctx.fillStyle = '#e879f9'
    ctx.shadowColor = '#ff4d9d'
    ctx.shadowBlur = 22
    ctx.arc(cx, cy, 6.5 + Math.sin(time * 2) * 1.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.shadowBlur = 0

    if (searching) {
      const beamX = ((time * 0.16 + pct / 180) % 1.2) * w
      const g = ctx.createLinearGradient(beamX - 36, 0, beamX + 36, 0)
      g.addColorStop(0, 'rgba(34,233,255,0)')
      g.addColorStop(0.5, 'rgba(232,121,249,0.2)')
      g.addColorStop(1, 'rgba(255,77,157,0)')
      ctx.fillStyle = g
      ctx.fillRect(beamX - 40, 0, 80, h)
    }

    ctx.font = '600 11px JetBrains Mono, monospace'
    ctx.fillStyle = 'rgba(57,255,156,0.85)'
    ctx.fillText('PASS', w * 0.08, 22)
    ctx.fillStyle = 'rgba(232,121,249,0.95)'
    ctx.fillText('ALMOST', w * 0.5 - 26, 22)
    ctx.fillStyle = 'rgba(255,77,109,0.85)'
    ctx.fillText('FAIL', w * 0.86, 22)

    ctx.font = '500 9px JetBrains Mono, monospace'
    ctx.fillStyle = 'rgba(196,214,232,0.55)'
    ctx.fillText('TEST CONDITIONS  →  BOUNDARY  →  RECIPE', 12, h - 12)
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
      { threshold: 0.05 },
    )
    io.observe(wrap)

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
      mq.removeEventListener('change', onMotion)
    }
  }, [paint])

  return (
    <div className="hero-field" ref={wrapRef} aria-hidden="true">
      <canvas ref={canvasRef} className="hero-field-canvas" />
    </div>
  )
}
