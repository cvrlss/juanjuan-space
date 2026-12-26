<script setup lang="ts">
// The same bundled SVG also supplies the favicon and the portable edition.
const logo=document.getElementById('catLogo')!.innerHTML
</script>
<template>
 <span class="brandMark" aria-hidden="true" v-html="logo"/>
</template>
<style scoped>
.brandMark{display:inline-flex;flex:none;align-items:center}
.brandMark :deep(svg){display:block;width:100%;height:100%}
</style>
