import { useLayoutEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { projects } from '../data.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'
import { useMedia, easeOut } from '../lib.js'
import Cover from './Covers.jsx'

const tints = ['139,92,246', '67,97,255', '255,106,61', '45,212,191']
const num = (i) => String(i + 1).padStart(2, '0')

// Everything about one project except its name: cover, notes, stack and links.
function Details({ p, i }) {
  return (
    <>
      <div className="pcard-art pl-art">
        <Cover title={p.title} />
        <span className="pcard-num tnum">{num(i)}</span>
      </div>
      <div className="pl-info">
        <div className="pcard-top">
          <span className="stk-tag">{p.kind}</span>
          <span className="eyebrow">{p.status}</span>
        </div>
        <p className="muted pl-desc">{p.description}</p>
        {(p.built || p.learned) && (
          <dl className="pcard-notes pl-notes">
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
    </>
  )
}

const Row = ({ p, i, children, ...rest }) => (
  <button type="button" className="pl-row" style={{ '--tint': tints[i % tints.length] }} {...rest}>
    <span className="pl-num tnum">{num(i)}</span>
    <span className="pl-name">
      <span className="pl-title">{p.title}</span>
      <span className="pl-meta">{p.kind} · {p.status}</span>
    </span>
    {children}
  </button>
)

const rowIn = (i) => ({
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-5% 0px' },
  transition: { duration: 0.9, ease: easeOut, delay: i * 0.07 },
})

// Desktop: names on the left, the hovered or focused one previews on the right.
// All previews share one grid cell, so swapping is a crossfade with no layout jump.
function Split() {
  const [active, setActive] = useState(0)
  const list = useRef(null)
  const glow = useRef(null)

  // Slide the highlight behind the active row.
  useLayoutEffect(() => {
    const place = () => {
      const row = list.current?.querySelectorAll('.pl-row')[active]
      const g = glow.current
      if (!row || !g) return
      g.style.height = `${row.offsetHeight}px`
      g.style.transform = `translate3d(0, ${row.parentElement.offsetTop}px, 0)`
    }
    place()
    const ro = new ResizeObserver(place)
    if (list.current) ro.observe(list.current)
    return () => ro.disconnect()
  }, [active])

  return (
    <div className="pl">
      <div className="pl-left">
        <ul className="pl-list" ref={list} role="tablist" aria-orientation="vertical" aria-label="Projects">
          <span className="pl-glow" ref={glow} aria-hidden="true" style={{ '--tint': tints[active % tints.length] }} />
          {projects.map((p, i) => (
            <motion.li key={p.title} role="presentation" className={i === active ? 'is-on' : ''} {...rowIn(i)}>
              <Row
                p={p} i={i}
                role="tab" id={`pl-tab-${i}`} aria-selected={i === active} aria-controls={`pl-panel-${i}`}
                tabIndex={i === active ? 0 : -1}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setActive(i) }}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                onKeyDown={(e) => {
                  const k = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
                  if (!k) return
                  e.preventDefault()
                  const next = (i + k + projects.length) % projects.length
                  list.current?.querySelectorAll('.pl-row')[next]?.focus()
                }}
              >
                <span className="pl-arrow" aria-hidden="true">→</span>
              </Row>
            </motion.li>
          ))}
        </ul>
        <p className="pl-hint">Hover a project to preview it</p>
      </div>
      <motion.div className="pl-stage" {...rowIn(1)}>
        {projects.map((p, i) => (
          <article
            key={p.title}
            id={`pl-panel-${i}`}
            role="tabpanel"
            aria-labelledby={`pl-tab-${i}`}
            aria-hidden={i !== active}
            className={`pl-panel${i === active ? ' is-on' : ''}`}
            style={{ '--tint': tints[i % tints.length] }}
            data-cursor="View"
          >
            <h3 className="sr-only">{p.title}</h3>
            <Details p={p} i={i} />
          </article>
        ))}
      </motion.div>
    </div>
  )
}

// Phones and small tablets: an accordion. Tap a name to open its details under it.
function Accordion() {
  const [open, setOpen] = useState(0)
  const list = useRef(null)
  const anchor = useRef(null) // { i, top }: keeps the tapped row under the finger when the row above closes
  useLayoutEffect(() => {
    const a = anchor.current
    anchor.current = null
    const row = a && list.current?.children[a.i]
    if (!row) return
    const d = row.getBoundingClientRect().top - a.top
    if (Math.abs(d) < 1) return
    if (window.__lenis) window.__lenis.scrollTo(window.scrollY + d, { immediate: true })
    else window.scrollBy(0, d)
  }, [open])
  const toggle = (i, on, e) => {
    anchor.current = { i, top: e.currentTarget.closest('li').getBoundingClientRect().top }
    setOpen(on ? -1 : i)
  }
  return (
    <ul className="pl-acc" ref={list}>
      {projects.map((p, i) => {
        const on = open === i
        return (
          <motion.li key={p.title} className={on ? 'is-on' : ''} style={{ '--tint': tints[i % tints.length] }} {...rowIn(i)}>
            <h3 className="pl-acc-h">
              <Row p={p} i={i} aria-expanded={on} aria-controls={`pl-acc-${i}`} onClick={(e) => toggle(i, on, e)}>
                <span className="pl-plus" aria-hidden="true" />
              </Row>
            </h3>
            {on && (
              <motion.div
                id={`pl-acc-${i}`}
                className="pl-acc-body"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: easeOut }}
              >
                <Details p={p} i={i} />
              </motion.div>
            )}
          </motion.li>
        )
      })}
    </ul>
  )
}

export default function Projects() {
  const wide = useMedia('(min-width: 901px)')
  return (
    <section className="section work" id="work">
      <div className="container">
        <Eyebrow index="Security × AI">Selected work</Eyebrow>
        <div className="work-head">
          <RevealLines className="h-xl" lines={[<><span className="h-lead">Ideas</span> <em>I’ve turned</em></>, <><em>into action</em></>]} />
        </div>
        {wide ? <Split /> : <Accordion />}
      </div>
    </section>
  )
}
