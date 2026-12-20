<script setup lang="ts">
import {ref} from 'vue'
import type {StudyItem,Workspace} from '../types/content'
import {commit} from '../stores/workspace.js'
import {toast} from '../utils/dom.js'
import Icon from './Icon.vue'
const props=defineProps<{item:StudyItem}>()
const emit=defineEmits<{removed:[]}>()
const filled=ref(props.item.star)
function toggle(){
 const next=!filled.value
 if(!commit((h:Workspace)=>{
  const item=h.mods.flatMap(m=>m.items).find(x=>x.id===props.item.id)
  if(!item)throw Error('Missing item')
  item.star=next
 }))return
 filled.value=next
 toast(next?'已收藏':'已取消收藏')
 if(!next)emit('removed')
}
</script>
<template>
 <button class="icon" data-act="itemStar" :data-v="item.id" :class="{fav:filled}"
  :aria-label="filled?'取消收藏':'收藏'" :title="filled?'取消收藏':'收藏'" @click.stop="toggle"><Icon name="star"/></button>
</template>
