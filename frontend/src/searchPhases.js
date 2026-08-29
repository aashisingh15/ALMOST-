export const PHASE_COPY = {
  idle: {
    id: 'idle',
    banner: 'READY TO SEARCH',
    headline: 'Standby — waiting for SEARCH FAILURE SPACE',
    line: 'engine idle — select a scenario and start search',
  },
  init: {
    id: 'init',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Initialize search',
    line: 'initializing failure engine',
  },
  load: {
    id: 'load',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Explore conditions',
    line: 'loading test conditions',
  },
  pass: {
    id: 'pass',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Scan PASS region',
    line: 'scanning PASS region',
  },
  boundary: {
    id: 'boundary',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Scan boundary',
    line: 'exploring parameter space at the PASS/FAIL edge',
  },
  almost: {
    id: 'almost',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Explore ALMOST region',
    line: 'exploring ALMOST region',
  },
  detect: {
    id: 'detect',
    banner: 'SCANNING FAILURE SPACE...',
    headline: 'Detect suspicious condition',
    line: 'boundary candidate detected',
  },
  refine: {
    id: 'refine',
    banner: 'CONVERGING ON ALMOST...',
    headline: 'Refine boundary',
    line: 'refining search — shrinking delay and permutation set',
  },
  explained: {
    id: 'explained',
    banner: 'BOUNDARY DETECTED',
    headline: 'Failure explanation generated',
    line: 'ALMOST condition identified — failure explanation generated',
  },
}

export function derivePhase(status, progress) {
  if (status === 'idle') return 'idle'
  if (status === 'failed') return 'explained'
  if (status === 'minimizing') return progress < 88 ? 'detect' : 'refine'
  if (progress < 7) return 'init'
  if (progress < 18) return 'load'
  if (progress < 36) return 'pass'
  if (progress < 50) return 'boundary'
  if (progress < 68) return 'almost'
  return 'detect'
}

export function intensityDepth(intensityId) {
  if (intensityId === 'quick') return 4
  if (intensityId === 'deep') return 12
  return 8
}

/** Timeline steps map onto real search status — never skip to FAIL without a locked recipe. */
export const TIMELINE_STEPS = [
  { id: 'loaded', label: 'TEST LOADED' },
  { id: 'explored', label: 'CONDITIONS EXPLORED' },
  { id: 'boundary', label: 'BOUNDARY SEARCH' },
  { id: 'almost', label: 'ALMOST CONDITION' },
  { id: 'explain', label: 'FAILURE EXPLANATION' },
]

function currentTimelineId(phase) {
  if (phase === 'idle') return null
  if (phase === 'init' || phase === 'load') return 'loaded'
  if (phase === 'pass') return 'explored'
  if (phase === 'boundary') return 'boundary'
  if (phase === 'almost' || phase === 'detect' || phase === 'refine') return 'almost'
  if (phase === 'explained') return 'explain'
  return 'loaded'
}

export function stepStatus(phase, step) {
  const current = currentTimelineId(phase)
  if (phase === 'idle') return 'future'
  if (phase === 'explained') return 'done'
  if (step.id === current) return 'current'
  const order = ['loaded', 'explored', 'boundary', 'almost', 'explain']
  const ci = order.indexOf(current)
  const si = order.indexOf(step.id)
  if (si < ci) return 'done'
  return 'future'
}

export function boundaryT(status, progress) {
  if (status === 'idle') return 0.22
  if (status === 'failed') return 0.62
  return Math.min(0.72, 0.18 + (progress / 100) * 0.5)
}
