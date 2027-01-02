import type { Profile } from './profiles'

const IDB_NAME = 'signal-state-cache'
const IDB_STORE = 'kv'
const IDB_VERSION = 1

export interface SavedLens {
  id: string
  name: string
  savedAt: string
  profile: Profile
}

let dbPromise: Promise<IDBDatabase | null> | null = null

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null)
  }
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(IDB_NAME, IDB_VERSION)
      request.onupgradeneeded = () => {
        const db = request.result
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
  return dbPromise
}

export function mirrorCacheWrite(key: string, serialized: string): void {
  void openCacheDb().then((db) => {
    if (!db) return
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(serialized, key)
    } catch {
      // IndexedDB can be unavailable in private browsing; localStorage remains primary.
    }
  })
}

export function readCacheBackup(key: string): Promise<string | null> {
  return openCacheDb().then(
    (db) =>
      new Promise((resolve) => {
        if (!db) {
          resolve(null)
          return
        }
        try {
          const tx = db.transaction(IDB_STORE, 'readonly')
          const req = tx.objectStore(IDB_STORE).get(key)
          req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null)
          req.onerror = () => resolve(null)
        } catch {
          resolve(null)
        }
      }),
  )
}

export function encodeProfileToUrlParam(profile: Profile): string {
  const payload = JSON.stringify(profile)
  const bytes = new TextEncoder().encode(payload)
  let binary = ''
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeProfileFromUrlParam(encoded: string): unknown {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const padLength = (4 - (padded.length % 4)) % 4
    const binary = atob(padded + '='.repeat(padLength))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

export function buildShareableLensUrl(profile: Profile): string {
  const url = new URL(window.location.href)
  url.pathname = '/lens'
  url.searchParams.set('lens', encodeProfileToUrlParam(profile))
  return url.toString()
}
