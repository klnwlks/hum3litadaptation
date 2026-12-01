import { Game } from './engine/Game'
import { stats } from './game/state'
import { items } from './items'
import { levels } from './levels'

export default function App() {
  return <Game levels={levels} items={items} start="r_title" player={{ color: '#b8a888' }} stats={stats} />
}
