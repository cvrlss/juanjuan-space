<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref,shallowRef,watch} from 'vue'
import {siteRequest} from '../api/client'

type Editor={bar:HTMLElement;result:HTMLElement;read:()=>string;signal:AbortSignal}
const props=defineProps<{slotEl:HTMLElement;code:string}>()
const editor=shallowRef<Editor>()
const state=ref(''),output=ref(''),stale=ref(false),open=ref(false)
const headings:Record<string,string>={
 running:'编译运行中…',ok:'运行结束',entry:'找不到唯一入口',compile:'编译错误',exception:'运行异常',
 timeout:'运行超时（10 秒）',memory:'内存超限',limit:'输出超过 32 KiB，已停止',busy:'已有任务在运行',stopped:'已停止',failed:'运行失败'
}
let active:AbortController|undefined
const life=new AbortController()
function stop(){
 if(!active)return
 active.abort()
 active=undefined
 state.value='stopped'
}
function changed(){if(state.value)stale.value=true}
function mountEditor(e:Event){
 const edit=(e as CustomEvent<Editor>).detail
 stop()
 editor.value=edit
 changed()
 edit.signal.addEventListener('abort',()=>{
  stop()
  editor.value=undefined
  state.value=''
  output.value=''
 },{once:true})
}
onMounted(()=>{
 const pane=props.slotEl.closest('.aCode')!
 pane.addEventListener('java-editor',mountEditor,{signal:life.signal})
 pane.addEventListener('java-change',changed,{signal:life.signal})
 window.addEventListener('pagehide',stop,{signal:life.signal})
})
watch(()=>props.code,changed)
onBeforeUnmount(()=>{life.abort();stop()})

async function run(){
 if(active){stop();return}
 const code=editor.value?editor.value.read():props.code
 stale.value=false
 output.value=''
 open.value=true
 if(!code.trim()){state.value='failed';output.value='请先填写 Java 代码。';return}
 const job=new AbortController()
 active=job
 state.value='running'
 try{
  const result=await siteRequest<{status:string;output:string}>('java',{code},'POST',false,job.signal)
  if(active!==job)return
  state.value=result.status
  output.value=result.output||(result.status==='ok'?'程序没有输出。':result.status==='busy'?'请稍后再试。':result.status==='failed'?'运行环境暂时不可用，请重试。':'')
 }catch(e){
  if(active!==job)return
  state.value='failed'
  output.value=(e as {status?:number}).status===401?'登录已过期，草稿保留在本机，请重新登录。':
   (e as {status?:number}).status===413?'代码太长，请缩短后再试。':'本次运行未完成，请检查网络后重试。'
 }finally{if(active===job)active=undefined}
}
</script>
<template>
 <Teleport :to="editor?.bar||slotEl">
  <button class="javaRun" type="button" :class="{halting:state==='running'}"
   :title="state==='running'?'停止本次运行':'发送当前代码到本站 Java 21 沙箱运行，不会保存到网站'" @click.stop="run">
   <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
    <rect v-if="state==='running'" x="2" y="2" width="12" height="12" rx="2"/>
    <path v-else d="M3 2.6a1 1 0 0 1 1.5-.9l9 5.4a1 1 0 0 1 0 1.8l-9 5.4a1 1 0 0 1-1.5-.9Z"/>
   </svg>{{state==='running'?'停止':'运行'}}
  </button>
 </Teleport>
 <Teleport :to="editor?.result||slotEl" :disabled="!editor">
  <div v-if="state" class="javaResult" :class="{error:!['running','stopped','ok'].includes(state)}">
   <button type="button" class="javaSummary" :aria-expanded="open" @click.stop="open=!open">
    <span aria-live="polite">{{stale?'上次运行 · ':''}}{{headings[state]}}</span>
    <small>Java 21</small><span class="grow"/>{{open?'收起':'展开'}}
   </button>
   <pre v-if="open&&output" role="log" tabindex="0">{{output}}</pre>
  </div>
 </Teleport>
</template>
<style>
.aCode button.javaRun,#revForm .revTools button.javaRun{flex:none;display:inline-flex;align-items:center;gap:4px;border:0;border-radius:8px;padding:0 11px;height:30px;line-height:1.3;font-size:13px;font-weight:600;color:white;background:#107658;white-space:nowrap;cursor:pointer}
#revForm .revTools button.javaRun{margin-left:auto}
.aCode button.javaRun:hover,#revForm .revTools button.javaRun:hover{background:#0a6249;color:white}
.aCode button.javaRun.halting,#revForm .revTools button.javaRun.halting{background:#b33642}
.javaResult{flex:none;display:flex;flex-direction:column;max-height:min(32%,250px);min-height:36px;overflow:hidden;background:var(--panel);border-top:1px solid var(--line);color:var(--txt)}
.javaResult .javaSummary{display:flex;align-items:center;flex:none;width:100%;gap:10px;height:36px;padding:0 15px;font-size:13px;background:var(--inset);color:var(--sub)}
.javaSummary span:first-child{color:var(--green);font-weight:650}
.javaResult.error .javaSummary span:first-child{color:var(--red)}
.javaResult pre,.aTask.maxCode .javaResult pre{min-height:0;white-space:pre-wrap;overflow-wrap:anywhere;overflow:auto;overscroll-behavior:contain;font:14px/1.55 Consolas,monospace;padding:10px 15px;margin:0;background:transparent;color:inherit}
@container(max-width:470px){.aCode header:has(.javaRun) :is(.quiet span,.bookEdit span,small,strong .i){display:none}.aCode header:has(.javaRun){gap:3px;padding-inline:8px}}
@container(max-width:335px){.aCode header:has(.javaRun) strong{font-size:13px}.aCode header:has(.javaRun) .bookEdit{padding-inline:4px}}
</style>
