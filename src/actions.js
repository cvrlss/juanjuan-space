function popup(title,body){
 modal.className='';modal.innerHTML=`<div class="spread"><h2>${title}</h2>${icon('close','close','关闭')}</div>${body}`; if(!modal.open)modal.showModal();modal.scrollTop=0
}
function search(){
 modal.className='';modal.innerHTML=`<div class="findbar row">${I('search')}<input autocomplete="off" placeholder="搜索模块、笔记或题目" class="find" aria-label="搜索">${icon('close','close','关闭')}</div><div class="fine spaced" id="info"></div><div class="hits results"></div>`;
 modal.showModal();$('.find').oninput=hits;$('.find').focus();hits()
}
function hits(){
 const input=$('.find').value.trim().toLowerCase(),result=[];
 function mark(t){
  let p=t.toLowerCase().indexOf(input);
  if(!input||p<0)return esc(t);
  return esc(t.slice(0,p))+'<mark>'+esc(t.slice(p,p+input.length))+'</mark>'+esc(t.slice(p+input.length))
 }
 function add(a,id,name,title,body){
  const head=title.toLowerCase().includes(input),p=body.toLowerCase().indexOf(input);
  if(!head&&(p<0||!input))return;
  const snip=p>=0&&input?(p>25?'…':'')+body.slice(Math.max(0,p-25),p+85):'';
  result.push([head?0:1,btn(a,`<div class="grow"><small>${esc(name)}</small><b>${mark(title)}</b>${snip?'<small class="cut">'+mark(snip)+'</small>':''}</div>${I('right','sm')}`,'',id)])
 }
 add('go','bank','学习模块','八股题库','Agent 后端');
 courseSearch(add,input);algoSearch(add,input);
 for(const m of hub.mods){
  add('openMod',m.id,'学习模块',m.name,'');
  if(input)for(const item of m.items)add('openItem',item.id,m.name,item.title,item.body)
 }
 if(input)for(const d of docs)add('intro',d.i,'八股题库 · '+d.cat,d.title,d.text);
 if(input)for(const q of questions)add('jump',q.id,docs[q.i].name,q.t,q.body);
 $('#info').textContent=input?'找到 '+result.length+' 条结果':'学习模块';
 $('.hits').innerHTML=result.sort((a,b)=>a[0]-b[0]).map(v=>v[1]).join('')||'<div class="empty">没有找到匹配项，换个关键词试试。</div>';
 findIndex=0;$('.hits').scrollTop=0;$('.hits button')?.classList.add('hot')
}
function remember(){
 if(page==='chapter'&&ready){ccRemember();return}
 if(page!=='doc'||!ready)return;
 const boxes=outline.targets;
 const q=boxes[syncOutline()];
 s.last=q.dataset.id;s.offset=scrollY<10?0:Math.round(outline.top-q.getBoundingClientRect().top);
 for(const box of boxes){const r=box.getBoundingClientRect();if(r.top<innerHeight-10&&r.bottom>80)s.seen[box.dataset.id]=true}
 save()
}
function go(name,i=idx,id='',offset=0){
 document.body.classList.toggle('inAlgo',name==='algoTask');
 if(modal.open)modal.close();
 if(page==='doc'||page==='chapter')remember();
 clearTimeout(scrollT);ready=false;page=name;idx=+i;document.body.classList.remove('open');
 if(name==='home'){month=firstMonth();cat=bankCategories[0]}
 if(name==='doc')cat=docs[idx].cat;
 theme();topbar();
 ({home,bank,doc,algo:algoHome,algoTask:algoTask,course:courseHome,chapter:courseView,star:collection,clock:review,stats,quiz:practice,journal,module:moduleView,entry:entryView,drill:drillView})[page]();
 document.title=(page==='algoTask'?algoLabel(algoCurrent):page==='chapter'?cc.units[ccIndex].title:page==='doc'?docs[idx].name:pages[page])+' · 卷卷空间';
 if(page==='doc'){
  record('d'+idx);
  s.last=id||docs[idx].qs[0].id;s.offset=0;save();
 }
 mountOutline();scrollTo(0,0);
 if(id){
  const target=$('#q'+id);if(target)locateOutline(target,offset)
 }
 if(page==='chapter')ccJump();
 ready=true;remember()
}
window.addEventListener('scroll',()=>{if(ready&&outline){if(page==='chapter')ccScroll();else syncOutline();clearTimeout(scrollT);scrollT=setTimeout(remember,140)}},{passive:true});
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
 if(a.startsWith('ah')){algoAction(a,v,el);return}
 switch(a){
 case 'theme':s.dark=!s.dark;theme();topbar();save();if(modal.open)settings();break;
 case 'settings':settings();break;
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
 case 'go':filter=0;go(v);break;
 case 'doc':go('doc',v);break;
 case 'intro':go('doc',v);if($('.intro'))$('.intro').open=true;break;
 case 'locate':if(modal.open)modal.close();locateOutline(document.getElementById(v));remember();revealOutline();break;
 case 'jump':go('doc',q.i,q.id);break;
 case 'cat':cat=v;bank();break;
 case 'grid':s.list=!!+v;save();bank();break;
 case 'filter':filter=+v;review();break;
 case 'start':if(s.last){const last=byId[s.last];go('doc',last.i,last.j===0&&s.offset===0?'':s.last,s.offset)}else go('doc',docs.find(d=>d.cat===cat).i);break;
 case 'search':search();break;
 case 'up':scrollTo(0,0);break;
 case 'outline':popup('跳转到题目','<div class="results">'+docs[idx].qs.map(t=>btn('locate',`<div class="grow">${esc(t.t)}</div>${tag(t)}`,outline.active===t.j?'hot':'','q'+t.id)).join('')+'</div>');break;
 case 'read':{remember();let id=scrollY>80?s.last:'';s.recite=!!+v;save();go('doc',idx,id);break}
 case 'fav':if(s.stars[v])delete s.stars[v];else s.stars[v]=true;save();el.outerHTML=star(q);updateBar();if(page==='doc')updateOutlineMark(q.j);toast(s.stars[v]?'已加入我的收藏':'已取消收藏');break;
 case 'show':box.querySelector('.body').innerHTML=shown(q);images();if(page==='quiz')revealed.add(v);s.seen[v]=true;save();refreshOutline();break;
 case 'hide':box.querySelector('.body').innerHTML=btn('show',I('eye')+'查看答案','reveal',v);revealed.delete(v);if(box.getBoundingClientRect().top<(outline?.top||70))box.scrollIntoView();refreshOutline();break;
 case 'grade':{
 const n=+el.dataset.n;
 if(s.grades[v]===n)delete s.grades[v];else s.grades[v]=n;
 s.seen[v]=true;save();box.querySelector('.grades').innerHTML=grades(q);updateBar();if(page==='doc')updateOutlineMark(q.j);if($('#master'))$('#master').textContent=done(docs[idx]);
 toast(!s.grades[v]?'已取消标记':n===3?'已标记为掌握':'已加入待复习');break}
 case 'random':random(v);break;
 case 'begin':begin();break;
 case 'next':if(pos<quiz.length-1){pos++;go('quiz')}else finish();break;
 case 'prev':if(pos>0){pos--;go('quiz')}break;
 case 'end':go(origin.page,origin.idx);scrollTo(0,origin.y);remember();break;
 case 'again':revealed.clear();pos=0;go('quiz');break
 default:if(a.startsWith('cc'))courseAction(a,v,el);else spaceAction(a,v,el);break
 }
});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search();return}
 if(modal.open){
 if(e.isComposing)return;
 if(e.target.matches('.find:not(.ccFind)')){
 const options=all('.hits button');if(!options.length)return;
 if(e.key==='Enter')options[findIndex].click();
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();options[findIndex].classList.remove('hot');findIndex=(findIndex+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;options[findIndex].classList.add('hot');options[findIndex].scrollIntoView({block:'nearest'})}
 }return}
 if(e.target.matches('input,textarea,select'))return;
 if(e.key==='Enter'&&e.target.matches('img[data-pic]'))e.target.click();
 if(page==='quiz'&&$('.q')){
 if(e.key==='ArrowRight')$('[data-act=next]')?.click();
 if(e.key==='ArrowLeft')$('[data-act=prev]')?.click();
 if(e.key===' '&&!e.target.closest('button')){e.preventDefault();$('.reveal')?.click()}
 }
});
loadEdits();go('home');

