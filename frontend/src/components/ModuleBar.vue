<script setup lang="ts">
import Icon from './Icon.vue'
import type {StudyModule} from '../types/content'
defineProps<{group:StudyModule}>()
</script>
<template>
 <div class="bankbar row">
  <button class="quiet" data-act="home"><Icon name="left" size="sm"/>首页</button>
  <Icon name="right" size="sm muted"/>
  <button class="quiet" data-act="openMod" :data-v="group.id">{{group.name}}</button>
 </div>
</template>
