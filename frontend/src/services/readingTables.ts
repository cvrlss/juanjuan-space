import type {ObjectDirective} from 'vue'

// Presentation only. Keep the original cells, markup, selection and edit source.
const narrow=matchMedia('(max-width: 680px)')
const enhanced=new WeakSet<HTMLTableElement>()
const flags=/^(?:✅|❌|✓|✔|✘|×|是|否|支持|不支持)$/
function enhance(table:HTMLTableElement){
 if(enhanced.has(table)||table.closest('[contenteditable]')||table.parentElement?.closest('table'))return
 enhanced.add(table)
 const [head,...rows]=Array.from(table.rows)
 if(!head||!rows.length)return
 const titles=Array.from(head.cells,cell=>cell.textContent?.trim()||'')
 const plain=titles.length>=3&&titles.length<=8&&titles.every(t=>t&&t.length<=40)
  &&new Set(titles).size===titles.length
  &&Array.from(head.cells).every(cell=>cell.tagName==='TH')
  &&!table.querySelector('caption,table,img,button,input,pre')
  &&[head,...rows].every(row=>row.cells.length===titles.length&&
    Array.from(row.cells).every(c=>c.colSpan===1&&c.rowSpan===1))
 // Keep small two-column tables as they are, unless explicitly sized or merged.
 if(titles.length<3&&!table.querySelector('[colspan],[rowspan],col,[colwidth]')&&!table.style.width)return
 const bar=document.createElement('div')
 bar.className='tableTools'
 const label=document.createElement('span')
 bar.append(label)
 const target=table.parentElement?.classList.contains('tableWrapper')?table.parentElement:table
 target.before(bar)
 const scrollHint='左右滑动查看表格'
 // The author has set explicit column widths. Let the existing scrolling
 // wrapper and colgroup preserve those dimensions in both orientations.
 if(table.querySelector('[colwidth],col[width],col[style]')||table.style.width){
  label.textContent=scrollHint
  return
 }
 table.classList.add('readTable')
 if(!plain){label.textContent=scrollHint;return}
 const short=titles.map((t,i)=>i>0&&t.length<=8&&rows.every(r=>flags.test(r.cells[i].textContent!.trim())))
 const compact=short.filter(Boolean).length
 head.classList.add('readHead')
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
  label.textContent=stack?titles[0]:scrollHint
  toggle.textContent=stack?'查看原表':'分行阅读'
 }
 toggle.addEventListener('click',()=>display(!table.classList.contains('byRow')))
 bar.append(toggle)
 display(true)
}
function prepare(el:HTMLElement){
 if(narrow.matches)el.querySelectorAll('table').forEach(enhance)
}
narrow.addEventListener('change',()=>document.querySelectorAll<HTMLElement>('.md-reading').forEach(prepare))
export const vReadingTables:ObjectDirective<HTMLElement>={mounted:prepare,updated:prepare}
