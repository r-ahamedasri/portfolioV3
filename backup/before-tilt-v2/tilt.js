// Shortcut tilt: when a shortcut (nav link, back to top, hero badge, "see the certifications") jumps
// to a section, the page tilts back in 3D while it glides, then springs flat. Normal scrolling never tilts.
//
// To turn it off on phones later, set TILT_ON_PHONES to false.
export const TILT_ON_PHONES = true

const PHONE_QUERY = '(max-width: 760px)'
let raf = 0
let state = null

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)

function canTilt() {
  if (typeof window === 'undefined') return false
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
  if (!TILT_ON_PHONES && window.matchMedia(PHONE_QUERY).matches) return false
  return !!document.querySelector('main')
}

function reset(main) {
  const root = document.documentElement
  root.classList.remove('tilt-on')
  root.style.removeProperty('--ex')
  if (main) {
    main.style.transform = ''
    main.style.transformOrigin = ''
    main.style.clipPath = ''
  }
}

function stopOnInput() {
  // The reader grabbed the page: drop the envelope and let the spring settle flat.
  if (state) state.until = 0
}

// Tilt for `duration` seconds (the length of the scroll glide).
export function tiltFor(duration = 1.6) {
  if (!canTilt()) return
  const main = document.querySelector('main')
  const phone = window.matchMedia(PHONE_QUERY).matches
  const max = phone ? 24 : 32
  const now = performance.now()
  if (state) {
    state.start = now
    state.until = now + duration * 1000
    return
  }
  state = { main, max, phone, start: now, until: now + duration * 1000, tilt: 0, v: 0, prev: now }
  document.documentElement.classList.add('tilt-on')
  window.addEventListener('wheel', stopOnInput, { passive: true })
  window.addEventListener('touchstart', stopOnInput, { passive: true })

  const step = (t) => {
    const s = state
    if (!s) return
    try {
      // Real elapsed time, integrated in small steps, so a slow or throttled frame rate can't leave it stuck.
      let left = clamp((t - s.prev) / 1000, 0, 0.5)
      s.prev = t
      // Envelope: rise over the first 30%, hold, release over the last 30%.
      const span = Math.max(1, s.until - s.start)
      const k = clamp((t - s.start) / span, 0, 1)
      const env = t >= s.until ? 0 : k < 0.3 ? k / 0.3 : k > 0.7 ? (1 - k) / 0.3 : 1
      const target = s.max * clamp(env, 0, 1)
      // Under-damped spring: a small bounce as it lands flat.
      while (left > 0) {
        const dt = Math.min(left, 1 / 120)
        s.v += ((target - s.tilt) * 120 - s.v * 15) * dt
        s.tilt += s.v * dt
        left -= dt
      }
      // Safety net: always flat again 1.5 s after the glide ends.
      const done = t >= s.until && ((Math.abs(s.tilt) < 0.02 && Math.abs(s.v) < 0.05) || t > s.until + 1500)

      if (done || !s.main.isConnected) {
        finish()
        return
      }
      const H = window.innerHeight
      const y = window.scrollY
      const top = s.main.offsetTop
      const ex = clamp(Math.abs(s.tilt) / s.max, 0, 1)
      const scale = 1 - 0.14 * ex
      s.main.style.transformOrigin = `50% ${Math.round(y - top + H * 0.55)}px`
      s.main.style.transform = `perspective(${s.phone ? 1100 : 1500}px) rotateX(${s.tilt.toFixed(3)}deg) scale(${scale.toFixed(4)})`
      // Draw only the part near the screen, so nothing far below swings past the camera.
      const clipTop = Math.max(0, y - top - H * 3)
      const clipBottom = Math.max(0, s.main.offsetHeight - (y - top + H * 1.6))
      s.main.style.clipPath = `inset(${Math.round(clipTop)}px 0 ${Math.round(clipBottom)}px 0)`
      document.documentElement.style.setProperty('--ex', ex.toFixed(3))
    } catch (e) {
      finish()
      return
    }
    raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}

function finish() {
  cancelAnimationFrame(raf)
  window.removeEventListener('wheel', stopOnInput)
  window.removeEventListener('touchstart', stopOnInput)
  reset(state?.main)
  state = null
}
