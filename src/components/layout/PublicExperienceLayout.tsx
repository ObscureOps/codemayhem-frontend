import { useEffect, useState } from 'react'
import { Link, useLocation, useOutlet } from 'react-router-dom'

const isFreestylePath = (pathname: string) => pathname === '/freestyle'

type TransitionPhase = 'idle' | 'exiting' | 'entering'
type TransitionDirection = 'to-freestyle' | 'to-auth'

export default function PublicExperienceLayout() {
  const location = useLocation()
  const outlet = useOutlet()

  const [reducedMotion, setReducedMotion] = useState(false)
  const [displayLocation, setDisplayLocation] = useState(location)
  const [displayOutlet, setDisplayOutlet] = useState(outlet)
  const [phase, setPhase] = useState<TransitionPhase>('idle')
  const [direction, setDirection] = useState<TransitionDirection>('to-freestyle')

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(mediaQuery.matches)

    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)

    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (location.pathname === displayLocation.pathname) return

    const wasFreestyle = isFreestylePath(displayLocation.pathname)
    const isFreestyle = isFreestylePath(location.pathname)

    // Login ↔ signup keeps using AuthLayout's existing transition.
    if (wasFreestyle === isFreestyle) return

    // Route transitions intentionally update their animation state here.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDirection(isFreestyle ? 'to-freestyle' : 'to-auth')

    if (reducedMotion) {
      setDisplayLocation(location)
      setDisplayOutlet(outlet)
      setPhase('idle')
      return
    }

    setPhase('exiting')

    const timeout = window.setTimeout(() => {
      setDisplayLocation(location)
      setDisplayOutlet(outlet)
      setPhase('entering')

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => setPhase('idle'))
      })
    }, 180)

    return () => window.clearTimeout(timeout)
    // The outlet is intentionally captured when the route transition starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname])

  const routeIsSameExperience =
    isFreestylePath(displayLocation.pathname) === isFreestylePath(location.pathname)
  const visibleLocation = routeIsSameExperience ? location : displayLocation
  const visibleOutlet = routeIsSameExperience ? outlet : displayOutlet
  const isFreestyle = isFreestylePath(visibleLocation.pathname)
  const enteringOffset = direction === 'to-freestyle' ? 18 : -18
  const exitingOffset = direction === 'to-freestyle' ? -18 : 18
  const translateX =
    phase === 'exiting'
      ? exitingOffset
      : phase === 'entering'
        ? enteringOffset
        : 0

  const transitionStyle = {
    opacity: phase === 'idle' ? 1 : 0,
    transform: `translateX(${reducedMotion ? 0 : translateX}px)`,
    transition: reducedMotion
      ? 'opacity 120ms linear'
      : 'transform 220ms ease, opacity 220ms ease',
  }

  if (isFreestyle) {
    return (
      <div className="min-h-screen bg-[#070a0f] text-[#e8e5dc]">
        <div className="min-h-screen" style={transitionStyle}>
          {visibleOutlet}
        </div>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen">
      <div className="min-h-screen" style={transitionStyle}>
        {displayOutlet}
      </div>

      <Link
        to="/freestyle"
        className="fixed left-1/2 top-8 z-50 -translate-x-1/2 border border-signal/70 bg-ink/90 px-3 py-2 font-mono text-[10px] font-semibold tracking-[0.08em] text-signal transition-colors hover:bg-signal hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-signal sm:top-12 sm:px-4 sm:text-xs sm:tracking-[0.12em]"
      >
        FREESTYLE
      </Link>
    </div>
  )
}
