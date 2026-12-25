import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { motion, MotionConfig, AnimatePresence } from 'framer-motion'
import {
  Layers,
  CalendarDays,
  Columns3,
  Search,
  Bell,
  Plus,
  SlidersHorizontal,
  List as Rows,
  LayoutGrid,
  Check,
  X,
  Download,
  HardDrive,
  RotateCcw,
  Moon,
  Sun,
  CircleAlert,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import {
  sample,
  emptyRelease,
  selectRows,
  upcoming,
  plusDays,
  needsReminder,
  dateText,
  duplicate,
  clashes,
  isWorkspace,
  timeText,
} from './model'
import { IconButton, Modal } from './ui'
import { List, Board, Calendar } from './views'
import { Detail, Editor, Filters, Finder, Schedule, defaults } from './forms'
import { Spotlight } from './Spotlight'
import { ArtViewer } from './Artwork'
import { Brief, Tasks, GraphicsCheck } from './Studio'
import './studio.css'
const key = 'orbit.studio.v1'
const nav = [
  ['Releases', Layers],
  ['Calendar', CalendarDays],
  ['Board', Columns3],
]
function loadData() {
  try {
    const saved = localStorage.getItem(key)
    if (saved !== null) {
      const rows = JSON.parse(saved)
      if (!isWorkspace(rows)) throw Error()
      return { rows }
    }
  } catch {
    return { rows: sample(), protected: true }
  }
  return { rows: sample() }
}
function exportData(data) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'Orbit-releases.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
function App() {
  const [dark, lights] = useState(() => {
    try {
      return localStorage.getItem('orbit.dark') === 'true'
    } catch {
      return false
    }
  })
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    try {
      localStorage.setItem('orbit.dark', String(dark))
    } catch {}
  }, [dark])
  const [initial] = useState(loadData)
  const [data, setData] = useState(initial.rows)
  const [page, go] = useState('Releases'),
    [grid, setGrid] = useState(false)
  const [now, tick] = useState(Date.now),
    [month, setMonth] = useState(new Date())
  const [period, setPeriod] = useState('All'),
    [filters, setFilters] = useState(defaults)
  const [panel, setPanel] = useState(null),
    [toast, tell] = useState(null),
    [warning, warn] = useState(false)
  const close = () => setPanel(panel?.previous ?? null),
    display = (kind, item) =>
      setPanel({ kind, item, previous: panel?.kind === 'Release details' ? panel : null })
  const ops = {
    schedule: (r) => display('Reschedule', r),
    reschedule: (r, date, time = r.time) => {
      const revised = { ...r, date, time }
      const conflicts = clashes(revised, data)
      update(
        revised,
        r.title +
          ' moved to ' +
          dateText(date) +
          ' · ' +
          timeText(time) +
          (conflicts.length ? ' · Slot shared with ' + conflicts[0].title : ''),
        { id: r.id, fields: { date: r.date, time: r.time } },
      )
      setMonth(new Date(date + 'T12:00'))
    },
    move: (r, status) =>
      update({ ...r, status }, r.title + ' moved to ' + status, {
        id: r.id,
        fields: { status: r.status },
      }),
    brief: (r) => display('Release brief', r),
    tasks: (r) => display('Checklist', r),
    clone: (r) => display('New release', duplicate(r)),
    art: (r) => display('Artwork preview', r),
    show: (r) => display('Release details', r),
    edit: (r) => display('Edit release', r),
    add: (preset = {}) =>
      display('New release', { ...emptyRelease(plusDays(Date.now(), 1)), ...preset }),
    remove: (r) => display('Delete release?', r),
  }
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 15000)
    const onFocus = () => tick(Date.now())
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', onFocus)
    }
  }, [])
  useEffect(() => {
    const fn = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (!panel) display('Search releases')
      }
    }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [panel])
  useEffect(() => {
    try {
      if (initial.protected) {
        warn(true)
        return
      }
      localStorage.setItem(key, JSON.stringify(data))
      warn(false)
    } catch {
      warn(true)
    }
  }, [data])
  useEffect(() => {
    if (toast) {
      const id = setTimeout(() => tell(null), 5200)
      return () => clearTimeout(id)
    }
  }, [toast])
  const update = (r, msg, restore) => {
    const prev = data.find((v) => v.id === r.id)
    setData(prev ? data.map((v) => (v.id === r.id ? r : v)) : [...data, r])
    if (msg) tell({ message: msg, restore })
    else if (toast?.restore?.fields.status && prev?.status !== r.status) tell(null)
  }
  const reset = () => {
    setFilters(defaults)
    setPeriod('All')
  }
  const save = (r) => {
    const isNew = panel.kind === 'New release'
    update(r, isNew ? 'Release created' : 'Changes saved')
    if (page === 'Calendar') setMonth(new Date(r.date + 'T12:00'))
    if (
      isNew ||
      !selectRows([r], now, { ...filters, period: page === 'Releases' ? period : 'All' }).length
    )
      reset()
    close()
  }
  const erase = (r) => {
    setData(data.filter((v) => v.id !== r.id))
    setPanel(null)
    tell({ message: 'Release deleted', undo: r })
  }
  const all = selectRows(data, now)
  const alerts = all.filter((r) => needsReminder(r, now))
  const filtered = selectRows(data, now, filters),
    rows = selectRows(data, now, { ...filters, period: page === 'Releases' ? period : 'All' })
  const spotlight = selectRows(rows, now).filter((r) => upcoming(r, now))
  const collection = spotlight.length ? spotlight : selectRows(rows, now)
  const ahead = filtered.filter((r) => upcoming(r, now)).length
  const active = Object.keys(defaults).filter((k) => filters[k] !== defaults[k]).length
  const filterBtn = (
    <button
      aria-label="Filters"
      className={'outline filter ' + (active ? 'on' : '')}
      onClick={() => display('Filters')}
    >
      <SlidersHorizontal size={16} />
      <span>Filters</span>
      {active > 0 && active}
    </button>
  )
  const selected = data.find((r) => r.id === panel?.item?.id)
  const body = () => {
    if (!panel) return
    switch (panel.kind) {
      case 'Reschedule':
        return (
          <Schedule
            item={selected}
            all={data}
            close={close}
            save={(date, time) => {
              ops.reschedule(selected, date, time)
              close()
            }}
          />
        )
      case 'Release brief':
        return <Brief r={selected} close={close} />
      case 'Checklist':
        return (
          <>
            <div className="body miniTasks">
              <div className="summaryRow">
                <img alt="" src={selected.cover} />
                <div>
                  <strong>{selected.title}</strong>
                  <small>{selected.artist}</small>
                </div>
              </div>
              <Tasks r={selected} update={update} />
            </div>
            <div className="foot">
              <button className="outline" onClick={() => ops.show(selected)}>
                View release
              </button>
              <button className="primary" onClick={close}>
                Done
              </button>
            </div>
          </>
        )
      case 'Release details':
        return selected && <Detail r={selected} ops={ops} update={update} now={now} />
      case 'New release':
      case 'Edit release':
        return (
          <Editor
            item={panel.item}
            all={data}
            editing={panel.kind === 'Edit release'}
            save={save}
            close={close}
          />
        )
      case 'Delete release?':
        return (
          <>
            <div className="body">
              Remove <strong>{panel.item.title}</strong> and its launch checklist from this browser?
            </div>
            <div className="foot">
              <button className="outline" onClick={close}>
                Cancel
              </button>
              <button className="primary red" onClick={() => erase(panel.item)}>
                Delete
              </button>
            </div>
          </>
        )
      case 'Filters':
        return (
          <Filters
            filters={filters}
            apply={(v) => {
              setFilters(v)
              close()
            }}
          />
        )
      case 'Search releases':
      case 'Release reminders':
        return (
          <Finder
            alerts={panel.kind === 'Release reminders'}
            rows={panel.kind === 'Release reminders' ? alerts : all}
            ops={ops}
            now={now}
          />
        )
      case 'Studio workspace':
        return (
          <div className="body studio">
            <h3>
              <HardDrive size={18} />
              Local workspace
            </h3>
            <p>
              This browser holds your releases, artwork and checklists. Changes stay on this device.
              All times use your local time zone.
            </p>
            <button className="outline" onClick={() => exportData(data)}>
              <Download size={16} />
              Export releases as JSON
            </button>
            <GraphicsCheck />
          </div>
        )
    }
  }
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            className="brand"
            onClick={() => {
              window.scrollTo({ top: 0, behavior: 'instant' })
              go('Releases')
              reset()
              setGrid(false)
            }}
          >
            <img src="/orbit.svg" alt="" />
            Orbit
          </button>
          <nav>
            {nav.map(([p, Icon]) => (
              <button
                key={p}
                aria-current={p === page ? 'page' : undefined}
                onClick={() => {
                  go(p)
                  window.scrollTo({ top: 0, behavior: 'instant' })
                }}
              >
                {p === page && <motion.span layoutId="tabActive" transition={{ duration: 0.22 }} />}
                <Icon size={18} />
                {p}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="search"
              aria-label="Search releases"
              onClick={() => display('Search releases')}
            >
              <Search size={17} />
              <span>Search releases</span>
              <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
            </button>
            <IconButton
              icon={dark ? Sun : Moon}
              label={dark ? 'Light mode' : 'Dark mode'}
              className="lights"
              onClick={() => lights(!dark)}
            />
            <button
              className="icon bell"
              aria-label={'Release reminders, ' + alerts.length}
              onClick={() => display('Release reminders')}
            >
              <Bell size={20} />
              {alerts.length > 0 && <i />}
            </button>
            <button
              className="avatar"
              aria-label="Studio workspace"
              onClick={() => display('Studio workspace')}
            >
              VP
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {warning && (
          <p role="alert" className="danger">
            Your browser couldn’t save the latest changes. Export your releases from the VP menu
            before leaving.
          </p>
        )}
        {page === 'Releases' && collection.length > 0 && (
          <Spotlight
            key={collection[0].id + period}
            rows={collection}
            past={!spotlight.length}
            ops={ops}
          />
        )}
        <div className="titleRow">
          <h2>{page}</h2>
          {page !== 'Releases' && filterBtn}
          <button className="primary" onClick={() => ops.add()}>
            <Plus size={18} />
            New release
          </button>
        </div>
        {page === 'Releases' && (
          <div className="toolbar">
            <div className="tabs">
              {['All', 'Upcoming', 'Past', 'Needs attention'].map((t, i) => (
                <button
                  key={t}
                  aria-label={
                    i === 3
                      ? 'Needs attention, ' + filtered.filter((r) => needsReminder(r, now)).length
                      : undefined
                  }
                  aria-pressed={t === period}
                  onClick={() => setPeriod(t)}
                >
                  {i === 3 ? (
                    <>
                      <CircleAlert size={17} />
                      <span className="attentionLabel">Needs attention</span>
                    </>
                  ) : (
                    t
                  )}
                  <span>
                    {
                      [
                        filtered.length,
                        ahead,
                        filtered.length - ahead,
                        filtered.filter((r) => needsReminder(r, now)).length,
                      ][i]
                    }
                  </span>
                  {period === t && <motion.i layoutId="underline" transition={{ duration: 0.2 }} />}
                </button>
              ))}
            </div>
            <div className="controls">
              {filterBtn}
              <div className="toggle">
                <IconButton
                  icon={Rows}
                  label="List view"
                  onClick={() => setGrid(false)}
                  aria-pressed={!grid}
                />
                <IconButton
                  icon={LayoutGrid}
                  label="Grid view"
                  onClick={() => setGrid(true)}
                  aria-pressed={grid}
                />
              </div>
            </div>
          </div>
        )}
        {active > 0 && (
          <div className="chips">
            {Object.entries(filters).map(([k, v]) =>
              v !== defaults[k] ? (
                <button key={k} onClick={() => setFilters({ ...filters, [k]: defaults[k] })}>
                  {v}
                  <X size={14} />
                </button>
              ) : null,
            )}
            <button onClick={() => setFilters(defaults)}>Clear filters</button>
          </div>
        )}
        {page === 'Calendar' ? (
          <Calendar {...{ rows, ops, now, month, setMonth }} />
        ) : !rows.length ? (
          <div className="empty">
            <Layers size={28} />
            <h3>{data.length ? 'No matching releases' : 'Plan your first release'}</h3>
            <button className="outline" onClick={data.length ? reset : () => ops.add()}>
              {data.length ? 'Show all releases' : 'New release'}
            </button>
          </div>
        ) : page === 'Board' ? (
          <Board {...{ rows, ops, now, update }} />
        ) : (
          <List
            {...{ rows, grid, ops, now }}
            sort={() =>
              setFilters({
                ...filters,
                sort: filters.sort === 'Oldest first' ? 'Newest first' : 'Oldest first',
              })
            }
          />
        )}
      </main>
      {panel?.kind === 'Artwork preview' ? (
        <ArtViewer release={selected} close={close} />
      ) : (
        panel && (
          <Modal
            key={panel.kind}
            title={panel.kind}
            close={close}
            kind={
              ['Filters', 'Delete release?', 'Studio workspace', 'Reschedule'].includes(panel.kind)
                ? 'compact'
                : ''
            }
          >
            {body()}
          </Modal>
        )
      )}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="toast"
            role="status"
            initial={{ y: 15, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <Check size={18} />
            {toast.message}
            {(toast.undo || toast.restore) && (
              <button
                onClick={() => {
                  if (toast.undo) update(toast.undo)
                  else
                    setData((list) =>
                      list.map((item) =>
                        item.id === toast.restore.id ? { ...item, ...toast.restore.fields } : item,
                      ),
                    )
                  if (page === 'Calendar' && toast.restore?.fields.date)
                    setMonth(new Date(toast.restore.fields.date + 'T12:00'))
                  tell(null)
                }}
              >
                <RotateCcw size={15} />
                Undo
              </button>
            )}
            <IconButton icon={X} label="Dismiss" onClick={() => tell(null)} size={16} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
createRoot(document.querySelector('#root')).render(
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>,
)
