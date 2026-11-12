import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Info, TriangleAlert, X } from 'lucide-react'
import { ToastContext, type ToastInput } from '../lib/toast'

interface ToastItem extends ToastInput {
  id: number
}

let nextToastId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const timers = useRef<number[]>([])

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }, [])

  const toast = useCallback(
    (input: ToastInput) => {
      const id = nextToastId++
      setItems((current) => [...current.slice(-2), { id, ...input }])
      timers.current.push(window.setTimeout(() => dismiss(id), 4400))
    },
    [dismiss],
  )

  useEffect(() => {
    const timerList = timers.current
    return () => {
      for (const timer of timerList) window.clearTimeout(timer)
    }
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="region" aria-label="Notifications">
        {items.map((item) => (
          <div
            className={`toast toast--${item.tone ?? 'default'}`}
            key={item.id}
            role="status"
          >
            <span className="toast__icon" aria-hidden="true">
              {item.tone === 'success' ? (
                <Check size={13} />
              ) : item.tone === 'warning' ? (
                <TriangleAlert size={13} />
              ) : (
                <Info size={13} />
              )}
            </span>
            <span className="toast__copy">
              <b>{item.title}</b>
              {item.description && <small>{item.description}</small>}
            </span>
            <button
              type="button"
              className="toast__close"
              onClick={() => dismiss(item.id)}
              aria-label="Dismiss notification"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
