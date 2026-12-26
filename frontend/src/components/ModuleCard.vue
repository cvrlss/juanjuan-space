<script setup lang="ts">
import {computed} from 'vue'
import {colors} from '../utils/dom.js'
import {kinds} from '../stores/workspace'
import type {StudyModule} from '../types/content'
import Icon from './Icon.vue'
const {group}=defineProps<{group:StudyModule}>()
const summary=computed(()=>Object.entries(kinds).flatMap(([kind,[label]])=>{
 const n=group.items.filter(item=>item.kind===kind).length
 return n?[n+' '+label]:[]
}).join(' · '))
</script>
<template>
 <button class="recentRow personal" data-act="openMod" :data-v="group.id">
   <span class="groupIcon" :style="{'--tone':colors[group.color]}"><Icon :name="group.icon" size="sm"/></span>
   <b class="grow">{{group.name}}</b><small>{{summary||'暂无内容'}}</small><Icon name="right" size="sm"/>
  </button>
</template>
