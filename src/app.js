'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)], root=document.documentElement, main=$('#view'), modal=$('#modal');
const ico={
home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
star:'M12 2.5l3 6.1 6.8 1-4.9 4.8 1.2 6.8L12 18l-6.1 3.2 1.2-6.8-4.9-4.8 6.8-1z',
clock:'M3 11a9 9 0 1 1 2.2 7M3 5v6h6M12 7v5l3 2',
stats:'M4 20V10M11 20V4M18 20v-7M2 20h20',left:'M14 6l-6 6 6 6',right:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',arr:'M5 12h14m-6-6 6 6-6 6',ne:'M6 18L18 6M7 6h11v11',
side:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2M9 4v16',
search:'M17 10.5a6.9 6.9 0 1 1-13.8 0 6.9 6.9 0 1 1 13.8 0M15 15l6 6',
moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
settings:'M9.5 3l.5-1h4l.9 2.6 2 .9 2.6-1 2 3.4-1.9 2.2v3.8l1.9 2.2-2 3.4-2.6-1-2 .9L14 22h-4l-.9-2.6-2-.9-2.6 1-2-3.4 1.9-2.2v-3.8L2.5 7.9l2-3.4 2.6 1 2-.9zM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 1 0 7 0',
folder:'M2 7V5q0-2 2-2h5l3 3h8q2 0 2 2v10q0 2-2 2H4q-2 0-2-2zM2 9h20',
file:'M5 2h9l5 5v15H5zM14 2v6h5M8 12h8m-8 4h6',
book:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',
shuffle:'M3 6h2q3 0 5 4l3.5 5.5Q15 18 18 18h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m4-6q2-3 5-3h3m-3-3 3 3-3 3',
list:'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
code:'M7 6l-5 6 5 6m10-12 5 6-5 6M14 3l-4 18',
chip:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
chat:'M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2M7 9h10M7 13h6',
nodes:'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4',
users:'M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2q0-4 5-4h4q5 0 5 4v2M17 4a4 4 0 0 1 0 8m1 3q4 0 4 5',
spark:'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3ZM19 2v6m-3-3h6',
plug:'M7 4l4 4-4 4-4-4zM17 12l4 4-4 4-4-4zM9 10l6 4M3 4l2 2m14 12 2 2M15 6l4-4M5 22l4-4',
bolt:'M14 2L4 14h7l-1 8 10-13h-7z',db:'M3 6a9 3.5 0 1 0 18 0A9 3.5 0 1 0 3 6M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
terminal:'M3 4h18v16H3zM7 9l3 3-3 3m6 0h4',coffee:'M3 8h14v6q0 5-5 5H8q-5 0-5-5zM17 9h2a3 3 0 1 1 0 6h-2M6 2v2m4-2v2m4-2v2',
close:'M5 5l14 14M19 5L5 19',eye:'M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
collapse:'M7 3l5 5 5-5M7 21l5-5 5 5',check:'M3 12l6 6L21 5',save:'M3 15v5h18v-5M12 3v12m-5-5 5 5 5-5',upload:'M3 15v5h18v-5M12 15V3m-5 5 5-5 5 5',top:'M5 4h14M12 21V8m-6 6 6-6 6 6'
};
const I=(n,s='')=>`<svg class="i ${s}" aria-hidden="true" viewBox="0 0 24 24"><path d="${ico[n]}"/></svg>`;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const btn=(action,text,cls='',val='',tip='')=>`<button class="${cls}" data-act="${action}" data-v="${esc(val)}" ${tip?'aria-label="'+esc(tip)+'" title="'+esc(tip)+'"':''}>${text}</button>`;
const icon=(a,i,t,v='',c='')=>btn(a,I(i),'icon '+c,v,t);
const colors=['#3975f9','#895bea','#10ab87','#ef9031','#6366ea','#139ec5','#de6d9e','#3b7cf5','#e59a1b','#22a982'];
const icons='layers code chip chat nodes users spark plug bolt search terminal coffee layers chip nodes code db layers db spark chat nodes layers plug terminal nodes terminal chat bolt'.split(' ');
const tile=d=>`<span class="tile" style="--color:${colors[d.i%10]}">${I(icons[d.i])}</span>`;
const temp=document.createElement('div');
function txt(h){temp.innerHTML=h;return temp.textContent.trim()}
const questions=docs.flatMap((d,i)=>{d.i=i;d.text=txt(d.intro);return d.qs.map((q,j)=>Object.assign(q,{i,j,body:txt(q.a)}))});
const byId=Object.fromEntries(questions.map(q=>[q.id,q]));
const labels=['未学习','未掌握','模糊','已掌握'], tones=['muted','red','orange','green'];
const OLD='zhizhan.v1.28',KEY='zhizhan.study.v2', initial={grades:{},stars:{},seen:{},last:'',dark:true,size:16,list:false,recite:false,offset:0};
let s=structuredClone(initial),ok=true;
function valid(x){
 if(!x||typeof x!=='object'||!x.grades||!x.stars||!x.seen)throw Error();
 const a=structuredClone(initial);
 for(const q of questions){const id=q.id;if([1,2,3].includes(x.grades[id]))a.grades[id]=x.grades[id];for(const key of ['stars','seen'])if(x[key][id]===true)a[key][id]=true}
 if(typeof x.last==='string'&&Object.hasOwn(byId,x.last))a.last=x.last;
 for(const key of ['dark','list','recite'])a[key]=x[key]===true;
 if([15,16,17,18,19,20].includes(x.size))a.size=x.size;
 a.offset=Number.isFinite(x.offset)?Math.max(-5000,Math.min(50000,x.offset)):0;return a
}
try{const x=localStorage.getItem(KEY)||localStorage.getItem(OLD);if(x)s=valid(JSON.parse(x));localStorage.setItem(KEY,JSON.stringify(s))}catch{ok=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(s));ok=true}catch{ok=false;toast('无法保存到浏览器，请在设置中导出进度')}}
let timer;function toast(t){const el=$('#toast');clearTimeout(timer);el.textContent=t;el.className='show';timer=setTimeout(()=>el.className='',2300)}
const count=(qs,n)=>qs.filter(q=>(s.grades[q.id]||0)===n).length;
const done=d=>count(d.qs,3);
const ratio=(n,l)=>n===l?100:Math.floor(n*100/l);
const track=p=>`<div class="track"><i style="width:${p}%"></i></div>`;
const favs=()=>questions.filter(q=>s.stars[q.id]);
const revisit=()=>questions.filter(q=>[1,2].includes(s.grades[q.id]));
const pages={home:'学习首页',bank:'八股题库',journal:'学习足迹',module:'学习模块',entry:'学习内容',drill:'卡片练习',star:'我的收藏',clock:'待复习',stats:'学习进度',quiz:'随机抽题'};
const bankCategories=['后端','Agent'];
let page='home',idx=0,cat=bankCategories[0],filter=0,quiz=[],pos=0,revealed=new Set(),origin,findIndex=0,scrollT,ready=false;

function theme(){root.classList.toggle('dark',s.dark);root.style.setProperty('--read',s.size+'px')}
function card(d){
 const m=done(d),p=ratio(m,d.qs.length);
 return btn('doc',`<div class="spread">${tile(d)}${I('ne','arrow')}</div><h3>${esc(d.name)}</h3><div class="meta"><span>${d.qs.length} 道题</span><i></i><span>已掌握 ${m} 题</span></div><div class="meter row" style="--color:${colors[d.i%10]}">${track(p)}${p}%</div>`,'card tint'+(d.i%10),d.i)
}
function bank(){
 const total=count(questions,3);
 main.innerHTML=bankBar()+`<section class="hero">${printArt('bank',true)}<h1>八股题库</h1><p>共 <b>${docs.length}</b> 个专题　 ·　<b>${questions.length}</b> 道题目<span class="divider"></span><span>已掌握 <b class="blue">${total}</b> 题</span></p><div class="row">${btn('start',I('book')+(s.last?'继续学习':'开始学习'),'primary','',s.last?docs[byId[s.last].i].name:'开始学习')}${btn('random',I('shuffle')+'随机抽题','outline','all')}</div></section>
 <div class="shelf row">${sectionTitle('专题','modules')}<span class="divider"></span><div class="tabs">${bankCategories.map(c=>btn('cat',c+'<em>'+docs.filter(d=>d.cat===c).length+'</em>',cat===c?'on':'',c)).join('')}</div><div class="grow"></div><div class="switch">${btn('grid',I('home'),!s.list?'on':'','0','卡片视图')}${btn('grid',I('list'),s.list?'on':'','1','列表视图')}</div></div>
 <section class="grid ${s.list?'list':''}">${docs.filter(d=>cat===d.cat).map(card).join('')}</section>`
}
const wrapTitle=(name,sub,actions='')=>`<div class="dochead"><div class="grow"><h1>${name}</h1><p class="fine">${sub}</p></div><div class="tools">${actions}</div></div>`;
const star=q=>icon('fav','star',s.stars[q.id]?'取消收藏':'收藏此题',q.id,s.stars[q.id]?'fav':'');
function grades(q){return `<span class="fine">掌握程度</span>${[1,2,3].map(n=>`<button class="grade ${s.grades[q.id]===n?'on':''}" data-act="grade" data-v="${q.id}" data-n="${n}" style="--g:var(--${tones[n]})" aria-pressed="${s.grades[q.id]===n}">${labels[n]}</button>`).join('')}<span class="grow"></span>${btn('hide','收起答案'+I('up','sm'),'quiet',q.id)}`}
const shown=q=>`<div class="prose answer">${q.a}</div><div class="grades">${grades(q)}</div>`;
function question(q,open){return `<section class="box q" id="q${q.id}" data-id="${q.id}"><div class="qhead"><h2>${q.h}</h2><div class="qActions">${editButton('q'+q.id)}${star(q)}</div></div><div class="body">${open?shown(q):btn('show',I('eye')+'查看答案','reveal',q.id)}</div></section>`}
function images(){all('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic])}
function doc(){
 const d=docs[idx];
 main.innerHTML=bankBar()+`<div class="readingLayout">${outlineView()}<div class="reader">${wrapTitle(esc(d.title),`${d.qs.length} 道题　·　已掌握 <b id="master">${done(d)}</b> 题`,`<div class="switch">${btn('read',I('book')+'阅读',s.recite?'':'on','0')}${btn('read',I('eye')+'背诵',s.recite?'on':'','1')}</div>${editButton('d'+idx,'编辑专题',true)}${icon('random','shuffle','本章随机抽题','doc')}`)}
 <div id="chapterIntro">${introMarkup(d)}</div>
 ${d.qs.map(q=>question(q,!s.recite)).join('')}<div class="spread">${idx?btn('doc',I('left')+'上一篇','outline',idx-1):btn('go','返回题库','outline','bank')}${idx<27?btn('doc','下一篇'+I('arr'),'primary',idx+1):btn('go','查看进度','primary','stats')}</div></div></div>${icon('up','top','回到顶部','','sidebtn')}`;
 images()
}
const empty=(i,t,p)=>`<div class="empty">${I(i)}<h3>${t}</h3><p>${p}</p>${btn('go','浏览八股题库','outline','bank')}</div>`;
const tag=q=>`<small style="color:var(--${tones[s.grades[q.id]||0]})">${labels[s.grades[q.id]||0]}</small>`;
function row(q){return btn('jump',`<div class="grow"><small>${esc(docs[q.i].name)}</small><b>${esc(q.t)}</b></div>${tag(q)}${I('right','sm')}`)}
function review(){
 const fav=page==='star',list=fav?favs():revisit(),qs=filter?list.filter(q=>s.grades[q.id]===filter):list;
 main.innerHTML=bankBar()+`<div class="reader">${wrapTitle(pages[page],list.length+' 道题',list.length?btn('random',I('shuffle')+'随机抽题','primary',page):'')}${!fav&&list.length?`<div class="tabs spaced">${[0,1,2].map(n=>btn('filter',n?labels[n]:'全部',filter===n?'on':'',n)).join('')}</div>`:''}<div class="box results">${qs.length?qs.map(q=>row(q).replace('data-v=""','data-v="'+q.id+'"')).join(''):empty(page,fav?'还没有收藏题目':'暂无待复习题目',fav?'点击题目旁的星标，把重点题目放在这里。':'标记为“未掌握”或“模糊”的题目会出现在这里。')}</div></div>`
}
function stats(){
 const seen=questions.filter(q=>s.seen[q.id]).length;
 main.innerHTML=bankBar()+wrapTitle('学习进度',`已浏览 ${seen} / ${questions.length} 道题　·　掌握率 ${ratio(count(questions,3),questions.length)}%`,btn('backup',I('save')+'备份数据','outline'))+`${statsBar()}<div class="stats">${[3,2,1,0].map(n=>`<div class="box"><small>${n?labels[n]:'未标记'}</small><b style="color:var(--${tones[n]})">${count(questions,n)}</b></div>`).join('')}</div>`+['Agent','后端'].map(c=>`<section class="box"><div class="spread"><h3>${c}</h3><small>已掌握 / 总题数</small></div>${docs.filter(d=>d.cat===c).map(d=>btn('doc',`<span>${esc(d.name)}</span>${track(ratio(done(d),d.qs.length))}<small>${done(d)} / ${d.qs.length}</small>`,'statrow',d.i)).join('')}</section>`).join('')
}
function practice(){
 const q=quiz[pos],d=docs[q.i];
 main.innerHTML=`<div class="reader">${wrapTitle('随机抽题',`${d.cat}　/　${esc(d.name)}`,btn('end','结束练习','outline'))}
 <div class="row spaced">${track(ratio(pos+1,quiz.length))}<small>${pos+1} / ${quiz.length}</small></div>${question(q,revealed.has(q.id))}<div class="spread">${pos?btn('prev',I('left')+'上一题','outline'):'<span></span>'}${btn('next',(pos+1<quiz.length?'下一题':'完成练习')+I('arr'),'primary')}</div></div>`;images();s.seen[q.id]=true;save();record('q'+q.id)
}
function pools(){
 const a={all:['全部题库',questions],Agent:['Agent',questions.filter(q=>q.i<11)],backend:['后端',questions.filter(q=>q.i>=11)],star:['我的收藏',favs()],clock:['待复习',revisit()]};
 if(page==='doc')a.doc=[docs[idx].name,docs[idx].qs];
 return a
}
function random(scope){
 const p=pools();
 if(page==='bank'&&scope==='all')scope=cat==='Agent'?'Agent':'backend';
 popup('随机抽题',`<div class="spaced"><label>抽题范围　<select id="range">${Object.entries(p).filter(([,v])=>v[1].length).map(([k,[n,qs]])=>`<option value="${k}" ${scope===k?'selected':''}>${esc(n)} · ${qs.length} 题</option>`).join('')}</select></label></div><div class="spaced"><label>每轮题量　<select id="amount"><option value="5">5 题</option><option selected value="10">10 题</option><option value="20">20 题</option><option value="999">全部</option></select></label></div><p class="fine spaced">每轮不重复，题量不足时抽取全部。先试着回答，再查看原文。</p>${btn('begin','开始练习'+I('arr'),'primary')}`)
}
function begin(){
 const list=[...pools()[$('#range').value][1]];
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 quiz=list.slice(0,+$('#amount').value);pos=0;revealed.clear();origin={page,idx,y:scrollY};go('quiz')
}
function finish(){
 main.innerHTML=`<div class="reader">${wrapTitle('本轮练习',`已查看 ${revealed.size} / ${quiz.length} 道答案　·　当前已掌握 ${count(quiz,3)} 题`,btn('end','返回','outline')+btn('again',I('shuffle')+'再练一遍','primary'))}<div class="results box">${quiz.map(q=>row(q).replace('data-v=""','data-v="'+q.id+'"')).join('')}</div></div>`;scrollTo(0,0)
}


