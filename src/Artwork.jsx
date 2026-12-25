import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import { Expand, Image, Disc3, Film, RotateCw, FlipHorizontal } from 'lucide-react'
import { Modal } from './ui'
import { mediumFor, angleChange, pointerAngle, coast } from './physical'
import './artwork.css'

function Reel() {
  return (
    <>
      <span className="filmBase" />
      <span className="reelPlate" />
      <span className="reelLip" />
      <span className="hub" />
      {[0, 120, 240].map((deg) => (
        <span
          className="rivet"
          key={deg}
          style={{ transform: 'rotate(' + deg + 'deg) translateY(-350%)' }}
        />
      ))}
      <span className="axle" />
    </>
  )
}

function Vinyl({ cover }) {
  return (
    <>
      <span className="grooves" />
      <span className="recordLabel">
        <img src={cover} draggable={false} alt="" />
      </span>
      <span className="spindle" />
    </>
  )
}

function ObjectView({ release, large = false, flat = false }) {
  const reduced = useReducedMotion()
  const medium = mediumFor(release.type)
  const vinyl = medium === 'vinyl'
  const angle = useMotionValue(0)
  const flip = useMotionValue(0),
    slide = useMotionValue(0)
  const canvas = useRef(null)
  const [back, turnOver] = useState(false)
  const [ready, setReady] = useState(false)
  const flipAngle = useTransform(flip, (v) => v - 4)
  useEffect(() => {
    const a = animate(flip, back ? 180 : 0, {
      duration: reduced ? 0 : 0.68,
      ease: [0.2, 0.65, 0.27, 1],
    })
    return () => a.stop()
  }, [back, flip, reduced])
  const x = useSpring(0, { stiffness: 130, damping: 19 })
  const y = useSpring(0, { stiffness: 130, damping: 19 })
  const light = useTransform(y, [-14, 14], [-33, 33])
  useEffect(() => {
    if (!large || flat) return
    const stage = canvas.current
    let cancelled = false,
      dispose
    setReady(false)
    const img = new window.Image()
    img.src = release.cover
    function fallback() {
      if (cancelled) return
      const stop = dispose
      dispose = undefined
      stop?.()
      setReady(false)
    }
    stage.addEventListener('webglcontextlost', fallback)
    async function start() {
      if (
        !window.WebGL2RenderingContext ||
        (!stage.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'low-power',
        }) &&
          !stage.getContext('webgl2', { alpha: true, antialias: false }))
      )
        return fallback()
      const [engine] = await Promise.all([import('./edition'), img.decode()])
      if (cancelled) return
      dispose = engine.createEdition(stage, img, release, { x, y, angle, slide, flip }, fallback)
      if (dispose && !cancelled) setReady(true)
    }
    start().catch(fallback)
    return () => {
      cancelled = true
      stage.removeEventListener('webglcontextlost', fallback)
      dispose?.()
    }
  }, [release, large, flat, x, y, angle, slide, flip])
  const drag = useRef(null)
  const [turning, setTurning] = useState(false)
  const [held, hold] = useState(false)
  const rotor = useRef(null)
  const eased = reduced ? { duration: 0 } : { type: 'spring', stiffness: 95, damping: 19 }
  useEffect(() => {
    if (large && !flat) {
      slide.jump(reduced ? 1 : 0)
      if (!reduced) animate(slide, 1, { duration: 0.75, ease: [0.17, 0.83, 0.32, 1] })
    }
    if (reduced || flat) {
      angle.stop()
      setTurning(false)
      return
    }
    animate(angle, large ? angle.get() + 360 : 122, {
      duration: large ? 1.55 : 1.15,
      ease: [0.19, 0.67, 0.3, 1],
    })
    return () => {
      angle.stop()
      slide.stop()
    }
  }, [angle, slide, large, flat, reduced])

  function turn(degrees, duration) {
    angle.stop()
    if (reduced) {
      angle.set(angle.get() + Math.sign(degrees) * 30)
      return
    }
    setTurning(true)
    animate(angle, angle.get() + degrees, {
      duration,
      ease: 'easeOut',
      onComplete: () => setTurning(false),
    })
  }
  function reset() {
    x.set(0)
    y.set(0)
  }
  function follow(e) {
    if (reduced || flat || drag.current || e.pointerType === 'touch') return
    const b = e.currentTarget.getBoundingClientRect()
    y.set(((e.clientX - b.left) / b.width - 0.5) * (large ? 23 : 18))
    x.set((0.5 - (e.clientY - b.top) / b.height) * (large ? 18 : 12))
  }
  function grab(e) {
    if (e.button !== 0 || drag.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    angle.stop()
    setTurning(false)
    hold(true)
    const rect = rotor.current.getBoundingClientRect()
    drag.current = {
      id: e.pointerId,
      rect,
      t: e.timeStamp,
      prev: pointerAngle(e.clientX, e.clientY, rect),
      v: 0,
      travel: 0,
    }
  }
  function move(e) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    const next = pointerAngle(e.clientX, e.clientY, d.rect)
    const delta = next === null || d.prev === null ? 0 : angleChange(d.prev, next)
    angle.set(angle.get() + delta)
    d.travel += Math.abs(delta)
    d.v = 0.52 * d.v + (0.48 * 1000 * delta) / Math.max(8, e.timeStamp - d.t)
    d.prev = next
    d.t = e.timeStamp
  }
  function endDrag(e) {
    const d = drag.current
    if (!d || e.pointerId !== d.id) return
    drag.current = null
    hold(false)
    reset()
    if (e.type !== 'pointerup') return
    if (d.travel < 4) {
      turn(540, 1.7)
      return
    }
    if (!reduced && e.timeStamp - d.t < 100) {
      const { duration, degrees } = coast(d.v)
      if (duration > 0.08) turn(degrees, duration)
    }
  }
  const label = vinyl ? 'vinyl record' : 'film reel'
  const interactions = large
    ? {
        onPointerDown: grab,
        onPointerMove: move,
        onPointerUp: endDrag,
        onLostPointerCapture: endDrag,
        onPointerCancel: endDrag,
        onClick: (e) => {
          if (e.detail === 0) turn(540, 1.7)
        },
        onKeyDown: (e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault()
            turn(e.key === 'ArrowLeft' ? -30 : 30, 0.2)
          }
        },
        'aria-label': 'Spin the ' + label,
      }
    : {}
  const Disc = large ? 'button' : 'span'
  return (
    <>
      <span
        className={
          'artStage ' +
          medium +
          (large ? ' fullStage' : ' miniStage') +
          (flat ? ' flat' : '') +
          (ready ? ' rendered' : '')
        }
        onPointerMove={follow}
        onPointerLeave={() => {
          if (!drag.current) reset()
        }}
      >
        {large && <img className="ambient" alt="" src={release.cover} />}
        {large && !flat && <canvas className="editionCanvas" ref={canvas} aria-hidden="true" />}
        {flat ? (
          <img className="flatArt" src={release.cover} alt={'Full cover for ' + release.title} />
        ) : (
          <motion.span className="perspectiveSet" style={{ rotateX: x, rotateY: y }}>
            <Disc ref={rotor} className={'carrier' + (held ? ' held' : '')} {...interactions}>
              <motion.span
                className="discBody"
                initial={reduced ? false : { x: large ? '-100%' : '-50%' }}
                animate={{ x: '0%' }}
                transition={eased}
              >
                <motion.span className="rotor" style={{ rotate: angle }}>
                  {vinyl ? <Vinyl cover={release.cover} /> : <Reel />}
                </motion.span>
                <motion.span className="reflection" style={{ rotate: light }} />
              </motion.span>
            </Disc>
            <motion.span
              className="sleeve"
              style={{ rotateY: flipAngle }}
              initial={reduced ? false : { rotateZ: -8 }}
              animate={{ rotateZ: large ? -5 : -3 }}
              transition={eased}
            >
              <img src={release.cover} alt="" draggable={false} />
              {large && (
                <span aria-hidden="true" className="sleeveBack">
                  <b>Orbit</b>
                  <strong>{release.title}</strong>
                  <span>{release.artist}</span>
                  <small>
                    {release.type} · {release.date}
                  </small>
                </span>
              )}
            </motion.span>
          </motion.span>
        )}
      </span>
      {large && !flat && (
        <div className="spinPanel">
          <button type="button" aria-pressed={back} onClick={() => turnOver(!back)}>
            <FlipHorizontal size={16} />
            {back ? 'Show front' : 'Flip cover'}
          </button>
          <span className="mediumHint" title={ready ? 'WebGL 2' : 'CSS viewer'}>
            <b>{held ? 'Turning by hand' : vinyl ? 'Vinyl record' : 'Film reel'}</b>
            <small>Drag to turn</small>
          </span>
          <button
            type="button"
            onClick={() => {
              if (turning) {
                angle.stop()
                setTurning(false)
              } else {
                turn(720, 2.25)
              }
            }}
          >
            <RotateCw size={16} />
            {reduced ? 'Step' : turning ? 'Stop' : 'Spin'}
          </button>
        </div>
      )}
    </>
  )
}

export function Artwork({ release }) {
  const [expanded, expand] = useState(false)

  return (
    <>
      <button
        className="artButton"
        title="Explore artwork"
        aria-label={'Explore artwork for ' + release.title}
        onClick={() => {
          expand(true)
        }}
      >
        <ObjectView release={release} />
        <span className="magnify">
          <Expand size={14} />
        </span>
      </button>
      {expanded &&
        createPortal(<ArtViewer release={release} close={() => expand(false)} />, document.body)}
    </>
  )
}
export function ArtViewer({ release, close }) {
  const [flat, showFlat] = useState(false)
  const Icon = mediumFor(release.type) === 'vinyl' ? Disc3 : Film
  return (
    <Modal title="Artwork preview" kind="viewer" close={close}>
      <ObjectView key={flat ? 'still' : 'motion'} large release={release} flat={flat} />
      <div className="previewBar">
        <div>
          <h3>{release.title}</h3>
          <p>{release.artist}</p>
        </div>
        <button type="button" className="outline" onClick={() => showFlat(!flat)}>
          {flat ? <Icon size={17} /> : <Image size={17} />}
          {flat ? '3D view' : 'Cover only'}
        </button>
      </div>
    </Modal>
  )
}
