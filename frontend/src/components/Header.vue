<script setup lang="ts">
import {offline} from '../stores/content'
import {homeDock} from '../router/navigation'
import Icon from './Icon.vue'
import BrandMark from './BrandMark.vue'
import ReturnLinks from './ReturnLinks.vue'
const props=defineProps<{page:string;dark:boolean}>()
const links=[['home','首页','house'],['star','收藏','star'],['journal','足迹','clock']]
</script>
<template>
 <div class="toprow" :class="{homeTop:page==='home'}">
 <button :data-act="offline?'home':'go'" :data-v="offline?undefined:'portal'" class="brand"
  :aria-label="offline?'返回学习首页':'返回卷卷空间'" :title="offline?'返回学习首页':'返回个人空间'">
  <BrandMark/><b>卷卷空间</b><span v-if="page==='home'" class="brandSection">学习空间</span>
 </button>
 <div v-if="homeDock" class="returnLinks dockedLinks"><ReturnLinks docked/></div>
 <div class="navGroup">
 <nav class="primarynav" aria-label="主要导航">
 <button v-for="[key,label,icon] in links.filter(([key])=>key!=='home'||page!=='home')" :key="key" :data-act="key==='home'?'home':'go'" :data-v="key" :class="{on:props.page===key}" :aria-label="key==='home'&&!offline?'学习首页':label"><Icon :name="icon" size="sm"/><span>{{key==='home'&&!offline?'学习':label}}</span></button>
 </nav>
 <div class="navTools"><button data-act="search" class="search" aria-label="全局搜索"><Icon name="search"/><span>搜索</span><kbd>Ctrl K</kbd></button>
 <button data-act="theme" class="icon" :aria-label="dark?'浅色模式':'深色模式'"><Icon :name="dark?'sun':'moon'"/></button>
 <button data-act="settings" class="icon" aria-label="学习设置"><Icon name="settings"/></button></div></div></div>
</template>
