// Shortcut tilt. The page lies back like a sheet on a table and the section headings stand straight up
// off it, facing you, like signs. It runs in two cases:
//   - a shortcut click (nav, menu, logo, back to top, hero badge, "see the certifications"):
//       1. the page slowly tilts back and the headings stand up (no scrolling yet),
//       2. it glides to the section while tilted,
//       3. it slowly eases back to the flat page;
//   - dragging the browser's scrollbar: it tilts while you drag and eases flat when you stop or let go.
// Wheel and touch scrolling stay flat. Only transforms animate, so it stays smooth.
//
// To turn it off on phones, set TILT_ON_PHONES to false.
export const TILT_ON_PHONES = true

const PHONE_QUERY = '(max-width: 760px)'
const TILT_IN = 0.75 // seconds to tilt back (matches the heading transition in styles.css)
const TILT_OUT = 0.85 // seconds to ease back to flat
const DRAG_IDLE = 450 // ms without scrolling before a scrollbar drag eases flat

let state = null

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2

function canTilt() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (!TILT_ON_PHONES && window.matchMedia(PHONE_QUERY).matches) return false
  return !!document.querySelector('main')
}

// Start the tilt. `onTilted` runs once the page is fully tilted back.
function begin(mode, onTilted) {
  if (state) finish()
  const main = document.querySelector('main')
  const phone = window.matchMedia(PHONE_QUERY).matches
  const now = performance.now()
  const s = (state = {
    main, phone, mode, onTilted,
    max: phone ? 46 : 54,
    phase: 'in', phaseStart: now, from: 0, tilt: 0, raf: 0, last: now,
  })
  const root = document.documentElement
  main.style.willChange = 'transform'
  root.style.setProperty('--tilt-deg', String(s.max))
  root.classList.add('tilt-on')
  if (mode === 'glide') {
    window.addEventListener('wheel', release, { passive: true })
    window.addEventListener('touchstart', release, { passive: true })
  }

  const step = (t) => {
    if (state !== s) return
    try {
      const now2 = Math.max(t, s.last)
      s.last = now2
      const el = (now2 - s.phaseStart) / 1000
      if (s.phase === 'in') {
        const k = clamp(el / TILT_IN, 0, 1)
        s.tilt = s.max * easeInOut(k)
        if (k >= 1) {
          s.phase = 'hold'
          s.phaseStart = now2
          if (s.onTilted) s.onTilted(s)
        }
      } else if (s.phase === 'hold') {
        s.tilt = s.max
        if (s.holdUntil && now2 > s.holdUntil) release()
      } else {
        const k = clamp(el / TILT_OUT, 0, 1)
        s.tilt = s.from * (1 - easeInOutSine(k))
        if (k >= 1) { finish(); return }
      }
      if (!s.main.isConnected) { finish(); return }
      const H = window.innerHeight
      const y = window.scrollY
      // Hinge at the bottom of the screen: the page lies back and recedes towards a horizon.
      s.main.style.transformOrigin = `50% ${Math.round(y - s.main.offsetTop + H)}px`
      s.main.style.transform = `perspective(${s.phone ? 800 : 1000}px) rotateX(${s.tilt.toFixed(3)}deg)`
    } catch (e) {
      finish()
      return
    }
    s.raf = requestAnimationFrame(step)
  }
  s.raf = requestAnimationFrame(step)
  return s
}

// Shortcut glide. Returns false when the tilt is off, so the caller scrolls normally.
export function tiltScrollTo(el, lenis) {
  if (!el || !lenis || !canTilt()) return false
  // Measure the target now, while the page is still flat.
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const targetY = clamp(Math.round(el.getBoundingClientRect().top + window.scrollY), 0, maxY)
  const glide = clamp(1.0 + Math.abs(targetY - window.scrollY) / 7000, 1.1, 2.2)
  begin('glide', (s) => {
    s.holdUntil = s.last + (glide + 0.4) * 1000 // safety net if the glide never reports back
    lenis.scrollTo(targetY, {
      duration: glide, easing: easeInOut, force: true,
      onComplete: () => { if (state === s) release() },
    })
  })
  return true
}

// Ease back to flat.
function release() {
  const s = state
  if (!s || s.phase === 'out') return
  s.phase = 'out'
  s.phaseStart = s.last
  s.from = s.tilt
  document.documentElement.classList.add('tilt-out')
}

function finish() {
  const s = state
  state = null
  window.removeEventListener('wheel', release)
  window.removeEventListener('touchstart', release)
  const root = document.documentElement
  root.classList.remove('tilt-on', 'tilt-out')
  root.style.removeProperty('--tilt-deg')
  if (!s) return
  cancelAnimationFrame(s.raf)
  s.main.style.transform = ''
  s.main.style.transformOrigin = ''
  s.main.style.willChange = ''
}

// ---- Scrollbar drag ----
// A press in the scrollbar gutter (right of the page's content box) followed by scrolling tilts the page.
let dragging = false
let idleTimer = 0
let dragStartY = 0

function onDown(e) {
  if (e.button !== 0) return
  const gutter = document.documentElement.clientWidth
  if (gutter >= window.innerWidth || e.clientX < gutter) return
  dragging = true
  dragStartY = window.scrollY
}
function onUp() {
  if (!dragging) return
  dragging = false
  if (state && state.mode === 'drag') release()
}
function onMove(e) {
  // A move with no button held means the drag ended outside the window.
  if (dragging && e.buttons === 0) onUp()
}
function onScroll() {
  if (!dragging || !canTilt()) return
  if (Math.abs(window.scrollY - dragStartY) < 24 && !(state && state.mode === 'drag')) return
  if (state && state.mode === 'glide') return
  if (state && state.mode === 'drag' && state.phase === 'out') {
    // Dragging again while it eases flat: tilt back from where it is.
    state.phase = 'in'
    state.phaseStart = state.last - (state.tilt / state.max) * TILT_IN * 1000
    document.documentElement.classList.remove('tilt-out')
  } else if (!state) {
    begin('drag')
  }
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => { if (state && state.mode === 'drag') release() }, DRAG_IDLE)
}

if (typeof window !== 'undefined' && !window.__tiltDrag) {
  window.__tiltDrag = true
  window.addEventListener('mousedown', onDown, { capture: true, passive: true })
  window.addEventListener('mouseup', onUp, { capture: true, passive: true })
  window.addEventListener('mousemove', onMove, { passive: true })
  window.addEventListener('blur', onUp)
  window.addEventListener('scroll', onScroll, { passive: true })
}
