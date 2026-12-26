import { useEffect, useState } from 'react'

/**
 * Registers the offline copy of the app and reports when a newer version has
 * been downloaded. It is only used once `apply` is called, or every tab is closed.
 */
export function useUpdate() {
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let current: ServiceWorkerRegistration | undefined
    const check = () => setReady(Boolean(current?.waiting))
    const watch = () => current?.installing?.addEventListener('statechange', check)

    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).then(
      (found) => {
        current = found
        setRegistration(found)
        found.addEventListener('updatefound', watch)
        watch()
        check()
      },
      (error) => console.error('Offline use is unavailable', error),
    )

    // A Home Screen app can stay open for days, so look again when it's reopened.
    const lookAgain = () => {
      if (document.visibilityState === 'visible') current?.update().catch(() => {}) // offline
    }
    document.addEventListener('visibilitychange', lookAgain)
    return () => {
      document.removeEventListener('visibilitychange', lookAgain)
      current?.removeEventListener('updatefound', watch)
    }
  }, [])

  const apply = () => {
    const waiting = registration?.waiting
    if (!waiting) return location.reload()
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), {
      once: true,
    })
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  return { ready, apply }
}
