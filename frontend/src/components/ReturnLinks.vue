<script setup lang="ts">
import {nav} from '../router/navigation'
import {pages} from '../stores/study.js'
import {offline} from '../stores/content'
import Icon from './Icon.vue'

defineProps<{docked?:boolean}>()
const reader=nav.page==='doc'
const homeLabel=offline?'首页':'学习首页'
const backLabel={bank:'返回题库',star:'返回收藏',journal:'返回足迹',clock:'返回待复习',stats:'返回进度'}[nav.docOrigin.page]
</script>
<template>
 <button v-if="reader" type="button" data-act="docBack" class="readerBack" :class="{quiet:!docked}"
  :aria-label="backLabel" :title="'返回'+pages[nav.docOrigin.page]">
  <Icon name="left" size="sm"/><span>{{backLabel}}</span>
 </button>
 <button type="button" data-act="home" :class="docked?'dockedHome':'quiet'" :aria-label="homeLabel" :title="offline?'返回首页':'返回学习首页'">
  <Icon :name="reader?'house':'left'" size="sm"/><span>{{homeLabel}}</span>
 </button>
</template>
