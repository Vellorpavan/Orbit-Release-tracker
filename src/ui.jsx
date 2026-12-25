import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import {
  Copy,
  ClipboardList,
  Box,
  ChevronDown,
  Clapperboard,
  CalendarDays,
  Music2,
  Film,
  Disc3,
  Instagram,
  Video,
  X,
  Clock3,
  Ellipsis,
  Eye,
  Trash2,
  Pencil,
  CalendarPlus,
  CalendarClock,
} from 'lucide-react'
import { stages, types, channels, dateText, timeText, overdue, calendarFile } from './model'

export function IconButton({ icon: Icon, label, size = 18, className = '', ...props }) {
  return (
    <button
      type="button"
      className={'icon ' + className}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon size={size} />
    </button>
  )
}
export function Type({ value }) {
  const Icon = [Clapperboard, Music2, Video, Disc3, Disc3, Film][types.indexOf(value)] || Film
  return (
    <span className="type">
      <Icon size={17} />
      {value}
    </span>
  )
}
export function Logo({ name }) {
  return (
    <span role="img" aria-label={name} className="platform" title={name}>
      {name === 'Instagram' ? (
        <span className="insta">
          <Instagram size={16} color="white" />
        </span>
      ) : (
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          {name === channels[0] ? (
            <>
              <rect x=".3" y="3.9" width="23.4" height="16.2" rx="5" fill="#ff0033" />
              <path fill="white" d="M10 8l6.7 4-6.7 4z" />
            </>
          ) : name === channels[1] ? (
            <>
              <circle cx="12" cy="12" r="11.5" fill="#1ed760" />
              <g fill="none" stroke="#111" strokeLinecap="round">
                <path d="M5.4 8.6Q12 6.4 19 10" strokeWidth="2.1" />
                <path d="M6.3 12.1Q12 10.2 17.6 13.4" strokeWidth="1.8" />
                <path d="M7 15.4Q12 14 16.4 16.5" strokeWidth="1.5" />
              </g>
            </>
          ) : name === channels[2] ? (
            <>
              <rect width="23" height="23" x=".5" y=".5" rx="5.7" fill="#fa3256" />
              <path
                fill="#fff"
                d="M9 6.7l9-1.9v11.3q0 2.7-3.2 2.7c-2.6 0-2.4-3.4-.1-3.9l2-.5V8L10 9.4v8.1c0 3-5.2 3.8-5.2.8q0-1.7 2.3-2.2l1.9-.5z"
              />
            </>
          ) : (
            <path
              fill="#13b3e9"
              d="M.2 8.3l1.1 1.4c1-.8 1.7-1.1 2.1-1.1 2.5 0 2.8 13.2 7.3 13.2 3.4 0 13-10.9 13-16 0-5.4-8.5-5.2-10.3 2.3 4.2-1.6 4.9 1.3 1 6-.9 1.1-1.4 1.2-2-.1-1.1-2-1.5-5.9-1.9-8.1-.4-2.9-2.1-4.3-4.8-2.6z"
            />
          )}
        </svg>
      )}
    </span>
  )
}
export const Platforms = ({ r }) => (
  <span className="platforms">
    {r.platforms.length ? r.platforms.map((name) => <Logo name={name} key={name} />) : '—'}
  </span>
)
export function Badge({ r, now }) {
  const late = overdue(r, now)
  return (
    <span
      className={'badge stage' + stages.indexOf(r.status) + (late ? ' late' : '')}
      title={late ? 'Release time has passed' : ''}
    >
      {r.status}
      {late && <Clock3 size={14} aria-label="Past due" />}
    </span>
  )
}
export function Select({ label, values, onChange, value, placeholder }) {
  return (
    <label className="field">
      {label}
      <span className="select">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {placeholder && <option value="">{placeholder}</option>}
          {values.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
        <ChevronDown size={16} />
      </span>
    </label>
  )
}
export function Modal({ title, children, close, kind = '' }) {
  const ref = useRef()
  useEffect(() => {
    const d = ref.current
    d.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    d.querySelector('[data-focus]')?.focus()
    return () => {
      d.close()
      document.body.style.overflow = overflow
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      className={kind}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
      >
        <div className="dialogHead">
          <h2>{title}</h2>
          <IconButton icon={X} label="Close" onClick={close} />
        </div>
        {children}
      </motion.div>
    </dialog>
  )
}
export function download(r) {
  const url = URL.createObjectURL(
    new Blob([calendarFile(r)], { type: 'text/calendar;charset=utf-8' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = r.title + '.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
export function Actions({ r, show, edit, remove, art, brief, clone, schedule }) {
  const [pos, setPos] = useState(null)
  const trigger = useRef()
  useEffect(() => {
    if (!pos) return
    const close = (e) => {
      if (!e?.target?.closest?.('.pop')) setPos(null)
    }
    const esc = (e) => {
      if (e.key === 'Escape') {
        close()
        trigger.current?.focus()
      }
    }
    window.addEventListener('keydown', esc)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('keydown', esc)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', close)
    }
  }, [pos])
  return (
    <>
      <button
        className="icon"
        aria-label={'Actions for ' + r.title}
        aria-expanded={!!pos}
        ref={trigger}
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect()
          setPos({
            right: Math.max(12, Math.min(window.innerWidth - 216, window.innerWidth - b.right)),
            top: Math.max(12, b.bottom + 362 <= window.innerHeight ? b.bottom : b.top - 350),
          })
        }}
      >
        <Ellipsis size={20} />
      </button>
      {pos &&
        createPortal(
          <div className="scrim" onClick={() => setPos(null)}>
            <div
              className="pop"
              style={pos}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  setPos(null)
                  trigger.current?.focus()
                  return
                }
                if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
                e.preventDefault()
                const items = [...e.currentTarget.querySelectorAll('button')]
                const step = e.key === 'ArrowDown' ? 1 : -1
                const next =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? items.length - 1
                      : (items.indexOf(e.target) + step + items.length) % items.length
                items[next].focus()
              }}
            >
              {[
                [Eye, 'View release', show],
                [Pencil, 'Edit release', edit],
                [Box, '3D preview', art],
                [ClipboardList, 'Release brief', brief],
                [Copy, 'Duplicate', clone],
                [CalendarClock, 'Reschedule', schedule],
                [CalendarPlus, 'Add to calendar', download],
                [Trash2, 'Delete', remove],
              ].map(([Icon, label, action], i) => (
                <button
                  autoFocus={i === 0}
                  className={label === 'Delete' ? 'danger' : ''}
                  key={label}
                  onClick={() => {
                    trigger.current?.focus({ preventScroll: true })
                    action(r)
                  }}
                >
                  <Icon size={17} />
                  {label}
                </button>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
