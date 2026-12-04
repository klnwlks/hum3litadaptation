import { Game } from './engine/Game'
import { Loading } from './engine/Loading'
import { levels } from './levels'

// Frames from scripts/prince-sprite.py: 0 standing, 1-4 walking.
const prince = (side: string) => [0, 1, 2, 3, 4].map((k) => `/prince/${side}-${k}.png`)
const PLAYER = { color: '#b8a888', walk: { n: prince('n'), e: prince('e'), s: prince('s'), w: prince('w') } }

export default function App() {
  return (
    <>
      <Game levels={levels} start="r_title" player={PLAYER} />
      <Loading />
    </>
  )
}
