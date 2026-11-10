import { track } from '@vercel/analytics'

type AnalyticsValue = string | number | boolean

/**
 * Best-effort custom event tracking. Vercel Analytics only records these on
 * deployments where Web Analytics is enabled; local development and preview
 * environments fail silently.
 */
export function trackEvent(name: string, properties?: Record<string, AnalyticsValue>) {
  try {
    track(name, properties)
  } catch {
    // Analytics must never affect the product.
  }
}
