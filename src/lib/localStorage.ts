const STORAGE_PREFIX = 'cwp-coaching-diary:'

/** Read versioned, non-sensitive preview data from this browser/device. */
export function loadLocalData<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

/** Save preview data locally. Returns false when browser storage is unavailable/full. */
export function saveLocalData<T>(key: string, value: T): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function clearLocalData(key: string): boolean {
  try {
    window.localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
}

export { STORAGE_PREFIX }
