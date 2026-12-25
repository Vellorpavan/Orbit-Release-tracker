import React, { useRef, useState } from 'react'
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useMotionValue,
} from 'framer-motion'
import { ChevronLeft, ChevronRight, CalendarDays, Clock3, Box } from 'lucide-react'
import { Type, IconButton } from './ui'
import { dateText, timeText } from './model'

// A deterministic pine canopy sits on a separate plane in the panoramic print.
function treeLine(seed) {
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  let path = 'M0 212'
  for (let i = 0; i < 230; i++) {
    const x = i * 3.2
    const base = 216 - 125 * (x / 740) ** 2 + Math.sin(x / 37) * 6 + Math.sin(x / 13) * 3
    const h = 8 + random() ** 3 * (18 + x * 0.045)
    const w = h * (0.12 + random() * 0.1)
    path += ' L' + x.toFixed(1) + ' ' + base.toFixed(1)
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < 13; k++) {
        const t = j ? k / 13 : 1 - k / 13
        const dx = (j ? 1 : -1) * w * t * (k % 2 ? 0.48 : 0.8 + random() * 0.25)
        path += ' L' + (x + dx).toFixed(1) + ' ' + (base - h + t * h).toFixed(1)
      }
    }
  }
  return path + ' L740 240 L0 240Z'
}
const trees = treeLine(1931)
function Scenery({ r, dx, dy, near, high, reduce, dir }) {
  const print = r.cover === '/horizon.webp'
  return (
    <motion.div
      className={'scene' + (print ? ' sunPrint' : '')}
      initial={reduce ? false : { opacity: 0, x: dir * 28, scale: 1.04 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.46, ease: [0.18, 0.73, 0.28, 1] }}
    >
      <motion.img
        style={{ x: dx, y: dy }}
        alt=""
        draggable={false}
        src={r.cover}
        fetchPriority="high"
      />
      {print && (
        <motion.svg
          aria-hidden
          className="pine"
          viewBox="0 0 740 232"
          preserveAspectRatio="none"
          style={{ x: near, y: high }}
        >
          <path d={trees} fill="#191c1a" />
        </motion.svg>
      )}
    </motion.div>
  )
}
export function Spotlight({ rows, ops, past }) {
  const [{ id, dir }, pick] = useState({ id: null, dir: 1 })
  const idx = Math.max(
      0,
      rows.findIndex((i) => i.id === id),
    ),
    r = rows[idx]
  const reduce = useReducedMotion()
  const node = useRef(null),
    start = useRef(null)
  const x = useSpring(0, { stiffness: 120, damping: 23 }),
    y = useSpring(0, { stiffness: 120, damping: 23 })
  const { scrollYProgress } = useScroll({ target: node, offset: ['start start', 'end start'] })
  const dx = useTransform(x, (v) => (reduce ? 0 : -7 * v))
  const dy = useTransform([y, scrollYProgress], ([v, t]) => (reduce ? 0 : -4 * v + 19 * t))
  const near = useTransform(x, (v) => (reduce ? 0 : 11 * v))
  const high = useTransform([y, scrollYProgress], ([v, t]) => (reduce ? 0 : 6 * v - 10 * t))
  const move = (e) => {
    if (reduce || e.pointerType !== 'mouse') return
    const b = e.currentTarget.getBoundingClientRect()
    x.set((2 * (e.clientX - b.left)) / b.width - 1)
    y.set((2 * (e.clientY - b.top)) / b.height - 1)
  }
  const jump = (i, d) => pick({ id: rows[(i + rows.length) % rows.length].id, dir: d })
  const slide = (d) => jump(idx + d, d)
  const first = Math.max(0, Math.min(rows.length - 5, idx - 2))
  const colors = r.cover === '/horizon.webp' ? ' sunrise' : ' cinema'
  return (
    <section
      ref={node}
      className={'spotlight' + colors}
      aria-label={past ? 'Past releases' : 'Upcoming spotlight'}
      onPointerMove={move}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
      onTouchStart={(e) => {
        start.current = e.touches.length === 1 ? e.touches[0] : null
      }}
      onTouchEnd={(e) => {
        if (!start.current) return
        const a = start.current,
          b = e.changedTouches[0]
        start.current = null
        const diff = b.clientX - a.clientX
        if (Math.abs(diff) > 58 && Math.abs(diff) > Math.abs(b.clientY - a.clientY) * 1.55)
          slide(diff < 0 ? 1 : -1)
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault()
          slide(e.key === 'ArrowRight' ? 1 : -1)
        }
      }}
    >
      <AnimatePresence initial={false}>
        <Scenery key={r.id} {...{ r, dx, dy, near, high, reduce, dir }} />
      </AnimatePresence>
      <div className="featureText">
        <div className="eyebrow">
          <i />
          {past
            ? r.status === 'Released'
              ? 'From the archive'
              : 'Past due'
            : idx === 0
              ? 'Up next'
              : 'Upcoming'}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <motion.div
            key={r.id}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
          >
            <h1 title={r.title} className={r.title.length > 24 ? 'long' : ''}>
              {r.title}
            </h1>
            <div className="metadata">
              <Type value={r.type} />
              <b />
              <span>
                <CalendarDays size={16} />
                {dateText(r.date)}
              </span>
              <b />
              <span>
                <Clock3 size={16} />
                {timeText(r.time)}
              </span>
            </div>
          </motion.div>
        </div>
        <div className="spotActions">
          <button className="primary" onClick={() => ops.show(r)}>
            View release
          </button>
          <button className="lens" onClick={() => ops.art(r)}>
            <Box size={17} />
            3D preview
          </button>
        </div>
      </div>
      {rows.length > 1 && (
        <div className="shuttle">
          <IconButton label="Previous release" icon={ChevronLeft} onClick={() => slide(-1)} />
          <div className="slides">
            {rows.slice(first, first + 5).map((item, n) => (
              <button
                key={item.id}
                title={item.title}
                aria-label={'Feature ' + item.title}
                aria-pressed={r.id === item.id}
                onClick={() => jump(n + first, n + first > idx ? 1 : -1)}
              >
                <img alt="" src={item.cover} />
              </button>
            ))}
          </div>
          <IconButton label="Next release" icon={ChevronRight} onClick={() => slide(1)} />
        </div>
      )}
    </section>
  )
}
