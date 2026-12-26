<script setup lang="ts">
import SpaceFrame from '../components/SpaceFrame.vue'
const filing=import.meta.env.VITE_ICP_NUMBER?.trim()
</script>
<template>
 <SpaceFrame landing>
  <footer v-if="filing"><a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">{{filing}}</a></footer>
 </SpaceFrame>
</template>
<style scoped>
footer{text-align:center;padding:0 8px 20px;font-size:13px;color:var(--sub)}
footer a{color:inherit}
</style>
