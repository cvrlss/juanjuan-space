<script setup lang="ts">
import {ico} from '../utils/dom.js'
const paths:Record<string,string>=ico
defineProps<{name:string;size?:string}>()
</script>
<template>
 <svg class="i" :class="size" aria-hidden="true" viewBox="0 0 24 24"><path :d="paths[name]"/></svg>
</template>
