<script setup lang="ts">
import HomeLink from '../components/HomeLink.vue'
import Hot100Tag from '../components/Hot100Tag.vue'
import {art} from '../stores/content'
import Icon from '../components/Icon.vue'
import {computed,onMounted,onUnmounted} from 'vue'
import type {Algorithm as Problem} from '../types/content'
import {algoLabel,algoRecord,hotDone,revisedSolution} from '../stores/algorithm'
type Options=Array<[string,string]>
const props=defineProps<{
 filters:Record<string,string>,top:boolean,last?:number,
 result:{count:number;groups:[string,Problem[]][];done:number;topics:number;todo:number;showIndex:boolean;
         company:{name:string;frequency:Record<number,number>}},
 closed:Set<string>,trackIndex:()=>void,
 tags:string[],difficulty:Record<string,string>,grades:string[],
 companies:Record<string,{name:string}>,updated:string
}>()
const showIndex=computed(()=>props.result.showIndex&&props.result.groups.length>1)
const percent=computed(()=>props.result.count?Math.round(100*props.result.done/props.result.count):0)
const grade=(id:number):number=>algoRecord(id).grade||0
onMounted(()=>window.addEventListener('scroll',props.trackIndex,{passive:true}))
onUnmounted(()=>window.removeEventListener('scroll',props.trackIndex))
const emit=defineEmits<{filter:[key:string,value:string]}>()
const options:Array<[string,string,Options]>=[]
if(props.top)options.push(['company','公司',Object.entries(props.companies).map(([k,v])=>[k,v.name])])
options.push(['diff','难度',[['','全部难度'],...Object.entries(props.difficulty)]],
 ['tag','标签',[['','全部标签'],...props.tags.map((t):[string,string]=>[t,t])]],
 ['state','状态',[['','全部状态'],['todo','待复习'],['star','已收藏'],['revised','已改题解'],...props.grades.map((g,i):[string,string]=>[String(i),g])]])
if(!props.top)options.push(['mode','排列方式',[['topic','专题顺序'],['difficulty','按难度分组'],['flat','平铺列表']]])
</script>
<template>
 <div class="algobase">
 <div class="spread aBread"><HomeLink/><div class="row"><button data-act="ahQuick" data-v="todo" class="quiet"><Icon name="clock" size="sm"/>待复习 {{result.todo}}</button><button data-act="ahQuick" data-v="star" class="quiet"><Icon name="star" size="sm"/>收藏</button></div></div>
 <header class="aHeading">
  <div class="aTitle">
   <img :src="art.desk.puzzle" width="114" height="84" alt="" draggable="false"/>
   <div><small><Icon name="cube" size="sm"/> 算法</small><h1>LeetCode <em>{{top?'CodeTop':'Hot 100'}}</em></h1></div>
  </div>
 <div class="aSources"><button data-act="ahSource" data-v="hot" :class="{on:!top}">Hot 100</button><button data-act="ahSource" data-v="top" :class="{on:top}">CodeTop 高频</button></div>
 <div class="aHeaderRight"><div id="aSummary">
  <small>已掌握 <b>{{result.done}}</b> / {{result.count}}</small>
  <div class="track"><i :style="{width:percent+'%'}"/></div>
 </div><button v-if="last" data-act="ahResume" :data-v="last" class="outline" :title="'继续练习 '+algoLabel(last)">继续练习</button><button data-act="ahRandom" :disabled="!result.count" class="primary"><Icon name="shuffle" size="sm"/>随机一题</button></div></header>
 <div class="aFilters">
 <label class="aSearch"><Icon name="search" size="sm"/><input id="aSearch" aria-label="搜索算法题" placeholder="题号、题名或力扣链接" maxlength="160" autocomplete="off" :value="filters.query" @input="emit('filter','query',($event.target as HTMLInputElement).value)"></label>
 <select v-for="[key,label,choices] in options" :key="key" :aria-label="label" :data-aselect="key" :class="'af-'+key" :value="filters[key]" @change="emit('filter',key,($event.target as HTMLSelectElement).value)"><option v-for="[v,t] in choices" :key="v" :value="v">{{t}}</option></select>
 <button data-act="ahReset" class="quiet"><Icon name="reset" size="sm"/>重置</button>
 </div>
 <div class="spread aInfo"><div id="aResult" aria-live="polite">
  <template v-if="top">{{result.company.name}}　·　{{result.count}} 题　·　频度降序　<a href="https://codetop.cc/home/" rel="noopener noreferrer" target="_blank">{{updated}} 快照 ↗</a></template>
  <template v-else>{{result.count}} 道题　·　{{result.topics}} 个专题</template>
 </div><button data-act="ahTags" class="quiet"><Icon name="eye" size="sm"/>{{filters.hideTags?'显示标签':'隐藏标签'}}</button></div>
 <div id="aLists" :class="{withIndex:showIndex}">
  <div v-if="!result.count" class="empty box">
   <Icon name="search"/><h3>没有符合条件的题目</h3><button data-act="ahReset" class="outline">清除筛选</button>
  </div>
  <div v-else class="aGroups">
   <section v-for="([name,items],i) in result.groups" :id="'ag'+i" :key="name" class="aGroup">
    <button v-if="!top" class="aGroupTop" data-act="ahFold" :data-v="name" :aria-expanded="!closed.has(name)">
     <Icon :name="closed.has(name)?'right':'down'" size="sm"/><b>{{name}}</b><small>{{hotDone(items)}} / {{items.length}}</small>
    </button>
    <div class="aTable" :hidden="closed.has(name)">
     <div v-for="(p,rank) in items" :key="p.id" class="aRow" :data-aid="p.id">
      <button class="aRowMain" data-act="ahRead" :data-v="p.id">
       <span v-if="top" class="aRank">{{String(rank+1).padStart(2,'0')}}</span>
       <span class="aDot" :class="'g'+grade(p.id)" :title="grades[grade(p.id)]" :aria-label="grades[grade(p.id)]">
        <Icon v-if="grade(p.id)===3" name="check" size="sm"/>
       </span>
       <span class="aPTitle">{{algoLabel(p.id)}}<span v-if="revisedSolution(p.id)" title="已改题解"><Icon name="pen" size="sm"/></span></span>
       <span class="aTags">
        <Hot100Tag :only-top="p.onlyTop"/>
        <template v-if="!filters.hideTags"><span v-for="tag in p.tags.slice(0,3)" :key="tag">{{tag}}</span></template>
       </span>
       <span v-if="top" class="aFreq" title="面试频度"><Icon name="bars" size="sm"/> {{result.company.frequency[p.id]}}</span>
       <span class="aDiff" :class="p.difficulty">{{difficulty[p.difficulty]}}</span>
      </button>
      <button data-act="ahPreview" :data-v="p.id" class="quiet peek">速览</button>
      <button data-act="ahStar" :data-v="p.id" class="icon algoStar" :class="{fav:algoRecord(p.id).star}"
        :title="algoRecord(p.id).star?'取消收藏':'收藏题目'" :aria-pressed="!!algoRecord(p.id).star"><Icon name="star"/></button>
     </div>
    </div>
   </section>
  </div>
  <aside v-if="showIndex" class="aIndex">
   <h3><Icon name="list" size="sm"/> 快速跳转</h3>
   <button v-for="([name,items],i) in result.groups" :key="name" data-act="ahGroup" :data-v="i" :class="{active:i===0}">
    {{name}}<small>{{items.length}}</small>
   </button>
  </aside>
 </div><div class="aSourceInfo">Hot 100 题面与标签参考 <a href="https://github.com/lysheon/LC100-ACM" target="_blank" rel="noopener noreferrer">LC100-ACM ↗</a>　·　<a href="https://codetop.cc/home/" target="_blank" rel="noopener noreferrer">CodeTop 频度快照 {{updated}} ↗</a></div></div>
 <button data-act="up" class="icon sidebtn" aria-label="回到顶部"><Icon name="top"/></button>
</template>
