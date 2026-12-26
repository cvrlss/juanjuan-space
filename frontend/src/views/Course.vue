<script setup lang="ts">
import {art,cc} from '../stores/content'
import {ccTitle,ccDone,ccState,ccNext,ccPlanBtn,courseLog} from '../stores/course'
import {hub, two} from '../stores/workspace.js'
import HomeLink from '../components/HomeLink.vue'
import Icon from '../components/Icon.vue'
defineProps<{paths:[number,number,string][]}>()
const next=ccNext(), done=ccDone(),last=hub.log.some((x:{id:string})=>courseLog(x.id))
const units=cc.units.map((u,i)=>({...u,i,state:ccState(i),notes:Object.values(ccState(i).marks||{}).some(m=>Boolean((m as {note?:string}).note))}))
const count=cc.q.filter((q)=>'star' in q&&q.star).length
</script>
<template>
 <div class="ccMain"><div class="ccbar spread"><HomeLink/>
 <div class="row"><button class="quiet" data-act="ccNotes" data-v=""><Icon name="pen" size="sm"/>我的笔记</button><button class="quiet" data-act="ccSources" data-v=""><Icon name="link" size="sm"/>原文索引</button></div></div>
 <section class="ccHero hero">
  <img class="deskPhoto" :src="art.desk.project" alt="" width="624" height="416" draggable="false"/>
  <h1>{{ccTitle}}</h1>
  <p class="courseFacts">
   <span>{{units.length-1}} 篇长文</span>
   <span>{{units.reduce((n,u)=>n+u.sections.length,0)}} 个小节</span>
   <span>1 篇面试总结</span>
  </p>
 <div class="row"><button class="primary" data-act="ccRead" :data-v="next">{{done===units.length?'重新阅读':last?'继续阅读':'开始阅读'}}<Icon name="arr"/></button><button class="outline" data-act="ccReview" data-v="all"><Icon name="list" size="sm"/>复习 {{cc.q.length}} 问</button></div></section>
 <div class="ccOverview"><div class="ccPath"><h2>学习路线</h2>
 <section v-for="[start,end,t] in paths" :key="t" class="ccGroup"><h3>{{t}}</h3><div class="episodes">
 <div v-for="u in units.slice(start,end)" :key="u.i" class="ccLine">
 <button class="ccName grow" data-act="ccRead" :data-v="u.i"><span class="ccNum" :class="{ccOk:u.state.done}"><Icon v-if="u.state.done" name="check" size="sm"/><template v-else>{{two(u.i+1)}}</template></span><span class="grow">{{u.title}}</span></button>
 <div class="row cctools"><button v-if="u.notes" class="icon" data-act="ccNotes" :data-v="u.i" aria-label="查看本篇笔记"><Icon name="pen"/></button><small v-if="u.state.done" class="ccFinished">已读</small><small v-else-if="u.state.progress">{{u.state.progress}}%</small>
 <span style="display:contents" v-html="ccPlanBtn(u.i)"/><button class="icon" data-act="ccRead" :data-v="u.i" :aria-label="'进入'+u.title"><Icon name="right"/></button></div></div>
 </div></section></div>
 <aside class="ccSidebar"><section class="ccRail"><div class="spread"><h3>阅读进度</h3><span class="readCount"><b>{{done}}</b> / {{units.length}} 篇</span></div>
 <div class="ticks" aria-hidden="true"><i v-for="u in units" :key="u.i" :class="{finished:u.state.done}"/></div>
 <small>{{done===units.length?'重新阅读':units[next].state.progress?'上次读到':'下一篇'}}</small>
 <button class="nextRead" data-act="ccRead" :data-v="next"><span class="grow">{{units[next].title}}</span><Icon name="arr"/></button>
 <div class="reviewLinks"><h3>重点回顾</h3><button data-act="ccReview" data-v="star"><Icon name="star" size="sm"/>{{count}} 个重点问题<span class="grow"/><Icon name="right" size="sm"/></button>
 <button data-act="ccRead" :data-v="units.length-1"><Icon name="chat" size="sm"/>面试串讲<span class="grow"/><Icon name="right" size="sm"/></button></div></section>
 <p class="ccCredit">对照小林《图解 Claude Code》25 篇文章整理。源码细节以文中版本为准，案例可用于练习和自测。</p></aside></div></div>
</template>
