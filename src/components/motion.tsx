import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../lib/hooks'

/**
 * A thin scroll-position readout. It is feedback, not decoration: the bar
 * shows how far through the current page the reader is.
 */
export function ScrollProgress() {
  const bar = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`
    }
    const request = () => {
      if (frame) return
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', request)
    return () => {
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', request)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  return (
    <div className="scroll-progress" aria-hidden="true">
      <span ref={bar} />
    </div>
  )
}

/**
 * Counts a value up once it enters the viewport. The final value is always
 * present for assistive technology; the animated number is decorative.
 */
export function CountUp({
  value,
  format,
  duration = 560,
  className,
}: {
  value: number
  format: (value: number) => string
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const [display, setDisplay] = useState(0)
  const shown = reduced ? value : display

  useEffect(() => {
    if (reduced) return
    const element = ref.current
    if (!element) return

    let frame = 0
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        observer.disconnect()
        const start = performance.now()
        const tick = (now: number) => {
          const progress = Math.min(1, (now - start) / duration)
          const eased = 1 - Math.pow(1 - progress, 3)
          setDisplay(value * eased)
          if (progress < 1) frame = requestAnimationFrame(tick)
          else setDisplay(value)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.45 },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [value, duration, reduced])

  return (
    <>
      <span ref={ref} className={className} aria-hidden="true">
        {format(shown)}
      </span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
