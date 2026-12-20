<script setup lang="ts">
import {onMounted,onUpdated,ref} from 'vue'
import BankBar from '../components/BankBar.vue'
import QuestionCard from '../components/QuestionCard.vue'
import ReadingOutline from '../components/ReadingOutline.vue'
import Icon from '../components/Icon.vue'
import {nav} from '../router/navigation'
import {docs,pics} from '../stores/content'
import {s,done} from '../stores/study'
import {editButton,introMarkup} from '../services/editor'
const index=nav.idx
const topic=docs[index]
const intro=ref<HTMLElement>()
function loadPictures(){
 intro.value?.querySelectorAll<HTMLImageElement>('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic!])
}
onMounted(loadPictures)
onUpdated(loadPictures)
</script>
<template>
 <BankBar/>
 <div class="readingLayout">
  <ReadingOutline/>
  <div class="reader">
   <div class="dochead">
    <div class="grow"><h1>{{topic.title}}</h1><p class="fine">{{topic.qs.length}} 道题　·　已掌握 <b id="master">{{done(topic)}}</b> 题</p></div>
    <div class="tools">
     <div class="switch">
      <button data-act="read" data-v="0" :class="{on:!s.recite}"><Icon name="book"/>阅读</button>
      <button data-act="read" data-v="1" :class="{on:s.recite}"><Icon name="eye"/>背诵</button>
     </div>
     <span style="display:contents" v-html="editButton('d'+index,'编辑专题',true)"/>
     <button class="icon" data-act="random" data-v="doc" aria-label="本章随机抽题" title="本章随机抽题"><Icon name="shuffle"/></button>
    </div>
   </div>
   <div ref="intro" id="chapterIntro" v-html="introMarkup(topic)"/>
   <QuestionCard v-for="q in topic.qs" :key="q.id" :q="q" :initial="!s.recite"/>
   <div class="spread">
    <button v-if="index" class="outline" data-act="doc" :data-v="index-1"><Icon name="left"/>上一篇</button>
    <button v-else class="outline" data-act="go" data-v="bank">返回题库</button>
    <button v-if="index<docs.length-1" class="primary" data-act="doc" :data-v="index+1">下一篇<Icon name="arr"/></button>
    <button v-else class="primary" data-act="go" data-v="stats">查看进度</button>
   </div>
  </div>
 </div>
 <button class="icon sidebtn" data-act="up" aria-label="回到顶部"><Icon name="top"/></button>
</template>
