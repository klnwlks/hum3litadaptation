import { Game } from './engine/Game'
import { items } from './items'
import { levels } from './levels'

export default function App() {
  return <Game levels={levels} items={items} start="r_title" player={{ color: '#b8a888' }} />
}
