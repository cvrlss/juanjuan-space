<script setup lang="ts">
import QuestionCard from '../components/QuestionCard.vue'
import QuestionList from '../components/QuestionList.vue'
import Icon from '../components/Icon.vue'
import {nav} from '../router/navigation'
import {docs} from '../stores/content'
import {count,ratio} from '../stores/study'
defineProps<{finished?:boolean}>()
const {quiz,pos,revealed,viewed}=nav
const q=quiz[pos],topic=docs[q.i]
</script>
<template>
 <div class="reader" v-if="finished">
  <div class="dochead">
   <div class="grow"><h1>本轮练习</h1><p class="fine">已查看 {{viewed.size}} / {{quiz.length}} 道答案　·　当前已掌握 {{count(quiz,3)}} 题</p></div>
   <div class="tools"><button data-act="end" class="outline">返回</button><button data-act="again" class="primary"><Icon name="shuffle"/>再练一遍</button></div>
  </div>
  <QuestionList :items="quiz"/>
 </div>
 <div class="reader" v-else>
  <div class="dochead">
   <div class="grow"><h1>随机抽题</h1><p class="fine">{{topic.cat}}　/　{{topic.name}}</p></div>
   <div class="tools"><button data-act="end" class="outline">结束练习</button></div>
  </div>
  <div class="row spaced"><div class="track"><i :style="{width:ratio(pos+1,quiz.length)+'%'}"/></div><small>{{pos+1}} / {{quiz.length}}</small></div>
  <QuestionCard :q="q" :initial="revealed.has(q.id)"/>
  <div class="spread">
   <button v-if="pos" data-act="prev" class="outline"><Icon name="left"/>上一题</button><span v-else/>
   <button data-act="next" class="primary">{{pos+1<quiz.length?'下一题':'完成练习'}}<Icon name="arr"/></button>
  </div>
 </div>
</template>
