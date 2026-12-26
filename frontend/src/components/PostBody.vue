<script setup lang="ts">
import {ref,onMounted} from 'vue'
import {fetchPart} from '../services/loader'
import {renderNote} from '../features/modules'
import {vReadingTables} from '../services/readingTables'
import type {Content} from '../services/posts'

defineProps<{content:Content}>()
const ready=ref(false)
// Reuse the private notebook renderer with raw HTML disabled. No remote images.
onMounted(async()=>{
 try{await fetchPart('md');ready.value=true}catch{/* Keep the original text readable offline. */}
})
</script>
<template>
 <div class="postBody">
  <h1>{{content.title}}</h1>
  <p v-if="content.tech" class="stack">{{content.tech}}</p>
  <div v-if="ready" v-reading-tables class="postText" v-html="renderNote(content.body)"/>
  <p v-else class="rawText">{{content.body}}</p>
  <a v-if="content.url&&/^https?:\/\//i.test(content.url)" class="outLink" :href="content.url" target="_blank" rel="noopener noreferrer">访问项目 ↗</a>
 </div>
</template>
<style scoped>
.postBody{min-width:0;overflow-wrap:anywhere;line-height:1.95;font-size:clamp(16px,1.22vw,18px)}
h1{margin:12px 0 28px;font:800 clamp(28px,3.2vw,43px)/1.45 var(--round)}
.stack{margin:-10px 0 24px;font-size:14px;color:var(--sub)}
.rawText{white-space:pre-wrap}
.postText{overflow-x:auto}
.postText :deep(:is(p,ul,ol,pre,blockquote,table)){margin:0 0 1.05em}
.postText :deep(:is(h1,h2,h3,h4)){margin:1.2em 0 .7em;line-height:1.45}
.postText :deep(h1){font-size:1.5em}
.postText :deep(h2){font-size:1.3em}
.postText :deep(h3){font-size:1.12em}
.postText :deep(blockquote){border-left:3px solid var(--leaf);padding-left:1em;color:var(--sub)}
.postText :deep(pre),.postText :deep(code){font:90%/1.75 ui-monospace,Consolas,monospace;background:var(--shade);border:1px solid var(--line);border-radius:6px;padding:.12em .3em}
.postText :deep(pre){padding:1em;overflow-x:auto}
.postText :deep(pre code){padding:0;border:none;font-size:100%;background:transparent}
.postText :deep(img){max-width:100%;height:auto}
.postText :deep(table){border-collapse:collapse;min-width:60%}
.postText :deep(th),.postText :deep(td){border:1px solid var(--line);padding:5px 12px}
.postText :deep(a),.outLink{color:var(--blue);text-decoration:underline;text-underline-offset:4px}
.outLink{display:inline-block;margin-top:28px}
</style>
