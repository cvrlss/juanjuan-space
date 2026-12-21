<script setup lang="ts">
import type {Question} from '../types/content'
import {docs} from '../stores/content'
import {gradeOf,tones,labels} from '../stores/study'
import Icon from './Icon.vue'
defineProps<{items:Question[]}>()
</script>
<template>
 <div class="box results">
  <button v-for="q in items" :key="q.id" data-act="jump" :data-v="q.id">
   <div class="grow"><small>{{docs[q.i].name}}</small><b>{{q.t}}</b></div>
   <small :style="{color:'var(--'+tones[gradeOf(q)]+')'}">{{labels[gradeOf(q)]}}</small><Icon name="right" size="sm"/>
  </button>
  <slot v-if="!items.length"/>
 </div>
</template>
