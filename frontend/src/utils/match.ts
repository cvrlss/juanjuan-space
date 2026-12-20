import type {Edits} from '../stores/content'
export type Row = [action:string,id:string|number,name:string,title:string,extra:string,...keys:string[]]
export type Hit = [action:string,id:string|number,name:string,title:string,snippet:string]
export function match(rows:Row[],q:string,index:Edits,edits:Edits):Hit[]{
 const headings:Hit[]=[],rest:Hit[]=[]
 for(const [act,id,name,title,extra,...keys] of rows){
  const titleMatch=title.toLowerCase().includes(q)&&act!=='ahExplain'
  const body=[extra,...keys.map(key=>Object.values({...index[key],...edits[key]}).join(' '))].join(' ')
  const pos=body.toLowerCase().indexOf(q)
  if(!titleMatch&&(!q||pos<0))continue
  const snippet=q&&pos>=0?(pos>25?'…':'')+body.slice(Math.max(0,pos-25),pos+85):''
  ;(titleMatch?headings:rest).push([act,id,name,title,snippet])
 }
 return headings.concat(rest)
}