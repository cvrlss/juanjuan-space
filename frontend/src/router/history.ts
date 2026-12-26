import {nav} from './navigation'
import {offline,docs,cc,alg} from '../stores/content'
import {modal} from '../utils/dom'

// Only public IDs belong in the URL. Never serialize private notes, search
// terms, editor data or account state. A list's scroll stays in this tab.
type Route={page:string;index?:number;id?:string}
type Visit={jj:1;y:number;cat:string;filter:number;offset?:number;width?:number}
const lists=new Set(['essays','projects','notes','bank','algo','course','clock','stats','journal','star'])
const root=()=>location.pathname+location.search
let active=false,current='',opening:Route|undefined,origin:Visit|undefined
let entry=''
const state=():Visit=>({jj:1,y:scrollY,cat:nav.cat,filter:nav.filter})
function path(r:Route){
 if(r.page==='home')return '#/study'
 if((r.page==='essays'||r.page==='projects')&&r.index)return '#/'+r.page+'/'+r.index
 if(r.page==='doc')return '#/bank/'+r.index+(r.id?'/'+r.id:'')
 if(r.page==='algoTask')return '#/algo/'+r.index
 if(r.page==='chapter')return '#/course/'+r.index
 return lists.has(r.page)?'#/'+r.page:''
}
function parse():Route{
 const hash=location.hash
 if(hash==='#/study')return {page:'home'}
 const post=hash.match(/^#\/(essays|projects)\/([1-9]\d{0,14})$/)
 if(post)return {page:post[1],index:+post[2]}
 if(lists.has(hash.slice(2))&&hash.startsWith('#/'))return {page:hash.slice(2)}
 const doc=hash.match(/^#\/bank\/(\d{1,4})(?:\/(\d+-\d+))?$/)
 if(doc&&docs[+doc[1]])return {page:'doc',index:+doc[1],id:doc[2]}
 const part=hash.match(/^#\/(course|algo)\/(\d{1,8})$/)
 if(part){
  const index=+part[2]
  if(part[1]==='course'&&cc.units[index])return {page:'chapter',index}
  if(part[1]==='algo'&&alg.rows.some(a=>a.id===index))return {page:'algoTask',index}
 }
 return {page:'portal'}
}
function replace(snapshot:Visit,hash=current){
 current=hash
 history.replaceState(snapshot,'',root()+hash)
}
export function rememberList(){
 if(active&&!opening&&lists.has(nav.page)&&!invitation())replace(state())
}
export function rememberQuestion(id:string,offset:number,width:number){
 if(!active||opening||invitation()||entry!=='doc/'+nav.idx)return
 const next=path({page:'doc',index:nav.idx,id:scrollY>0?id:''})
 if(current===next&&history.state?.offset===offset&&history.state?.width===width)return
 replace({...state(),offset,width},next)
}
const invitation=()=>location.hash.startsWith('#join-')
export function mountedRoute(page:string,index?:number,id?:string){
 if(!active||invitation())return
 const hash=path({page,index,id})
 const key=page+'/'+(index??'')
 if(opening?.page===page){
  if(lists.has(page)&&origin?.y)scrollTo(0,origin.y)
  replace(state(),hash)
 }else if(key!==entry&&hash!==current){
  current=hash
  history.pushState(state(),'',root()+hash)
 }else if(hash!==current){
  replace(state(),hash)
 }
 opening=undefined;origin=undefined;entry=key
}

export function installHistory(open:(route:Route,offset:number)=>void){
 if(offline)return
 active=true
 history.scrollRestoration='manual'
 function restore(){
  if(invitation())return
  // Going back must not discard an open draft or interrupt a save.
  if((modal.open&&modal.querySelector('form'))||document.querySelector('dialog[open] .postForm')){
   history.pushState(state(),'',root()+current)
   return
  }
  origin=history.state?.jj===1?history.state:undefined
  opening=parse()
  if(origin){
   nav.cat=origin.cat==='Agent'?'Agent':'后端'
   nav.filter=origin.filter||0
  }
  const offset=origin?.width&&Math.abs(origin.width-innerWidth)<24?origin.offset||0:0
  open(opening,offset)
 }
 window.addEventListener('popstate',restore)
 window.addEventListener('pagehide',rememberList)
 if(location.hash.startsWith('#/'))restore()
 else if(!invitation())mountedRoute(nav.page)
}
