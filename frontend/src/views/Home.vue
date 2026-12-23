<script setup lang="ts">
import {docs,cc,alg,offline} from '../stores/content'
import {questions,ratio} from '../stores/study'
import {hub, storeReady} from '../stores/workspace.js'
import {ok} from '../stores/study'
import {printArt,recentShelf} from '../utils/studio'
import {hotDone} from '../stores/algorithm'
import {ccDone} from '../stores/course'
import StudyPlan from '../components/StudyPlan.vue'
import StudyCalendar from '../components/StudyCalendar.vue'
import ModuleCard from '../components/ModuleCard.vue'
import Icon from '../components/Icon.vue'
import {prefetchFeature} from '../router/feature'
const props=defineProps<{hero:string;progress:number}>()
const solved=hotDone(alg.rows),read=ccDone()
const cards=[
 {id:'bank',name:'八股题库',label:'面试备考',detail:docs.length+' 个专题 · '+questions.length+' 道题',progress:props.progress,text:'已掌握 '+props.progress+'%',cls:''},
 {id:'course',name:'Claude Code',label:'源码精读',detail:(cc.units.length-1)+' 篇长文 · '+cc.q.length+' 道复习题',progress:ratio(read,cc.units.length),text:'已读 '+read+' / '+cc.units.length,cls:'cccard'},
 {id:'algo',name:'算法',label:'刷题练习',detail:'Hot 100 · CodeTop 高频',progress:ratio(solved,alg.rows.length),text:'已掌握 '+solved+'/'+alg.rows.length,cls:'algCard'}
] as const
const recent=recentShelf()
const icpNumber=offline?'':import.meta.env.VITE_ICP_NUMBER?.trim()
</script>
<template>
 <div style="display:contents" v-html="hero"/>
 <p v-if="!ok||!storeReady" class="warn">当前浏览器无法使用本地存储，请使用普通浏览器访问。</p>
 <div class="studyShelf"><div class="spread sectionhead"><h2>学习模块</h2><div class="grow"/>
 <button data-act="newMod" class="outline newMod"><Icon name="plus" size="sm"/>新建模块</button>
 <div class="switch"><button v-for="(name,i) in ['home','list']" :key="name" data-act="compact" :data-v="i" :aria-label="i?'列表视图':'卡片视图'" :class="{on:!!hub.compact===!!i}"><Icon :name="name"/></button></div></div>
 <section class="modules" :class="{bars:hub.compact}">
 <button v-for="card in cards" :key="card.id" class="modulecard builtin" :class="card.cls" data-act="go" :data-v="card.id"
 @pointerenter="prefetchFeature(card.id)" @focus="prefetchFeature(card.id)">
 <span style="display:contents" v-html="printArt(card.id)"/><span class="pill">{{card.label}}</span><h3>{{card.name}}</h3><small>{{card.detail}}</small>
 <div class="meter row"><div class="track"><i :style="{width:card.progress+'%'}"/></div><span>{{card.text}}</span></div>
 </button>
 <ModuleCard v-for="group in hub.mods" :key="group.id" :group="group"/>
 </section></div>
 <div class="dashboard"><div class="leftcol"><StudyPlan/><div style="display:contents" v-html="recent"/></div><StudyCalendar/></div>
 <footer v-if="icpNumber" class="filing">
  <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">{{icpNumber}}</a>
 </footer>
</template>
<style scoped>
.filing{text-align:center;margin:24px 0 8px;font-size:13px;color:var(--sub)}
.filing a{color:inherit;display:inline-block;padding:8px 12px;overflow-wrap:anywhere}
.filing a:hover,.filing a:focus-visible{text-decoration:underline}
</style>
