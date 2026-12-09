import { useEffect, useRef, type ReactNode } from 'react'

// Synthesizes the same key events the keyboard handlers already consume.
function press(code: string, type: 'keydown' | 'keyup') {
  window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true, cancelable: true }))
}

const icon = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', className: 'size-2/3' } as const

function Button({ code, label, children, className = '', hold = false }: {
  code: string
  label: string
  children: ReactNode
  className?: string
  hold?: boolean
}) {
  const pointer = useRef<number | null>(null)
  const release = () => {
    pointer.current = null
    press(code, 'keyup')
  }
  useEffect(() => () => {
    if (pointer.current !== null) {
      pointer.current = null
      press(code, 'keyup')
    }
  }, [code, hold])
  return (
    <button
      type="button"
      aria-label={label}
      tabIndex={hold ? -1 : undefined}
      onPointerDown={hold ? (e) => {
        if (e.button !== 0 || pointer.current !== null) return
        e.currentTarget.setPointerCapture(e.pointerId)
        pointer.current = e.pointerId
        press(code, 'keydown')
      } : undefined}
      onLostPointerCapture={hold ? (e) => {
        if (e.pointerId === pointer.current) release()
      } : undefined}
      onClick={hold ? undefined : () => {
        press(code, 'keydown')
        press(code, 'keyup')
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') e.stopPropagation()
      }}
      onContextMenu={(e) => e.preventDefault()}
      className={`game-touch-button flex items-center justify-center border-2 border-white/70 bg-black font-mono text-white select-none active:bg-white/40 ${className}`}
    >
      {children}
    </button>
  )
}

const directions = [
  { code: 'ArrowUp', label: 'Move up', choice: 'Previous choice', pos: 'col-start-2 row-start-1', rotate: '' },
  { code: 'ArrowLeft', label: 'Move left', pos: 'col-start-1 row-start-2', rotate: '-rotate-90' },
  { code: 'ArrowRight', label: 'Move right', pos: 'col-start-3 row-start-2', rotate: 'rotate-90' },
  { code: 'ArrowDown', label: 'Move down', choice: 'Next choice', pos: 'col-start-2 row-start-3', rotate: 'rotate-180' },
]

export function TouchControls({ mode, fading, canTilt, canCut }: {
  mode: 'walk' | 'dialogue' | 'choice'
  fading: boolean
  canTilt: boolean
  canCut: boolean
}) {
  const walking = mode === 'walk'
  return (
    <>
      <div className="game-dpad" role="group" aria-label={walking ? 'Movement' : 'Dialogue choices'}>
        {!fading && directions.map(({ code, label, choice, pos, rotate }) => {
          const name = walking ? label : mode === 'choice' ? choice : undefined
          return name && (
            <Button key={code} code={code} label={name} className={pos} hold={walking}>
              <svg viewBox="0 0 24 24" {...icon} className={`size-1/2 ${rotate}`} aria-hidden="true">
                <path d="m5 15 7-7 7 7" />
              </svg>
            </Button>
          )
        })}
      </div>
      <div className="game-actions" role="group" aria-label="Actions">
        {!fading && walking && canTilt && <Button code="KeyQ" label="Tilt view">
          <svg viewBox="0 0 24 24" {...icon} aria-hidden="true">
            <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </Button>}
        {!fading && walking && canCut && <Button code="KeyC" label="Cut">
          <svg viewBox="0 0 24 24" {...icon} aria-hidden="true">
            <path d="M4 20 18 6l2 2L6 20H4zM14 10l2 2" />
          </svg>
        </Button>}
        {!fading && (walking ? (
          <Button code="KeyE" label="Interact" className="rounded-full">
            <svg viewBox="0 0 24 24" {...icon} aria-hidden="true">
              <path d="M9 11V5a2 2 0 0 1 4 0v5m0 0V8a2 2 0 0 1 4 0v4m0 0a2 2 0 0 1 4 0v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-6-3.5L3 14a2 2 0 0 1 3.5-2L9 15" />
            </svg>
          </Button>
        ) : (
          <Button code="KeyE" label="Continue" className="px-2 text-sm">Continue</Button>
        ))}
      </div>
    </>
  )
}
