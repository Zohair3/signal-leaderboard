import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * A quiet Aceternity/Magic-style atmosphere: a pointer spotlight, a slow
 * diagonal beam and a masked grid. It never receives pointer events and
 * disables its movement under prefers-reduced-motion.
 */
export function HeroAtmosphere({ targetRef }: { targetRef: RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const target = targetRef.current
    if (!target) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    let frame = 0
    const onMove = (event: PointerEvent) => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const rect = target.getBoundingClientRect()
        const x = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100))
        const y = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100))
        target.style.setProperty('--spot-x', `${x}%`)
        target.style.setProperty('--spot-y', `${y}%`)
        target.style.setProperty('--spot-alpha', '1')
      })
    }
    const onLeave = () => {
      target.style.setProperty('--spot-x', '50%')
      target.style.setProperty('--spot-y', '50%')
      target.style.setProperty('--spot-alpha', '0')
    }

    target.addEventListener('pointermove', onMove)
    target.addEventListener('pointerleave', onLeave)
    return () => {
      target.removeEventListener('pointermove', onMove)
      target.removeEventListener('pointerleave', onLeave)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [targetRef])

  return (
    <div className="hero-atmosphere" ref={ref} aria-hidden="true">
      <div className="hero-atmosphere__grid" />
      <div className="hero-atmosphere__beam" />
      <div className="hero-atmosphere__spot" />
    </div>
  )
}
