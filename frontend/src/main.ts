import './styles/style.css'
import './styles/space.css'
import './styles/juan.css'
import './styles/outline.css'
import './styles/studio.css'
import './styles/editor.css'
import './styles/site.css'
import './stores/study.js'
import {initEditor,loadEdits} from './services/editor.js'
import {initHub} from './stores/workspace.js'
import {go} from './router/actions.js'
import {startLibrary} from './services/publish'
import {offline} from './stores/content'

initEditor()
initHub()
loadEdits()
go((window as any).firstView||'home')
clearTimeout((window as any).slowBoot)
document.getElementById('startJJ')?.remove()
if(!offline) requestAnimationFrame(()=>setTimeout(startLibrary,0))
