import { Game } from './engine/Game'
import { Loading } from './engine/Loading'
import { levels } from './levels'

export default function App() {
  return (
    <>
      <Game levels={levels} start="r_title" player={{ color: '#b8a888' }} />
      <Loading />
    </>
  )
}
