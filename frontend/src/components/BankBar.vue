<script setup lang="ts">
import Icon from './Icon.vue'
import {favs,revisit} from '../stores/study'
import {nav} from '../router/navigation'
</script>
<template>
 <div class="bankbar spread">
  <div class="row">
   <button data-act="home" class="quiet"><Icon name="left" size="sm"/>首页</button>
   <Icon name="right" size="sm muted"/>
   <button data-act="go" data-v="bank" class="quiet" :class="{blue:nav.page==='bank'}">八股题库</button>
  </div>
  <div class="tools">
   <button data-act="go" data-v="star" class="quiet"><Icon name="star" size="sm"/>题目收藏 {{favs().length}}</button>
   <button data-act="go" data-v="clock" class="quiet" :class="{blue:nav.page==='clock'}"><Icon name="clock" size="sm"/>待复习 {{revisit().length}}</button>
   <button data-act="go" data-v="stats" class="quiet" :class="{blue:nav.page==='stats'}"><Icon name="stats" size="sm"/>学习进度</button>
  </div>
 </div>
</template>
