<script setup lang="ts">
import Icon from '../components/Icon.vue'
import QuestionList from '../components/QuestionList.vue'
import BankBar from '../components/BankBar.vue'
import {gradeOf,revisit,labels} from '../stores/study'
import {nav} from '../router/navigation'
const items=revisit()
const filtered=nav.filter?items.filter(q=>gradeOf(q)===nav.filter):items
</script>
<template>
 <BankBar/>
 <div class="reader">
  <div class="dochead">
   <div class="grow"><h1>待复习</h1><p class="fine">{{items.length}} 道题</p></div>
   <div class="tools"><button v-if="filtered.length" class="primary" data-act="random" data-v="clock"><Icon name="shuffle"/>随机抽题</button></div>
  </div>
  <div class="tabs spaced" v-if="items.length">
   <button v-for="n in [0,1,2]" :key="n" data-act="filter" :data-v="n" :class="{on:nav.filter===n}">{{n?labels[n]:'全部'}}</button>
  </div>
  <QuestionList :items="filtered">
   <div class="empty"><Icon name="clock"/><h3>{{nav.filter?'没有“'+labels[nav.filter]+'”的题目':'暂无待复习题目'}}</h3><p>标记为“未掌握”或“模糊”的题目会出现在这里。</p><button class="outline" data-act="go" data-v="bank">浏览八股题库</button></div>
  </QuestionList>
 </div>
</template>
