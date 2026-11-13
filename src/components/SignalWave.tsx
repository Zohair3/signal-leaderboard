import { useId } from 'react'

const TRACE =
  'M0 130 L80 130 L96 84 L112 176 L128 130 L240 130 L256 108 L272 152 L288 130 L400 130 L416 48 L432 212 L448 130 L560 130 L576 96 L592 164 L608 130 L720 130 L736 64 L752 196 L768 130 L880 130 L896 112 L912 148 L928 130 L1040 130 L1056 38 L1072 222 L1088 130 L1200 130 L1216 100 L1232 160 L1248 130 L1360 130 L1376 76 L1392 184 L1408 130 L1440 130'

export function SignalWave({ variant = 'hero' }: { variant?: 'hero' | 'gate' }) {
  const rawId = useId()
  const gradientId = `signal-wave-${variant}-${rawId.replace(/:/g, '')}`

  return (
    <div className={`signal-wave signal-wave--${variant}`} aria-hidden="true">
      <svg viewBox="0 0 1440 260" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="currentColor" stopOpacity="0" />
            <stop offset="0.18" stopColor="currentColor" stopOpacity="0.8" />
            <stop offset="0.82" stopColor="currentColor" stopOpacity="0.8" />
            <stop offset="1" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          className="signal-wave__line"
          d={TRACE}
          stroke={`url(#${gradientId})`}
        />
        <path
          className="signal-wave__pulse"
          d={TRACE}
          stroke={`url(#${gradientId})`}
        />
      </svg>
    </div>
  )
}
