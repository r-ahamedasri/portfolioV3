import { useLayoutEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform, useSpring, useMotionValueEvent } from 'framer-motion'
import { projects } from '../data.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'
import { useMedia, useReducedMotion } from '../lib.js'
import Cover from './Covers.jsx'

const tints = ['139,92,246', '67,97,255', '255,106,61', '45,212,191']
const n = projects.length
const num = (i) => String(i + 1).padStart(2, '0')
// Fraction of a viewport the strip stays pinned and still before and after sliding.
const HOLD = 0.35

function Frame({ p, i, style, onFocus }) {
  return (
    <motion.article className="fs-frame" style={{ ...style, '--tint': tints[i % tints.length] }} onFocus={onFocus} data-cursor="View">
      <div className="pcard-art fs-art">
        <Cover title={p.title} />
        <span className="pcard-num tnum">{num(i)}</span>
      </div>
      <div className="fs-info">
        <div className="pcard-top">
          <span className="stk-tag">{p.kind}</span>
          <span className="eyebrow">{p.status}</span>
        </div>
        <h3>{p.title}</h3>
        <p className="muted fs-desc">{p.description}</p>
        {(p.built || p.learned) && (
          <dl className="pcard-notes fs-notes">
            {p.built && <div><dt>What I built</dt><dd>{p.built}</dd></div>}
            {p.learned && <div><dt>What I learned</dt><dd>{p.learned}</dd></div>}
          </dl>
        )}
        <div className="proj-foot">
          <ul className="pills small">
            {p.stack.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <div className="proj-links">
            {p.links.code && <a href={p.links.code} target="_blank" rel="noreferrer">Code ↗</a>}
            {p.links.live && <a href={p.links.live} target="_blank" rel="noreferrer">Live ↗</a>}
          </div>
        </div>
      </div>
    </motion.article>
  )
}

const Head = () => (
  <>
    <Eyebrow index="Security × AI">Selected work</Eyebrow>
    <div className="work-head">
      <RevealLines className="h-xl" lines={[<><span className="h-lead">Ideas</span> <em>I’ve turned</em></>, <><em>into action</em></>]} />
    </div>
  </>
)

// One frame of the strip. Frames away from the centre shrink and fade a little,
// so the one in focus reads like the frame under the projector lamp.
function StripFrame({ p, i, smooth, reduced, onFocus }) {
  const at = i / Math.max(1, n - 1)
  const span = 1 / Math.max(1, n - 1)
  const near = useTransform(smooth, (v) => Math.max(0, 1 - Math.abs(v - at) / span))
  const scale = useTransform(near, (k) => (reduced ? 1 : 0.9 + 0.1 * k))
  const opacity = useTransform(near, (k) => 0.45 + 0.55 * k)
  return <Frame p={p} i={i} style={{ scale, opacity }} onFocus={onFocus} />
}

// Desktop: the section pins and the frames slide sideways as you scroll down.
function Strip() {
  const section = useRef(null)
  const track = useRef(null)
  const sticky = useRef(null)
  const reduced = useReducedMotion()
  const [dist, setDist] = useState(0)
  const [hold, setHold] = useState(0)
  const [active, setActive] = useState(0)

  useLayoutEffect(() => {
    const measure = () => {
      if (!track.current) return
      setDist(Math.max(0, track.current.scrollWidth - window.innerWidth))
      setHold(Math.round(window.innerHeight * HOLD))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(track.current)
    window.addEventListener('resize', measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure) }
  }, [])

  // Scroll range = hold + slide + hold, mapped to 0..1 slide progress with flat ends.
  const range = dist + hold * 2
  const toSlide = (v) => (dist ? Math.min(1, Math.max(0, (v * range - hold) / dist)) : 0)
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const slide = useTransform(scrollYProgress, toSlide)
  const smooth = useSpring(slide, { stiffness: 120, damping: 30, mass: 0.3 })
  const x = useTransform(smooth, (v) => -v * dist)
  useMotionValueEvent(slide, 'change', (v) => setActive(Math.min(n - 1, Math.max(0, Math.round(v * (n - 1))))))

  // Tabbing into an off-screen frame: scroll the page to where that frame is centred,
  // instead of letting the browser shift the clipped track on its own.
  const focusFrame = (i) => {
    if (sticky.current) sticky.current.scrollLeft = 0
    const s = section.current
    if (!s || !dist) return
    const y = s.getBoundingClientRect().top + window.scrollY + hold + (i / Math.max(1, n - 1)) * dist
    if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true })
    else window.scrollTo(0, y)
  }

  return (
    <div className="hz fs" ref={section} style={{ height: `calc(100vh + ${range}px)` }}>
      <div className="hz-sticky fs-sticky" ref={sticky}>
        <div className="container hz-head">
          <div><Head /></div>
          <div className="hz-progress">
            <span className="tnum">{num(active)} / {num(n - 1)}</span>
            <div className="hz-bar"><motion.span style={{ scaleX: smooth }} /></div>
          </div>
        </div>
        <motion.div className="hz-track fs-track" ref={track} style={{ x }}>
          <span className="fs-holes fs-holes-top" aria-hidden="true" />
          <span className="fs-holes fs-holes-bot" aria-hidden="true" />
          {projects.map((p, i) => (
            <StripFrame key={p.title} p={p} i={i} smooth={smooth} reduced={reduced} onFocus={() => focusFrame(i)} />
          ))}
        </motion.div>
      </div>
    </div>
  )
}

// Phones, tablets and short windows: a native swipe carousel with snap points.
function Carousel() {
  const rail = useRef(null)
  const [active, setActive] = useState(0)
  const onScroll = () => {
    const r = rail.current
    if (!r) return
    const first = r.firstElementChild
    const w = first ? first.offsetWidth + (parseFloat(getComputedStyle(r).columnGap) || 0) : 1
    setActive(Math.min(n - 1, Math.max(0, Math.round(r.scrollLeft / w))))
  }
  const go = (i) => {
    const r = rail.current
    const el = r?.children[i]
    if (el) r.scrollTo({ left: el.offsetLeft - r.firstElementChild.offsetLeft, behavior: 'smooth' })
  }
  return (
    <div className="container">
      <Head />
      <div className="fs-rail" ref={rail} onScroll={onScroll}>
        {projects.map((p, i) => <Frame key={p.title} p={p} i={i} />)}
      </div>
      <div className="fs-dots" role="group" aria-label="Choose a project">
        {projects.map((p, i) => (
          <button key={p.title} type="button" className={i === active ? 'is-on' : ''} aria-label={p.title} aria-current={i === active} onClick={() => go(i)} />
        ))}
        <span className="fs-swipe">Swipe →</span>
      </div>
    </div>
  )
}

export default function Projects() {
  const wide = useMedia('(min-width: 901px) and (min-height: 600px)')
  return (
    <section className="section work" id="work">
      {wide ? <Strip /> : <Carousel />}
    </section>
  )
}
