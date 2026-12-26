<script setup lang="ts">
import {computed} from 'vue'
import Icon from './Icon.vue'
import type {StudyItem} from '../types/content'
import {renderNote} from '../features/modules'
import {vReadingTables} from '../services/readingTables'
const props=defineProps<{item:StudyItem}>()
const body=computed(()=>props.item.richHTML||renderNote(props.item.body))
</script>
<template>
 <a v-if="item.kind==='link'" class="webrow" target="_blank" rel="noreferrer noopener" :href="item.body"><Icon name="ne"/>{{item.body}}</a>
 <details v-else-if="item.kind==='card'" class="flip">
  <summary><Icon name="eye"/><span>查看答案</span><span>收起答案</span></summary>
  <div v-reading-tables class="prose personal" v-html="body"/>
 </details>
 <div v-else v-reading-tables class="prose personal" v-html="body"/>
</template>
