<script setup lang="ts">
import {vReadingTables} from '../services/readingTables'
import {reading} from '../services/reading'
import {ref,onMounted,onBeforeUpdate,onUpdated} from 'vue'
import type {Section} from '../types/content'
import {sectionMarkup,setupBlocks} from '../services/editor'
defineProps<{section:Section;position:number}>()
const container=ref<HTMLElement>()
let step=0
let levels:string[]=[]
onBeforeUpdate(()=>{
 const el=container.value!
 step=Math.max(0,Array.from(el.querySelectorAll('.ccSteps button')).findIndex(b=>b.classList.contains('hot')))
 levels=Array.from(el.querySelectorAll<HTMLInputElement>('#ccBudget input'),el=>el.value)
})
onMounted(()=>setupBlocks(container.value))
onUpdated(()=>setupBlocks(container.value,step,levels))
</script>
<template>
 <section v-reading-tables ref="container" :id="'lesson'+position" :data-sec="position" v-html="sectionMarkup(section,position,reading)"/>
</template>
