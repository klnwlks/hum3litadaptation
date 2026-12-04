import { app, BrowserWindow, net, protocol } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

// The game uses root-absolute asset URLs ('/sounds/x.ogg'), which break under file://.
// Serve dist/ from a custom origin so they resolve unchanged.
const DIST = path.join(import.meta.dirname, '..', 'dist')

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } },
])

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

app.whenReady().then(() => {
  protocol.handle('app', (req) => {
    const { pathname } = new URL(req.url)
    const file = path.normalize(path.join(DIST, decodeURIComponent(pathname === '/' ? '/index.html' : pathname)))
    if (!file.startsWith(DIST + path.sep)) return new Response('Forbidden', { status: 403 })
    return net.fetch(pathToFileURL(file).toString())
  })

  const win = new BrowserWindow({ width: 1280, height: 720, backgroundColor: '#000', autoHideMenuBar: true, title: 'hum3' })
  win.setMenuBarVisibility(false)
  win.webContents.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') win.setFullScreen(!win.isFullScreen())
  })
  if (process.env.HUM3_DEV_URL) win.loadURL(process.env.HUM3_DEV_URL)
  else win.loadURL('app://game/')
})

app.on('window-all-closed', () => app.quit())
