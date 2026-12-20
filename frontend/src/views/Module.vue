<script setup lang="ts">
import ModuleBar from '../components/ModuleBar.vue'
import ItemRow from '../components/ItemRow.vue'
import Icon from '../components/Icon.vue'
import {kinds} from '../stores/workspace.js'
import {colors} from '../utils/dom.js'
import type {StudyModule,ItemKind} from '../types/content'
const {group,filter}=defineProps<{group:StudyModule;filter:ItemKind|''}>()
const tabs=['',...Object.keys(kinds)] as Array<ItemKind|''>
const items=group.items.filter(item=>!filter||item.kind===filter)
</script>
<template>
 <div class="reader">
  <ModuleBar :group="group"/>
  <div class="dochead">
   <span class="tile" :style="{'--color':colors[group.color]}"><Icon :name="group.icon"/></span><div class="grow"><h1>{{group.name}}</h1></div>
   <div class="tools">
    <button class="icon" data-act="editMod" :data-v="group.id" aria-label="编辑模块"><Icon name="pen"/></button>
    <button v-if="group.items.some(t=>t.kind==='card')" class="outline" data-act="drill"><Icon name="shuffle"/>抽卡练习</button>
    <button class="primary" data-act="newItem"><Icon name="plus"/>添加内容</button>
   </div>
  </div>
  <div class="tabs spaced">
   <button v-for="key in tabs" :key="key" data-act="kind" :data-v="key" :class="{on:filter===key}">{{key?kinds[key][0]:'全部'}} <em>{{group.items.filter(t=>!key||t.kind===key).length}}</em></button>
  </div>
  <div class="box">
   <ItemRow v-for="item in items" :key="item.id" :item="item" :group="group"/>
   <div v-if="!items.length" class="empty">
    <Icon :name="filter?kinds[filter][1]:group.icon"/>
    <h3>{{filter?'暂无'+kinds[filter][0]:'添加第一条学习内容'}}</h3>
    <p>可以直接写笔记、导入 Markdown、制作问答卡或保存链接。</p>
    <button class="outline" data-act="newItem"><Icon name="plus"/>添加内容</button>
   </div>
  </div>
 </div>
</template>
