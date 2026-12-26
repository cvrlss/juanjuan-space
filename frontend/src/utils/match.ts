import type {Edits} from '../stores/content'
export type Row = [action:string,id:string|number,name:string,title:string,extra:string,...keys:string[]]
export type Hit = [action:string,id:string|number,name:string,title:string,snippet:string]
const normalize=(s:string)=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
export function match(rows:Row[],q:string,index:Edits,edits:Edits):Hit[]{
 const query=normalize(q)
 const number=query.match(/^(?:(?:lc|leetcode|力扣|#)\s*)?0*([1-9]\d{0,7})$/)?.[1]
 const groups:Hit[][]=[[],[],[],[],[]]
 for(const [act,id,name,title,extra,...keys] of rows){
  const label=normalize(title).replace(/^[^\p{L}\p{N}#@]+/u,'')
  const direct=!!number&&act==='ahExternal'&&String(id)===number
  const heading=act!=='ahExplain'&&label.includes(query)
  const body=[extra,...keys.map(key=>Object.values({...index[key],...edits[key]}).join(' '))].join(' ')
  const pos=body.toLowerCase().indexOf(query)
  if(!direct&&!heading&&(!query||pos<0))continue
  const snippet=query&&pos>=0?(pos>25?'…':'')+body.slice(Math.max(0,pos-25),pos+85):''
  const rank=direct?0:!heading?4:label===query?1:label.startsWith(query)?2:3
  groups[rank].push([act,id,name,title,snippet])
 }
 return groups.flat()
}
