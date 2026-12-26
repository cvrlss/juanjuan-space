<script setup lang="ts">
import HomeLink from './HomeLink.vue'
import Icon from './Icon.vue'
import type {StudyModule} from '../types/content'
defineProps<{group:StudyModule}>()
</script>
<template>
 <div class="bankbar row">
  <HomeLink/>
  <Icon name="right" size="sm muted"/>
  <button class="quiet" data-act="go" data-v="notes">私人笔记</button>
  <Icon name="right" size="sm muted"/>
  <button class="quiet" data-act="openMod" :data-v="group.id">{{group.name}}</button>
 </div>
</template>
