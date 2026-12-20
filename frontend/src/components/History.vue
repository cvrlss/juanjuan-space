<script setup lang="ts">
import {ref,computed,onMounted} from 'vue'
import {site,saveRevision} from '../services/publish'
import {siteRequest} from '../api/client'
import {type FieldMap} from '../stores/content'
import {bookFields,verifyEdits,reviewHTML,refreshRevision} from '../services/editor.js'
import {hub} from '../stores/workspace.js'
import {txt, toast} from '../utils/dom.js'
import {nav} from '../router/navigation'
import {feature} from '../router/feature'
const props=defineProps<{entry:string}>()
const emit=defineEmits<{close:[]}>()
const key=props.entry
const current=site.versions[key]
const item=bookFields.get(key)
const url='history?key='+encodeURIComponent(key)
const selected=ref<number>()
const old=ref<FieldMap>({})
const rows=ref<{rev:number;updated:number}[]>([])
const more=ref(true),busy=ref(false),error=ref('')
const when=(n:number)=>new Date(n*1000).toLocaleString('zh-CN',{hour12:false})
async function request(doIt:()=>Promise<void>){
 if(busy.value)return
 busy.value=true;error.value=''
 try{await doIt()}catch(e){error.value=e instanceof Error?e.message:'操作失败，请重试'}finally{busy.value=false}
}
function list(){
 return request(async()=>{
  const last=rows.value.at(-1)
  const data=await siteRequest<{items:typeof rows.value;more:boolean}>(url+(last?'&before='+last.rev:''))
  rows.value.push(...data.items);more.value=data.more
 })
}
function choose(rev:number){
 return request(async()=>{
  const data=await siteRequest<{fields:FieldMap}>(url+'&rev='+rev)
  verifyEdits({[key]:data.fields},true)
  old.value=data.fields;selected.value=rev
 })
}
onMounted(list)
const diff=computed(()=>Object.keys(item.fields).flatMap(part=>{
 const f=item.fields[part]
 if(f.demo)return []
 const prev=old.value[part]??f.text, now=site.published[key]?.[part]??f.text
 if(prev===now)return []
 const readable=(v:string)=>f.rich||f.review?txt(f.review?reviewHTML(v):v):v
 const formatting=readable(prev)===readable(now)
 return [{part,label:f.label,prev:formatting?prev:readable(prev),now:formatting?now:readable(now)}]
}))
function restore(){
 if(!selected.value||!confirm('将所选版本发布给所有访客？当前版本会保留在历史记录中。'))return
 request(async()=>{
  await saveRevision(key,{...old.value},current,true)
  emit('close')
  if(key.startsWith('r')){
   const filter=document.querySelector<HTMLInputElement>('.ccFind')?.value||''
   feature.course?.ccReview(document.querySelector<HTMLElement>('#ccQs')?.dataset.group||'all')
   const input=document.querySelector<HTMLInputElement>('.ccFind')
   if(input){input.value=filter;input.dispatchEvent(new Event('input'))}
  }else if(nav.page==='quiz'||nav.page==='doc'||nav.page==='chapter'||nav.page==='algoTask')refreshRevision(key)
  toast('已发布为新版本')
 })
}
</script>
<template>
 <div class="spread"><h2>编辑历史</h2><button class="quiet" :disabled="busy" @click="emit('close')">关闭</button></div>
 <p class="fine spaced">{{item.context()}} · 当前版本 v{{current}}</p>
 <p v-if="hub.edits?.[key]" class="fine">以下仅对比网站版本。本机修改仍会优先显示。</p>
 <div class="row wrap"><button v-for="r of rows" :key="r.rev" :disabled="busy" :class="selected===r.rev?'primary':'outline'" @click="choose(r.rev)">v{{r.rev}} · {{when(r.updated)}}</button>
 <button v-if="more" class="quiet" :disabled="busy" @click="list">加载更多</button></div>
 <p v-if="busy" role="status">正在处理…</p><p v-if="error" role="alert">{{error}}</p>
 <p v-if="!busy&&!rows.length&&!error" class="spaced">这是首次保存，再次修改后可以在这里对比并恢复旧版本。</p>
 <template v-if="selected">
 <p v-if="!diff.length" class="spaced">与当前版本内容相同。</p>
 <section v-for="pair of diff" :key="pair.part" class="spaced"><h3>{{pair.label}}</h3>
 <div class="changes"><div><b>旧版本 v{{selected}}</b><pre>{{pair.prev}}</pre></div><div><b>当前版本 v{{current}}</b><pre>{{pair.now}}</pre></div></div></section>
 <button v-if="diff.length" class="primary" :disabled="busy" @click="restore">恢复 v{{selected}} 并发布</button>
 </template>
</template>
<style>
dialog.historyDialog{width:min(900px,94vw);max-height:85dvh;overflow:auto}
.historyDialog .changes{display:grid;gap:14px;grid-template-columns:repeat(2,minmax(0,1fr));margin:15px 0}
.historyDialog pre{overflow:auto;max-height:44vh;white-space:pre-wrap;overflow-wrap:anywhere;background:var(--inset);padding:12px;border-radius:10px;font-size:14px;line-height:1.75}
@media(max-width:620px){.historyDialog .changes{grid-template-columns:minmax(0,1fr)}}
</style>