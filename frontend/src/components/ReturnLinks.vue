<script setup lang="ts">
import {nav} from '../router/navigation'
import {pages} from '../stores/study.js'
import {offline} from '../stores/content'
import Icon from './Icon.vue'

defineProps<{docked?:boolean}>()
const reader=nav.page==='doc'
const homeLabel=offline||reader?'首页':'学习首页'
</script>
<template>
 <button v-if="reader" type="button" data-act="docBack" class="readerBack" :class="{quiet:!docked}"
  aria-label="返回上一级" :title="'返回'+pages[nav.docOrigin.page]">
  <Icon name="left" size="sm"/><span>上一级</span>
 </button>
 <button type="button" data-act="home" :class="docked?'dockedHome':'quiet'" :aria-label="homeLabel" :title="offline?'返回首页':'返回学习首页'">
  <Icon :name="reader?'house':'left'" size="sm"/><span>{{homeLabel}}</span>
 </button>
</template>
