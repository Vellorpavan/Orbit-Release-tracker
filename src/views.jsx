import React, { useState, useRef } from 'react'
import { Progress, StageMenu } from './Studio'
import { motion } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Plus,
  CheckCheck,
  ArrowUpDown,
  CalendarClock,
  ArrowRightLeft,
  List as Rows,
} from 'lucide-react'
import { dateText, dayKey, calendarDays, tasksDone, checklist, stages, timeText } from './model'
import { Type, Badge, IconButton, Actions, Platforms } from './ui'

export function List({ rows, grid, ops, sort, now }) {
  return (
    <div className={grid ? 'cards' : 'releaseTable'}>
      {!grid && (
        <div className="tableHead rowLayout">
          <span>Release</span>
          <span>Type</span>
          <button onClick={sort}>
            Release date <ArrowUpDown size={14} />
          </button>
          <span>Platforms</span>
          <span>Checklist</span>
          <span>Status</span>
        </div>
      )}
      {rows.map((r) => (
        <motion.article
          key={r.id}
          layout={grid ? 'position' : false}
          transition={{ duration: 0.16 }}
          className="record rowLayout"
        >
          <button className="identity" onClick={() => ops.show(r)}>
            <img src={r.cover} alt="" />
            <span>
              <strong>{r.title}</strong>
              <small>{r.artist}</small>
            </span>
          </button>
          <Type value={r.type} />
          <span className="date">{dateText(r.date)}</span>
          <Platforms r={r} />
          <Progress r={r} open={ops.tasks} />
          <StageMenu {...{ r, now, ops }} />
          <Actions r={r} {...ops} />
        </motion.article>
      ))}
    </div>
  )
}
export function Board({ rows, ops }) {
  const [over, setOver] = useState('')
  const drag = useRef(null)
  const moved = useRef(false)
  // Capture the mouse so the gesture survives crossing a board column.
  // Touch users can scroll normally and move a card with its dedicated picker.
  function begin(e) {
    moved.current = false
    if (e.pointerType === 'touch' || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  function destination(e) {
    return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-stage]')?.dataset.stage
  }
  function move(e) {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x,
      dy = e.clientY - drag.current.y
    if (!moved.current && Math.hypot(dx, dy) < 6) return
    moved.current = true
    const card = e.currentTarget
    card.classList.add('moving')
    card.style.transform = 'translate(' + dx + 'px,' + dy + 'px) rotate(-2deg)'
    setOver(destination(e) || '')
  }
  function finish(e, item) {
    if (!drag.current) return
    const status = item && destination(e)
    drag.current = null
    e.currentTarget.style.transform = ''
    e.currentTarget.classList.remove('moving')
    setOver('')
    if (item && moved.current && status && item.status !== status) {
      ops.move(item, status)
    }
  }
  return (
    <>
      <div className="boardNav">
        {stages.map((stage, i) => (
          <button
            key={stage}
            onClick={() => {
              const board = document.querySelector('.board')
              const section = board.querySelectorAll('section')[i]
              board.scrollTo({
                left:
                  section.getBoundingClientRect().left -
                  board.getBoundingClientRect().left +
                  board.scrollLeft,
                behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                  ? 'instant'
                  : 'smooth',
              })
            }}
          >
            {stage} <span>{rows.filter((r) => r.status === stage).length}</span>
          </button>
        ))}
      </div>
      <div className="board">
        {stages.map((status, i) => {
          const items = rows.filter((r) => r.status === status)
          return (
            <section key={status} data-stage={status} className={over === status ? 'over' : ''}>
              <div className="boardHead">
                <span className={'badge stage' + i}>{status}</span>
                {items.length}
              </div>
              {items.map((r) => (
                <div key={r.id} className="boardCard">
                  <button
                    className="boardItem"
                    onPointerDown={begin}
                    onPointerMove={move}
                    onPointerUp={(e) => finish(e, r)}
                    onPointerCancel={(e) => finish(e)}
                    onLostPointerCapture={(e) => finish(e)}
                    onClick={(e) => {
                      if (!moved.current || e.detail === 0) ops.show(r)
                      moved.current = false
                    }}
                  >
                    <img draggable={false} src={r.cover} alt="" />
                    <strong>{r.title}</strong>
                    <small>{r.artist}</small>
                    <div className="boardProgress">
                      <i style={{ width: (tasksDone(r) * 100) / checklist.length + '%' }} />
                    </div>
                    <span>
                      <CalendarDays size={15} />
                      {dateText(r.date)}
                      <i />
                      <CheckCheck size={15} />
                      {tasksDone(r)}/{checklist.length}
                    </span>
                  </button>
                  <label title="Move to stage" className="moveCard">
                    <ArrowRightLeft size={16} />
                    <select
                      value={r.status}
                      aria-label={'Move ' + r.title + ' to stage'}
                      onChange={(e) => ops.move(r, e.target.value)}
                    >
                      {stages.map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                </div>
              ))}
              <button className="addCol" onClick={() => ops.add({ status })}>
                <Plus size={15} />
                Add release
              </button>
            </section>
          )
        })}
      </div>
    </>
  )
}
export function Calendar({ rows, ops, now, month, setMonth }) {
  const [agenda, setAgenda] = useState(false)
  const [hoverDate, hover] = useState(null)
  const shift = (by) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))
  const monthKey = dayKey(month).slice(0, 7)
  const days = calendarDays(month)
  const monthList = rows
    .filter((r) => r.date.startsWith(monthKey))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  return (
    <>
      <div className="calTitle">
        <h3>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h3>
        <IconButton
          icon={agenda ? CalendarDays : Rows}
          label={agenda ? 'Month grid' : 'Agenda view'}
          onClick={() => setAgenda(!agenda)}
        />
        <button className="outline" onClick={() => setMonth(new Date(now))}>
          Today
        </button>
        <IconButton icon={ChevronLeft} label="Previous month" onClick={() => shift(-1)} />
        <IconButton icon={ChevronRight} label="Next month" onClick={() => shift(1)} />
      </div>
      {!agenda && (
        <div className="calendar">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <span key={d}>{d}</span>
          ))}
          {days.map((d) => (
            <div
              key={d}
              onDragOver={(e) => {
                if (e.dataTransfer.types.includes('text/orbit-id')) {
                  e.preventDefault()
                  hover(d)
                }
              }}
              onDrop={(e) => {
                e.preventDefault()
                hover(null)
                const release = rows.find((r) => r.id === e.dataTransfer.getData('text/orbit-id'))
                if (release && release.date !== d) ops.reschedule(release, d)
              }}
              className={
                (hoverDate === d ? 'dropDate ' : '') +
                (d.startsWith(monthKey) ? '' : 'muted ') +
                (d === dayKey(new Date(now)) ? 'today' : '')
              }
            >
              <button
                className="day"
                aria-label={'New release on ' + dateText(d)}
                onClick={() => ops.add({ date: d })}
              >
                <span>{+d.slice(-2)}</span>
                <Plus size={14} />
              </button>
              {rows
                .filter((r) => r.date === d)
                .sort((a, b) => a.time.localeCompare(b.time))
                .map((r) => (
                  <button
                    className="event"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/orbit-id', r.id)
                      e.dataTransfer.effectAllowed = 'move'
                    }}
                    onDragEnd={() => hover(null)}
                    aria-label={r.title}
                    title={r.title + ' · ' + timeText(r.time)}
                    onClick={() => ops.show(r)}
                    key={r.id}
                  >
                    <img draggable={false} src={r.cover} alt={r.title} />
                    <span>
                      {r.title}
                      <small>{timeText(r.time)}</small>
                    </span>
                  </button>
                ))}
            </div>
          ))}
        </div>
      )}
      <div className={'agenda' + (agenda ? ' expanded' : '')}>
        {monthList.length > 0 && (
          <div className="agendaHeading">
            <b>
              {monthList.length} {monthList.length === 1 ? 'release' : 'releases'}
            </b>
            <small>Local time</small>
          </div>
        )}
        {monthList.map((r) => (
          <div key={r.id} className="agendaRow">
            <button onClick={() => ops.show(r)}>
              <img alt="" src={r.cover} />
              <span>
                <strong>{r.title}</strong>
                <small>
                  {dateText(r.date)} · {timeText(r.time)}
                </small>
              </span>
              <Badge r={r} now={now} />
            </button>
            <IconButton
              icon={CalendarClock}
              label={'Reschedule ' + r.title}
              onClick={() => ops.schedule(r)}
            />
          </div>
        ))}
        {!monthList.length && <p>No matching releases this month.</p>}
      </div>
    </>
  )
}
