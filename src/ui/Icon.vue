<script setup lang="ts">
import { I } from '../core'
defineProps<{name:string;size?:string}>()
</script>
<template><span style="display:contents" aria-hidden="true" v-html="I(name,size||'')"/></template>