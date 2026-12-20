<script setup lang="ts">
import Icon from './Icon.vue'
import {algoLabel} from '../algo'
type Options=Array<[string,string]>
const props=defineProps<{
 filters:Record<string,string>,top:boolean,last?:number,todo:number,
 tags:string[],difficulty:Record<string,string>,grades:string[],
 companies:Record<string,{name:string}>,updated:string
}>()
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
 <div class="spread aBread"><button data-act="home" class="quiet"><Icon name="left" size="sm"/>学习首页</button><div class="row"><button data-act="ahQuick" data-v="todo" class="quiet"><Icon name="clock" size="sm"/>待复习 {{todo}}</button><button data-act="ahQuick" data-v="star" class="quiet"><Icon name="star" size="sm"/>收藏</button></div></div>
 <header class="aHeading"><div class="aTitle"><small><Icon name="cube" size="sm"/> 算法</small><h1>LeetCode <em>{{top?'CodeTop':'Hot 100'}}</em></h1></div>
 <div class="aSources"><button data-act="ahSource" data-v="hot" :class="{on:!top}">Hot 100</button><button data-act="ahSource" data-v="top" :class="{on:top}">CodeTop 高频</button></div>
 <div class="aHeaderRight"><div id="aSummary"/><button v-if="last" data-act="ahResume" :data-v="last" class="outline" :title="'继续练习 '+algoLabel(last)">继续练习</button><button data-act="ahRandom" class="primary"><Icon name="shuffle" size="sm"/>随机一题</button></div></header>
 <div class="aFilters">
 <label class="aSearch"><Icon name="search" size="sm"/><input id="aSearch" aria-label="搜索算法题" placeholder="题号、题名或力扣链接" maxlength="160" autocomplete="off" :value="filters.query" @input="emit('filter','query',($event.target as HTMLInputElement).value)"></label>
 <select v-for="[key,label,choices] in options" :key="key" :aria-label="label" :data-aselect="key" :class="'af-'+key" :value="filters[key]" @change="emit('filter',key,($event.target as HTMLSelectElement).value)"><option v-for="[v,t] in choices" :key="v" :value="v">{{t}}</option></select>
 <button data-act="ahReset" class="quiet"><Icon name="reset" size="sm"/>重置</button>
 </div>
 <div class="spread aInfo"><div id="aResult" aria-live="polite"/><button data-act="ahTags" class="quiet"><Icon name="eye" size="sm"/>{{filters.hideTags?'显示标签':'隐藏标签'}}</button></div>
 <div id="aLists"/><div class="aSourceInfo">Hot 100 题面与标签参考 <a href="https://github.com/lysheon/LC100-ACM" target="_blank" rel="noopener noreferrer">LC100-ACM ↗</a>　·　<a href="https://codetop.cc/home/" target="_blank" rel="noopener noreferrer">CodeTop 频度快照 {{updated}} ↗</a></div></div>
 <button data-act="up" class="icon sidebtn" aria-label="回到顶部"><Icon name="top"/></button>
</template>