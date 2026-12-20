<script setup lang="ts">
import Icon from './Icon.vue'
import ItemStar from './ItemStar.vue'
import type {StudyItem,StudyModule} from '../types/content'
import {kinds} from '../stores/workspace.js'
import {colors} from '../utils/dom.js'
defineProps<{item:StudyItem;group:StudyModule}>()
defineEmits<{removed:[]}>()
</script>
<template>
 <div class="entryrow row">
  <button class="grow" data-act="openItem" :data-v="item.id">
   <span class="tile" :style="{'--color':colors[group.color]}"><Icon :name="kinds[item.kind][1]"/></span>
   <div class="grow"><small>{{group.name}}　·　{{kinds[item.kind][0]}}</small><b>{{item.title}}</b></div>
  </button>
  <ItemStar :item="item" @removed="$emit('removed')"/>
  <button class="icon" data-act="editItem" :data-v="item.id" aria-label="编辑内容"><Icon name="pen"/></button>
 </div>
</template>
