import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'framer-motion'
import { projects } from '../data.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'
import { easeOut, useReducedMotion } from '../lib.js'
import Cover from './Covers.jsx'

const n = projects.length
const tints = ['139,92,246', '67,97,255', '255,106,61', '45,212,191']
const tint = (i) => ({ '--tint': tints[i % tints.length] })
const num = (i) => String(i + 1).padStart(2, '0')
const slug = (p) => `project-${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
const sentences = (s) => s.split(/(?<=\.)\s+/)
const summary = (p) => sentences(p.description)[0]
const indexFromHash = () => projects.findIndex((p) => `#${slug(p)}` === window.location.hash)

// One line of the index: name, one-line summary, type, status, main stack and a small cover.
function Row({ p, i, onOpen }) {
  return (
    <motion.li
      style={tint(i)}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-5% 0px' }}
      transition={{ duration: 0.9, ease: easeOut, delay: i * 0.06 }}
    >
      <button type="button" className="pj-row" data-i={i} onClick={(e) => onOpen(i, e.currentTarget.querySelector('.pj-thumb'))} aria-label={`Open ${p.title}`}>
        <span className="pj-num tnum">{num(i)}</span>
        <span className="pj-main">
          <span className="pj-title">{p.title}</span>
          <span className="pj-sum">{summary(p)}</span>
          <span className="pj-tags">
            <span className="pj-chip is-kind">{p.kind}</span>
            <span className={`pj-chip ${p.status === 'Completed' ? 'is-done' : 'is-wip'}`}>{p.status}</span>
            {p.stack.slice(0, 3).map((s) => <span className="pj-chip" key={s}>{s}</span>)}
          </span>
        </span>
        <span className="pj-thumb"><Cover title={p.title} /></span>
        <span className="pj-go" aria-hidden="true">→</span>
      </button>
    </motion.li>
  )
}

// The project's own page. It sits over the site, scrolls on its own, and has its own address (#project-…).
function ProjectPage({ i, from, onBack, onGo }) {
  const p = projects[i]
  const next = (i + 1) % n
  const page = useRef(null)
  const art = useRef(null)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(false)

  // The small cover flies from the list into the big cover spot (FLIP, transform only).
  useLayoutEffect(() => {
    setShown(false)
    if (page.current) page.current.scrollTop = 0
    const a = from?.getBoundingClientRect()
    const target = art.current
    const b = target?.getBoundingClientRect()
    let t1 = 0
    let t2 = 0
    let fly = null
    if (!a || !a.width || !b?.width || reduced) {
      t1 = requestAnimationFrame(() => setShown(true))
      return () => cancelAnimationFrame(t1)
    }
    fly = document.createElement('div')
    fly.className = 'pj-fly'
    fly.appendChild(target.firstElementChild.cloneNode(true))
    Object.assign(fly.style, {
      left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`,
      transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})`,
    })
    document.body.appendChild(fly)
    target.style.opacity = '0'
    fly.getBoundingClientRect()
    fly.style.transition = 'transform .9s cubic-bezier(.76,0,.24,1)'
    fly.style.transform = 'none'
    const end = () => { target.style.opacity = ''; fly?.remove(); fly = null }
    fly.addEventListener('transitionend', end, { once: true })
    t2 = window.setTimeout(end, 1200)
    t1 = window.setTimeout(() => setShown(true), 300)
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); end() }
  }, [i, from, reduced])

  useEffect(() => {
    page.current?.querySelector('.pj-back')?.focus({ preventScroll: true })
    const key = (e) => { if (e.key === 'Escape') onBack() }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [i, onBack])

  const rest = sentences(p.description).slice(1).join(' ')
  return (
    <div className={`pj-page${shown ? ' is-shown' : ''}`} style={tint(i)} ref={page} role="dialog" aria-modal="true" aria-labelledby="pj-page-title" data-lenis-prevent>
      <div className="pj-bar">
        <div className="container">
          <button type="button" className="pj-back" onClick={onBack}><span aria-hidden="true">←</span> All projects</button>
          <span className="pj-count tnum">{num(i)} / {num(n - 1)}</span>
        </div>
      </div>
      <article className="container pj-hero">
        <div className="pj-tags pj-in" style={{ '--dl': '.1s' }}>
          <span className="pj-chip is-kind">{p.kind}</span>
          <span className={`pj-chip ${p.status === 'Completed' ? 'is-done' : 'is-wip'}`}>{p.status}</span>
        </div>
        <h1 className="pj-page-title" id="pj-page-title"><span className="pj-mask"><span>{p.title}<span className="pj-dot">.</span></span></span></h1>
        <p className="pj-lede pj-in" style={{ '--dl': '.25s' }}>{summary(p)}</p>
        <div className="pj-art" ref={art}><Cover title={p.title} /></div>
        <div className="pj-body">
          <div className="pj-text">
            <section className="pj-block pj-in" style={{ '--dl': '.35s' }}><h2>Overview</h2><p>{rest ? `${summary(p)} ${rest}` : p.description}</p></section>
            {p.built && <section className="pj-block pj-in" style={{ '--dl': '.45s' }}><h2>What I built</h2><p>{p.built}</p></section>}
            {p.learned && <blockquote className="pj-quote pj-in" style={{ '--dl': '.55s' }}>{p.learned}<small>What I learned</small></blockquote>}
          </div>
          <dl className="pj-side pj-in" style={{ '--dl': '.4s' }}>
            <div><dt>Type</dt><dd>{p.kind}</dd></div>
            <div><dt>Status</dt><dd>{p.status}</dd></div>
            <div><dt>Stack</dt><dd><ul className="pills small">{p.stack.map((s) => <li key={s}>{s}</li>)}</ul></dd></div>
            {(p.links.code || p.links.live) && (
              <div className="pj-cta">
                {p.links.code && <a className="pj-btn" href={p.links.code} target="_blank" rel="noreferrer">View code ↗</a>}
                {p.links.live && <a className="pj-btn" href={p.links.live} target="_blank" rel="noreferrer">Visit site ↗</a>}
              </div>
            )}
          </dl>
        </div>
        <button type="button" className="pj-next" style={tint(next)} onClick={() => onGo(next)}>
          <span><small>Next project</small><b>{projects[next].title}</b></span>
          <span className="pj-go" aria-hidden="true">→</span>
        </button>
      </article>
    </div>
  )
}

export default function Projects() {
  const [open, setOpen] = useState(-1)
  const from = useRef(null)
  const lastRow = useRef(-1)
  const savedY = useRef(null) // where the site was scrolled when a project page opened
  const fromLink = useRef(indexFromHash() >= 0) // the site was opened straight onto a project page

  // The address follows the open project, so the browser's back button and shared links work.
  useEffect(() => {
    const sync = () => {
      const i = indexFromHash()
      if (i < 0) { setOpen(-1); return }
      setOpen(i)
    }
    sync()
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  // While a project page is open, the site behind it stays still.
  useEffect(() => {
    const root = document.documentElement
    if (open >= 0) {
      if (lastRow.current < 0) savedY.current = fromLink.current ? null : window.scrollY
      fromLink.current = false
      lastRow.current = open
      window.__lenis?.stop()
      root.classList.add('pj-open')
    } else {
      root.classList.remove('pj-open')
      if (!root.classList.contains('is-loading')) window.__lenis?.start()
      // Put the site back where it was. Stepping back in history can make the browser jump to a section
      // named in the old address (#journey and so on), so restore now and once more on the next frame.
      // Opened from a shared link, there is no old spot: land on the project list instead.
      if (lastRow.current >= 0) {
        const work = document.getElementById('work')
        const y = savedY.current ?? (work ? work.getBoundingClientRect().top + window.scrollY : 0)
        const put = () => {
          if (window.__lenis) window.__lenis.scrollTo(y, { immediate: true, force: true })
          else window.scrollTo(0, y)
        }
        put()
        requestAnimationFrame(put)
        window.setTimeout(put, 60)
        savedY.current = null
      }
      if (lastRow.current >= 0) {
        document.querySelector(`.pj-row[data-i="${lastRow.current}"]`)?.focus({ preventScroll: true })
        lastRow.current = -1
      }
    }
  }, [open])
  useEffect(() => () => document.documentElement.classList.remove('pj-open'), [])

  const pushed = useRef(false) // true when opening the page added a history step we can step back over
  useEffect(() => {
    const off = () => { if (indexFromHash() < 0) pushed.current = false }
    window.addEventListener('hashchange', off)
    return () => window.removeEventListener('hashchange', off)
  }, [])
  const go = useCallback((i, thumb = null) => {
    from.current = thumb
    const h = `#${slug(projects[i])}`
    if (window.location.hash === h) { setOpen(i); return }
    if (indexFromHash() >= 0) { window.location.replace(h); return } // next project: swap, no extra history step
    pushed.current = true
    window.location.hash = h
  }, [])
  const back = useCallback(() => {
    from.current = null
    if (pushed.current) { pushed.current = false; window.history.back(); return }
    // Opened from a shared link: drop the project from the address without leaving the site.
    if (indexFromHash() >= 0) window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setOpen(-1)

  }, [])

  return (
    <section className="section work" id="work">
      <div className="container">
        <Eyebrow index="Security × AI">Selected work</Eyebrow>
        <div className="work-head">
          <RevealLines className="h-xl" lines={[<><span className="h-lead">Ideas</span> <em>I’ve turned</em></>, <><em>into action</em></>]} />
        </div>
        <ul className="pj-list">
          {projects.map((p, i) => <Row key={p.title} p={p} i={i} onOpen={go} />)}
        </ul>
        <p className="pj-note">Pick a project to open its page.</p>
      </div>
      {open >= 0 && createPortal(<ProjectPage i={open} from={from.current} onBack={back} onGo={(i) => go(i, null)} />, document.body)}
    </section>
  )
}
