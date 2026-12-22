<script setup lang="ts">
import Icon from '../components/Icon.vue'
import {docs} from '../stores/content'
import {bankCategories, byId, count, questions, done, s, ratio} from '../stores/study.js'
import {colors, tile} from '../utils/dom.js'
import BankBar from '../components/BankBar.vue'
import {printArt} from '../utils/studio'
const props=defineProps<{category:string;list:boolean}>()
const topics=docs.filter(d=>d.cat===props.category).map(d=>({...d,done:done(d),progress:ratio(done(d),d.qs.length)}))
</script>
<template>
 <BankBar/>
 <section class="hero"><span style="display:contents" v-html="printArt('bank',true)"/><h1>八股题库</h1><p>共 <b>{{docs.length}}</b> 个专题　 ·　<b>{{questions.length}}</b> 道题目<span class="divider"/><span>已掌握 <b class="blue">{{count(questions,3)}}</b> 题</span></p>
 <div class="row"><button data-act="start" class="primary" :title="byId[s.last]?docs[byId[s.last].i].name:'开始学习'"><Icon name="book"/>{{byId[s.last]?'继续学习':'开始学习'}}</button><button data-act="random" data-v="all" class="outline"><Icon name="shuffle"/>随机抽题</button></div></section>
 <div class="shelf row"><h2>专题</h2><span class="divider"/><div class="tabs"><button v-for="c in bankCategories" :key="c" data-act="cat" :data-v="c" :class="{on:category===c}">{{c}}<em>{{docs.filter(d=>d.cat===c).length}}</em></button></div>
 <div class="grow"/><div class="switch"><button v-for="(name,i) in ['home','list']" :key="name" data-act="grid" :data-v="i" :class="{on:list===!!i}" :aria-label="i?'列表视图':'卡片视图'"><Icon :name="name"/></button></div></div>
 <section class="grid" :class="{list}">
 <button v-for="d in topics" :key="d.i" data-act="doc" :data-v="d.i" class="card" :class="'tint'+(d.i%10)">
 <div class="spread"><span style="display:contents" v-html="tile(d)"/><Icon name="ne" size="arrow"/></div><h3>{{d.name}}</h3>
 <div class="meta"><span>{{d.qs.length}} 道题</span><i/><span>已掌握 {{d.done}} 题</span></div>
 <div class="meter row" :style="{'--color':colors[d.i%10]}"><div class="track"><i :style="{width:d.progress+'%'}"/></div>{{d.progress}}%</div></button>
 </section>
</template>