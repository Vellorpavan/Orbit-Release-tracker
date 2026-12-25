import React, { useState, useRef } from 'react'
import { Box, Check, Clipboard, ChevronDown, CalendarClock } from 'lucide-react'
import { motion } from 'framer-motion'
import { stages, tasksDone, checklist, releaseBrief, clashes } from './model'
import { Badge } from './ui'
export function StageMenu({ r, now, ops }) {
  return (
    <label className="stageMenu">
      <Badge r={r} now={now} />
      <ChevronDown size={13} />
      <select
        aria-label={'Change status for ' + r.title}
        value={r.status}
        onChange={(e) => ops.move(r, e.target.value)}
      >
        {stages.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  )
}
export function Progress({ r, open }) {
  const n = tasksDone(r)
  return (
    <button
      className={'checkMeter' + (n === checklist.length ? ' complete' : '')}
      aria-label={'Checklist for ' + r.title + ', ' + n + ' of ' + checklist.length + ' complete'}
      title={checklist.find((_, i) => !r.done[i]) || 'Checklist complete'}
      onClick={() => open(r)}
    >
      <span>
        {checklist.map((t, i) => (
          <i key={t} className={r.done[i] ? 'marked' : ''} />
        ))}
      </span>
      {n}/{checklist.length}
    </button>
  )
}
export function Tasks({ r, update }) {
  const count = tasksDone(r)
  return (
    <div className="tasks">
      <div className="ready">
        <h3>Launch checklist</h3>
        <span aria-live="polite">
          {count === checklist.length ? 'All done' : count + ' of ' + checklist.length}
        </span>
      </div>
      <div
        className="track"
        role="progressbar"
        aria-label="Launch readiness"
        aria-valuenow={count}
        aria-valuemin={0}
        aria-valuemax={checklist.length}
      >
        <motion.i
          animate={{ width: (count / checklist.length) * 100 + '%' }}
          transition={{ duration: 0.28 }}
        />
      </div>
      {checklist.map((name, i) => (
        <label className="task" key={name}>
          <input
            type="checkbox"
            checked={r.done[i]}
            onChange={() => update({ ...r, done: r.done.map((v, j) => (i === j ? !v : v)) })}
          />
          <span className="taskLabel">{name}</span>
        </label>
      ))}
    </div>
  )
}
export function Brief({ r, close }) {
  const [result, set] = useState('')
  const ref = useRef()
  const brief = releaseBrief(r)
  async function copy() {
    try {
      set('Copying…')
      await navigator.clipboard.writeText(brief)
      set('Copied')
    } catch {
      ref.current.focus()
      ref.current.select()
      set('Select Copy from the text menu.')
    }
  }
  return (
    <>
      <div className="body">
        <textarea className="brief" ref={ref} readOnly aria-label="Release brief" value={brief} />
        <small role="status">{result === 'Copied' ? 'Brief copied to clipboard.' : result}</small>
      </div>
      <div className="foot">
        <button className="outline" onClick={close}>
          Done
        </button>
        <button className="primary" onClick={copy}>
          {result === 'Copied' ? <Check size={16} /> : <Clipboard size={16} />}Copy brief
        </button>
      </div>
    </>
  )
}
export function Collision({ item, all }) {
  const hits = clashes(item, all)
  if (!hits.length) return null
  const matches = hits.map((h) => h.title).join(', ')
  return (
    <div role="status" className="conflict">
      <CalendarClock size={18} />
      <span>
        <b>Shared launch slot</b> {matches} {hits.length === 1 ? 'is' : 'are'} scheduled for the
        same time on{' '}
        {item.platforms.filter((p) => hits.some((h) => h.platforms.includes(p))).join(', ')}.
      </span>
    </div>
  )
}

export function GraphicsCheck() {
  const [message, show] = useState('')
  const [testing, set] = useState(false)
  const abort = useRef(null)
  React.useEffect(() => () => abort.current?.abort(), [])
  async function check() {
    const control = new AbortController()
    abort.current = control
    set(true)
    show('Rendering the reel and vinyl…')
    try {
      const { checkGraphics } = await import('./check')
      const result = await checkGraphics(control.signal)
      if (!control.signal.aborted) show(result)
    } catch {
      show('Couldn’t finish the WebGL 2 check. Try again after reloading.')
    } finally {
      set(false)
    }
  }
  return (
    <div className="gpuTest">
      <button className="outline" disabled={testing} onClick={check}>
        <Box size={16} />
        {testing ? 'Checking…' : 'Test 3D rendering'}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  )
}
