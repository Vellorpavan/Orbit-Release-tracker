import React, { useState, useEffect } from 'react'
import {
  Check,
  CalendarPlus,
  Pencil,
  Plus,
  Trash2,
  ImagePlus,
  Search,
  CalendarDays,
  ClipboardList,
} from 'lucide-react'
import {
  dateText,
  timeText,
  remaining,
  checklist,
  tasksDone,
  channels,
  types,
  stages,
  covers,
  matches,
  overdue,
  plusDays,
  validTime,
} from './model'
import { Select, Logo, Type, Badge, Platforms, download } from './ui'
import { Tasks, Collision } from './Studio'
import { Artwork } from './Artwork'

function Timer({ r }) {
  const [now, tick] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="timer">{remaining(r, now)}</span>
}
export function Detail({ r, ops, update, now }) {
  return (
    <>
      <div className="body detail">
        <div className="feature">
          <Artwork release={r} />
          <div>
            <Type value={r.type} />
            <h2>{r.title}</h2>
            <p>{r.artist}</p>
          </div>
        </div>
        <div className="dateLine">
          <CalendarDays size={16} />
          {dateText(r.date)} · {timeText(r.time)}
          <Timer r={r} />
        </div>
        <div className="split align">
          <Select
            label="Status"
            value={r.status}
            values={stages}
            onChange={(status) => update({ ...r, status })}
          />
          <div className="field">
            Platforms
            <Platforms r={r} />
          </div>
        </div>
        {r.notes && <p className="notes">{r.notes}</p>}
        <Tasks r={r} update={update} />
      </div>
      <div className="foot">
        <button className="icon danger" onClick={() => ops.remove(r)} aria-label="Delete release">
          <Trash2 size={18} />
        </button>
        <button className="outline briefBtn" onClick={() => ops.brief(r)}>
          <ClipboardList size={16} />
          Brief
        </button>
        <button className="outline calBtn" aria-label="Add to calendar" onClick={() => download(r)}>
          <CalendarPlus size={16} />
          <span className="wide">Add to calendar</span>
          <span className="shortLabel">Calendar</span>
        </button>
        <button className="primary" onClick={() => ops.edit(r)}>
          <Pencil size={15} />
          Edit<span className="wide"> release</span>
        </button>
      </div>
    </>
  )
}
export function Editor({ item, save, close, editing, all }) {
  const [r, set] = useState(item)
  const [err, error] = useState('')
  const [busy, loading] = useState(false)
  const change = (k, v) => set((prev) => ({ ...prev, [k]: v }))
  const field = (k, label, type = 'text') => (
    <label className="field">
      {label}
      <input
        type={type}
        required
        maxLength={70}
        {...(k === 'title' ? { 'data-focus': true } : {})}
        value={r[k]}
        onChange={(e) => change(k, e.target.value)}
      />
    </label>
  )
  async function upload(file) {
    if (!file) return
    error('')
    loading(true)
    try {
      if (!['image/webp', 'image/png', 'image/jpeg'].includes(file.type)) throw Error()
      if (file.size > 12000000) throw Error('Choose an image smaller than 12 MB.')
      const image = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      const scale = Math.min(1, 1000 / Math.max(image.width, image.height))
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
      image.close()
      change('cover', canvas.toDataURL('image/webp', 0.83))
    } catch (e) {
      error(file.size > 12000000 ? e.message : 'Choose a valid JPEG, PNG or WebP file.')
    } finally {
      loading(false)
    }
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (busy) return
        if (!r.title.trim() || !r.artist.trim()) {
          error('Enter a title and artist or director.')
          return
        }
        if (!validTime(r.date, r.time)) {
          error('Check the release date and time.')
          return
        }
        save({ ...r, title: r.title.trim(), artist: r.artist.trim() })
      }}
    >
      <div className="body fields">
        <div className="coverChoice">
          <img src={r.cover} alt="Selected artwork" />
          <div>
            <div className="ready">
              <b>Cover art</b>
              <label className="upload">
                <ImagePlus size={15} />
                Upload
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={busy}
                  onChange={(e) => {
                    upload(e.target.files[0])
                    e.target.value = ''
                  }}
                />
              </label>
            </div>
            <div className="swatches">
              {covers.map((src, i) => (
                <button
                  disabled={busy}
                  aria-label={'Cover ' + (i + 1)}
                  aria-pressed={r.cover === src}
                  type="button"
                  key={src}
                  onClick={() => change('cover', src)}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          </div>
        </div>
        {field('title', 'Release title')}
        {field('artist', 'Artist or director')}
        <div className="split">
          <Select label="Type" value={r.type} values={types} onChange={(v) => change('type', v)} />
          <Select
            label="Status"
            value={r.status}
            values={stages}
            onChange={(v) => change('status', v)}
          />
        </div>
        <div className="split">
          {field('date', 'Release date', 'date')}
          {field('time', 'Local time', 'time')}
        </div>
        <div className="field">
          Platforms
          <div className="choices">
            {channels.map((c) => {
              const picked = r.platforms.includes(c)
              return (
                <button
                  type="button"
                  aria-label={c}
                  aria-pressed={picked}
                  key={c}
                  onClick={() =>
                    change(
                      'platforms',
                      picked ? r.platforms.filter((p) => p !== c) : [...r.platforms, c],
                    )
                  }
                >
                  <Logo name={c} />
                  {c}
                  {picked && <Check size={13} />}
                </button>
              )
            })}
          </div>
        </div>
        <Collision item={r} all={all} />
        <label className="field">
          Notes (optional)
          <textarea
            rows="2"
            value={r.notes}
            maxLength={2000}
            onChange={(e) => change('notes', e.target.value)}
          />
        </label>
        {err && (
          <div role="alert" className="danger">
            {err}
          </div>
        )}
      </div>
      <div className="foot">
        <button type="button" className="outline" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={busy}>
          {editing ? 'Save changes' : 'Create release'}
        </button>
      </div>
    </form>
  )
}
export const defaults = { type: '', status: '', platform: '', sort: 'Next first' }
export function Filters({ filters, apply }) {
  const [form, set] = useState(filters)
  return (
    <>
      <div className="body fields">
        {[
          ['type', 'Type', types, 'All types'],
          ['status', 'Status', stages, 'All statuses'],
          ['platform', 'Platform', channels, 'All platforms'],
          ['sort', 'Sort by', ['Next first', 'Newest first', 'Oldest first', 'Title']],
        ].map(([key, label, values, placeholder]) => (
          <Select
            key={key}
            label={label}
            values={values}
            placeholder={placeholder}
            value={form[key]}
            onChange={(val) => set({ ...form, [key]: val })}
          />
        ))}
      </div>
      <div className="foot">
        <button className="outline" onClick={() => apply(defaults)}>
          Reset
        </button>
        <button className="primary" onClick={() => apply(form)}>
          Apply filters
        </button>
      </div>
    </>
  )
}
export function Finder({ rows, ops, now, alerts }) {
  const [query, set] = useState('')
  const found = rows.filter((r) => matches(r, query))
  const [active, highlight] = useState(0)
  const index = Math.min(active, found.length - 1)
  function navigate(e) {
    if (!found.length || e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault()
      ops.show(found[index])
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const n = (index + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length
    highlight(n)
    document.getElementById('result-' + n)?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <div className="body finder">
      {!alerts && (
        <label>
          <Search size={19} />
          <input
            aria-label="Search releases"
            data-focus
            placeholder="Title, artist, status or platform…"
            value={query}
            onChange={(e) => {
              highlight(0)
              set(e.target.value)
            }}
            onKeyDown={navigate}
            aria-describedby="findHelp"
          />
        </label>
      )}
      {!alerts && (
        <div id="findHelp" className="findHelp">
          <span role="status">
            {found.length} {found.length === 1 ? 'result' : 'results'}
            {index >= 0 && <span className="sr">, {found[index].title} selected</span>}
          </span>
          <span>↑ ↓ to select · Enter to open</span>
        </div>
      )}
      {!alerts && !query && (
        <button onClick={() => ops.add()}>
          <Plus size={17} />
          New release
        </button>
      )}
      {found.map((r, i) => (
        <button
          key={r.id}
          className={!alerts && index === i ? 'highlighted' : ''}
          id={'result-' + i}
          onClick={() => ops.show(r)}
        >
          <img src={r.cover} alt="" />
          <span>
            <strong>{r.title}</strong>
            <small>
              {alerts
                ? (overdue(r, now) ? 'Past due' : dateText(r.date)) +
                  ' · ' +
                  (checklist.length - tasksDone(r)) +
                  (checklist.length - tasksDone(r) === 1 ? ' task left' : ' tasks left')
                : r.artist + ' · ' + dateText(r.date)}
            </small>
          </span>
          <Badge r={r} now={now} />
        </button>
      ))}
      {!found.length && (
        <p>
          {alerts
            ? 'No overdue releases or unfinished checklists due in the next 7 days.'
            : 'No matches. Try another title or artist.'}
        </p>
      )}
    </div>
  )
}

export function Schedule({ item, all, save, close }) {
  const [date, changeDate] = useState(item.date)
  const [time, changeTime] = useState(item.time)
  const valid = validTime(date, time)
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) save(date, time)
      }}
    >
      <div className="body fields">
        <div className="summaryRow">
          <img src={item.cover} alt="" />
          <div>
            <strong>{item.title}</strong>
            <small>
              {dateText(item.date)} · {timeText(item.time)}
            </small>
          </div>
        </div>
        <div className="split">
          <label className="field">
            Release date
            <input required type="date" value={date} onChange={(e) => changeDate(e.target.value)} />
          </label>
          <label className="field">
            Local time
            <input required type="time" value={time} onChange={(e) => changeTime(e.target.value)} />
          </label>
        </div>
        <div className="quickDates">
          {[
            [0, 'Today'],
            [1, 'Tomorrow'],
            [7, 'In a week'],
          ].map(([n, label]) => (
            <button
              type="button"
              key={n}
              aria-pressed={date === plusDays(Date.now(), n)}
              onClick={() => changeDate(plusDays(Date.now(), n))}
            >
              {label}
            </button>
          ))}
        </div>
        {valid ? (
          <Collision item={{ ...item, date, time }} all={all} />
        ) : (
          <small role="alert">Choose a valid local date and time.</small>
        )}
      </div>
      <div className="foot">
        <button type="button" className="outline" onClick={close}>
          Cancel
        </button>
        <button className="primary" disabled={!valid || (date === item.date && time === item.time)}>
          Reschedule
        </button>
      </div>
    </form>
  )
}
