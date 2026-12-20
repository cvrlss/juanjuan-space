import { $, I, all, bankCategories, begin, btn, byId, doc, done, esc, finish, grades, icon, images, modal, pages, practice, random, review, s, save, shown, star, stats, tag, theme, toast } from "./app.js";
import { nav } from "./services/navigation";
import { search } from "./services/search";
import { collection, dismiss, drillView, entryId, entryView, moduleView, spaceAction } from "./modules.js";
import { cc, docs } from "./services/model";
import { locateOutline, mountOutline, outline, refreshOutline, revealOutline, syncOutline, updateOutlineMark } from "./outline.js";
import { backup, changeMonth, findItem, home, journal, record, settings, topbar, updateBar } from "./space.js";
import { waitForPart } from "./services/loader";
import { feature, waitForFeature } from "./services/feature";
import { editContent, editionFile, openReview, reopenEdit, showEdits } from "./editor.js";
import { historyDialog } from "./services/publish";
import { accountForm, siteLogout } from "./account.js";
import { clearView } from "./ui/mount";
import { algoLabel } from "./algo.js";
function popup(title,body){
 modal.className='';modal.innerHTML=`<div class="spread"><h2>${title}</h2>${icon('close','close','关闭')}</div>${body}`; if(!modal.open)modal.showModal();modal.scrollTop=0
}
function remember(){
 if(nav.page==='chapter'&&nav.ready){feature.course.ccRemember();return}
 if(nav.page!=='doc'||!nav.ready)return;
 const boxes=outline.targets;
 const q=boxes[syncOutline()];
 s.last=q.dataset.id;s.offset=scrollY<10?0:Math.round(outline.top-q.getBoundingClientRect().top);
 for(const box of boxes){const r=box.getBoundingClientRect();if(r.top<innerHeight-10&&r.bottom>80)s.seen[box.dataset.id]=true}
 save()
}
function go(name,i=nav.idx,id='',offset=0){
 const route=({bank:'bank',doc:'bank',course:'course',chapter:'course',algo:'algo',algoTask:'algo'})[name]
 const resume=()=>go(name,i,id,offset)
 if(route&&waitForFeature(route,resume))return
 if(name==='doc'&&waitForPart('bank-'+i,docs[i].name,resume))return
 if((name==='drill'||name==='entry'&&findItem(entryId).kind!=='link')&&waitForPart('md','个人笔记',resume))return

 document.body.classList.toggle('inAlgo',name==='algoTask');
 if(modal.open)modal.close();
 if(nav.page==='doc'||nav.page==='chapter')remember();
 clearTimeout(nav.scrollT);nav.ready=false;nav.page=name;nav.idx=+i;document.body.classList.remove('open');
 if(name==='home'){changeMonth(0);nav.cat=bankCategories[0]}
 if(name==='doc')nav.cat=docs[nav.idx].cat;
 theme();topbar();clearView();
 ({home,bank:feature.bank?.bank,doc,algo:feature.algo?.algoHome,algoTask:feature.algo?.algoTask,course:feature.course?.courseHome,chapter:feature.course?.courseView,star:collection,clock:review,stats,quiz:practice,journal,module:moduleView,entry:entryView,drill:drillView})[nav.page]();
 document.title=(nav.page==='algoTask'?algoLabel(feature.algo.algoCurrent):nav.page==='chapter'?cc.units[nav.ccIndex].title:nav.page==='doc'?docs[nav.idx].name:pages[nav.page])+' · 卷卷空间';
 if(nav.page==='doc'){
  record('d'+nav.idx);
  s.last=id||docs[nav.idx].qs[0].id;s.offset=0;save();
 }
 mountOutline();scrollTo(0,0);
 if(id){
  const target=$('#q'+id);if(target)locateOutline(target,offset)
 }
 if(nav.page==='chapter')feature.course.ccJump();
 nav.ready=true;remember()
}
window.addEventListener('scroll',()=>{if(nav.ready&&outline){if(nav.page==='chapter')feature.course.ccScroll();else syncOutline();clearTimeout(nav.scrollT);nav.scrollT=setTimeout(remember,140)}},{passive:true});
window.addEventListener('pagehide',()=>remember());
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act],[data-pic]');
 if(e.target===modal&&!modal.querySelector('form')){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}
 if(!el)return;
 if(el.hasAttribute('data-pic')){
  modal.className='zoom';modal.innerHTML=`<div class="spread"><small>${esc(el.alt)}　·　点击图片切换原始大小</small>${icon('close','close','关闭')}</div><img data-act="zoom" alt="原图">`;modal.querySelector('img').src=el.src;modal.showModal();return
 }
 const a=el.dataset.act,v=el.dataset.v,q=byId[v];
 const box=el.closest('.q');
 if(a==='history'){historyDialog(v);return}
 if(a.startsWith('ah')){if(!waitForFeature('algo',()=>feature.algo.algoAction(a,v,el)))feature.algo.algoAction(a,v,el);return}
 if(a.startsWith('cc')){if(!waitForFeature('course',()=>feature.course.courseAction(a,v,el)))feature.course.courseAction(a,v,el);return}
 switch(a){
 case 'theme':s.dark=!s.dark;theme();topbar();save();if(modal.open)settings();break;
 case 'settings':settings();break;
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
 case 'home':go('home');break;
 case 'go':nav.filter=0;go(v);break;
 case 'doc':go('doc',v);break;
 case 'intro':if(waitForFeature('bank',()=>el.click())||waitForPart('bank-'+v,docs[v].name,()=>el.click()))return;go('doc',v);if($('.intro'))$('.intro').open=true;break;
 case 'locate':if(modal.open)modal.close();locateOutline(document.getElementById(v));remember();revealOutline();break;
 case 'jump':go('doc',q.i,q.id);break;
 case 'cat':nav.cat=v;feature.bank.bank();break;
 case 'grid':s.list=!!+v;save();feature.bank.bank();break;
 case 'filter':nav.filter=+v;review();break;
 case 'start':if(s.last){const last=byId[s.last];go('doc',last.i,last.j===0&&s.offset===0?'':s.last,s.offset)}else go('doc',docs.find(d=>d.cat===nav.cat).i);break;
 case 'search':search();break;
 case 'up':scrollTo(0,0);break;
 case 'outline':popup('跳转到题目','<div class="results">'+docs[nav.idx].qs.map(t=>btn('locate',`<div class="grow">${esc(t.t)}</div>${tag(t)}`,outline.active===t.j?'hot':'','q'+t.id)).join('')+'</div>');break;
 case 'read':{remember();let id=scrollY>80?s.last:'';s.recite=!!+v;save();go('doc',nav.idx,id);break}
 case 'fav':if(s.stars[v])delete s.stars[v];else s.stars[v]=true;save();el.outerHTML=star(q);updateBar();if(nav.page==='doc')updateOutlineMark(q.j);toast(s.stars[v]?'已加入我的收藏':'已取消收藏');break;
 case 'show':if(waitForPart('bank-'+q.i,docs[q.i].name,()=>el.click()))return;box.querySelector('.body').innerHTML=shown(q);images();if(nav.page==='quiz')nav.revealed.add(v);s.seen[v]=true;save();refreshOutline();break;
 case 'hide':box.querySelector('.body').innerHTML=btn('show',I('eye')+'查看答案','reveal',v);nav.revealed.delete(v);if(box.getBoundingClientRect().top<(outline?.top||70))box.scrollIntoView();refreshOutline();break;
 case 'grade':{
 const n=+el.dataset.n;
 if(s.grades[v]===n)delete s.grades[v];else s.grades[v]=n;
 s.seen[v]=true;save();box.querySelector('.grades').innerHTML=grades(q);updateBar();if(nav.page==='doc')updateOutlineMark(q.j);if($('#master'))$('#master').textContent=done(docs[nav.idx]);
 toast(!s.grades[v]?'已取消标记':n===3?'已标记为掌握':'已加入待复习');break}
 case 'random':random(v);break;
 case 'begin':begin();break;
 case 'next':if(nav.pos<nav.quiz.length-1){nav.pos++;go('quiz')}else finish();break;
 case 'prev':if(nav.pos>0){nav.pos--;go('quiz')}break;
 case 'end':go(nav.origin.page,nav.origin.idx);scrollTo(0,nav.origin.y);remember();break;
 case 'again':nav.revealed.clear();nav.pos=0;go('quiz');break
 default:spaceAction(a,v,el);break
 }
});
document.addEventListener('keydown',e=>{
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
