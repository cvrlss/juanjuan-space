<script setup lang="ts">
import {art} from '../stores/content'
import SpaceCat from './SpaceCat.vue'
defineProps<{cover?:string}>()
const images:Record<string,string>={books:art.desk.study,terminal:art.cover[1],puzzle:art.desk.puzzle,laptop:art.desk.project}
</script>
<template>
 <span class="projectCover" :class="cover" aria-hidden="true">
  <SpaceCat v-if="cover==='cat'||cover==='night'" :night="cover==='night'"/>
  <img v-else :src="images[cover||'laptop']||images.laptop" alt="" loading="lazy"/>
 </span>
</template>
<style scoped>
.projectCover{position:relative;overflow:hidden;display:grid;place-items:center;background:#e5f0fd;border-radius:17px;aspect-ratio:1.7;width:100%}
.projectCover.books{background:#f1eafb}.projectCover.cat{background:#edf6d6}.projectCover.night{background:#283d43}
.projectCover.terminal{background:#fff1e5}.projectCover.puzzle{background:#dbf1f1}
.projectCover img{position:absolute;width:100%;height:100%;object-fit:cover;transition:transform .3s}
.terminal img{width:48%;object-fit:contain}
@media(hover:hover) and (prefers-reduced-motion:no-preference){a:hover .projectCover>*{transform:scale(1.04)}}
</style>
