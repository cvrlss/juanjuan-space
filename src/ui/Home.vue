<script setup lang="ts">
import {docs,cc,alg} from '../services/model'
import {questions,ratio} from '../core'
import {hub,storeReady} from '../space'
import {ok} from '../core'
import {printArt,recentShelf} from '../studio'
import {hotDone} from '../algo'
import {ccDone} from '../course'
import {moduleCard} from '../modules'
import Icon from './Icon.vue'
import {prefetchFeature} from '../services/feature'
const props=defineProps<{hero:string;progress:number}>()
const solved=hotDone(alg.rows),read=ccDone()
const cards=[
 {id:'bank',name:'八股题库',label:'面试备考',detail:docs.length+' 个专题 · '+questions.length+' 道题',progress:props.progress,text:'已掌握 '+props.progress+'%',cls:''},
 {id:'course',name:'Claude Code',label:'源码精读',detail:(cc.units.length-1)+' 篇长文 · '+cc.q.length+' 道复习题',progress:ratio(read,cc.units.length),text:'已读 '+read+' / '+cc.units.length,cls:'cccard'},
 {id:'algo',name:'算法',label:'刷题练习',detail:'Hot 100 · CodeTop 高频',progress:ratio(solved,alg.rows.length),text:'已掌握 '+solved+'/'+alg.rows.length,cls:'algCard'}
] as const
const recent=recentShelf()
const modules=hub.mods.map(moduleCard).join('')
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
 <div v-if="modules" style="display:contents" v-html="modules"/>
 </section></div>
 <div class="dashboard"><div class="leftcol"><section class="panel" id="plan"/><div style="display:contents" v-html="recent"/></div><section class="panel calendar" id="calendar"/></div>
</template>