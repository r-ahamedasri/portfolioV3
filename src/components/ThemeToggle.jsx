import { useState } from 'react'
import { motion } from 'framer-motion'
import Magnetic from './Magnetic.jsx'

const KEY = 'theme'
const DUR = 1250 // ms for the whole sweep across the screen
const LAG = 60 // ms each layer trails the one ahead of it
const BG = { light: '#f3f0e9', dark: '#08090d' }
const EASE = 'cubic-bezier(.45,0,.55,1)'

function current() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function save(t) {
  try { localStorage.setItem(KEY, t) } catch { /* private mode: keep it for this visit only */ }
}

let busy = false

// Sun/moon switch. The new theme sweeps across the screen as a stack of panels: an ember band,
// a violet band, then the theme's own colour. Dark arrives from the right, light from the left.
// The page restyles while the panels cover it, and the trailing edge reveals it. Only transform
// is animated, so the sweep stays on the GPU even while the page restyles underneath.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(current)
  const light = theme === 'light'

  const [spin, setSpin] = useState(0)

  const toggle = (e) => {
    if (busy) return
    const next = light ? 'dark' : 'light'
    const root = document.documentElement
    const apply = () => {
      root.dataset.theme = next
      setTheme(next)
      save(next)
    }
    setSpin((s) => s + 1)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return apply()

    busy = true
    const vw = window.innerWidth
    const W = vw * 2.5 // wide panels stay over the whole screen for about a third of the sweep
    const dir = next === 'dark' ? -1 : 1 // dark travels right to left, light left to right
    const from = dir < 0 ? vw : -W
    const to = dir < 0 ? -W : vw

    const fx = document.createElement('div')
    fx.className = `theme-fx to-${next}`
    fx.setAttribute('aria-hidden', 'true')
    const layers = ['tw-ember', 'tw-violet', 'tw-main'].map((c, i) => {
      const el = document.createElement('span')
      el.className = `tw-panel ${c}`
      el.style.width = `${W}px`
      el.style.transform = `translate3d(${from}px,0,0)`
      if (i === 2) el.style.background = BG[next]
      fx.appendChild(el)
      return el
    })
    document.body.appendChild(fx)

    const anims = layers.map((el, i) =>
      el.animate(
        { transform: [`translate3d(${from}px,0,0)`, `translate3d(${to}px,0,0)`] },
        { duration: DUR, delay: i * LAG, easing: EASE, fill: 'both' }
      )
    )
    const main = anims[2]
    // The main panel covers the whole screen from about 36% to 64% of its run (sine easing over
    // a 3.5-screen trip). Swap just after it closes over the page.
    const swapAt = 2 * LAG + DUR * 0.38
    main.ready.then(() => {
      setTimeout(apply, swapAt)
    })
    main.finished
      .catch(() => {})
      .finally(() => {
        if (current() !== next) apply()
        fx.remove()
        busy = false
      })
  }

  return (
    <Magnetic strength={0.4}>
      <button
        id="theme-toggle"
        type="button"
        className={`theme-toggle${light ? ' is-light' : ''}`}
        onClick={toggle}
        aria-label={light ? 'Switch to dark mode' : 'Switch to light mode'}
        aria-pressed={light}
        data-cursor={light ? 'Dark' : 'Light'}
      >
        <motion.svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          initial={false}
          animate={{ rotate: spin * 360 }}
          transition={{ duration: 1.1, ease: [0.83, 0, 0.17, 1] }}
        >
          <mask id="theme-moon">
            <rect width="24" height="24" fill="#fff" />
            <motion.circle
              r="9"
              fill="#000"
              initial={false}
              animate={light ? { cx: 30, cy: -6 } : { cx: 17, cy: 7 }}
              transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            />
          </mask>
          <motion.circle
            cx="12"
            cy="12"
            fill="currentColor"
            mask="url(#theme-moon)"
            initial={false}
            animate={{ r: light ? 5 : 9 }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
          />
          <motion.g
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            initial={false}
            animate={light ? { opacity: 1, rotate: 0, scale: 1 } : { opacity: 0, rotate: -90, scale: 0.5 }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            style={{ originX: '12px', originY: '12px' }}
          >
            <line x1="12" y1="1.5" x2="12" y2="3.5" />
            <line x1="12" y1="20.5" x2="12" y2="22.5" />
            <line x1="1.5" y1="12" x2="3.5" y2="12" />
            <line x1="20.5" y1="12" x2="22.5" y2="12" />
            <line x1="4.6" y1="4.6" x2="6" y2="6" />
            <line x1="18" y1="18" x2="19.4" y2="19.4" />
            <line x1="4.6" y1="19.4" x2="6" y2="18" />
            <line x1="18" y1="6" x2="19.4" y2="4.6" />
          </motion.g>
        </motion.svg>
      </button>
    </Magnetic>
  )
}
