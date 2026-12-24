<script setup lang="ts">
import {nav} from '../router/navigation'
import {pages} from '../stores/study.js'
import Icon from './Icon.vue'

defineProps<{label?:string;docked?:boolean}>()
const reader=nav.page==='doc'
</script>
<template>
 <button v-if="reader" type="button" data-act="docBack" class="readerBack" :class="{quiet:!docked}"
  aria-label="返回上一级" :title="'返回'+pages[nav.docOrigin.page]">
  <Icon name="left" size="sm"/><span>上一级</span>
 </button>
 <button type="button" data-act="home" :class="docked?'dockedHome':'quiet'" :aria-label="label ?? '首页'" title="返回首页">
  <Icon :name="reader?'house':'left'" size="sm"/><span>{{label ?? '首页'}}</span>
 </button>
</template>
