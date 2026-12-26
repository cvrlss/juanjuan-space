<script setup lang="ts">
import {art} from '../stores/content'
defineProps<{night:boolean;priority?:boolean}>()
</script>
<template>
 <img :src="art.portraits[night?1:0]" :fetchpriority="priority?'high':'auto'"
  :class="night?'darkPic':'originalCat'" draggable="false" width="1448" height="1086"
  :alt="night?'台灯下，枕着书页睡着的小猫':'窗边的阳光落在小猫和摊开的书上'"/>
</template>
<style scoped>
img{display:block;width:100%;height:100%;object-fit:cover;user-select:none;pointer-events:none}
</style>
