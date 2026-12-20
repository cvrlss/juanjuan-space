<script setup lang="ts">
import Icon from '../components/Icon.vue'
import {historyBlock} from '../features/space.js'
import {dayKey, hub} from '../stores/workspace.js'
const days=[...new Set([...hub.log.map(x=>dayKey(new Date(x.time))),...hub.plans.map(x=>x.day)])].sort().reverse()
</script>
<template>
 <div class="reader journal">
  <div class="dochead"><div class="grow"><h1>学习足迹</h1><p class="fine">按日期回顾学习内容和计划</p></div></div>
  <section class="box" v-for="day in days" :key="day"><h3>{{day}}</h3><div style="display:contents" v-html="historyBlock(day)"/></section>
  <div v-if="!days.length" class="box"><div class="empty">
   <Icon name="clock"/><h3>还没有学习记录</h3><p>打开学习内容后，这里会自动记录你的足迹。</p>
   <button class="outline" data-act="go" data-v="bank">进入八股题库</button>
  </div></div>
 </div>
</template>
