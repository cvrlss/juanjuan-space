<script setup lang="ts">
import {homeDock} from '../router/navigation'
import Icon from './Icon.vue'
import ReturnLinks from './ReturnLinks.vue'
const props=defineProps<{page:string;dark:boolean}>()
const logo=document.getElementById('catLogo')!.innerHTML
const links=[['home','首页','house'],['star','收藏','star'],['journal','足迹','clock']]
</script>
<template>
 <div class="toprow" :class="{homeTop:page==='home'}">
 <div v-if="homeDock!==null" class="returnLinks dockedLinks" :style="{'--home-left':homeDock+'px'}">
  <ReturnLinks docked/>
 </div>
 <button data-act="home" class="brand" title="卷卷空间首页"><span class="mark" v-html="logo"/><b>卷卷空间</b></button>
 <span class="divider"/>
 <div class="navGroup">
 <nav class="primarynav" aria-label="主要导航">
 <button v-for="[key,label,icon] in links" :key="key" data-act="go" :data-v="key" :class="{on:props.page===key}" :aria-label="label"><Icon :name="icon" size="sm"/><span>{{label}}</span></button>
 </nav>
 <div class="navTools"><button data-act="search" class="search" aria-label="全局搜索"><Icon name="search"/><span>搜索</span><kbd>Ctrl K</kbd></button>
 <button data-act="theme" class="icon" :aria-label="dark?'浅色模式':'深色模式'"><Icon :name="dark?'sun':'moon'"/></button>
 <button data-act="settings" class="icon" aria-label="学习设置"><Icon name="settings"/></button></div></div></div>
</template>
