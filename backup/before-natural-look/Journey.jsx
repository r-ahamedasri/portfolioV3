import { useLayoutEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import { journey } from '../data.js'
import { useReducedMotion } from '../lib.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'

const NAV_H = 76 // height of the nav bar once scrolled
const tints = ['67,97,255', '255,106,61', '139,92,246', '45,212,191', '255,106,61', '67,97,255', '45,212,191']

// Each milestone pins under the one before it. As the next card slides over,
// the one underneath shrinks and dims, so the path reads like a deck being dealt.
function Milestone({ j, i, n, progress, reduced }) {
  const start = i / n
  const scale = useTransform(progress, [start, 1], [1, reduced ? 1 : 1 - (n - i) * 0.03])
  const dim = useTransform(progress, [start, Math.min(1, start + 1.2 / n)], [0, reduced || i === n - 1 ? 0 : 0.55])
  return (
    <li className="stk-slot" style={{ '--i': i, zIndex: i + 1 }}>
      <motion.article className="jcard jstk" style={{ scale, '--tint': tints[i % tints.length] }}>
        <motion.span className="stk-dim" style={{ opacity: dim }} aria-hidden="true" />
        <div className="jstk-side">
          <span className="jcard-num tnum">{String(i + 1).padStart(2, '0')}</span>
          <span className="stk-tag">{j.tag}</span>
        </div>
        <div className="jcard-body">
          <span className="stk-when tnum">{j.when}</span>
          <h3>{j.title}</h3>
          <span className="stk-org">{j.org}</span>
          <p className="muted">{j.detail}</p>
        </div>
      </motion.article>
    </li>
  )
}

export default function Journey() {
  const ref = useRef(null)
  const head = useRef(null)
  const reduced = useReducedMotion()
  // The title pins under the nav while the milestones stack below it. Skills, Work and Journey
  // share one heading size (--h-sec); if a screen is too short for that size plus a whole card,
  // all three step down together just enough to fit. Phones and very short screens let it scroll.
  const [pin, setPin] = useState(null)
  useLayoutEffect(() => {
    const measure = () => {
      const h = head.current
      const list = ref.current
      const card = list?.querySelector('.jstk')
      if (!h || !card) return
      // Pad each slot so card k always ends (n-1-k) steps above the last one, so every card,
      // the last included, comes to rest one step apart and the deck leaves as one piece.
      const cs = getComputedStyle(list)
      const step = parseFloat(cs.getPropertyValue('--stk-step')) || 20
      const gap = parseFloat(cs.getPropertyValue('--stk-gap')) || 48
      const cards = [...list.querySelectorAll('.jstk')]
      const tallest = Math.max(...cards.map((c) => c.offsetHeight))
      cards.forEach((c, k) => {
        c.parentElement.style.setProperty('--stk-pad', `${gap + tallest - c.offsetHeight + (cards.length - 1 - k) * step}px`)
      })
      const root = document.documentElement
      const rem = parseFloat(getComputedStyle(root).fontSize) || 16
      const title = h.querySelector('.h-xl')
      const base = Math.min(5 * rem, Math.max(2.4 * rem, 0.055 * window.innerWidth)) // matches the CSS clamp
      const perPx = title.offsetHeight / parseFloat(getComputedStyle(title).fontSize) // text height per px of font
      const free = window.innerHeight - NAV_H - 8 - tallest - (cards.length - 1) * step - 12 - 22
      const fit = Math.floor(free / perPx)
      const ok = window.innerWidth > 900 && fit >= 2.4 * rem
      if (ok && fit < base) root.style.setProperty('--h-sec', `${fit}px`)
      else root.style.removeProperty('--h-sec')
      setPin(ok ? Math.round(NAV_H + h.offsetHeight + 8) : null)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(head.current)
    ref.current?.querySelectorAll('.jstk').forEach((c) => ro.observe(c))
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
      const list = ref.current
      const slots = list?.querySelectorAll('.stk-slot')
      const last = slots?.[slots.length - 1]
      if (!last) return
      const step = parseFloat(getComputedStyle(list).getPropertyValue('--stk-step')) || 20
      const stuck = pin + (slots.length - 1) * step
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
    <section className="section journey" id="journey" style={pin ? { '--stk-top': `${pin}px` } : undefined}>
      <div className="container">
        <Eyebrow index="Education & milestones">Journey</Eyebrow>
        <div className={`work-head${pin ? ' is-pinned' : ''}`} ref={head}>
          <RevealLines className="h-xl" lines={[<><span className="h-lead">Path</span> <em>so far</em></>]} />
        </div>
        <ol className="stk jstk-list" ref={ref}>
          {journey.map((j, i) => (
            <Milestone key={j.title} j={j} i={i} n={journey.length} progress={scrollYProgress} reduced={reduced} />
          ))}
        </ol>
        <div className="jstk-end">
          <p>Still writing it.</p>
          <a href="#certifications" className="link-arrow">See the certifications →</a>
        </div>
      </div>
    </section>
  )
}
