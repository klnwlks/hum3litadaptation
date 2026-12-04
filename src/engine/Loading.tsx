import { useEffect, useState } from 'react'
import { DefaultLoadingManager } from 'three'

// Covers the screen until every texture requested through three's default manager has settled.
// If nothing starts loading within GRACE_MS there is nothing to wait for.
const GRACE_MS = 1500
const FADE_MS = 600

export function Loading() {
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [gone, setGone] = useState(false)

  useEffect(() => {
    const manager = DefaultLoadingManager
    const previous = { start: manager.onStart, progress: manager.onProgress, load: manager.onLoad }
    manager.onStart = (_url, loaded, total) => setProgress(total ? loaded / total : 0)
    manager.onProgress = (_url, loaded, total) => setProgress(total ? loaded / total : 1)
    manager.onLoad = () => setDone(true)
    const grace = setTimeout(() => setDone(true), GRACE_MS)
    return () => {
      clearTimeout(grace)
      manager.onStart = previous.start
      manager.onProgress = previous.progress
      manager.onLoad = previous.load
    }
  }, [])

  useEffect(() => {
    if (!done) return
    const timer = setTimeout(() => setGone(true), FADE_MS)
    return () => clearTimeout(timer)
  }, [done])

  if (gone) return null
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black text-neutral-400 transition-opacity ease-out"
      style={{ opacity: done ? 0 : 1, transitionDuration: `${FADE_MS}ms`, pointerEvents: done ? 'none' : 'auto' }}
      role="status"
      aria-live="polite"
    >
      <p className="font-mono text-sm tracking-widest">loading</p>
      <div className="h-px w-48 bg-neutral-800">
        <div className="h-full bg-neutral-400 transition-[width] duration-200" style={{ width: `${Math.round(progress * 100)}%` }} />
      </div>
    </div>
  )
}
