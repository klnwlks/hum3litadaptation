import type { Cond, Thing } from './types'

export const flag =
  (name: string): Cond =>
  (s) =>
    s.flags[name] !== undefined && s.flags[name] !== false

// Disappears once its lines have been read.
export function pickup(thing: Thing): Thing {
  const taken = `picked:${thing.id}`
  return {
    ...thing,
    shown: (s) => !s.flags[taken] && (thing.shown?.(s) ?? true),
    after: (ctx) => {
      ctx.set(taken, true)
      thing.after?.(ctx)
    },
  }
}
