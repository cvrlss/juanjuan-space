<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import {homeDock} from '../router/navigation'
import ReturnLinks from './ReturnLinks.vue'

defineProps<{label?:string}>()
const link=ref<HTMLSpanElement>()
let threshold=0, left=0
function sync(){
 homeDock.value=window.scrollY>threshold?left:null
}
function measure(){
 const rect=link.value!.getBoundingClientRect()
 left=rect.left
 threshold=Math.max(0,rect.top+window.scrollY-document.getElementById('top')!.offsetHeight)
 sync()
}
onMounted(()=>{
 measure()
 window.addEventListener('resize',measure)
 window.addEventListener('scroll',sync,{passive:true})
})
onBeforeUnmount(()=>{
 window.removeEventListener('resize',measure)
 window.removeEventListener('scroll',sync)
 homeDock.value=null
})
</script>
<template>
 <span ref="link" class="returnLinks" :style="{visibility:homeDock===null?'visible':'hidden'}">
  <ReturnLinks :label="label"/>
 </span>
</template>
