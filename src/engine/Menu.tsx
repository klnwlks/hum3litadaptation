import { resolve } from './level'
import type { Item, State, Stats } from './types'

const BOX = 'border-4 border-white bg-black p-3'

// Pause menu: items on the left, status on the right, the selected item's description below.
export function Menu({ state, items, stats, index }: { state: State; items: Record<string, Item>; stats?: Stats; index: number }) {
  const held = [...state.items]
  const selected = held[index] === undefined ? undefined : items[held[index]]
  return (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60 p-6 font-mono text-lg text-white">
      <div className="grid w-full max-w-3xl grid-cols-[3fr_2fr] gap-2">
        <section className={BOX}>
          <h2 className="mb-2 font-bold">Items</h2>
          <ul>
            {held.map((id, i) => (
              <li key={id} className={`flex items-center gap-2 px-2 ${i === index ? 'bg-white text-black' : ''}`}>
                <span className="size-3 shrink-0 border border-current" style={{ backgroundColor: items[id].color }} />
                {items[id].name ? resolve(items[id].name, state) : id}
              </li>
            ))}
            {held.length === 0 && <li className="px-2 opacity-60">Nothing</li>}
          </ul>
        </section>
        <section className={BOX}>
          <h2 className="mb-2 font-bold">Status</h2>
          <dl className="grid grid-cols-[1fr_auto] gap-x-3">
            {stats?.(state).map(([label, value]) => (
              <div key={label} className="contents">
                <dt>{label}</dt>
                <dd className="text-right">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={`${BOX} col-span-2 min-h-24`}>{selected?.desc ? resolve(selected.desc, state) : ''}</section>
      </div>
    </div>
  )
}
