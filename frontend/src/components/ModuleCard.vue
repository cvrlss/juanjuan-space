<script setup lang="ts">
import {colors} from '../utils/dom.js'
import {kinds} from '../stores/workspace'
import type {StudyModule} from '../types/content'
import Icon from './Icon.vue'
const {group}=defineProps<{group:StudyModule}>()
const summary=Object.entries(kinds).flatMap(([kind,[label]])=>{
 const n=group.items.filter(item=>item.kind===kind).length
 return n?[n+' '+label]:[]
}).join(' · ')
</script>
<template>
 <button class="modulecard custom" data-act="openMod" :data-v="group.id">
  <span class="wash" :style="{'--tint':colors[group.color]}"><Icon :name="group.icon"/></span>
  <div class="spread"><span class="tile" :style="{'--color':colors[group.color]}"><Icon :name="group.icon"/></span><Icon name="ne" size="muted"/></div>
  <h3>{{group.name}}</h3><small>{{summary||'还没有内容'}}</small>
 </button>
</template>
