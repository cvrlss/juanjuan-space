import type {ObjectDirective} from 'vue'
import '../styles/reading.css'

// Presentation only. Keep the original cells, markup, selection and edit source.
// A landscape phone can still have a narrow column next to the sticky outline.
const narrow=matchMedia('(max-width: 960px)')
const enhanced=new WeakSet<HTMLTableElement>()
const flags=/^(?:✅|❌|✓|✔|✘|×|是|否|支持|不支持)$/
function enhance(table:HTMLTableElement){
 if(enhanced.has(table)||table.closest('[contenteditable]')||table.parentElement?.closest('table'))return
 enhanced.add(table)
 const [head,...rows]=Array.from(table.rows)
 if(!head||!rows.length)return
 const titles=Array.from(head.cells,cell=>cell.textContent?.trim()||'')
 const sized=!!table.querySelector('[colwidth],col[width],col[style]')||!!table.style.width
 const regular=!table.querySelector('caption,table,img,button,input,pre')&&
  [head,...rows].every(row=>row.cells.length===titles.length&&
   Array.from(row.cells).every(c=>c.colSpan===1&&c.rowSpan===1))
 if(regular&&!sized&&titles.length<=2){
  table.classList.add('readPair')
  return
 }
 // Only the corner cell can be blank. A spanning or ambiguous header must
 // stay in the original grid so that no cell is paired with a wrong label.
 const plain=regular&&titles.length>=3&&titles.length<=8&&titles.every((t,i)=>(i===0||t.length>0)&&t.length<=40)
  &&new Set(titles).size===titles.length
  &&Array.from(head.cells).every(cell=>cell.tagName==='TH')
 const bar=document.createElement('div')
 bar.className='tableTools'
 const label=document.createElement('span')
 bar.append(label)
 const target=table.parentElement?.classList.contains('tableWrapper')?table.parentElement:table
 target.before(bar)
 const scrollHint='左右滑动查看表格'
 // Override desktop column sizes only in the narrow reading view. Leave
 // authored two-column widths and the editable source untouched.
 if(!sized||titles.length>2)table.classList.add('readTable')
 if(!plain){label.textContent=scrollHint;return}
 const short=titles.map((t,i)=>i>0&&t.length<=8&&rows.every(r=>flags.test(r.cells[i].textContent!.trim())))
 const compact=short.filter(Boolean).length
 head.classList.add('readHead')
 const longLabels=titles.slice(1).some(t=>t.length>(/^[\x20-\x7e]+$/.test(t)?11:6))
 table.classList.add('readComparison')
 if(longLabels)table.classList.add('longLabels')
 for(const row of rows){
  Array.from(row.cells).forEach((cell,i)=>{
   if(i)cell.dataset.heading=titles[i]
   if(compact>=2&&compact<=3&&short[i])cell.classList.add('readFlag')
  })
 }
 const toggle=document.createElement('button')
 toggle.type='button'
 function display(stack:boolean){
  table.classList.toggle('byRow',stack)
  label.textContent=stack||table.scrollWidth<=table.clientWidth?titles[0]||'对比项':scrollHint
  toggle.textContent=stack?'查看原表':'分行阅读'
 }
 toggle.addEventListener('click',()=>display(!table.classList.contains('byRow')))
 bar.append(toggle)
 display(true)
}
export function prepareReadingTables(el:HTMLElement){
 if(narrow.matches)el.querySelectorAll('table').forEach(enhance)
}
narrow.addEventListener('change',()=>{
 if(narrow.matches)document.querySelectorAll<HTMLElement>('.md-reading,.prose.personal,.postText').forEach(prepareReadingTables)
})
export const vReadingTables:ObjectDirective<HTMLElement>={mounted:prepareReadingTables,updated:prepareReadingTables}
