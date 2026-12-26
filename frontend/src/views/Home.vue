<script setup lang="ts">
import {computed} from 'vue'
import {docs,cc,alg,art,offline} from '../stores/content'
import {questions,ratio,count,s,ok,byId,revisit} from '../stores/study'
import {workspace,storeReady} from '../stores/workspace.js'
import {activity,recentActivities} from '../stores/activities'
import {dayKey,today,two} from '../stores/day'
import {hotDone} from '../stores/algorithm'
import {ccDone} from '../stores/course'
import HomeWelcome from '../components/HomeWelcome.vue'
import StudyPlan from '../components/StudyPlan.vue'
import StudyCalendar from '../components/StudyCalendar.vue'
import ModuleCard from '../components/ModuleCard.vue'
import Icon from '../components/Icon.vue'
import {prefetchFeature} from '../router/feature'
import '../styles/home.css'

const cards=computed(()=>[
 {id:'bank',name:'八股题库',detail:docs.length+' 个专题 · '+questions.length+' 道题',done:count(questions,3),total:questions.length},
 {id:'course',name:'Claude Code',detail:(cc.units.length-1)+' 篇长文 · 1 篇面试总结',done:ccDone(),total:cc.units.length},
 {id:'algo',name:'算法',detail:'Hot 100 · CodeTop 高频',done:hotDone(alg.rows),total:alg.rows.length}
] as const)
const recent=computed(recentActivities)
const last=computed(()=>recent.value[0]||(byId[s.last]?activity('d'+byId[s.last].i):undefined))
const picks=computed(()=>['d0','cc:0','d16'].flatMap(id=>{const entry=activity(id);return entry?[{...entry,time:0}]:[]}))
function prefetchOnKeyboard(event:FocusEvent,key:Parameters<typeof prefetchFeature>[0]){
 if((event.target as HTMLElement).matches(':focus-visible'))prefetchFeature(key)
}
function stamp(time:number){
 const d=new Date(time),key=dayKey(d)
 return (key===today.value?'今天':key.slice(5).replace('-','/'))+' '+two(d.getHours())+':'+two(d.getMinutes())
}
const icpNumber=offline?'':import.meta.env.VITE_ICP_NUMBER?.trim()
</script>
<template>
 <p v-if="!ok||!storeReady" class="warn">当前浏览器无法使用本地存储，请使用普通浏览器访问。</p>
 <div class="studyHome">
  <HomeWelcome :last="last"/>
  <StudyPlan/>
  <section class="studyShelf">
   <div class="spread shelfHead">
    <h2 class="grow">学习模块</h2>
    <button v-if="revisit().length" class="quiet" data-act="random" data-v="all"><Icon name="shuffle" size="sm"/>随机抽题</button>
    <div class="switch"><button v-for="(name,i) in ['home','list']" :key="name" data-act="compact" :data-v="i" :aria-label="i?'列表视图':'卡片视图'" :aria-pressed="!!workspace.compact===!!i" :class="{on:!!workspace.compact===!!i}"><Icon :name="name" size="sm"/></button></div>
   </div>
   <div class="homeCourses" :class="{compact:workspace.compact}">
    <button v-for="(card,index) in cards" :key="card.id" class="studyUnit" :class="'unit-'+card.id" data-act="go" :data-v="card.id"
     @pointerdown="$event.pointerType==='mouse'&&prefetchFeature(card.id)" @focus="prefetchOnKeyboard($event,card.id)">
     <img :src="art.cover[index]" alt="" draggable="false" width="106" height="106" decoding="async"/>
     <span class="unitText"><b>{{card.name}}</b><small>{{card.detail}}</small></span>
     <span class="unitProgress">
      <span class="track"><i :style="{width:ratio(card.done,card.total)+'%'}"/></span>
      <span>{{card.id==='course'?'已读':'掌握'}} {{card.done}} / {{card.total}}</span>
     </span>
    </button>
   </div>
  </section>
  <section class="panel recent">
   <div class="spread"><h2>{{recent.length?'最近学习':'推荐阅读'}}</h2><button class="quiet" data-act="go" data-v="journal">全部足迹<Icon name="right" size="sm"/></button></div>
   <button v-for="row in recent.length?recent:picks" :key="row.id" class="recentRow" :class="'unit-'+row.kind" data-act="visit" :data-v="row.id">
    <span class="recentTag">{{row.kind==='algo'?'算法':row.kind==='course'?'精读':row.category}}</span>
    <b class="grow">{{row.title}}</b><small v-if="row.time">{{stamp(row.time)}}</small><Icon name="right" size="sm"/>
   </button>
  </section>
  <section class="panel myModules">
   <div class="spread"><h2>我的模块</h2><button data-act="newMod" class="quiet newMod"><Icon name="plus" size="sm"/>新建模块</button></div>
   <ModuleCard v-for="group in workspace.mods" :key="group.id" :group="group"/>
   <div v-if="!workspace.mods.length" class="moduleTip"><Icon name="book"/><p>把面试复盘、项目笔记和常用链接整理到自己的模块里。</p></div>
  </section>
  <StudyCalendar/>
 </div>
 <footer v-if="icpNumber" class="filing">
  <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">{{icpNumber}}</a>
 </footer>
</template>
<style scoped>
.filing{text-align:center;margin:24px 0 8px;font-size:13px;color:var(--sub)}
.filing a{color:inherit;display:inline-block;padding:8px 12px;overflow-wrap:anywhere}
.filing a:hover,.filing a:focus-visible{text-decoration:underline}
</style>
