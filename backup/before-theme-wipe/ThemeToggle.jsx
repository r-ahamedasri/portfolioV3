import { useState } from 'react'
import { motion } from 'framer-motion'
import Magnetic from './Magnetic.jsx'

const KEY = 'theme'
const COVER = 560 // ms for the disc to grow over the page
const LIFT = 760 // ms for it to sweep away and reveal the new theme
const BG = { light: '#f3f0e9', dark: '#08090d' }
const TINT = { light: '#fbe3d4', dark: '#141a3a' }
const GLOW = 90 // px of glowing rim outside the disc

// Sparks that fly out of the button the moment it is pressed.
function sparks(fx, x, y) {
  const n = 16
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i')
    s.className = 'fx-spark'
    s.style.left = `${x}px`
    s.style.top = `${y}px`
    s.style.setProperty('--a', `${(360 / n) * i + Math.random() * 14}deg`)
    s.style.setProperty('--d', `${120 + Math.random() * 220}px`)
    s.style.setProperty('--s', `${3 + Math.random() * 4}px`)
    s.style.setProperty('--t', `${550 + Math.random() * 450}ms`)
    s.style.setProperty('--c', ['var(--ember)', 'var(--cobalt)', 'var(--violet)', '#ffd27a'][i % 4])
    fx.appendChild(s)
  }
}

function current() {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

function save(t) {
  try { localStorage.setItem(KEY, t) } catch { /* private mode: keep it for this visit only */ }
}

let busy = false

// Sun/moon switch. A disc in the new theme's colour, edged by a glowing rim, swells out of the
// button and covers the page. The theme swaps underneath while nothing is moving (so the heavy
// restyle never shows as a stutter), then the disc sweeps up and away to reveal the new page.
// Only transform and opacity are animated, so it stays on the GPU.
export default function ThemeToggle() {
  const [theme, setTheme] = useState(current)
  const light = theme === 'light'

  const [spin, setSpin] = useState(0)

  const toggle = async (e) => {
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
    const r = e.currentTarget.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = r.top + r.height / 2
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + GLOW
    const D = R * 2

    const fx = document.createElement('div')
    fx.className = `theme-fx to-${next}`
    fx.setAttribute('aria-hidden', 'true')
    const disc = document.createElement('span')
    disc.className = 'tf-disc'
    Object.assign(disc.style, {
      width: `${D}px`, height: `${D}px`, left: `${x - R}px`, top: `${y - R}px`,
      background: `radial-gradient(closest-side, ${BG[next]} calc(100% - ${GLOW + 260}px), ${TINT[next]} calc(100% - ${GLOW + 6}px), #fff calc(100% - ${GLOW}px), rgba(255,150,95,.9) calc(100% - ${GLOW - 8}px), rgba(139,92,246,.45) calc(100% - ${GLOW - 34}px), transparent 100%)`,
    })
    const pulse = document.createElement('span')
    pulse.className = 'tf-pulse'
    Object.assign(pulse.style, { left: `${x}px`, top: `${y}px` })
    fx.append(disc, pulse)
    sparks(fx, x, y)
    document.body.appendChild(fx)

    try {
      pulse.animate(
        { transform: ['scale(1)', 'scale(3.2)'], opacity: [0.9, 0] },
        { duration: 600, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }
      )
      await disc.animate(
        { transform: ['scale(0.02)', 'scale(1)'] },
        { duration: COVER, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }
      ).finished

      // Swap while the cover hides everything. The lift below only starts its clock once the
      // restyled page has been painted, so the heavy frame never shows up as a jump.
      apply()

      await disc.animate(
        { transform: ['translate3d(0,0,0) scale(1)', `translate3d(0,${-(y + R + 40)}px,0) scale(1.06)`] },
        { duration: LIFT, easing: 'cubic-bezier(.55,0,.15,1)', fill: 'forwards' }
      ).finished
    } catch {
      if (current() !== next) apply()
    } finally {
      fx.remove()
      busy = false
    }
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
