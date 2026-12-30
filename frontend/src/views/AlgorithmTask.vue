<script setup lang="ts">
import {vReadingTables} from '../services/readingTables'
import {today} from '../stores/day'
import {workspace} from '../stores/workspace'
import {reading} from '../services/reading'
import {computed,ref,onMounted,onUpdated} from 'vue'
import {editButton} from '../services/editor'
import {algoLabel,algoSolution} from '../stores/algorithm'
import {usePanels} from '../composables/usePanels'
import type {Algorithm} from '../types/content'
import Icon from '../components/Icon.vue'
import Hot100Tag from '../components/Hot100Tag.vue'
import JavaRun from '../components/JavaRun.vue'
import {site} from '../services/publish'
const props=defineProps<{
 problem:Algorithm;top:boolean;company:string;frequency:number;position:number;total:number
 state:{star:boolean;grade:number};grades:string[];difficulty:string
 initialTab:string;directory:(query:string)=>void;highlight:(code:string)=>string
 pictures:(p:Algorithm,answer:boolean)=>string;loadPictures:(scope:HTMLElement)=>void
}>()
const p=props.problem
const planned=computed(()=>workspace.value.plans.some(item=>item.day===today.value&&item.read==='alg:'+p.id))
const planLabel=computed(()=>planned.value?'查看今日计划':'加入今日计划')
const query=ref('')
const runSlot=ref<HTMLElement>()
const {tab,body,panels,select,width,setWidth,start,drag,showSide,toggleSide,expanded}=usePanels(props.initialTab)
const sideLabel=computed(()=>showSide.value?'收起题目目录':'展开题目目录')
const tabs=[['desc','题目描述','book'],['solve','题解','bolt'],['code','代码','code']]
const code=computed(()=>props.highlight(p.code))
const isDesc=computed(()=>tab.value==='desc')
const text=computed(()=>isDesc.value?reading('a'+p.id,p.statement):'<h3>解题思路</h3>'+algoSolution(p,reading('z'+p.id,p.explain)))
function images(){
 if(body.value&&tab.value!=='code')props.loadPictures(body.value)
}
onMounted(images)
onUpdated(images)
</script>
<template>
 <div class="aTask" :class="{maxCode:expanded,codeOnly:tab==='code'}" :style="{'--split':width+'%'}">
  <div class="aTaskBar">
   <div class="row">
    <button class="icon" data-act="ahSide" :aria-label="sideLabel" :title="sideLabel" :aria-expanded="showSide" @click.stop="toggleSide"><Icon name="side"/></button>
    <button class="quiet aBack" data-act="ahBack" :aria-label="top?'返回 CodeTop 题单':'返回 Hot 100 题单'"><Icon name="left" size="sm"/>{{top?'CodeTop':'Hot 100'}}</button>
    <small class="aCrumb">/　{{top?company:p.topic}}</small>
   </div>
   <div class="row aPaging">
    <button class="quiet" data-act="ahStep" data-v="-1" :disabled="position===0" aria-label="上一题"><Icon name="left" size="sm"/><span>上一题</span></button>
    <b>{{position+1}} <span>/ {{total}}</span></b>
    <button class="quiet" data-act="ahStep" data-v="1" :disabled="position===total-1" aria-label="下一题"><span>下一题</span><Icon name="right" size="sm"/></button>
    <button class="icon" data-act="ahRandom" :disabled="total<2" aria-label="按当前筛选随机一题"><Icon name="shuffle"/></button>
   </div>
   <div class="row aMini">
    <button class="quiet" data-act="ahPlan" :aria-label="planLabel" :title="planLabel" :class="{blue:planned}"><Icon :name="planned?'check':'plus'" size="sm"/><span>{{planned?'今日计划':'加入计划'}}</span></button>
    <button class="icon algoStar" data-act="ahStar" :data-v="p.id" :class="{fav:state.star}" :aria-label="state.star?'取消收藏':'收藏题目'"><Icon name="star"/></button>
    <a :href="'https://leetcode.cn/problems/'+p.slug+'/'" rel="noopener noreferrer" target="_blank" title="打开力扣原题" aria-label="打开力扣原题"><span>力扣原题</span><Icon name="ne" size="sm"/></a>
   </div>
  </div>
  <div class="aWorkspace">
   <button v-if="showSide" aria-label="关闭目录" class="aShade" data-act="ahSide" @click.stop="toggleSide"/>
   <aside v-if="showSide" class="aDir">
    <header><strong>题目目录</strong><button class="icon" data-act="ahSide" aria-label="收起目录" @click.stop="toggleSide"><Icon name="side"/></button></header>
    <label class="aSearch"><Icon name="search" size="sm"/><input id="dirFind" type="search" v-model="query" @input="directory(($event.target as HTMLInputElement).value)" placeholder="搜索题号或题目" aria-label="在当前题单内搜索"/></label>
    <div class="aDirList" @vue:mounted="directory(query)"/>
   </aside>
   <div ref="panels" class="aPanels">
    <article class="aReading">
     <div class="aTabs">
      <button v-for="[id,label,icon] in tabs" :key="id" data-act="ahTab" :data-v="id" class="aTab"
       :class="{active:tab===id,aSmallCode:id==='code'}" @click.stop="select(id)"><Icon :name="icon" size="sm"/>{{label}}</button>
     </div>
     <div id="aBody" ref="body">
      <template v-if="tab!=='code'">
       <div class="aTaskTitle">
        <h1>{{algoLabel(p.id)}} <a class="narrowOriginal" :href="'https://leetcode.cn/problems/'+p.slug+'/'" rel="noopener noreferrer" target="_blank" aria-label="打开力扣原题"><Icon name="ne" size="sm"/></a></h1>
        <span style="display:contents" v-html="isDesc?editButton('a'+p.id,'编辑',true):editButton('z'+p.id,'编辑题解')"/>
       </div>
       <div class="row aChips">
        <span class="aDiff" :class="p.difficulty">{{difficulty}}</span><Hot100Tag :only-top="p.onlyTop"/><span>{{p.topic}}</span>
        <span v-if="top">{{company}} · 频度 {{frequency}}</span>
       </div>
       <div class="prose aProse md-reading">
        <div v-reading-tables style="display:contents" v-html="text"/>
        <p v-if="!isDesc&&p.official"><a :href="p.official" target="_blank" rel="noopener noreferrer">力扣官方题解 ↗</a></p>
        <div v-if="isDesc?p.images.length:p.diagrams.length" style="display:contents" v-html="pictures(p,!isDesc)"/>
       </div>
      </template>
     </div>
     <div id="aGrades">
      <small>掌握程度</small>
      <div class="row">
       <button v-for="n in [1,2,3]" :key="n" data-act="ahGrade" :data-v="n" class="gradeBtn" :class="['g'+n,{on:state.grade===n}]"><i/>{{grades[n]}}</button>
      </div>
     </div>
     <div class="aEditorHost" :data-editor="'z'+p.id"></div>
    </article>
    <div class="aResize" role="separator" aria-orientation="vertical" aria-label="调整题目与代码的宽度" tabindex="0" title="拖动调整宽度，双击还原"
     aria-valuemin="33" aria-valuemax="65" :aria-valuenow="Math.round(width)"
     @pointerdown="start" @pointermove="drag" @dblclick="setWidth(44)" @keydown.left.prevent="setWidth(width-2)" @keydown.right.prevent="setWidth(width+2)"/>
    <section class="aCode">
     <header>
      <strong><Icon name="code"/>{{p.onlyTop?'参考代码':'我的代码'}}</strong><small>Java</small><span class="grow"/>
      <span v-if="site.owner&&site.canRun" ref="runSlot" style="display:contents"/>
      <button class="quiet" data-act="ahCopy" aria-label="复制 Java 代码"><Icon name="copy" size="sm"/><span>复制</span></button>
      <span style="display:contents" v-html="editButton('j'+p.id)"/>
      <button class="icon aMax" data-act="ahExpand" :aria-label="expanded?'还原代码':'放大代码'" @click.stop="expanded=!expanded"><Icon :name="expanded?'shrink':'expand'"/></button>
     </header>
     <div class="javaScroll" tabindex="0" aria-label="Java 代码"><pre v-html="code"/></div>
     <div class="aEditorHost" :data-editor="'j'+p.id"></div>
     <JavaRun v-if="site.owner&&site.canRun&&runSlot" :slot-el="runSlot" :code="p.code"/>
    </section>
   </div>
  </div>
 </div>
</template>
