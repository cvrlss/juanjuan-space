<script setup lang="ts">
import BankBar from '../components/BankBar.vue'
import Icon from '../components/Icon.vue'
import {docs} from '../stores/content'
import {seen as wasSeen,questions,labels,tones,count,ratio,done,bankCategories} from '../stores/study'
const seen=questions.filter(wasSeen).length
const totals=[3,2,1,0].map(n=>({n,count:count(questions,n)}))
</script>
<template>
 <BankBar/>
 <div class="dochead">
  <div class="grow"><h1>学习进度</h1><p class="fine">已浏览 {{seen}} / {{questions.length}} 道题　·　掌握率 {{ratio(totals[0].count,questions.length)}}%</p></div>
  <div class="tools"><button class="outline" data-act="backup"><Icon name="save"/>备份数据</button></div>
 </div>
 <div class="confidence" aria-hidden="true">
  <i v-for="t in totals" :key="t.n" :style="{width:100*t.count/questions.length+'%',background:'var(--'+(t.n?tones[t.n]:'track')+')'}"/>
 </div>
 <div class="stats">
  <div v-for="t in totals" :key="t.n" class="box"><small>{{t.n?labels[t.n]:'未标记'}}</small><b :style="{color:'var(--'+tones[t.n]+')'}">{{t.count}}</b></div>
 </div>
 <section v-for="c in bankCategories" :key="c" class="box">
  <div class="spread"><h3>{{c}}</h3><small>已掌握 / 总题数</small></div>
  <button v-for="d in docs.filter(d=>d.cat===c)" :key="d.i" class="statrow" data-act="doc" :data-v="d.i">
   <span>{{d.name}}</span><span class="track"><i :style="{width:ratio(done(d),d.qs.length)+'%'}"/></span><small>{{done(d)}} / {{d.qs.length}}</small>
  </button>
 </section>
</template>
