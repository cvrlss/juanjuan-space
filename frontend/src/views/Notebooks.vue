<script setup lang="ts">
import {workspace} from '../stores/workspace.js'
import ModuleCard from '../components/ModuleCard.vue'
import Icon from '../components/Icon.vue'
import HomeLink from '../components/HomeLink.vue'
</script>
<template>
 <div class="reader notebooks">
  <div class="bankbar row"><HomeLink label="学习首页"/></div>
  <div class="spread"><h1>私人笔记</h1><button class="primary" data-act="newMod"><Icon name="plus" size="sm"/>添加模块</button></div>
  <p class="muted">这里的模块和笔记仅自己可见，不会随随笔或项目发布。</p>
  <ModuleCard v-for="group in workspace.mods" :key="group.id" :group="group"/>
  <div v-if="!workspace.mods.length" class="moduleTip"><Icon name="book"/><p>添加模块后，可以在里面写笔记、做卡片或保存链接。</p></div>
 </div>
</template>
<style scoped>
.notebooks{max-width:860px;margin:auto}
.notebooks p{margin-block:14px}
</style>
