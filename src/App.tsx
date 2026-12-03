import { Game } from './engine/Game'
import { stats } from './game/state'
import { items } from './items'
import { levels } from './levels'

// His things: cloth parted and let fall, a paper turned over.
const MENU_SOUNDS = { open: '/sounds/menu-open-1.ogg', close: '/sounds/menu-close-1.ogg', move: '/sounds/menu-move-1.ogg' }

export default function App() {
  return <Game levels={levels} items={items} start="r_title" player={{ color: '#b8a888' }} stats={stats} menuSounds={MENU_SOUNDS} />
}
