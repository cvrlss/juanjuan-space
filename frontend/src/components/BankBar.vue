<script setup lang="ts">
import {onMounted,onBeforeUnmount,ref} from 'vue'
import HomeLink from './HomeLink.vue'
import Icon from './Icon.vue'
import {favs,revisit} from '../stores/study'
import {nav} from '../router/navigation'
defineProps<{compact?:boolean}>()
const menu=ref(false)
const trigger=ref<HTMLButtonElement>()
const bar=ref<HTMLElement>()
function outside(event:Event){
 if(menu.value&&!bar.value?.contains(event.target as Node))menu.value=false
}
function escape(){
 if(menu.value){menu.value=false;trigger.value?.focus()}
}
onMounted(()=>{
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
})
onBeforeUnmount(()=>{
 document.removeEventListener('pointerdown',outside)
 document.removeEventListener('focusin',outside)
})
</script>
<template>
 <div ref="bar" class="bankbar spread" :class="{compactReader:compact}" @keydown.esc="escape">
  <div class="row">
   <HomeLink/>
   <template v-if="nav.page!=='doc'||nav.docOrigin.page!=='bank'&&!compact">
    <Icon name="right" size="sm muted"/>
    <button data-act="go" data-v="bank" class="quiet" :class="{blue:nav.page==='bank'}">八股题库</button>
   </template>
  </div>
  <template v-if="compact">
   <button v-if="revisit().length" data-act="go" data-v="clock" class="quiet reviewCount"><Icon name="clock" size="sm"/>待复习 {{revisit().length}}</button>
   <button ref="trigger" class="quiet readerMore" :aria-expanded="menu" aria-controls="readerTools" @click="menu=!menu">更多<Icon name="down" size="sm"/></button>
  </template>
  <div v-if="!compact||menu" id="readerTools" class="tools" @click="menu=false">
   <button v-if="compact" data-act="go" data-v="bank" class="quiet"><Icon name="book" size="sm"/>八股题库</button>
   <button data-act="go" data-v="star" class="quiet"><Icon name="star" size="sm"/>题目收藏 {{favs().length}}</button>
   <button v-if="!compact||!revisit().length" data-act="go" data-v="clock" class="quiet" :class="{blue:nav.page==='clock'}"><Icon name="clock" size="sm"/>待复习 {{revisit().length}}</button>
   <button data-act="go" data-v="stats" class="quiet" :class="{blue:nav.page==='stats'}"><Icon name="stats" size="sm"/>学习进度</button>
   <slot v-if="compact"/>
  </div>
 </div>
</template>
