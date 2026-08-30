import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import AmbientBackground from './components/AmbientBackground.jsx'
import DashboardHeader from './components/DashboardHeader.jsx'
import HeroSection from './components/HeroSection.jsx'
import ConditionPanel from './components/ConditionPanel.jsx'
import EngineScanner from './components/EngineScanner.jsx'
import SearchProgress from './components/SearchProgress.jsx'
import FailureSpaceVisualization from './components/FailureSpaceVisualization.jsx'
import FailureResult from './components/FailureResult.jsx'
import TestHistory from './components/TestHistory.jsx'
import AnalysisTimeline from './components/AnalysisTimeline.jsx'
import FailureProbability from './components/FailureProbability.jsx'
import TerminalLog from './components/TerminalLog.jsx'
import { derivePhase, intensityDepth } from './searchPhases.js'

export const SCENARIOS = [
  {
    id: 'cart-race',
    code: 'SCN-01',
    name: 'Concurrent checkout race',
    target: 'checkout-service',
    description: 'Two sessions reserve the last unit at nearly the same time. PASS until charge and inventory commit overlap.',
  },
  {
    id: 'token-refresh',
    code: 'SCN-02',
    name: 'Flaky session refresh',
    target: 'auth-gateway',
    description: 'Token refresh collides with an in-flight request. Most timings PASS; a narrow delay window FAIL.',
  },
  {
    id: 'retry-cancel',
    code: 'SCN-03',
    name: 'Retry vs cancel collision',
    target: 'jobs-worker',
    description: 'A cancelled job still retries if the abort signal arrives after the worker has already dispatched.',
  },
  {
    id: 'write-load',
    code: 'SCN-04',
    name: 'File write under load',
    target: 'artifact-store',
    description: 'Append-only writes look stable until concurrent flush + fsync reorder under elevated load.',
  },
]

export const INTENSITIES = [
  { id: 'quick', label: 'Quick', tests: 42, durationMs: 7200, hint: '~7s · 42 probes' },
  { id: 'standard', label: 'Standard', tests: 96, durationMs: 12800, hint: '~13s · 96 probes' },
  { id: 'deep', label: 'Deep', tests: 168, durationMs: 18800, hint: '~19s · 168 probes' },
]

const DIMENSIONS = [
  { id: 'input', label: 'Input Mutation', short: 'INPUT' },
  { id: 'timing', label: 'Timing Jitter', short: 'TIMING' },
  { id: 'order', label: 'Order Permutation', short: 'ORDER' },
  { id: 'load', label: 'Load Pressure', short: 'LOAD' },
]

const RECIPES = {
  'cart-race': {
    headline: 'PASS → FAIL when inventory reserve and charge interleave.',
    input: 'sku=NEAR-LAST&qty=1&session=A|B',
    delayMs: 47,
    order: ['reserveInventory', 'chargeCard', 'commitOrder'],
    load: '12 concurrent checkout sessions',
    minimizedFrom: 88,
  },
  'token-refresh': {
    headline: 'Expired access token + overlapping refresh produces a 401 that never retries.',
    input: 'user=demo.dev&scope=read,write&stale=true',
    delayMs: 31,
    order: ['attachBearer', 'refreshToken', 'retryOriginal'],
    load: '4 parallel API clients',
    minimizedFrom: 74,
  },
  'retry-cancel': {
    headline: 'Abort arrives after dispatch; worker retries a cancelled job id.',
    input: 'jobId=batch-4401&op=export&signal=abort',
    delayMs: 86,
    order: ['enqueue', 'dispatch', 'cancel', 'retry'],
    load: 'queue depth 240 · 8 workers',
    minimizedFrom: 121,
  },
  'write-load': {
    headline: 'Concurrent fsync reorders appends; reader observes a torn record.',
    input: 'path=/tmp/almost.log&mode=append&bytes=4096',
    delayMs: 12,
    order: ['write', 'flush', 'fsync', 'readTail'],
    load: '64 writers · 3 readers',
    minimizedFrom: 156,
  },
}

const SEED_HISTORY = [
  {
    id: 'h-seed-1',
    at: '09:14:22',
    scenario: 'Flaky session refresh',
    intensity: 'Quick',
    tests: 42,
    outcome: 'FAIL',
    recipeSummary: 'delay 31ms · refreshToken before retryOriginal',
  },
  {
    id: 'h-seed-2',
    at: '09:02:08',
    scenario: 'File write under load',
    intensity: 'Deep',
    tests: 168,
    outcome: 'PASS',
    recipeSummary: 'No FAIL in budget — widen load or jitter',
  },
]

const INPUT_MUTATIONS = [
  'qty=1',
  'qty=3&coupon=NEAR',
  'sku=LAST-1',
  'stale=true',
  'bytes=4096',
  'signal=abort',
  'session=A|B',
]
const DELAYS = [8, 12, 19, 31, 47, 63, 86, 110]
const ORDERS = [
  'reserve → charge → commit',
  'refresh → attach → retry',
  'enqueue → cancel → dispatch',
  'write → fsync → flush',
  'readTail → write → fsync',
]
const LOADS = ['2 sessions', '8 workers', '12 checkouts', '64 writers', 'queue 240']

function nowStamp() {
  return new Date().toLocaleTimeString('en-GB', { hour12: false })
}

function pad(n) {
  return String(n).padStart(4, '0')
}

function randomOf(list) {
  return list[Math.floor(Math.random() * list.length)]
}

function formatRecipeText(scenario, recipe) {
  return [
    'ALMOST FAILURE RECIPE',
    `scenario: ${scenario.name}`,
    `target:   ${scenario.target}`,
    `input:    ${recipe.input}`,
    `delay:    ${recipe.delayMs}ms`,
    `order:    [${recipe.order.join(', ')}]`,
    `load:     ${recipe.load}`,
    `minimized from ${recipe.minimizedFrom} failing combinations`,
  ].join('\n')
}

const INITIAL_LEVELS = { input: 8, timing: 8, order: 8, load: 8 }

export default function App() {
  const [scenarioId, setScenarioId] = useState('cart-race')
  const [intensityId, setIntensityId] = useState('standard')
  const [status, setStatus] = useState('idle')
  const [tests, setTests] = useState(0)
  const [failures, setFailures] = useState(0)
  const [progress, setProgress] = useState(0)
  const [activeDimension, setActiveDimension] = useState(null)
  const [levels, setLevels] = useState(INITIAL_LEVELS)
  const [logs, setLogs] = useState([
    { t: nowStamp(), kind: 'sys', text: 'ALMOST engine idle — select a scenario and start search.' },
  ])
  const [recipe, setRecipe] = useState(null)
  const [history, setHistory] = useState(SEED_HISTORY)
  const [copied, setCopied] = useState(false)
  const [section, setSection] = useState('dashboard')

  const runningRef = useRef(false)
  const timersRef = useRef([])

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId],
  )
  const intensity = useMemo(
    () => INTENSITIES.find((i) => i.id === intensityId) ?? INTENSITIES[1],
    [intensityId],
  )

  const pushLog = useCallback((kind, text) => {
    setLogs((prev) => {
      const next = [...prev, { t: nowStamp(), kind, text }]
      return next.slice(-80)
    })
  }, [])

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => clearTimeout(id))
    timersRef.current = []
  }, [])

  const stopSearch = useCallback(() => {
    runningRef.current = false
    clearTimers()
    setStatus('idle')
    setActiveDimension(null)
    setProgress(0)
    pushLog('sys', 'Search aborted by operator.')
  }, [clearTimers, pushLog])

  const startSearch = useCallback(() => {
    clearTimers()
    runningRef.current = true
    setCopied(false)
    setRecipe(null)
    setFailures(0)
    setTests(0)
    setProgress(0)
    setStatus('scanning')
    setLevels({ input: 18, timing: 14, order: 12, load: 16 })
    const { tests: budget, durationMs } = intensity
    setLogs([{ t: nowStamp(), kind: 'sys', text: `initializing failure engine · target ${scenario.target}` }])
    pushLog('scan', `loading test environment · intensity ${intensity.label}`)
    pushLog('scan', `parameter space: 4 dimensions · budget ${budget} probes`)
    pushLog('scan', `exploring input, timing, order, load for ${scenario.name}.`)

    const tick = Math.max(55, Math.floor(durationMs / budget))
    const failAt = Math.floor(budget * 0.72)
    const dims = DIMENSIONS.map((d) => d.id)

    for (let i = 1; i <= budget; i += 1) {
      const id = setTimeout(() => {
        if (!runningRef.current) return

        const dim = dims[(i + Math.floor(Math.random() * 3)) % dims.length]
        setActiveDimension(dim)
        setTests(i)
        setProgress(Math.min(100, Math.round((i / budget) * 100)))
        setLevels((prev) => ({
          ...prev,
          [dim]: Math.min(100, prev[dim] + 4 + Math.random() * 10),
        }))

        if (i % 11 === 0) {
          pushLog('scan', `evaluating condition ${i}/${budget}`)
        }

        if (i === failAt) {
          setFailures(1)
          setStatus('minimizing')
          pushLog('fail', `FAIL ${pad(i)} — intermittent mismatch on ${dim}.`)
          pushLog('min', 'Minimizing delay window and permutation set…')
          return
        }

        if (i > failAt && i % 7 === 0) {
          pushLog('min', `Shrink step ${i - failAt}: dropping unused ${dim} variants.`)
          return
        }

        if (i % 3 === 0) {
          const line =
            dim === 'input'
              ? `PROBE input ${randomOf(INPUT_MUTATIONS)}`
              : dim === 'timing'
                ? `PROBE timing jitter +${randomOf(DELAYS)}ms`
                : dim === 'order'
                  ? `PROBE order ${randomOf(ORDERS)}`
                  : `PROBE load ${randomOf(LOADS)}`
          pushLog(i % 9 === 0 ? 'pass' : 'scan', `${i % 9 === 0 ? `PASS ${pad(i)}` : line}`)
        }
      }, i * tick)
      timersRef.current.push(id)
    }

    const doneId = setTimeout(() => {
      if (!runningRef.current) return
      runningRef.current = false
      const found = RECIPES[scenario.id]
      setTests(budget)
      setProgress(100)
      setFailures(1)
      setStatus('failed')
      setActiveDimension(null)
      setRecipe(found)
      setLevels({ input: 72, timing: 88, order: 81, load: 64 })
      pushLog('lock', `ALMOST condition identified — delay ${found.delayMs}ms`)
      pushLog('lock', `RECIPE locked — reproducible FAIL · failure explanation generated.`)
      setHistory((prev) => [
        {
          id: `h-${Date.now()}`,
          at: nowStamp(),
          scenario: scenario.name,
          intensity: intensity.label,
          tests: budget,
          outcome: 'FAIL',
          recipeSummary: `delay ${found.delayMs}ms · ${found.order.join(' → ')}`,
        },
        ...prev,
      ])
    }, durationMs + 220)
    timersRef.current.push(doneId)
  }, [clearTimers, intensity, pushLog, scenario])

  useEffect(() => () => clearTimers(), [clearTimers])

  const copyRecipe = useCallback(async () => {
    if (!recipe) return
    const text = formatRecipeText(scenario, recipe)
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      pushLog('sys', 'Failure recipe copied to clipboard.')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      pushLog('sys', 'Clipboard unavailable — recipe is still on screen.')
    }
  }, [pushLog, recipe, scenario])

  const searching = status === 'scanning' || status === 'minimizing'
  const phase = derivePhase(status, progress)
  const depth = intensityDepth(intensity.id)

  const confidence = useMemo(() => {
    if (status === 'failed') return 94.2
    if (status === 'minimizing') return Math.min(92, 58 + Math.round(progress * 0.32))
    if (status === 'scanning') return Math.max(8, Math.round(progress * 0.55))
    return 0
  }, [progress, status])

  const onNavigate = useCallback((id) => {
    setSection(id)
    const el = document.getElementById(id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <div className={`app ${searching ? 'is-searching' : ''} ${status === 'failed' ? 'is-failed' : ''}`}>
      <AmbientBackground searching={searching} failed={status === 'failed'} />

      <DashboardHeader
        status={status}
        tests={tests}
        failures={failures}
        section={section}
        onNavigate={onNavigate}
      />

      <HeroSection
        status={status}
        tests={tests}
        confidence={confidence}
        recipe={recipe}
        budget={intensity.tests}
        progress={progress}
        phase={phase}
      />

      <div className="layout">
        <ConditionPanel
          scenarios={SCENARIOS}
          scenarioId={scenarioId}
          onScenario={setScenarioId}
          intensities={INTENSITIES}
          intensityId={intensityId}
          onIntensity={setIntensityId}
          status={status}
          searching={searching}
          onStart={startSearch}
          onStop={stopSearch}
        />

        <div className="layout-main">
          <SearchProgress
            status={status}
            progress={progress}
            tests={tests}
            failures={failures}
            budget={intensity.tests}
            confidence={confidence}
            depth={depth}
            phase={phase}
          />
          <section className="panel landscape-panel fsv-host">
            <div className="panel-head landscape-head">
              <div>
                <span className="panel-kicker">Failure visualization</span>
                <h2>Condition landscape — PASS → ALMOST → FAIL</h2>
              </div>
              <div className="legend">
                <span className="leg pass">PASS</span>
                <span className="leg almost">ALMOST</span>
                <span className="leg fail">FAIL</span>
              </div>
            </div>
            <FailureSpaceVisualization
              status={status}
              progress={progress}
              confidence={confidence}
              tests={tests}
              recipe={recipe}
              scenario={scenario}
              activeDimension={activeDimension}
              phase={phase}
            />
          </section>
          <div className="command-deck">
            <AnalysisTimeline phase={phase} />
            <FailureProbability
              status={status}
              progress={progress}
              confidence={confidence}
              phase={phase}
            />
            <TerminalLog
              logs={logs}
              phase={phase}
              tests={tests}
              budget={intensity.tests}
              status={status}
            />
          </div>
          <EngineScanner
            status={status}
            activeDimension={activeDimension}
            levels={levels}
            logs={logs}
            tests={tests}
          />
        </div>
      </div>

      <div className="layout-bottom">
        <FailureResult
          visible={status === 'failed' && Boolean(recipe)}
          scenario={scenario}
          recipe={recipe}
          copied={copied}
          onCopy={copyRecipe}
        />
        <TestHistory entries={history} />
      </div>
    </div>
  )
}
