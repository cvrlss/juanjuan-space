<script setup lang="ts">
import {reading} from '../services/reading'
import {vReadingTables} from '../services/readingTables'
import {computed,onMounted,onBeforeUnmount,onUpdated,ref} from 'vue'
import {topicSequence} from '../stores/topicOrder'
import BankBar from '../components/BankBar.vue'
import QuestionCard from '../components/QuestionCard.vue'
import ReadingOutline from '../components/ReadingOutline.vue'
import Icon from '../components/Icon.vue'
import {nav} from '../router/navigation'
import {icons} from '../utils/dom'
import {docs,pics,offline,topicNote} from '../stores/content'
import {s,done} from '../stores/study'
import {editButton,introMarkup} from '../services/editor'
import {loadGroup,syncStatus,site} from '../services/publish'
import {addQuestion} from '../features/bankManage'
const narrow=window.matchMedia('(max-width:620px)')
const compact=ref(narrow.matches)
function resized(){compact.value=narrow.matches}
onMounted(()=>narrow.addEventListener('change',resized))
onBeforeUnmount(()=>narrow.removeEventListener('change',resized))
const index=nav.idx
const group='bank-'+index
function retry(){
 // A rejected request leaves the retry control visible.
 loadGroup(group).catch(()=>{})
}
const topic=docs[index]
const sequence=computed(topicSequence)
const position=computed(()=>sequence.value.indexOf(topic))
const intro=ref<HTMLElement>()
function loadPictures(){
 intro.value?.querySelectorAll<HTMLImageElement>('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic!])
}
onMounted(loadPictures)
onUpdated(loadPictures)
</script>
<template>
 <BankBar :compact="compact">
  <button v-if="topic.qs.length" class="quiet" data-act="random" data-v="doc"><Icon name="shuffle" size="sm"/>本章随机抽题</button>
  <button v-if="site.owner||offline" class="quiet" data-act="revise" :data-v="'d'+index"><Icon name="pen" size="sm"/>编辑专题</button>
  <button v-if="site.owner&&topic.qs.length" class="quiet" data-bank="append" @click="addQuestion(index)"><Icon name="plus" size="sm"/>新增题目</button>
 </BankBar>
 <div class="readingLayout bankReading">
  <ReadingOutline v-if="topic.qs.length"/>
  <div class="reader">
   <div class="dochead topicHead">
    <div class="grow"><h1><Icon :name="icons[index]"/>{{topic.name}}</h1><p class="fine">{{topic.qs.length}} 道题　·　已掌握 <b id="master">{{done(topic)}}</b> 题</p></div>
    <div class="tools">
     <div class="switch">
      <button data-act="read" data-v="0" :class="{on:!s.recite}"><Icon name="book"/>阅读</button>
      <button data-act="read" data-v="1" :class="{on:s.recite}"><Icon name="eye"/>背诵</button>
     </div>
     <span v-if="!compact" style="display:contents" v-html="editButton('d'+index,'编辑专题',true)"/>
     <button v-if="!compact&&topic.qs.length" class="icon" data-act="random" data-v="doc" aria-label="本章随机抽题" title="本章随机抽题"><Icon name="shuffle"/></button>
    </div>
   </div>
   <p v-if="topicNote(topic)" class="fine topicNote">{{topicNote(topic)}}</p>
   <p v-if="syncStatus.has(group)" class="fine spaced" role="status">
    <template v-if="syncStatus.get(group)==='loading'">正在同步网站修改…</template>
    <template v-else>网站修改加载失败，当前内容可能不是最新版。<button class="quiet blue" type="button" @click="retry">重新同步</button></template>
   </p>
   <div ref="intro" v-reading-tables id="chapterIntro" v-html="introMarkup(reading('d'+index,topic.intro))"/>
   <div v-if="site.owner&&(!compact||!topic.qs.length)" class="bankAdd"><button class="outline" data-bank="append" @click="addQuestion(index)"><Icon name="plus" size="sm"/>新增题目</button></div>
   <p v-if="!topic.qs.length" class="empty">这个专题暂时没有题目</p>
   <template v-for="q in topic.qs" :key="q.id">
    <div v-if="q.section" class="bankSection">{{q.section}}</div>
    <QuestionCard :q="q" :initial="!s.recite"/>
   </template>
   <div class="spread">
    <button v-if="position>0" class="outline" data-act="doc" :data-v="sequence[position-1].i"><Icon name="left"/>上一篇</button>
    <button v-else class="outline" data-act="go" data-v="bank">返回题库</button>
    <button v-if="position<sequence.length-1" class="primary" data-act="doc" :data-v="sequence[position+1].i">下一篇<Icon name="arr"/></button>
    <button v-else class="primary" data-act="go" data-v="stats">查看进度</button>
   </div>
  </div>
 </div>
 <button class="icon sidebtn" data-act="up" aria-label="回到顶部"><Icon name="top"/></button>
</template>
