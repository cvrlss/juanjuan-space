<script setup lang="ts">
import {vReadingTables} from '../services/readingTables'
import {cardAccent,reading} from '../services/reading'
import {computed,onMounted,onUpdated,ref} from 'vue'
import {starred,gradeOf,labels,tones} from '../stores/study'
import {docs,pics,type Workspace} from '../stores/content'
import {today,refreshDay} from '../stores/day'
import {questionFor,questionTitle} from '../stores/activities'
import {workspace,commit,newId} from '../stores/workspace'
import {toast} from '../utils/dom'
import type {Question} from '../types/content'
import {editButton} from '../services/editor'
import {useQuestion} from '../composables/useQuestion'
import {site} from '../services/publish'
import {nav} from '../router/navigation'
import {manageQuestion,removeQuestion} from '../features/bankManage'
import Icon from './Icon.vue'
const props=defineProps<{q:Question;initial:boolean}>()
const single=computed(()=>{
 const {q}=props
 if(!q.parts)return q
 return q.parts.length===1?q.parts[0]:null
})
const {opened,favorite,show,hide,grade}=useQuestion(()=>props.q,props.initial)
const root=ref<HTMLElement>()
const planned=computed(()=>workspace.value.plans.some(p=>p.day===today.value&&questionFor(p.read)?.id===props.q.id))
function addPlan(){
 const day=refreshDay()
 if(planned.value)return toast('这道题已在今日计划中')
 const q=props.q,title=(docs[q.i].name+' · '+questionTitle(q)).slice(0,100)
 if(commit((h:Workspace)=>h.plans.push({id:newId(),title,day,read:'q'+q.id,done:false})))toast('已加入今日计划')
}
function attachImages(){
 root.value?.querySelectorAll<HTMLImageElement>('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic!])
}
onMounted(attachImages)
onUpdated(attachImages)
</script>
<template>
 <section ref="root" class="box q" :id="'q'+q.id" :data-id="q.id" :data-accent="cardAccent(q)">
  <div class="qhead" :class="{longPrompt:q.t.length>60}">
   <div class="qActions">
    <span v-if="single" style="display:contents" v-html="editButton('q'+single.id)"/>
    <button v-if="site.owner&&nav.page==='doc'" class="quiet bankManage" data-bank="manage" aria-label="管理题目" @click.stop="manageQuestion(q)">管理</button>
    <button class="icon planQuestion" :class="{blue:planned}" data-act="questionPlan" :data-v="q.id" @click.stop="addPlan"
     :title="planned?'已在今日计划中':'加入今日计划'" :aria-label="planned?'已在今日计划中':'加入今日计划'" :aria-pressed="planned"><Icon :name="planned?'check':'plus'"/></button>
    <button class="icon" :class="{fav:starred(q)}" data-act="fav" :data-v="q.id" @click.stop="favorite"
     :title="starred(q)?'取消收藏':'收藏此题'" :aria-label="starred(q)?'取消收藏':'收藏此题'"><Icon name="star"/></button>
   </div>
   <h2 v-if="q.h" v-html="q.h"/><h2 v-else>{{q.t}}</h2>
  </div>
  <div class="body">
   <template v-if="opened">
    <div v-if="single" v-reading-tables class="prose answer md-reading" v-html="reading('q'+single.id,single.a)"/>
    <template v-else>
     <section v-for="(part,index) in q.parts" :key="part.id" class="answerPart" :data-source="part.id">
      <div class="partHeading">
       <h3>{{q.primary&&index===0?'原题回答':part.t}}</h3>
       <span style="display:contents" v-html="editButton('q'+part.id,'编辑',true)"/>
       <button v-if="site.owner&&nav.page==='doc'&&!(q.primary&&index===0)" class="icon removePart" aria-label="删除小问" title="删除这个小问" data-bank="hide" @click.stop="removeQuestion(q,part)"><Icon name="trash" size="sm"/></button>
      </div>
      <div v-reading-tables class="prose answer md-reading" v-html="reading('q'+part.id,part.a)"/>
     </section>
    </template>
    <div class="grades">
     <span class="fine">掌握程度</span>
     <button v-for="n in [1,2,3]" :key="n" class="grade" :class="{on:gradeOf(q)===n}" data-act="grade"
       :data-v="q.id" :data-n="n" :style="{'--g':'var(--'+tones[n]+')'}" :aria-pressed="gradeOf(q)===n" @click.stop="grade(n)">{{labels[n]}}</button>
     <span class="grow"/><button class="quiet" data-act="hide" :data-v="q.id" @click.stop="hide">收起答案<Icon name="up" size="sm"/></button>
    </div>
   </template>
   <button v-else class="reveal" data-act="show" :data-v="q.id" @click.stop="show"><Icon name="eye"/>查看答案</button>
  </div>
 </section>
</template>
