import { useLayoutEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { projects } from '../data.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'
import { useReducedMotion } from '../lib.js'
import Cover from './Covers.jsx'

const NAV_H = 76 // height of the nav bar once scrolled
const tints = ['139,92,246', '67,97,255', '255,106,61', '45,212,191']

// Each project pins under the one before it. As the next card slides over,
// the one underneath shrinks and dims, so the stack reads like a deck being dealt.
function ProjectCard({ p, i, n, progress, reduced }) {
  const start = i / n
  const scale = useTransform(progress, [start, 1], [1, reduced ? 1 : 1 - (n - i) * 0.04])
  const dim = useTransform(progress, [start, Math.min(1, start + 1.2 / n)], [0, reduced || i === n - 1 ? 0 : 0.55])
  return (
    <li className="stk-slot" style={{ '--i': i, zIndex: i + 1 }}>
      <motion.article className="pcard" style={{ scale, '--tint': tints[i % tints.length] }} data-cursor="View">
        <motion.span className="stk-dim" style={{ opacity: dim }} aria-hidden="true" />
        <div className="pcard-art">
          <Cover title={p.title} />
          <span className="pcard-num tnum">{String(i + 1).padStart(2, '0')}</span>
        </div>
        <div className="pcard-info">
          <div className="pcard-top">
            <span className="stk-tag">{p.kind}</span>
            <span className="eyebrow">{p.status}</span>
          </div>
          <h3>{p.title}</h3>
          <p className="muted">{p.description}</p>
          {(p.built || p.learned) && (
            <dl className="pcard-notes">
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
    </li>
  )
}

export default function Projects() {
  const ref = useRef(null)
  const head = useRef(null)
  const reduced = useReducedMotion()
  // The title pins under the nav while the cards stack below it. The Skills, Work and Journey headings
  // share one size (--h-sec); on screens too short for that size plus a whole card, all three step down
  // together just enough to fit. Only very short screens and phones let the title scroll away.
  const [pin, setPin] = useState(null)
  useLayoutEffect(() => {
    const measure = () => {
      const h = head.current
      const card = ref.current?.querySelector('.pcard')
      if (!h || !card) return
      // Pad each slot so card k always ends (n-1-k) steps above the last one. Then no card gets
      // pushed out of line when the stack ends, and the last card pins at the same step as the rest.
      const list = ref.current
      const cs = getComputedStyle(list)
      const step = parseFloat(cs.getPropertyValue('--stk-step')) || 20
      const gap = parseFloat(cs.getPropertyValue('--stk-gap')) || 48
      const cards = [...list.querySelectorAll('.pcard')]
      const tallest = Math.max(...cards.map((c) => c.offsetHeight))
      cards.forEach((c, k) => {
        c.parentElement.style.setProperty('--stk-pad', `${gap + tallest - c.offsetHeight + (cards.length - 1 - k) * step}px`)
      })
      const root = document.documentElement
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16
      const title = h.querySelector('.h-xl')
      const base = Math.min(5 * rem, Math.max(2.4 * rem, 0.055 * window.innerWidth)) // matches the CSS clamp
      const perPx = title.offsetHeight / parseFloat(getComputedStyle(title).fontSize) // text height per px of font
      const free = window.innerHeight - NAV_H - 8 - card.offsetHeight - (projects.length - 1) * step - 12 - 22
      const fit = Math.floor(free / perPx)
      const ok = window.innerWidth > 900 && fit >= 2.4 * rem
      if (ok && fit < base) root.style.setProperty('--h-sec', `${fit}px`)
      else root.style.removeProperty('--h-sec')
      setPin(ok ? Math.round(NAV_H + h.offsetHeight + 8) : null)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(head.current)
    ref.current?.querySelectorAll('.pcard').forEach((c) => ro.observe(c))
    window.addEventListener('resize', measure)
    document.fonts?.ready.then(measure)
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); document.documentElement.style.removeProperty('--h-sec') }
  }, [])

  // When the last card stops being pinned and the stack scrolls away, take the title with it,
  // so the cards never slide up over it.
  useLayoutEffect(() => {
    const h = head.current
    if (!pin) { if (h) h.style.transform = ''; return }
    let raf = 0
    const sync = () => {
      raf = 0
      const slots = ref.current?.querySelectorAll('.stk-slot')
      const last = slots?.[slots.length - 1]
      if (!last) return
      const stuck = pin + (slots.length - 1) * 20
      const d = Math.min(0, last.getBoundingClientRect().top - stuck)
      h.style.transform = d ? `translate3d(0, ${d}px, 0)` : ''
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(sync) }
    sync()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); h.style.transform = '' }
  }, [pin])
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] })
  return (
    <section className="section work" id="work" style={pin ? { '--stk-top': `${pin}px` } : undefined}>
      <div className="container">
        <Eyebrow index="Security × AI">Selected work</Eyebrow>
        <div className={`work-head${pin ? ' is-pinned' : ''}`} ref={head}>
          <RevealLines className="h-xl" lines={[<><span className="h-lead">Ideas</span> <em>I’ve turned</em></>, <><em>into action</em></>]} />
        </div>
        <ol className="stk" ref={ref}>
          {projects.map((p, i) => (
            <ProjectCard key={p.title} p={p} i={i} n={projects.length} progress={scrollYProgress} reduced={reduced} />
          ))}
        </ol>
      </div>
    </section>
  )
}
