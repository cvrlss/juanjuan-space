<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import {homeDock} from '../router/navigation'
import ReturnLinks from './ReturnLinks.vue'

const link=ref<HTMLSpanElement>()
let threshold=0
function sync(){
 homeDock.value=window.scrollY>threshold
}
function measure(){
 const rect=link.value!.getBoundingClientRect()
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
 homeDock.value=false
})
</script>
<template>
 <span ref="link" class="returnLinks" :style="{visibility:homeDock?'hidden':'visible'}">
  <ReturnLinks/>
 </span>
</template>
