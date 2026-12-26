import {bankCategories, byId, pages, s, save, tag, theme} from '../stores/study.js'
import {$, I, all, btn, esc, icon, modal, toast} from '../utils/dom.js'
import {begin,random} from '../features/practice.js'
import {nav,rememberReaderList} from './navigation'
import {savePlace,restoreOffset} from './places'
import {installHistory,rememberList,mountedRoute,rememberQuestion} from './history'
import { search } from "../composables/search";
import { collection, journal, dismiss, drillView, entryId, entryView, moduleView, spaceAction } from "../features/modules.js";
import { cc, docs } from "../stores/content";
import {topicsIn} from '../stores/topicOrder'
import { locateOutline, mountOutline, outline, refreshOutline, revealOutline, syncOutline } from "../composables/outline.js";
import {mountView} from './mount'
import Portal from '../views/Portal.vue'
import {backup, home, settings, topbar, resumeBank} from '../features/space.js'
import {findItem, record} from '../stores/workspace.js'
import { waitForPart } from "../services/loader";
import { feature, waitForFeature } from "./feature";
import { editContent, editionFile, openReview, reopenEdit, showEdits } from "../services/editor.js";
import {refreshLibrary} from '../services/publish'
import {profile} from '../stores/profile.js'
import { accountForm, siteLogout } from "../features/account.js";

import { algoLabel,openAlgorithm,readChapter } from "../stores/algorithm.js";
function popup(title,body){
 modal.className='';modal.innerHTML=`<div class="spread"><h2>${title}</h2>${icon('close','close','关闭')}</div>${body}`; if(!modal.open)modal.showModal();modal.scrollTop=0
}
function remember(){
 if(nav.page==='chapter'&&nav.ready){feature.course.ccRemember();return}
 if(nav.page!=='doc'||!nav.ready||!outline?.targets.length)return;
 const boxes=outline.targets;
 const q=boxes[syncOutline()];
 savePlace(nav.idx,q,outline.top)
 rememberQuestion(s.last,s.offset,innerWidth)
 for(const box of boxes){const r=box.getBoundingClientRect();if(r.top<innerHeight-10&&r.bottom>80)s.seen[box.dataset.id]=true}
 save()
}
// The same routing table drives initial entry, back navigation and restored activity.
const routeGroups={
 essays:'posts',projects:'posts',notes:'personal',
 bank:'bank',doc:'bank',quiz:'bank',stats:'bank',clock:'bank',
 course:'course',chapter:'course',algo:'algo',algoTask:'algo',
 star:'personal',journal:'personal',module:'personal',entry:'personal',drill:'personal'
}
function go(name,i,id='',offset=0){
 const writing=name==='essays'||name==='projects'
 i??=writing?0:nav.idx
 const route=routeGroups[name]
 const resume=()=>go(name,i,id,offset)
 if(route&&waitForFeature(route,resume))return
 if(name==='doc'&&id&&byId[id]){
  const card=byId[id]
  i=card.i
  id=card.id
 }
 if(name==='doc'&&waitForPart('bank-'+i,docs[i].name,resume))return
 if((name==='drill'||name==='entry'&&findItem(entryId).kind!=='link')&&waitForPart('md','个人笔记',resume))return

 if(name==='doc'&&id&&!byId[id]){
  id='';offset=0
  toast('原题已调整，已回到专题开头')
 }
 rememberList()
 if(name==='doc')rememberReaderList(docs[i].cat)
 document.body.classList.toggle('inSpace',name==='portal'||writing)
 document.body.classList.toggle('inStudy',name==='home')
 document.body.classList.toggle('inAlgo',name==='algoTask');
 if(modal.open)modal.close();
 if(nav.page==='doc'||nav.page==='chapter')remember();
 clearTimeout(nav.scrollT);nav.ready=false;nav.page=name;nav.idx=+i;document.body.classList.remove('open');
 if(name==='home'){nav.cat=bankCategories[0]}
 if(name==='doc')nav.cat=docs[nav.idx].cat;
 theme();topbar();
 const posts=()=>mountView(feature.posts.default,{kind:name==='essays'?'essay':'project',postId:+i})
 const views={
  portal:()=>mountView(Portal),essays:posts,projects:posts,notes:()=>mountView(feature.personal.Notebooks),
  home,star:collection,journal,module:moduleView,entry:entryView,drill:drillView,
  bank:feature.bank?.bank,doc:feature.bank?.doc,clock:feature.bank?.review,
  stats:feature.bank?.stats,quiz:feature.bank?.practice,
  algo:feature.algo?.algoHome,algoTask:feature.algo?.algoTask,
  course:feature.course?.courseHome,chapter:feature.course?.courseView
 }
 views[name]()
 document.title=(nav.page==='algoTask'?algoLabel(feature.algo.algoCurrent):nav.page==='chapter'?cc.units[nav.ccIndex].title:nav.page==='doc'?docs[nav.idx].name:pages[nav.page])+' · 卷卷空间';
 if(nav.page==='doc'){
  record('d'+nav.idx);
  s.last=byId[id]?.id||docs[nav.idx].qs[0]?.id||'';s.offset=0;save();
 }
 mountOutline();scrollTo(0,0);
 if(id){
  const target=$('#q'+id);if(target&&outline)locateOutline(target,restoreOffset(target,offset))
 }
 if(nav.page==='chapter')feature.course.ccJump();
 mountedRoute(name,writing?(+i||undefined):name==='doc'?nav.idx:name==='algoTask'?feature.algo.algoCurrent:name==='chapter'?nav.ccIndex:undefined,id)
 nav.ready=true;remember()
 if(['home','bank','doc','course','chapter','algo','algoTask','clock','stats','star'].includes(name))void refreshLibrary()
}
export function startNavigation(){
 installHistory(({page,index,id},offset)=>{
  if(page==='algoTask')openAlgorithm(index,'desc','resume')
  else if(page==='chapter')readChapter(index)
  else go(page,index,id,offset)
 })
}
window.addEventListener('scroll',()=>{if(nav.ready&&outline){if(nav.page==='chapter')feature.course.ccScroll();else syncOutline();clearTimeout(nav.scrollT);nav.scrollT=setTimeout(remember,140)}},{passive:true});
window.addEventListener('pagehide',()=>remember());
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act],[data-pic]');
 if(e.target===modal&&!modal.querySelector('form')){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
 if(!el)return;
 if(el.matches('a[href][data-act]')){
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return
  e.preventDefault()
 }
 if(el.hasAttribute('data-pic')){
  if(modal.open&&modal.classList.contains('revDock'))return
  modal.className='zoom';modal.innerHTML=`<div class="spread"><small>${esc(el.alt)}　·　点击图片切换原始大小</small>${icon('close','close','关闭')}</div><img data-act="zoom" alt="原图">`;modal.querySelector('img').src=el.src;modal.showModal();return
 }
 const a=el.dataset.act,v=el.dataset.v,q=byId[v];
 if(a.startsWith('ah')){if(!waitForFeature('algo',()=>feature.algo.algoAction(a,v,el)))feature.algo.algoAction(a,v,el);return}
 if(a.startsWith('cc')){if(!waitForFeature('course',()=>feature.course.courseAction(a,v,el)))feature.course.courseAction(a,v,el);return}
 switch(a){
 case 'theme':s.dark=!s.dark;theme();topbar();save();if(modal.open)settings();break;
 case 'settings':settings();break;
 case 'syncNow':profile.retry?.();break;
 case 'mergeGuest':profile.merge?.();break;
 case 'login':accountForm();break;
 case 'logout':siteLogout();break;
 case 'password':accountForm(true);break;

 case 'size':s.size=Math.min(20,Math.max(15,s.size+(+v)));theme();save();$('#size').textContent=s.size+'px';refreshOutline();break;
 case 'revise':editContent(v);break;
 case 'edition':editionFile();break;
 case 'editList':showEdits();break;
 case 'reopen':reopenEdit(v);break;
 case 'openReview':openReview(v);break;
 case 'backup':remember();backup();break;
 case 'restore':$('#load').click();break;
 case 'close':dismiss();break;
 case 'zoom':el.classList.toggle('full');break;
 case 'home':nav.filter=0;go('home');break;
 case 'docBack':{
  const {page,cat,y}=nav.docOrigin
  nav.cat=cat
  go(page)
  scrollTo(0,y)
  break
 }
 case 'post':{const [list,n]=v.split('/');go(list,+n);break}
 case 'go':nav.filter=0;go(v);break;
 case 'doc':go('doc',v);break;
 case 'intro':if(waitForFeature('bank',()=>el.click())||waitForPart('bank-'+v,docs[v].name,()=>el.click()))return;go('doc',v);if($('.intro'))$('.intro').open=true;break;
 case 'locate':if(modal.open)modal.close();locateOutline(document.getElementById(v));remember();revealOutline();break;
 case 'jump':if(q)go('doc',q.i,q.id);break;
 case 'cat':nav.cat=v;feature.bank.bank();break;
 case 'grid':s.list=!!+v;save();feature.bank.bank();break;
 case 'filter':nav.filter=+v;feature.bank.review();break;
 case 'start':if(byId[s.last])resumeBank();else go('doc',topicsIn(nav.cat)[0].i);break;
 case 'search':search();break;
 case 'up':scrollTo(0,0);break;
 case 'outline':popup('跳转到题目','<div class="results">'+docs[nav.idx].qs.map(t=>btn('locate',`<div class="grow">${esc(t.t)}</div>${tag(t)}`,outline.active===t.j?'hot':'','q'+t.id)).join('')+'</div>');break;
 case 'read':{remember();let id=scrollY>80?s.last:'';s.recite=!!+v;save();go('doc',nav.idx,id);break}
 case 'random':random(v);break;
 case 'begin':begin();break;
 case 'next':if(nav.pos<nav.quiz.length-1){nav.pos++;go('quiz')}else feature.bank.finish();break;
 case 'prev':if(nav.pos>0){nav.pos--;go('quiz')}break;
 case 'end':go(nav.origin.page,nav.origin.idx);scrollTo(0,nav.origin.y);remember();break;
 case 'again':nav.revealed.clear();nav.viewed.clear();nav.pos=0;go('quiz');break
 default:spaceAction(a,v,el);break
 }
});
document.addEventListener('keydown',e=>{
 if(e.target.closest?.('.postForm'))return
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search();return}
 if(modal.open){
 if(e.isComposing)return;
 if(e.target.matches('.find:not(.ccFind)')){
 const options=all('.hits button');if(!options.length)return;
 if(e.key==='Enter')options[nav.findIndex].click();
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();options[nav.findIndex].classList.remove('hot');nav.findIndex=(nav.findIndex+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;options[nav.findIndex].classList.add('hot');options[nav.findIndex].scrollIntoView({block:'nearest'})}
 }return}
 if(e.target.matches('input,textarea,select'))return;
 if(e.key==='Enter'&&e.target.matches('img[data-pic]'))e.target.click();
 if(nav.page==='quiz'&&$('.q')){
 if(e.key==='ArrowRight')$('[data-act=next]')?.click();
 if(e.key==='ArrowLeft')$('[data-act=prev]')?.click();
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();$('.reveal')?.click()}
 }
});



export { go, popup, remember };
