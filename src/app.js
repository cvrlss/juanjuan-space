import { nav } from "./services/navigation";
import { go, popup } from "./actions.js";
import { docs, pics } from "./services/model";
import { bankBar, record } from "./space.js";
import { statsBar } from "./decor.js";
import { editButton, introMarkup } from "./editor.js";
import { outlineView } from "./outline.js";
import {$, all, root, main, modal, ico, I, esc, btn, icon, colors, icons, tile, txt, questions, byId, labels, tones, OLD, KEY, s, ok, valid, save, toast, count, done, ratio, track, favs, revisit, pages, bankCategories, theme} from './core.js'
const wrapTitle=(name,sub,actions='')=>`<div class="dochead"><div class="grow"><h1>${name}</h1><p class="fine">${sub}</p></div><div class="tools">${actions}</div></div>`;
const star=q=>icon('fav','star',s.stars[q.id]?'取消收藏':'收藏此题',q.id,s.stars[q.id]?'fav':'');
function grades(q){return `<span class="fine">掌握程度</span>${[1,2,3].map(n=>`<button class="grade ${s.grades[q.id]===n?'on':''}" data-act="grade" data-v="${q.id}" data-n="${n}" style="--g:var(--${tones[n]})" aria-pressed="${s.grades[q.id]===n}">${labels[n]}</button>`).join('')}<span class="grow"></span>${btn('hide','收起答案'+I('up','sm'),'quiet',q.id)}`}
const shown=q=>`<div class="prose answer">${q.a}</div><div class="grades">${grades(q)}</div>`;
function question(q,open){return `<section class="box q" id="q${q.id}" data-id="${q.id}"><div class="qhead"><h2>${q.h||esc(q.t)}</h2><div class="qActions">${editButton('q'+q.id)}${star(q)}</div></div><div class="body">${open?shown(q):btn('show',I('eye')+'查看答案','reveal',q.id)}</div></section>`}
function images(){all('img[data-pic]:not([src])').forEach(el=>el.src=pics[el.dataset.pic])}
function doc(){
 const d=docs[nav.idx];
 main.innerHTML=bankBar()+`<div class="readingLayout">${outlineView()}<div class="reader">${wrapTitle(esc(d.title),`${d.qs.length} 道题　·　已掌握 <b id="master">${done(d)}</b> 题`,`<div class="switch">${btn('read',I('book')+'阅读',s.recite?'':'on','0')}${btn('read',I('eye')+'背诵',s.recite?'on':'','1')}</div>${editButton('d'+nav.idx,'编辑专题',true)}${icon('random','shuffle','本章随机抽题','doc')}`)}
 <div id="chapterIntro">${introMarkup(d)}</div>
 ${d.qs.map(q=>question(q,!s.recite)).join('')}<div class="spread">${nav.idx?btn('doc',I('left')+'上一篇','outline',nav.idx-1):btn('go','返回题库','outline','bank')}${nav.idx<docs.length-1?btn('doc','下一篇'+I('arr'),'primary',nav.idx+1):btn('go','查看进度','primary','stats')}</div></div></div>${icon('up','top','回到顶部','','sidebtn')}`;
 images()
}
const empty=(i,t,p)=>`<div class="empty">${I(i)}<h3>${t}</h3><p>${p}</p>${btn('go','浏览八股题库','outline','bank')}</div>`;
const tag=q=>`<small style="color:var(--${tones[s.grades[q.id]||0]})">${labels[s.grades[q.id]||0]}</small>`;
function row(q){return btn('jump',`<div class="grow"><small>${esc(docs[q.i].name)}</small><b>${esc(q.t)}</b></div>${tag(q)}${I('right','sm')}`)}
function review(){
 const fav=nav.page==='star',list=fav?favs():revisit(),qs=nav.filter?list.filter(q=>s.grades[q.id]===nav.filter):list;
 main.innerHTML=bankBar()+`<div class="reader">${wrapTitle(pages[nav.page],list.length+' 道题',list.length?btn('random',I('shuffle')+'随机抽题','primary',nav.page):'')}${!fav&&list.length?`<div class="tabs spaced">${[0,1,2].map(n=>btn('filter',n?labels[n]:'全部',nav.filter===n?'on':'',n)).join('')}</div>`:''}<div class="box results">${qs.length?qs.map(q=>row(q).replace('data-v=""','data-v="'+q.id+'"')).join(''):empty(nav.page,fav?'还没有收藏题目':'暂无待复习题目',fav?'点击题目旁的星标，把重点题目放在这里。':'标记为“未掌握”或“模糊”的题目会出现在这里。')}</div></div>`
}
function stats(){
 const seen=questions.filter(q=>s.seen[q.id]).length;
 main.innerHTML=bankBar()+wrapTitle('学习进度',`已浏览 ${seen} / ${questions.length} 道题　·　掌握率 ${ratio(count(questions,3),questions.length)}%`,btn('backup',I('save')+'备份数据','outline'))+`${statsBar()}<div class="stats">${[3,2,1,0].map(n=>`<div class="box"><small>${n?labels[n]:'未标记'}</small><b style="color:var(--${tones[n]})">${count(questions,n)}</b></div>`).join('')}</div>`+['Agent','后端'].map(c=>`<section class="box"><div class="spread"><h3>${c}</h3><small>已掌握 / 总题数</small></div>${docs.filter(d=>d.cat===c).map(d=>btn('doc',`<span>${esc(d.name)}</span>${track(ratio(done(d),d.qs.length))}<small>${done(d)} / ${d.qs.length}</small>`,'statrow',d.i)).join('')}</section>`).join('')
}
function practice(){
 const q=nav.quiz[nav.pos],d=docs[q.i];
 main.innerHTML=`<div class="reader">${wrapTitle('随机抽题',`${d.cat}　/　${esc(d.name)}`,btn('end','结束练习','outline'))}
 <div class="row spaced">${track(ratio(nav.pos+1,nav.quiz.length))}<small>${nav.pos+1} / ${nav.quiz.length}</small></div>${question(q,nav.revealed.has(q.id))}<div class="spread">${nav.pos?btn('prev',I('left')+'上一题','outline'):'<span></span>'}${btn('next',(nav.pos+1<nav.quiz.length?'下一题':'完成练习')+I('arr'),'primary')}</div></div>`;images();s.seen[q.id]=true;save();record('q'+q.id)
}
function pools(){
 const a={all:['全部题库',questions],Agent:['Agent',questions.filter(q=>q.i<11)],backend:['后端',questions.filter(q=>q.i>=11)],star:['我的收藏',favs()],clock:['待复习',revisit()]};
 if(nav.page==='doc')a.doc=[docs[nav.idx].name,docs[nav.idx].qs];
 return a
}
function random(scope){
 const p=pools();
 if(nav.page==='bank'&&scope==='all')scope=nav.cat==='Agent'?'Agent':'backend';
 popup('随机抽题',`<div class="spaced"><label>抽题范围　<select id="range">${Object.entries(p).filter(([,v])=>v[1].length).map(([k,[n,qs]])=>`<option value="${k}" ${scope===k?'selected':''}>${esc(n)} · ${qs.length} 题</option>`).join('')}</select></label></div><div class="spaced"><label>每轮题量　<select id="amount"><option value="5">5 题</option><option selected value="10">10 题</option><option value="20">20 题</option><option value="999">全部</option></select></label></div><p class="fine spaced">每轮不重复，题量不足时抽取全部。先试着回答，再查看原文。</p>${btn('begin','开始练习'+I('arr'),'primary')}`)
}
function begin(){
 const list=[...pools()[$('#range').value][1]];
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 nav.quiz=list.slice(0,+$('#amount').value);nav.pos=0;nav.revealed.clear();nav.origin={page:nav.page,idx:nav.idx,y:scrollY};go('quiz')
}
function finish(){
 main.innerHTML=`<div class="reader">${wrapTitle('本轮练习',`已查看 ${nav.revealed.size} / ${nav.quiz.length} 道答案　·　当前已掌握 ${count(nav.quiz,3)} 题`,btn('end','返回','outline')+btn('again',I('shuffle')+'再练一遍','primary'))}<div class="results box">${nav.quiz.map(q=>row(q).replace('data-v=""','data-v="'+q.id+'"')).join('')}</div></div>`;scrollTo(0,0)
}



export { $, I, KEY, OLD, all, bankCategories, begin, btn, byId, colors, count, doc, done, empty, esc, favs, finish, grades, ico, icon, images, main, modal, ok, pages, practice, question, questions, random, ratio, review, revisit, row, s, save, shown, star, stats, tag, theme, tile, toast, track, txt, valid, wrapTitle };
