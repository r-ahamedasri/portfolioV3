import { motion } from 'framer-motion'
import { projects } from '../data.js'
import { Eyebrow, RevealLines } from './Reveal.jsx'
import { easeOut } from '../lib.js'
import Cover from './Covers.jsx'

const tints = ['139,92,246', '67,97,255', '255,106,61', '45,212,191']
const n = projects.length
const num = (i) => String(i + 1).padStart(2, '0')

// Fades up once as it scrolls into view. Nothing pins and nothing is tied to scroll position.
const rise = (delay = 0, y = 40) => ({
  initial: { opacity: 0, y },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-10% 0px' },
  transition: { duration: 1, ease: easeOut, delay },
})

// One project = one full screen. Covers alternate sides so the page has a rhythm.
function Panel({ p, i }) {
  return (
    <article className={`fp${i % 2 ? ' is-flip' : ''}`} style={{ '--tint': tints[i % tints.length] }} aria-labelledby={`fp-t-${i}`}>
      <span className="fp-bignum tnum" aria-hidden="true">{num(i)}</span>
      <div className="container fp-grid">
        <motion.div className="pcard-art fp-art" data-cursor="View" {...rise(0, 60)}>
          <Cover title={p.title} />
          <span className="pcard-num tnum">{num(i)} / {num(n - 1)}</span>
        </motion.div>
        <div className="fp-info">
          <motion.div className="pcard-top" {...rise(0.05)}>
            <span className="stk-tag">{p.kind}</span>
            <span className="eyebrow">{p.status}</span>
          </motion.div>
          <motion.h3 id={`fp-t-${i}`} {...rise(0.1)}>{p.title}</motion.h3>
          <motion.p className="muted fp-desc" {...rise(0.15)}>{p.description}</motion.p>
          {(p.built || p.learned) && (
            <motion.dl className="pcard-notes fp-notes" {...rise(0.2)}>
              {p.built && <div><dt>What I built</dt><dd>{p.built}</dd></div>}
              {p.learned && <div><dt>What I learned</dt><dd>{p.learned}</dd></div>}
            </motion.dl>
          )}
          <motion.div className="proj-foot" {...rise(0.25)}>
            <ul className="pills small">
              {p.stack.map((s) => <li key={s}>{s}</li>)}
            </ul>
            <div className="proj-links">
              {p.links.code && <a href={p.links.code} target="_blank" rel="noreferrer">Code ↗</a>}
              {p.links.live && <a href={p.links.live} target="_blank" rel="noreferrer">Live ↗</a>}
            </div>
          </motion.div>
        </div>
      </div>
    </article>
  )
}

export default function Projects() {
  return (
    <section className="section work" id="work">
      <div className="container">
        <Eyebrow index="Security × AI">Selected work</Eyebrow>
        <div className="work-head">
          <RevealLines className="h-xl" lines={[<><span className="h-lead">Ideas</span> <em>I’ve turned</em></>, <><em>into action</em></>]} />
        </div>
      </div>
      <div className="fp-list">
        {projects.map((p, i) => <Panel key={p.title} p={p} i={i} />)}
      </div>
    </section>
  )
}
