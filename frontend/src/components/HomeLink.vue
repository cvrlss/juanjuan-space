<script setup lang="ts">
import {onBeforeUnmount,onMounted,ref} from 'vue'
import {homeDock} from '../router/navigation'
import Icon from './Icon.vue'

defineProps<{label?:string}>()
const link=ref<HTMLButtonElement>()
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
 <button ref="link" data-act="home" class="quiet" :style="{visibility:homeDock===null?'visible':'hidden'}"><Icon name="left" size="sm"/>{{label ?? '首页'}}</button>
</template>
