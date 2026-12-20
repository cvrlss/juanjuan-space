<script setup lang="ts">
import ModuleBar from '../components/ModuleBar.vue'
import ItemBody from '../components/ItemBody.vue'
import ItemStar from '../components/ItemStar.vue'
import Icon from '../components/Icon.vue'
import {kinds, dayKey} from '../stores/workspace.js'
import type {StudyItem,StudyModule} from '../types/content'
defineProps<{group:StudyModule;item:StudyItem}>()
</script>
<template>
 <div class="reader">
  <ModuleBar :group="group"/>
  <div class="box">
   <div class="spread">
    <small>{{kinds[item.kind][0]}}　·　{{dayKey(new Date(item.updated))}}</small>
    <div class="row">
     <ItemStar :item="item"/>
     <button v-if="item.kind==='note'" class="icon" data-act="noteFile" :data-v="item.id" aria-label="导出 Markdown"><Icon name="save"/></button>
     <button class="icon" data-act="editItem" :data-v="item.id" aria-label="编辑内容"><Icon name="pen"/></button>
    </div>
   </div>
   <h1 class="entrytitle">{{item.title}}</h1>
   <ItemBody :item="item"/>
  </div>
 </div>
</template>
