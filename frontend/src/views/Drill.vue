<script setup lang="ts">
import ModuleBar from '../components/ModuleBar.vue'
import ItemBody from '../components/ItemBody.vue'
import ItemStar from '../components/ItemStar.vue'
import Icon from '../components/Icon.vue'
import type {StudyItem,StudyModule} from '../types/content'
import {ratio} from '../stores/study'
defineProps<{group:StudyModule;item:StudyItem;turn:number;total:number}>()
</script>
<template>
 <div class="reader">
  <ModuleBar :group="group"/>
  <div class="dochead">
   <div class="grow"><h1>抽卡练习</h1><p class="fine">{{group.name}}</p></div>
   <div class="tools"><button class="outline" data-act="openMod" :data-v="group.id">结束练习</button></div>
  </div>
  <div class="row spaced"><div class="track"><i :style="{width:ratio(turn+1,total)+'%'}"/></div><small>{{turn+1}} / {{total}}</small></div>
  <div class="box"><div class="qhead"><h2>{{item.title}}</h2><ItemStar :item="item"/></div><ItemBody :item="item"/></div>
  <div class="spread">
   <button v-if="turn" class="outline" data-act="backCard">上一张</button><span v-else/>
   <button v-if="turn+1===total" class="primary" data-act="openMod" :data-v="group.id">完成练习</button>
   <button v-else class="primary" data-act="nextCard">下一张<Icon name="arr"/></button>
  </div>
 </div>
</template>
