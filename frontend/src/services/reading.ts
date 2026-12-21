import {bookFields,edition,reviewHTML} from './editor.js'
import {formatDocument} from '../utils/formatDocument'
import '../styles/reading.css'

// The original field stays authoritative for search, export, diffs and drafts.
// Respect the author's layout for published changes and personal overrides.
export function reading(key:string,raw:string,part='body'){
 const field=bookFields.get(key)?.fields[part]
 const html=field?.review?reviewHTML(raw):raw
 if(!field||raw!==field.text||edition[key]?.[part]!=null)return html
 return formatDocument(html,key)
}
