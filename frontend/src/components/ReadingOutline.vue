<script setup lang="ts">
import {computed} from 'vue'
import {outlineMark} from '../composables/outline'
import {nav} from '../router/navigation'
import {cc,docs} from '../stores/content'
import Icon from './Icon.vue'

const course=nav.page==='chapter'
const name=course?'本篇目录':'题目目录'
const rows=computed(()=>course?
 cc.units[nav.ccIndex].sections.map((s,j)=>({target:'lesson'+j,num:String(j+1).padStart(2,'0'),label:s.title})):
 docs[nav.idx].qs.map((q,j)=>{
  const title=q.toc||q.t
  const printed=title.match(/^(\d+)[.、]\s*/)
  return {target:'q'+q.id,num:(printed?.[1]||String(j+1)).padStart(2,'0'),label:title.slice(printed?.[0].length||0)}
 }))
</script>
<template>
 <nav class="readToc" :aria-label="name">
  <div class="tocHead"><Icon name="list"/><b>{{name}}</b><span class="grow"/><span class="tocCount"><strong>1</strong> / {{rows.length}}</span></div>
  <div class="tocFind"><button data-act="search" class="tocSearch" aria-label="全局搜索"><Icon name="search" size="sm"/>搜索学习内容<kbd>Ctrl K</kbd></button></div>
  <button :data-act="course?'ccOutline':'outline'" class="tocAll" :aria-label="'查看完整'+name"><Icon name="list" size="sm"/>目录</button>
  <div class="tocItems">
   <button v-for="(row,j) in rows" :key="row.target" class="tocLink" data-act="locate" :data-v="row.target" :aria-controls="row.target" :title="row.label">
    <span class="tocNo">{{row.num}}</span><span class="tocText">{{row.label}}<span class="tocMark" v-html="outlineMark(j)"/></span>
   </button>
  </div>
 </nav>
</template>
