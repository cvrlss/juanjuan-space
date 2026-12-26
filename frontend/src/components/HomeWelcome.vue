<script setup lang="ts">
import {computed,onMounted,watch} from 'vue'
import {workspace} from '../stores/workspace'
import SpaceCat from './SpaceCat.vue'
import {revisit,s} from '../stores/study'
import type {Activity} from '../stores/activities'
import {motionButton,motionOff} from '../utils/decor'
import {bindKit,catRoom} from '../utils/studio'
import Icon from './Icon.vue'

defineProps<{last?:Activity}>()
const review=computed(()=>revisit().length)
const lake=computed(()=>!!workspace.value.lake)
const plush=computed(()=>!!workspace.value.plush&&!lake.value)
const illustration=computed(()=>lake.value
 ?'<div class="panorama">'+document.getElementById('vista')!.innerHTML+'</div>'+motionButton()
 :catRoom())
onMounted(bindKit)
watch(plush,()=>{if(plush.value)bindKit()},{flush:'post'})
</script>
<template>
 <section class="welcome homeWelcome" :class="{still:motionOff(),lake}">
  <div class="welcomeCopy">
   <div v-if="last" class="resumeFrom">
    <strong>上次读到</strong>
    <span>{{last.kind==='bank'?'八股题库 · ':''}}{{last.category}}{{last.number?' 第 '+last.number+' 题':''}}</span>
   </div>
   <div v-else class="resumeFrom"><strong>学习首页</strong><span>面试备考与源码精读</span></div>
   <h1 v-if="last" :class="{long:last.title.length>30}">{{last.title}}</h1>
   <h1 v-else class="homeTitle">{{workspace.title}}<button class="icon" data-act="rename" aria-label="自定义首页标题"><Icon name="pen" size="sm"/></button></h1>
   <div class="welcomeActions">
    <button class="primary" data-act="resume" :data-v="last?.id">{{last?'继续学习':'开始学习'}}<Icon name="arr" size="sm"/></button>
    <button v-if="review" class="outline" data-act="go" data-v="clock"><Icon name="clock" size="sm"/>待复习 <b>{{review}} 题</b></button>
    <button v-else class="outline" data-act="random" data-v="all"><Icon name="shuffle" size="sm"/>随机抽题</button>
   </div>
  </div>
  <div v-if="lake||plush" class="homeIllustration" v-html="illustration"/>
  <div v-else class="homeIllustration studyCat"><SpaceCat :night="s.dark"/></div>
 </section>
</template>
