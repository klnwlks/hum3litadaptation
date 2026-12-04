import { Flipbook } from './Flipbook'
import { resolve } from './level'
import type { Item, State } from './types'

const BOX = 'border-4 border-white bg-black p-3'

// Pause menu: the item list on the left, the selected item beside it.
export function Menu({ state, items, index }: { state: State; items: Record<string, Item>; index: number }) {
  const held = [...state.items]
  const id = held[index]
  const selected = id === undefined ? undefined : items[id]
  const name = (i: string) => (items[i].name ? resolve(items[i].name, state) : i)
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60 p-6 font-mono text-lg text-white">
      <div className="grid min-h-72 w-full max-w-3xl grid-cols-[2fr_3fr] gap-2">
          <ul className={BOX}>
            {held.map((i, n) => (
              <li key={i} className={`flex items-center gap-2 px-2 ${n === index ? 'bg-white text-black' : ''}`}>
                <span className="size-3 shrink-0 border border-current" style={{ backgroundColor: items[i].color }} />
                {name(i)}
              </li>
            ))}
            {held.length === 0 && <li className="px-2 opacity-60">Nothing</li>}
          </ul>
          <section className={`${BOX} flex flex-col items-center gap-3 text-center`}>
            {selected && (
              <>
                <div className="grid size-24 shrink-0 place-items-center border-2 border-white" style={{ backgroundColor: selected.color }}>
                  {selected.image && <Flipbook frames={selected.image} fps={selected.fps} className="size-full object-contain [image-rendering:pixelated]" />}
                </div>
                <h2 className="font-bold">{name(id)}</h2>
                <p>{selected.desc ? resolve(selected.desc, state) : ''}</p>
              </>
            )}
          </section>
      </div>
    </div>
  )
}
