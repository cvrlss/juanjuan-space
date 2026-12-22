import {docs} from '../stores/content'
import {plans} from '../stores/study'
import {go,popup} from '../router/actions'
import {nav} from '../router/navigation'
import {esc,modal,toast,I} from '../utils/dom'
import {changeBank,site,syncStatus} from '../services/publish'
import {editorAccent} from '../services/reading'
import {waitForPart,writers} from '../services/loader'

let saving=false
function ready(i){
 if(!site.owner||saving)return false
 if(syncStatus.has('bank-'+i)||site.failed){
  toast('请先完成网站同步再管理题目')
  return false
 }
 return true
}
function show(i,id,message){
 nav.ready=false
 go('doc',i,id)
 toast(message)
}
export function addQuestion(i,q=null,followup=false){
 if(!ready(i)||waitForPart('rich','打开编辑器',()=>addQuestion(i,q,followup)))return
 const op=followup?'part':'insert',target=q?.id??null
 const version=plans.get(i)?.rev||0
 const label=followup?'新增小问':'新增题目'
 let id
 writers.rich.create({
  key:'new-'+i+'-'+op+'-'+(target||'end'),label,
  context:docs[i].name+' · '+(q?(followup?'第 '+(q.j+1)+' 题内':'在第 '+(q.j+1)+' 题后插入'):'添加到专题末尾'),
  notice:'保存后所有访客可见',submit:'保存到网站',
  fields:{title:{label:followup?'小问':'题目',limit:500},body:{label:'答案',rich:true}},
  accent:editorAccent(followup?q:{i,j:-1},'', ''),
  values:{title:'',body:'<aside class="info" data-pick="0"><p></p></aside>'},
  async save({title,body}){
   if(!title.trim()||!body.trim())throw Error('请填写题目和答案')
   id=await changeBank(i,version,{op,target,title,body})
   return true
  },
  finish(saved){
   modal.close()
   if(saved)show(i,followup?target:id,followup?'小问已添加':'题目已添加')
  }
 })
}
/** @param {import('../types/content').Question} q
 * @param {import('../types/content').Question|null} part */
export function removeQuestion(q,part=null){
 if(!ready(q.i))return
 const label=part?'删除小问':'删除整题'
 const detail=part?'只删除这个小问和它的答案，保留同题的其他内容。':'这道题及其全部答案和小问都会从网站移除。'
 const version=plans.get(q.i)?.rev||0
 popup(label,'<p class="bankTarget">'+esc((part||q).t)+'</p><p>'+detail+'操作后无法在网站内恢复。</p>'+
  '<p class="danger" role="alert"></p><div class="row bankConfirm"><button data-act="close" class="outline">取消</button>'+
  '<button class="primary" data-bank="confirm">确认'+label+'</button></div>')
 const submit=modal.querySelector('[data-bank=confirm]')
 modal.querySelector('[data-act=close].outline').focus()
 submit.onclick=async()=>{
  if(!ready(q.i))return
  saving=true
  submit.disabled=true
  const error=modal.querySelector('[role=alert]')
  try{
   await changeBank(q.i,version,{op:part?'hide':'drop',target:q.id,part:part?.id})
   const list=docs[q.i].qs
   const next=part?q.id:list[Math.min(q.j,list.length-1)]?.id
   if(nav.page==='doc'&&nav.idx===q.i)show(q.i,next||'',part?'小问已删除':'整题已删除')
  }catch(e){error.textContent=e.message;submit.disabled=false}
  finally{saving=false}
 }
}
export function manageQuestion(q){
 if(!ready(q.i))return
 popup('管理题目','<p class="bankTarget">'+esc(q.t)+'</p><div class="bankOptions">'+
  '<button data-bank="insert">'+I('plus','sm')+'在下方插入题目</button>'+
  '<button data-bank="part">'+I('plus','sm')+'新增小问</button>'+
  '<button data-bank="drop" class="danger">'+I('trash','sm')+'删除整题</button></div>')
 modal.querySelector('[data-bank=insert]').onclick=()=>{modal.close();addQuestion(q.i,q)}
 modal.querySelector('[data-bank=part]').onclick=()=>{modal.close();addQuestion(q.i,q,true)}
 modal.querySelector('[data-bank=drop]').onclick=()=>removeQuestion(q)
}
