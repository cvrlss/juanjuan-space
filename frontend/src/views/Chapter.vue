<script setup lang="ts">
import Icon from '../components/Icon.vue'
import ReadingOutline from '../components/ReadingOutline.vue'
import CourseSection from '../components/CourseSection.vue'
import {cc} from '../stores/content'
import {ccPlanBtn} from '../stores/course'
import {editButton} from '../services/editor'
const {index,label,progress}=defineProps<{index:number;label:string;progress:string}>()
const unit=cc.units[index]
const count=cc.q.filter(q=>q.topic===index).length
</script>
<template>
 <div class="ccSticky">
  <div class="spread">
   <div class="row"><button class="quiet" data-act="go" data-v="course"><Icon name="left" size="sm"/>学习路线</button></div>
   <div class="row">
    <span id="ccNoteBtn"/><span id="ccStarBtn"/>
    <button class="icon" data-act="ccSources" :data-v="index" title="本篇来源" aria-label="本篇来源"><Icon name="link"/></button>
   </div>
  </div>
  <div class="track" id="ccProgress"><i/></div>
 </div>
 <div class="readingLayout courseLayout">
  <ReadingOutline/>
  <div class="ccArticle">
   <article class="box ccPaper">
    <div class="ccLabel">Claude Code　/　{{label}}</div>
    <div class="unitHeading">
     <h1><span>{{String(index+1).padStart(2,'0')}}</span>{{unit.title}}</h1>
     <span style="display:contents" v-html="editButton('u'+index,'编辑篇名',true)"/>
    </div>
    <div class="ccMeta">{{unit.sections.length}} 个小节{{count?'　 ·　 '+count+' 个问题':''}}<span style="display:contents" v-html="ccPlanBtn(index)"/></div>
    <div class="prose ccProse md-reading">
     <CourseSection v-for="(section,j) in unit.sections" :key="section.uid" :section="section" :position="j"/>
    </div>
    <div class="ccEnd">
     <div class="row wrap">
      <span style="display:contents" v-html="progress"/>
      <button v-if="count" class="outline" data-act="ccReview" data-v="this"><Icon name="list" size="sm"/>复习本篇 {{count}} 问</button>
      <button v-else class="outline" data-act="ccReview" data-v="star">复习重点 27 问</button>
      <button class="quiet" data-act="ccSources" :data-v="index">参考原文<Icon name="ne" size="sm"/></button>
     </div>
     <small>对照小林《图解 Claude Code》整理，2026 年 12 月核对。源码分析对应原文版本，产品用法可查文内官方链接。推演案例中的数值仅供练习。</small>
    </div>
   </article>
   <div class="spread">
    <button v-if="index" class="outline" data-act="ccRead" :data-v="index-1"><Icon name="left"/>上一篇</button>
    <button v-else class="outline" data-act="go" data-v="course">学习路线</button>
    <button v-if="index<cc.units.length-1" class="primary" data-act="ccRead" :data-v="index+1">下一篇<Icon name="arr"/></button>
    <button v-else class="primary" data-act="go" data-v="course">返回学习路线</button>
   </div>
  </div>
 </div>
 <button data-act="up" class="icon sidebtn" aria-label="回到顶部"><Icon name="top"/></button>
</template>
