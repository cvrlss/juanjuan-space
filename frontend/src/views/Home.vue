<script setup lang="ts">
import {computed} from 'vue'
import {docs,cc,alg,art,offline} from '../stores/content'
import {questions,ratio,count,ok,revisit} from '../stores/study'
import {workspace,storeReady} from '../stores/workspace.js'
import {lastStudy} from '../stores/activities'
import {hotDone} from '../stores/algorithm'
import {ccDone} from '../stores/course'
import HomeWelcome from '../components/HomeWelcome.vue'
import StudyPlan from '../components/StudyPlan.vue'
import ModuleCard from '../components/ModuleCard.vue'
import Icon from '../components/Icon.vue'
import {site,refreshLibrary} from '../services/publish'
import {prefetchFeature} from '../router/feature'
import '../styles/home.css'
import '../styles/calendar.css'

const checking=computed(()=>!site.ready&&!site.failed)
const cards=computed(()=>[
 {id:'bank',photo:art.desk.study,name:'八股题库',detail:checking.value?'正在核对题库…':docs.length+' 个专题 · '+questions.length+' 道题',done:count(questions,3),total:questions.length},
 {id:'course',photo:art.desk.project,name:'Claude Code',detail:(cc.units.length-1)+' 篇长文 · 1 篇面试总结',done:ccDone(),total:cc.units.length},
 {id:'algo',photo:art.desk.puzzle,name:'算法',detail:'Hot 100 · CodeTop 高频',done:hotDone(alg.rows),total:alg.rows.length}
] as const)
const last=computed(lastStudy)
function prefetchOnKeyboard(event:FocusEvent,key:Parameters<typeof prefetchFeature>[0]){
 if((event.target as HTMLElement).matches(':focus-visible'))prefetchFeature(key)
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
    <button data-act="newMod" class="quiet newMod"><Icon name="plus" size="sm"/>添加模块</button>
    <div class="switch"><button v-for="(name,i) in ['home','list']" :key="name" data-act="compact" :data-v="i" :aria-label="i?'列表视图':'卡片视图'" :aria-pressed="!!workspace.compact===!!i" :class="{on:!!workspace.compact===!!i}"><Icon :name="name" size="sm"/></button></div>
   </div>
   <div class="homeCourses" :class="{compact:workspace.compact}">
    <button v-for="card in cards" :key="card.id" class="studyUnit" :class="'unit-'+card.id" data-act="go" :data-v="card.id"
     @pointerdown="$event.pointerType==='mouse'&&prefetchFeature(card.id)" @focus="prefetchOnKeyboard($event,card.id)">
     <img :src="card.photo" alt="" draggable="false" width="106" height="106" decoding="async"/>
     <span class="unitText"><b>{{card.name}}</b><small>{{card.detail}}</small></span>
     <span v-if="card.id!=='bank'||!checking" class="unitProgress">
      <span class="track"><i :style="{width:ratio(card.done,card.total)+'%'}"/></span>
      <span>{{card.id==='course'?'已读':'掌握'}} {{card.done}} / {{card.total}}</span>
     </span>
    </button>
   </div>
   <p v-if="site.failed" class="fine" role="status">题库暂用已有版本 <button class="quiet blue" @click="refreshLibrary(true)">重新同步</button></p>
   <div v-if="workspace.mods.length" class="privateShelf">
    <button class="quiet" data-act="go" data-v="notes">私人笔记 <Icon name="right" size="sm"/></button>
    <ModuleCard v-for="group in workspace.mods" :key="group.id" :group="group"/>
   </div>
  </section>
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
