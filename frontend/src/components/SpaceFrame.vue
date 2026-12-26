<script setup lang="ts">
import {computed,onBeforeUnmount,ref,watch} from 'vue'
import {art} from '../stores/content'
import {s} from '../stores/study'
import SpaceCat from './SpaceCat.vue'
import BrandMark from './BrandMark.vue'
import {workspace} from '../stores/workspace'

defineProps<{landing?:boolean}>()
const doors=[
 {title:'学习空间',en:'Study',hint:'八股 · 源码 · 算法',style:'learnDoor',image:art.desk.study,page:'home',href:'#/study'},
 {title:'随笔',en:'Journal',hint:'日常与思考',style:'journalDoor',image:art.desk.journal,page:'essays',href:'#/essays'},
 {title:'我的项目',en:'Projects',hint:'看看我的作品',style:'labDoor',image:art.desk.project,page:'projects',href:'#/projects'}
]
const modeLabel=computed(()=>s.dark?'切换到白天':'切换到夜晚')
const reply=ref('')
let press=0,delay=0
function clear(){clearTimeout(delay);reply.value=''}
function pet(){
 clear()
 reply.value=s.dark?'呼噜…':['喵～','咕噜咕噜','你好呀！'][press++%3]
 delay=window.setTimeout(clear,1750)
}
watch(()=>s.dark,clear)
onBeforeUnmount(clear)
</script>
<template>
<div class="appleSite" :class="{night:s.dark,subpage:!landing}">
<svg class="sprites" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="0" height="0">
<defs>
 <symbol id="arrow" viewBox="0 0 28 28"><path d="M3 14h21m-7.8-7.5L24 14l-7.8 7.5"/></symbol>
 <symbol id="moon" viewBox="0 0 24 24"><path d="M20.9 14.3A9.1 9.1 0 0 1 9.65 3.1a9.05 9.05 0 1 0 11.25 11.2Z"/><path stroke-width="1.4" d="m16.6 3.5.65 2.22L19.5 6.4l-2.25.66-.65 2.26-.68-2.26-2.25-.66 2.25-.68Z"/></symbol>
 <symbol id="sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4.5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4.3 4.3 6.4 6.4m11.2 11.2 2.1 2.1M4.3 19.7l2.1-2.1M17.6 6.4l2.1-2.1"/></symbol>
 <symbol id="search" viewBox="0 0 24 24"><circle cx="10.6" cy="10.6" r="7.4"/><path d="m16 16 5.2 5.2"/></symbol>
 <symbol id="paw" viewBox="0 0 32 32">
  <g fill="currentColor" stroke="none"><ellipse cx="6.2" cy="13.6" rx="2.45" ry="3.74" transform="rotate(-23 6.2 13.6)"/><ellipse cx="12.5" cy="8.45" rx="2.7" ry="4.1" transform="rotate(-10 12.5 8.45)"/><ellipse cx="19.8" cy="8.5" rx="2.75" ry="4.05" transform="rotate(13 19.8 8.5)"/><ellipse cx="25.9" cy="13.3" rx="2.45" ry="3.75" transform="rotate(24 25.9 13.3)"/><path d="M16 14.2c-3.7 0-4.55 3.52-7.45 6.65-3.65 4.03-.23 8 3.5 6.65 2.45-.86 4.87-1.43 7.6-.24 5.4 2.08 8.2-2.28 3.63-6.94-2.34-2.4-3.06-6.12-7.28-6.12Z"/></g>
 </symbol>
</defs>
</svg>
<div class="mast" role="banner">
 <a href="#/" data-act="go" data-v="portal" id="wordmark" aria-label="卷卷空间首页"><BrandMark/><span class="signature">Juanjuan</span></a>
 <div class="mast-actions">
  <button type="button" data-act="search" class="appleTool" title="搜索（Ctrl K）" aria-label="搜索"><svg class="appleIcon"><use href="#search"/></svg></button>
  <button type="button" data-act="theme" class="appleTool" :aria-label="modeLabel" :title="modeLabel"><svg class="appleIcon"><use :href="s.dark?'#sun':'#moon'"/></svg></button>
 </div>
</div>
 <div v-if="landing" class="frontPage">
  <section class="appleHero" aria-labelledby="houseTitle">
   <div class="scenery">
    <SpaceCat :night="s.dark" priority/>
    <button id="purr" type="button" aria-label="摸摸小猫" @click="pet"></button>
    <span id="meow" role="status" aria-live="polite" :class="{up:reply}">{{reply}}</span>
   </div>
   <div class="appleCopy">
    <div class="hello" aria-hidden="true">{{s.dark?'Good night':'Hello!'}}
     <svg v-if="!s.dark" viewBox="0 0 35 36"><path d="M4 13 8 3m6 15 12-9M20 27l11-1"/></svg>
     <svg v-else viewBox="0 0 35 36"><path d="M13 5q0 11 10 11-10 0-10 11Q13 16 3 16q10 0 10-11Zm15 19v9m-4.5-4.5h9"/></svg>
    </div>
    <h1 id="houseTitle" :class="{customName:workspace.title.length>4,longName:workspace.title.length>8}">{{workspace.title}}</h1>
    <p>写代码，也写生活。<svg class="littlePrint" viewBox="0 0 32 32" aria-hidden="true"><use href="#paw"/></svg></p>
   </div>
  </section>
  <nav class="appleDoors" aria-label="个人空间入口">
   <a v-for="door in doors" :key="door.page" class="door" :class="door.style" :href="door.href" data-act="go" :data-v="door.page">
    <img class="painting" :src="door.image" alt="" width="624" height="416" draggable="false"/>
    <span class="doorText"><strong>{{door.title}}</strong><small><span lang="en">{{door.en}}</span><span class="doorHint">{{door.hint}}</span></small></span>
    <span class="goMark" aria-hidden="true"><svg class="appleIcon arr"><use href="#arrow"/></svg></span>
   </a>
  </nav>
 </div>
 <slot/>
</div>
</template>
<style>
body.inSpace #top{display:none}
body.inSpace{--primary:#50743e;--lite:#eff5df;--solid:#47683b}
.dark body.inSpace{--primary:#bfdb9d;--lite:#344a3c;--solid:#c0dfa1}
body.inSpace #view{width:100%;max-width:none;padding:0;margin:0}
</style>
<style scoped>
.appleSite{
 --paper:#fcfaf2;--sky:#f1f3df;--skyDeep:#ecefd7;--ink:#253f32;--green:#55733e;--sub:#616c54;
 --blue:#506838;--line:#5966422b;--shade:#fffdf1d9;--kit:#ffd296;--book:#a7c084;--gold:#da9648;
 --sans:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;
 --round:"STZhongsong","Songti SC","Noto Serif CJK SC","Source Han Serif SC","SimSun",serif;
 --hand:"Segoe Script","Bradley Hand","Segoe Print",cursive;
 --gutter:max(8vw,(100vw - 1340px)/2);
 position:relative;min-height:100svh;overflow-x:clip;letter-spacing:normal;background:var(--paper);color:var(--ink);font:16px/normal var(--sans);-webkit-text-size-adjust:100%;
}
.appleSite.night{
 color-scheme:dark;--paper:#172124;--sky:#213232;--skyDeep:#2a3936;--ink:#fff5db;--green:#d1deaa;
 --sub:#c4cfbf;--blue:#d1e7ba;--line:#e9ecc52e;--shade:#18272bd9;--kit:#efb76e;--book:#95b380;--gold:#f1c377;
}
.subpage{background:radial-gradient(ellipse 69vw 50vh at 100% -10%,var(--skyDeep),transparent),var(--paper)}
a,button{color:inherit;text-decoration:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
button:focus-visible,a:focus-visible{outline:3px solid var(--blue);outline-offset:5px}
h1,p{margin:0}
.sprites{position:absolute;overflow:hidden;pointer-events:none}
.appleIcon{display:block;width:22px;height:22px;flex-shrink:0;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.mast{position:absolute;z-index:5;inset:0 0 auto;padding:clamp(23px,4svh,46px) 5.5vw 0;display:flex;justify-content:space-between;align-items:center}
#wordmark{display:flex;align-items:center;gap:9px}
#wordmark>.brandMark{width:47px;height:42px;color:#354936}
#wordmark .signature{font:700 24px/1 var(--hand);letter-spacing:-1.3px;transform:translateY(1px) rotate(-3deg)}
.mast-actions{display:flex;align-items:center;gap:12px}
.appleTool{width:45px;height:45px;display:grid;place-items:center;border-radius:50%;background:var(--shade);box-shadow:0 3px 15px #3c24130a,inset 0 0 0 1px #ffffff4a;backdrop-filter:blur(10px)}
.frontPage{min-height:100svh;display:flex;flex-direction:column}
.appleHero{
 position:relative;isolation:isolate;display:flex;align-items:center;flex:auto;min-height:clamp(320px,min(43vw,62svh),800px);padding:116px var(--gutter) 67px;
 background:radial-gradient(ellipse 60% 100% at -8% -22%,#d6e7b7,transparent 81%),linear-gradient(115deg,#faf8e8 2%,#faf2df 30%,#efd5a8 62%);
}
.night .appleHero{background:radial-gradient(ellipse 60% 100% at -8% -22%,#354a40,transparent 81%),linear-gradient(120deg,#172527,#20272a 38%,#332820 68%)}
.scenery{position:absolute;inset:0 0 0 auto;width:67%;z-index:-1;mask-image:linear-gradient(90deg,transparent,#0001 10%,#0007 23%,#000e 36%,#000 44%)}
.scenery img{object-position:52% 49%}
.appleHero:after{content:"";position:absolute;bottom:-1px;left:0;width:100%;height:12%;background:linear-gradient(transparent,var(--paper));pointer-events:none}
@media(min-aspect-ratio:2/1){.scenery img{object-position:52% 33%}.scenery{width:min(67vw,140svh)}}
#purr{position:absolute;inset:20% 27% 40% 35%;border-radius:50%;background:none;outline-offset:4px}
#purr:focus-visible{outline:2px dashed #fffff1}
#meow{position:absolute;left:67%;top:25%;background:var(--paper);color:var(--ink);padding:10px 18px;border-radius:20px 20px 20px 2px;font:600 15px/1.5 var(--sans);opacity:0;transform:translate(-6px,6px) scale(.93);transition:opacity .2s,transform .25s;pointer-events:none}
#meow.up{opacity:1;transform:none}
.appleCopy{width:47%;padding-left:1.4vw}
.hello{display:flex;align-items:flex-start;width:max-content;color:var(--green);margin:0 0 .26em .12em;font:bold clamp(28px,2.75vw,53px)/1.28 var(--hand);transform:rotate(-7deg);transform-origin:0 100%;letter-spacing:-.05em}
.hello svg{margin:-.22em 0 0 .23em;width:.8em;height:.8em;stroke:var(--gold);stroke-linecap:round;stroke-width:3.5;fill:none}
#houseTitle{font:600 clamp(62px,6.35vw,123px)/1.22 var(--round);letter-spacing:.04em;overflow-wrap:anywhere;text-wrap:balance}
#houseTitle.customName{font-size:min(4.55vw,83px)}
#houseTitle.longName{font-size:min(3.35vw,55px)}
.appleCopy p{display:flex;align-items:center;gap:.15em;margin:clamp(18px,2vw,42px) 0 0 .18em;color:var(--sub);font:500 clamp(17px,1.56vw,29px)/1.5 var(--sans);letter-spacing:.115em}
.littlePrint{width:1.15em;height:1.15em;color:#829658;transform:rotate(17deg)}
.night .littlePrint{color:var(--gold)}
.appleDoors{
 width:100%;max-width:1700px;align-self:center;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:clamp(18px,2vw,38px);
 padding:clamp(25px,4.7svh,64px) min(8vw,140px) clamp(34px,7.8svh,110px)
}
.learnDoor{--card:#ecf2dd;--rim:#cedbb9;--tone:#3b5c39}
.journalDoor{--card:#fbecdb;--rim:#f1d7bd;--tone:#805134}
.labDoor{--card:#e7f1f1;--rim:#cedfdd;--tone:#365963}
.night .learnDoor{--card:#26372f;--rim:#3d5142;--tone:#d4e7b8}
.night .journalDoor{--card:#392f29;--rim:#564338;--tone:#f6d1b0}
.night .labDoor{--card:#23353e;--rim:#364c55;--tone:#bddde5}
.door{
 position:relative;isolation:isolate;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:clamp(10px,1.65svh,25px);
 min-height:clamp(117px,min(12vw,19svh),200px);padding:14px clamp(20px,2.1vw,38px);
 background:var(--card);color:var(--tone);border-radius:clamp(18px,1.57vw,28px);
 box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--rim),transparent 32%);
}
.painting{position:absolute;z-index:-1;inset:0 0 0 auto;width:67%;height:100%;object-fit:cover;object-position:58% 50%;mask-image:linear-gradient(95deg,transparent 10%,#0001 18%,#0007 30%,#000e 47%,#000 56%);user-select:none}
.night .painting{filter:brightness(.75) saturate(.84)}
.doorText small{display:grid;width:max-content}
.doorText small span{grid-area:1/1;align-self:center;transition:opacity .18s ease}
.doorText .doorHint{font:500 clamp(12px,.89vw,15px)/1.5 var(--sans);opacity:0}
@media(hover:hover) and (min-width:1024px){
 .door:is(:hover,:focus-visible) .doorText [lang]{opacity:0}
 .door:is(:hover,:focus-visible) .doorHint{opacity:1}
}
@media(prefers-reduced-motion:reduce){.doorText small span{transition:none}}
.doorText{display:flex;flex-direction:column;gap:4px}
.doorText strong{white-space:nowrap;font:630 clamp(20px,1.85vw,34px)/1.35 var(--sans);letter-spacing:.03em}
.doorText small{color:inherit;font:italic clamp(15px,1.22vw,22px)/1.35 Georgia,serif;letter-spacing:.025em;opacity:.86}
.goMark{display:flex;align-items:center}
.arr{width:clamp(21px,1.75vw,34px);height:auto;aspect-ratio:1}
@media(hover:hover) and (prefers-reduced-motion:no-preference){
 .appleTool,.door,.painting,.goMark,#wordmark .brandMark{transition:transform .23s,box-shadow .23s,background .23s}
 .appleTool:hover{transform:translateY(-2px);background:var(--paper)}
 #wordmark:hover .brandMark{transform:rotate(-6deg)}
 .door:hover .painting{transform:scale(1.035)}
 .door:hover{transform:translateY(-4px);box-shadow:0 14px 26px #49341310}
 .door:hover .goMark{transform:translateX(4px)}
}
@media(max-width:1100px){
 .appleSite{--gutter:6vw}
 .mast{padding-inline:5vw}.appleCopy{padding-left:0}
 #houseTitle{font-size:6.7vw}
 .appleDoors{padding-inline:5vw;gap:1.6vw}
 .door{gap:1.4vw;padding-inline:1.7vw}
 .doorText strong{font-size:2.15vw}
 .painting{width:64%}
}
@media(max-aspect-ratio:10/11) and (min-width:701px){
 .appleHero{align-items:flex-start;padding-top:clamp(131px,16svh,188px);padding-bottom:49vw;background:linear-gradient(175deg,#f1f4de,#faf1d9)}
 .night .appleHero{background:linear-gradient(175deg,#1c302b,#1e2630)}
 .scenery{width:100%;inset:auto 0 0;height:74%;mask-image:linear-gradient(transparent,#0006 14%,#000 35%)}
 .scenery img{object-position:50% 53%}
 .appleCopy{width:100%;text-align:center}
 .hello{display:none}
 #houseTitle{font-size:8vw}
 .appleCopy p{justify-content:center;margin-top:14px;font-size:21px}
 .appleDoors{padding-block:3svh 5svh}.door{min-height:135px;gap:9px}.doorText strong{font-size:2.32vw}
}
@media(max-width:700px) and (orientation:portrait), (max-width:570px){
 .appleSite{--gutter:6.1vw}
 .mast{padding:clamp(14px,2.6svh,25px) var(--gutter) 0}
 #wordmark{gap:6px}#wordmark>.brandMark{width:37px;height:34px}#wordmark .signature{font-size:19px}
 .appleTool{width:39px;height:39px;box-shadow:0 1px 5px #3d49270c,inset 0 0 0 1px var(--line)}
 .appleTool .appleIcon{width:19px;height:19px}.mast-actions{gap:8px}
 .appleHero{
  flex-direction:column;align-items:flex-start;min-height:0;padding:clamp(65px,11svh,146px) 0 0;
  background:linear-gradient(154deg,#ebf0d3,#fff9e8 34%,#f6e2c2 64%)
 }
 .night .appleHero{background:linear-gradient(154deg,#20362f,#1c262a 40%,#212630 70%)}
 .scenery{position:relative;flex:1 0 auto;margin-top:-4svh;width:100%;min-height:min(75vw,35svh);mask-image:linear-gradient(transparent 0%,#0001 6%,#0008 18%,#000 33%)}
 .scenery img{position:absolute;inset:0;object-position:52% 47%}
 .appleCopy{order:-1;width:100%;padding:0 5%;text-align:center}
 .hello{display:none}
 #houseTitle{font-size:clamp(38px,min(12.7vw,7.35svh),75px);letter-spacing:.06em}
 #houseTitle.customName{font-size:9vw}#houseTitle.longName{font-size:7.5vw}
 .appleCopy p{justify-content:center;font-size:clamp(14px,3.8vw,21px);margin:clamp(9px,1.55svh,16px) 0 0;letter-spacing:.12em}
 .appleDoors{padding:clamp(10px,2svh,27px) var(--gutter) max(3.6svh,env(safe-area-inset-bottom));grid-template-columns:1fr;gap:clamp(8px,1.5svh,16px)}
 .door{min-height:clamp(56px,10.5svh,115px);padding:6px 5.5vw;gap:0;justify-content:center;align-items:flex-start;border-radius:16px}
 .painting{width:52%;object-position:58% 49%}
 .doorText{gap:1px}
 .doorText strong{font-size:clamp(17px,4.8vw,24px)}.doorText small{font-size:clamp(13px,3.5vw,18px)}
 .goMark{position:absolute;left:37%;top:50%;transform:translateY(-50%)}
 .arr{width:19px}.appleSite .door:hover .goMark{transform:translateY(-50%)}
 #meow{font-size:12px;padding:7px 12px;top:31%}
}
@media(max-height:520px) and (min-width:571px) and (orientation:landscape){
 .mast{padding:12px 4.6vw 0}#wordmark>.brandMark{width:34px;height:30px}#wordmark .signature{font-size:18px}
 .appleTool{width:36px;height:36px}.appleTool .appleIcon{width:18px;height:18px}
 .appleHero{min-height:176px;padding:60px 6vw 26px}
 .hello{display:none}
 #houseTitle{font-size:min(6vw,12svh)}
 .appleCopy p{font-size:min(2vw,4svh);margin-top:12px}
 .appleDoors{padding:5svh 4vw;gap:1.5vw}.door{min-height:23svh;border-radius:15px;padding:10px 2vw}
 .painting{width:62%}.doorText{gap:2px}.doorText strong{font-size:2.45vw}.doorText small{font-size:1.85vw}
 .goMark{display:none}
}
</style>
