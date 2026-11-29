// Shortcut tilt: when a shortcut (nav link, menu, logo, back to top, hero badge, "see the certifications")
// jumps to a section, it plays in three unhurried steps:
//   1. the page slowly tilts back and the headings turn 3D (no scrolling yet),
//   2. it glides to the section while tilted,
//   3. it slowly eases back to the flat page.
// Normal scrolling never tilts. Only a transform animates, so it stays smooth.
//
// To turn it off on phones, set TILT_ON_PHONES to false.
export const TILT_ON_PHONES = true

const PHONE_QUERY = '(max-width: 760px)'
const TILT_IN = 0.75 // seconds to tilt back
const TILT_OUT = 0.85 // seconds to ease back to flat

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

// Glide to `el` with the tilt. Returns false when the tilt is off, so the caller scrolls normally.
export function tiltScrollTo(el, lenis) {
  if (!el || !lenis || !canTilt()) return false
  if (state) finish()

  const main = document.querySelector('main')
  const phone = window.matchMedia(PHONE_QUERY).matches
  // Measure the target now, while the page is still flat.
  const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
  const targetY = clamp(Math.round(el.getBoundingClientRect().top + window.scrollY), 0, maxY)
  const dist = Math.abs(targetY - window.scrollY)
  const glide = clamp(1.0 + dist / 7000, 1.1, 2.2)
  const now = performance.now()
  const s = (state = {
    main, phone, lenis, targetY, glide,
    max: phone ? 46 : 54,
    phase: 'in', phaseStart: now, from: 0, tilt: 0,
    clipY: -1e9, raf: 0, last: now,
  })

  main.style.willChange = 'transform'
  // Headings stand up off the tilted page: stretched by 1/cos(tilt) so they read upright, not squashed.
  document.documentElement.style.setProperty('--tilt-stand', (1 / Math.cos((s.max * Math.PI) / 180)).toFixed(3))
  document.documentElement.classList.add('tilt-on')
  window.addEventListener('wheel', release, { passive: true })
  window.addEventListener('touchstart', release, { passive: true })

  const step = (t) => {
    if (state !== s) return
    try {
      const now2 = Math.max(t, s.last)
      s.last = now2
      const el2 = (now2 - s.phaseStart) / 1000

      if (s.phase === 'in') {
        const k = clamp(el2 / TILT_IN, 0, 1)
        s.tilt = s.max * easeInOut(k)
        if (k >= 1) {
          s.phase = 'glide'
          s.phaseStart = now2
          s.lenis.scrollTo(s.targetY, {
            duration: s.glide, easing: easeInOut, force: true,
            onComplete: () => { if (state === s) release() },
          })
        }
      } else if (s.phase === 'glide') {
        s.tilt = s.max
        // Safety net if the glide never reports that it finished.
        if (el2 > s.glide + 0.4) release()
      } else {
        const k = clamp(el2 / TILT_OUT, 0, 1)
        s.tilt = s.from * (1 - easeInOutSine(k))
        if (k >= 1) { finish(); return }
      }
      if (!s.main.isConnected) { finish(); return }
      paint(s)
    } catch (e) {
      finish()
      return
    }
    s.raf = requestAnimationFrame(step)
  }
  s.raf = requestAnimationFrame(step)
  return true
}

function paint(s) {
  const H = window.innerHeight
  const y = window.scrollY
  const top = s.main.offsetTop
  // Hinge at the bottom of the screen: the page lies back and recedes towards a horizon, like a sheet on a table.
  s.main.style.transformOrigin = `50% ${Math.round(y - top + H)}px`
  s.main.style.transform = `perspective(${s.phone ? 800 : 1000}px) rotateX(${s.tilt.toFixed(3)}deg)`
  // Draw only the part near the screen so nothing far below swings past the camera.
  // Updated in coarse steps, because each change repaints.
  if (Math.abs(y - s.clipY) > H * 0.5) {
    s.clipY = y
    const clipTop = Math.max(0, y - top - H * 6)
    const clipBottom = Math.max(0, s.main.offsetHeight - (y - top + H * 1.6))
    s.main.style.clipPath = `inset(${Math.round(clipTop)}px 0 ${Math.round(clipBottom)}px 0)`
  }
}

// Ease back to flat (the glide finished, or the reader took over with the wheel or a touch).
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
  document.documentElement.classList.remove('tilt-on', 'tilt-out')
  document.documentElement.style.removeProperty('--tilt-stand')
  if (!s) return
  cancelAnimationFrame(s.raf)
  s.main.style.transform = ''
  s.main.style.transformOrigin = ''
  s.main.style.clipPath = ''
  s.main.style.willChange = ''
}
