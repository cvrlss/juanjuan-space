<script setup lang="ts">
import Icon from '../components/Icon.vue'
import {art,docs} from '../stores/content'
import {bankCategories, byId, count, questions, done, s, ratio} from '../stores/study.js'
import {colors, tile} from '../utils/dom.js'
import BankBar from '../components/BankBar.vue'
import {computed} from 'vue'
import {topicsIn} from '../stores/topicOrder'
import {site,refreshLibrary} from '../services/publish'
import {useTopicSort} from '../composables/useTopicSort'
const props=defineProps<{category:string;list:boolean}>()
const checking=computed(()=>!site.ready&&!site.failed)
const topics=computed(()=>topicsIn(props.category).map(d=>({...d,done:done(d),progress:ratio(done(d),d.qs.length)})))
const {grid,from,to,saving,start,keydown}=useTopicSort(props.category)
</script>
<template>
 <BankBar/>
 <section class="hero">
  <img class="deskPhoto" :src="art.desk.study" alt="" width="624" height="416" draggable="false"/>
  <h1>八股题库</h1><p v-if="checking" role="status">正在核对题库…</p><p v-else>共 <b>{{docs.length}}</b> 个专题　 ·　<b>{{questions.length}}</b> 道题目<span class="divider"/><span>已掌握 <b class="blue">{{count(questions,3)}}</b> 题</span></p>
 <div class="row"><button :disabled="checking" data-act="start" class="primary" :title="byId[s.last]?docs[byId[s.last].i].name:'开始学习'"><Icon name="book"/>{{byId[s.last]?'继续学习':'开始学习'}}</button><button :disabled="checking" data-act="random" data-v="all" class="outline"><Icon name="shuffle"/>随机抽题</button></div></section>
 <div class="shelf row"><h2>专题</h2><span class="divider"/><div class="tabs"><button v-for="c in bankCategories" :key="c" data-act="cat" :data-v="c" :class="{on:category===c}">{{c}}<em>{{docs.filter(d=>d.cat===c).length}}</em></button></div>
 <div class="grow"/><div class="switch"><button v-for="(name,i) in ['home','list']" :key="name" data-act="grid" :data-v="i" :class="{on:list===!!i}" :aria-label="i?'列表视图':'卡片视图'"><Icon :name="name"/></button></div></div>
 <p v-if="site.failed" class="fine spaced" role="status">暂用已有版本，题目和顺序可能有变化。<button class="quiet blue" @click="refreshLibrary(true)">重新同步</button></p>
 <div v-if="checking" class="grid topicPlaceholders" :class="{list}" aria-hidden="true"><i v-for="n in 6" :key="n"/></div>
 <section v-else ref="grid" class="grid topicGrid" :class="{list,sortable:site.owner,dragging:from>=0}" :aria-busy="saving">
 <div v-for="(d,i) in topics" :key="d.i" class="topicItem" :class="{moving:from===i,before:to===i&&from>i,after:to===i&&from<i}">
 <button data-act="doc" :data-v="d.i" class="card" :class="'tint'+(d.i%10)">
 <div class="spread"><span style="display:contents" v-html="tile(d)"/><Icon name="ne" size="arrow"/></div><h3>{{d.name}}</h3>
 <div class="meta"><span>{{d.qs.length}} 道题</span><i/><span>已掌握 {{d.done}} 题</span></div>
 <div class="meter row" :style="{'--color':colors[d.i%10]}"><div class="track"><i :style="{width:d.progress+'%'}"/></div>{{d.progress}}%</div></button>
 <button v-if="site.owner" class="topicGrip" type="button" :aria-label="'调整'+d.name+'的位置'" :aria-disabled="saving"
  title="拖动调整位置，松开自动保存。也可使用方向键" @pointerdown="start($event,i)" @keydown="keydown($event,i)" @click.stop>
  <svg width="16" height="22" viewBox="0 0 16 22" fill="currentColor" aria-hidden="true">
   <g v-for="y in [4,11,18]" :key="y"><circle cx="5" :cy="y" r="1.65"/><circle cx="11" :cy="y" r="1.65"/></g>
  </svg>
 </button>
 </div>
 </section>
</template>
<style>
.topicPlaceholders i{display:block;height:160px;border-radius:18px;border:1px solid var(--line);background:linear-gradient(100deg,var(--panel),var(--lite),var(--panel))}
.topicPlaceholders.list i{height:74px}
.topicItem{position:relative;min-width:0}
.topicItem>.card{width:100%;height:100%}
.topicGrip{position:absolute;top:12px;right:10px;width:38px;height:40px;padding:0;display:grid;place-items:center;color:var(--muted);cursor:grab;border-radius:10px;touch-action:none;user-select:none;-webkit-touch-callout:none}
.topicGrip:hover,.topicGrip:focus-visible,.moving .topicGrip{color:var(--primary);background:var(--lite)}
.topicGrid.sortable .arrow{display:none}
.topicGrid.list.sortable .card{padding-left:51px}
.list .topicGrip{left:7px;top:50%;transform:translateY(-50%)}
.topicGrid.dragging,.topicGrid.dragging *{cursor:grabbing;user-select:none}
.topicGrid.dragging .card{transform:none;transition:none}
.topicGrid .moving{z-index:4;pointer-events:none;opacity:.88}
.moving .card{box-shadow:var(--float);border-color:var(--primary)}
.topicGrip[aria-disabled=true]{cursor:progress;opacity:.55}
.topicItem:is(.before,.after)::after{content:'';position:absolute;background:var(--primary);border-radius:4px;inset:4px auto 4px -7px;width:3px}
.topicItem.after::after{left:auto;right:-7px}
.list .topicItem.before::after{inset:-6px 4px auto;height:3px;width:auto}
.list .topicItem.after::after{inset:auto 4px -6px;height:3px;width:auto}
@media(max-width:700px){.topicGrid.list.sortable .card{padding-left:41px}.list .topicGrip{left:2px}.topicGrid:not(.list) .topicGrip{right:5px;top:7px}}
</style>
