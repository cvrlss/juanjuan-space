<script setup lang="ts">
import {cardAccent,reading} from '../services/reading'
import {onMounted,onUpdated,ref} from 'vue'
import {starred,gradeOf,labels,tones} from '../stores/study'
import {pics} from '../stores/content'
import type {Question} from '../types/content'
import {editButton} from '../services/editor'
import {useQuestion} from '../composables/useQuestion'
import Icon from './Icon.vue'
const {q,initial}=defineProps<{q:Question;initial:boolean}>()
const {opened,favorite,show,hide,grade}=useQuestion(q,initial)
const root=ref<HTMLElement>()
function attachImages(){
 root.value?.querySelectorAll<HTMLImageElement>('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic!])
}
onMounted(attachImages)
onUpdated(attachImages)
</script>
<template>
 <section ref="root" class="box q" :id="'q'+q.id" :data-id="q.id" :data-accent="cardAccent(q)">
  <div class="qhead">
   <h2 v-if="q.h" v-html="q.h"/><h2 v-else>{{q.t}}</h2>
   <div class="qActions">
    <span v-if="!q.parts" style="display:contents" v-html="editButton('q'+q.id)"/>
    <button class="icon" :class="{fav:starred(q)}" data-act="fav" :data-v="q.id" @click.stop="favorite"
     :title="starred(q)?'取消收藏':'收藏此题'" :aria-label="starred(q)?'取消收藏':'收藏此题'"><Icon name="star"/></button>
   </div>
  </div>
  <div class="body">
   <template v-if="opened">
    <template v-if="q.parts">
     <section v-for="part in q.parts" :key="part.id" class="answerPart" :data-source="part.id">
      <div class="partHeading">
       <h3>{{part.t}}</h3>
       <span style="display:contents" v-html="editButton('q'+part.id,'编辑',true)"/>
      </div>
      <div class="prose answer md-reading" v-html="reading('q'+part.id,part.a)"/>
     </section>
    </template>
    <div v-else class="prose answer md-reading" v-html="reading('q'+q.id,q.a)"/>
    <div class="grades">
     <span class="fine">掌握程度</span>
     <button v-for="n in [1,2,3]" :key="n" class="grade" :class="{on:gradeOf(q)===n}" data-act="grade"
       :data-v="q.id" :data-n="n" :style="{'--g':'var(--'+tones[n]+')'}" :aria-pressed="gradeOf(q)===n" @click.stop="grade(n)">{{labels[n]}}</button>
     <span class="grow"/><button class="quiet" data-act="hide" :data-v="q.id" @click.stop="hide">收起答案<Icon name="up" size="sm"/></button>
    </div>
   </template>
   <button v-else class="reveal" data-act="show" :data-v="q.id" @click.stop="show"><Icon name="eye"/>查看答案</button>
  </div>
 </section>
</template>
