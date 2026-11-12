import type { CSSProperties, ReactNode } from 'react'

export function Marquee({
  children,
  speed = 38,
  className,
}: {
  children: ReactNode
  speed?: number
  className?: string
}) {
  return (
    <div
      className={`marquee${className ? ` ${className}` : ''}`}
      style={{ '--marquee-duration': `${speed}s` } as CSSProperties}
    >
      <div className="marquee__track">
        <div className="marquee__group">{children}</div>
        <div className="marquee__group" aria-hidden="true" inert>
          {children}
        </div>
      </div>
    </div>
  )
}
