<script setup lang="ts">
import Icon from '../components/Icon.vue'
import ItemRow from '../components/ItemRow.vue'
import QuestionList from '../components/QuestionList.vue'
import {hub} from '../stores/workspace.js'
import {collection} from '../features/modules'
import {alg,cc} from '../stores/content'
import {algoLabel,algoRecord} from '../stores/algorithm'
import {ccMarked,ccTitle} from '../stores/course'
import {favs} from '../stores/study'
const items=hub.mods.flatMap(group=>group.items.filter(item=>item.star).map(item=>({group,item})))
const questions=favs()
const sections=ccMarked('star')
const problems=alg.rows.filter(p=>algoRecord(p.id).star)
const total=items.length+questions.length+sections.length+problems.length
</script>
<template>
 <div class="reader favoritePage">
  <div class="dochead"><div class="grow"><h1>我的收藏</h1><p class="fine">共 {{total}} 条收藏</p></div></div>
  <section v-if="sections.length" class="box">
   <h3>{{ccTitle}}</h3>
   <div v-for="{i,j,sec} in sections" :key="i+'-'+sec.uid" class="entryrow row">
    <button data-act="ccLoc" class="grow" :data-v="i+'-'+j"><div class="grow"><small>{{cc.units[i].title}}</small><b>{{sec.title}}</b></div></button>
    <button class="icon fav" data-act="ccStar" :data-v="i+'-'+j" aria-label="取消收藏本节"><Icon name="star"/></button>
   </div>
  </section>
  <section v-if="problems.length" class="box">
   <h3>算法</h3>
   <div v-for="p in problems" :key="p.id" class="entryrow row">
    <button data-act="ahExternal" class="grow" :data-v="p.id"><div class="grow"><small>{{p.topic}}</small><b>{{algoLabel(p.id)}}</b></div></button>
    <button class="icon algoStar fav" data-act="ahStar" :data-v="p.id" aria-label="取消收藏"><Icon name="star"/></button>
   </div>
  </section>
  <div v-if="items.length" class="box">
   <ItemRow v-for="{group,item} in items" :key="item.id" :group="group" :item="item" @removed="collection"/>
  </div>
  <template v-if="questions.length">
   <div class="spread spaced"><h3>八股题库</h3><button class="outline" data-act="random" data-v="star"><Icon name="shuffle"/>收藏抽题</button></div>
   <QuestionList :items="questions"/>
  </template>
  <div v-if="!total" class="box empty">
   <Icon name="star"/><h3>还没有收藏</h3><p>给喜欢的题目、笔记、问答卡和链接点亮星标。</p><button class="outline" data-act="home">回到首页</button>
  </div>
 </div>
</template>
