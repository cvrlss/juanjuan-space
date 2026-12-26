<script setup lang="ts">
import {computed,ref,onMounted,onBeforeUnmount,nextTick,watch} from 'vue'
import {readPost,writePost,covers,type Kind,type Post,type Action} from '../services/posts'
import {forgetCopy,saveCopy,type Copy} from '../services/postRecovery'
import {toast} from '../utils/dom'
import Icon from './Icon.vue'
import PostBody from './PostBody.vue'

const props=defineProps<{kind:Kind;id:number;recovery?:Copy}>()
const emit=defineEmits<{close:[];saved:[]}>()
const essay=props.kind==='essay',name=essay?'随笔':'项目'
const dialog=ref<HTMLDialogElement>()
const form=ref<HTMLFormElement>()
const preview=ref(false),busy=ref(false),loaded=ref(false)
const error=ref(''),original=ref('')
const entry=ref<Post>({id:0,rev:0,published:null,content:essay?{title:'',body:''}:{title:'',body:'',cover:'laptop',tech:'',url:''}})
const content=computed(()=>entry.value.content)
const snapshot=computed(()=>JSON.stringify(content.value))
const dirty=computed(()=>loaded.value&&snapshot.value!==original.value)
const job=new AbortController()
const conflict=ref(false),compare=ref(false),remote=ref<Post>()
const localState=ref('')
let copy=props.recovery,timer=0,finished=false
function forget(){
 if(!copy)return
 try{forgetCopy(copy);copy=undefined}
 catch{toast('未能清理本机暂存，请稍后检查')}
}
function keep(){
 clearTimeout(timer)
 if(finished||!loaded.value)return true
 if(!dirty.value){forget();localState.value='';return true}
 try{
  copy=saveCopy(copy,props.kind,props.id,entry.value.rev||0,content.value)
  localState.value='已暂存到本机'
  return true
 }catch{
  localState.value='本机暂存失败，请手动保存草稿'
  return false
 }
}
watch(snapshot,()=>{
 if(!loaded.value||finished)return
 clearTimeout(timer)
 if(!dirty.value){keep();return}
 localState.value='暂存中…'
 timer=window.setTimeout(keep,400)
},{flush:'sync'})
function leave(event:BeforeUnloadEvent){
 if(finished)return
 if(!keep()||busy.value){event.preventDefault();event.returnValue=true}
}
function hidden(){if(document.hidden)keep()}
function signedOut(e:StorageEvent){
 if(e.key!=='jj.signedOut')return
 finished=true;clearTimeout(timer);emit('close')
}
function cancel(){
 if(busy.value)return
 if(!keep()&&!confirm('本机未能暂存，关闭会丢失尚未保存的文字。确认关闭？'))return
 finished=true
 emit('close')
}
function markConflict(){
 conflict.value=true
 error.value='其他页面已修改或撤下这份内容。你的输入仍在这里，可以对照新版或另存为私密草稿。'
}
async function checkRemote(){
 if(compare.value){compare.value=false;return}
 busy.value=true
 try{
  remote.value=await readPost(props.kind,props.id,true,job.signal)
  compare.value=true
  markConflict()
 }catch(e){
  error.value=(e as {status?:number}).status===404?'原内容已删除，可以将当前输入另存为私密草稿。':(e as Error).message
 }finally{busy.value=false}
}
onMounted(async()=>{
 dialog.value!.showModal()
 window.addEventListener('beforeunload',leave)
 window.addEventListener('pagehide',keep)
 window.addEventListener('storage',signedOut)
 document.addEventListener('visibilitychange',hidden)
 try{
  if(props.id)entry.value=await readPost(props.kind,props.id,true,job.signal)
 }catch(e){
  if(job.signal.aborted)return
  if(!copy){error.value=(e as Error).message;return}
  markConflict()
 }
 if(job.signal.aborted)return
 original.value=snapshot.value
 if(copy){
  if(copy.rev!==entry.value.rev)markConflict()
  entry.value={...entry.value,id:copy.id,rev:copy.rev,content:{...copy.content}}
  localState.value='已恢复本机暂存'
 }
 loaded.value=true
 await nextTick()
 form.value?.querySelector('input')?.focus()
})
onBeforeUnmount(()=>{
 keep();finished=true;job.abort()
 window.removeEventListener('beforeunload',leave)
 window.removeEventListener('pagehide',keep)
 window.removeEventListener('storage',signedOut)
 document.removeEventListener('visibilitychange',hidden)
 dialog.value?.close()
})
async function save(action:Action,asCopy=false){
 if(!loaded.value||busy.value||finished||compare.value)return
 if(conflict.value&&!asCopy){markConflict();return}
 error.value=''
 if(action==='draft'||action==='publish'){
  if(!content.value.title.trim())error.value='请填写标题。'
  else if(action==='publish'&&!content.value.body.trim())error.value='请先填写正文再发布。'
  else if(content.value.url?.trim()){
   try{
    const link=new URL(content.value.url.trim())
    if(!/^https?:\/\//i.test(content.value.url.trim())||link.username||link.password)throw Error()
   }catch{error.value='请填写完整的 http 或 https 项目地址，不要包含账号和密码。'}
  }
  if(error.value){preview.value=false;return}
 }
 if(action==='publish'&&!confirm(entry.value.published?'用当前内容替换公开版？所有访客都能看到更新。':'发布后，所有访客都能看到这份内容。确认发布？'))return
 if(action==='withdraw'&&!confirm('撤下公开版？访客将无法查看，最新内容会保留为私密草稿。'))return
 if(action==='delete'&&!confirm('永久删除这份私密草稿？删除后无法恢复。'))return
 keep()
 busy.value=true
 try{
  await writePost(props.kind,action,asCopy?{...entry.value,id:0,rev:0}:entry.value)
  finished=true;forget()
  original.value=snapshot.value
  toast({draft:'已保存私密草稿',publish:'已发布到网站',withdraw:'已转为私密草稿',delete:'草稿已删除'}[action])
  emit('saved')
 }catch(e){
  const status=(e as {status?:number}).status
  if(status===409)markConflict()
  else error.value=status===401?'登录已过期。请确认本机暂存成功，再重新登录。':(e as Error).message
 }finally{busy.value=false}
}
</script>
<template>
 <dialog class="postDialog" ref="dialog" aria-labelledby="composeTitle" @cancel.prevent="cancel">
  <form ref="form" class="postForm" @submit.prevent @keydown.ctrl.s.prevent="save('draft')" @keydown.meta.s.prevent="save('draft')">
   <div class="head">
    <h2 id="composeTitle">{{id?'编辑':essay?'写':'添加'}}{{name}}</h2>
    <button type="button" v-if="loaded&&!compare" class="mode" :disabled="busy" @click="preview=!preview">{{preview?'继续编辑':'预览'}}</button>
    <button type="button" class="closeEdit" :disabled="busy" aria-label="关闭编辑" @click="cancel"><Icon name="close"/></button>
   </div>
   <div v-if="!loaded&&!error" role="status" class="feedback">正在读取…</div>
   <div v-if="loaded" class="sheet">
    <template v-if="compare&&remote">
     <strong>另一端当前版本 · 只读</strong>
     <PostBody :content="remote.content"/>
    </template>
    <PostBody v-else-if="preview" :content="content"/>
    <fieldset v-else :disabled="busy" class="compose">
     <input v-model="content.title" name="title" autocomplete="off" maxlength="120" :placeholder="essay?'随笔标题':'项目名称'" aria-label="标题"/>
     <div v-if="!essay" class="details">
      <input v-model="content.tech" maxlength="120" name="tech" aria-label="技术栈" placeholder="技术栈（选填）"/>
      <label>封面<select v-model="content.cover" name="cover"><option v-for="[value,text] in covers" :key="value" :value="value">{{text}}</option></select></label>
      <input v-model="content.url" type="url" maxlength="2048" name="url" aria-label="项目链接" placeholder="项目链接 https://…（选填）"/>
     </div>
     <textarea v-model="content.body" name="body" maxlength="100000" :placeholder="essay?'从这里开始写，支持 Markdown…':'介绍这个项目，支持 Markdown…'" aria-label="正文" spellcheck="false"/>
    </fieldset>
   </div>
   <p class="feedback problem" role="alert" v-if="error">{{error}}</p>
   <template v-if="loaded">
    <p v-if="conflict" class="feedback conflict">
     <button type="button" class="mode" :disabled="busy" @click="checkRemote">{{compare?'返回我的输入':'查看另一端版本'}}</button>
     <button type="button" class="mode" :disabled="busy||compare" @click="save('draft',true)">另存为私密草稿</button>
    </p>
    <p class="feedback" role="status" v-if="localState">{{localState}} · 保存草稿后可跨设备继续</p>
    <p v-else class="feedback">{{entry.published?'已有公开版。保存草稿不会改变访客看到的内容。':'草稿仅自己可见，发布后所有访客可见。'}}</p>
    <div v-if="!conflict" class="foot">
     <button v-if="id&&entry.published" type="button" class="remove" :disabled="busy||dirty" @click="save('withdraw')">撤下</button>
     <button v-else-if="id" type="button" class="remove" :disabled="busy||dirty" @click="save('delete')">删除草稿</button>
     <button type="button" class="draft" :disabled="busy||!dirty" @click="save('draft')">保存草稿</button>
     <button type="button" class="publish" :disabled="busy||!!entry.published&&!entry.hasDraft&&!dirty" @click="save('publish')">{{entry.published?'发布更新':'发布'}}</button>
    </div>
   </template>
  </form>
 </dialog>
</template>
<style scoped>
.postDialog{width:min(92vw,830px);max-height:92dvh;margin:auto;padding:0;overflow:hidden;background:var(--paper);color:var(--ink);border:1px solid var(--line);box-shadow:0 15px 85px #12270f21;border-radius:24px}
.postDialog::backdrop{background:#10200f4f;backdrop-filter:blur(5px)}
.postForm{display:flex;flex-direction:column;max-height:90dvh}
.head,.foot,.details,.details label{display:flex;align-items:center;gap:12px}
.head,.foot,.feedback{padding:14px 25px}
.head{border-bottom:1px solid var(--line)}
.head h2{font-size:20px;font-family:var(--round);margin-right:auto}
.closeEdit,.mode{height:36px;min-width:36px;color:var(--sub);font-size:14px}
.sheet{overflow:auto;overscroll-behavior:contain;padding:16px 26px 0;min-height:100px;height:min(56dvh,565px)}
.compose{padding:0;margin:0;border:none;display:flex;flex-direction:column;height:100%;min-width:0;gap:14px}
.postForm input,.postForm select,.postForm textarea{min-width:0;width:100%;font:inherit;color:inherit;background:none;border:none;outline:none;border-radius:0;padding:8px 0;border-bottom:1px solid var(--line)}
.postForm input:focus,.postForm textarea:focus,.postForm select:focus{border-color:var(--green)}
.postForm [name=title]{font:700 clamp(22px,2.1vw,31px)/1.4 var(--round)}
.postForm textarea{flex:1;resize:none;min-height:156px;font-size:16px;line-height:1.8}
.details{flex-wrap:wrap;font-size:14px;column-gap:18px;color:var(--sub)}
.details label{flex:none;white-space:nowrap}
.details select{width:100px;background:var(--paper)}
.details input[name=tech]{flex:1}
.feedback{line-height:1.55;font-size:13px;color:var(--sub);padding-block:10px}
.conflict{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;border-top:1px solid var(--line)}
.conflict .mode{color:var(--green);font-weight:600}
.feedback+.feedback{padding-top:0}
.feedback.problem,.foot .remove{color:#b34136}
.night .feedback.problem,.night .foot .remove{color:#ffa799}
.foot{flex-wrap:wrap;border-top:1px solid var(--line);padding-bottom:max(14px,env(safe-area-inset-bottom))}
.foot button{min-height:41px;background:none;white-space:nowrap;font-size:14px;font-weight:600;border-radius:25px}
.foot .draft{margin-left:auto;border:1px solid var(--line);padding:0 16px}
.foot .publish{background:var(--ink);color:var(--paper);padding:0 20px}
@media(max-width:560px){
 .postDialog{width:96vw;border-radius:17px}
 .head,.foot,.feedback,.sheet{padding-inline:15px}
 .foot{gap:8px}
 .foot button{font-size:13px}
 .foot .draft,.foot .publish{padding-inline:11px}
 .details{gap:8px}
 .details select{width:77px}
 .details label{gap:6px}
 .compose{gap:9px}
}
</style>
