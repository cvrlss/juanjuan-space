import './style.css'
import './space.css'
import './juan.css'
import './outline.css'
import './studio.css'
import './editor.css'
import './ui/site.css'
import './core.js'
import {initEditor,loadEdits} from './editor.js'
import {initHub} from './space.js'
import {go} from './actions.js'
import {startLibrary} from './services/publish'
import {offline} from './services/model'

initEditor()
initHub()
loadEdits()
go((window as any).firstView||'home')
clearTimeout((window as any).slowBoot)
document.getElementById('startJJ')?.remove()
if(!offline) requestAnimationFrame(()=>setTimeout(startLibrary,0))
