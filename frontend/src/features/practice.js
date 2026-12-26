import {nav} from '../router/navigation'
import {go,popup} from '../router/actions.js'
import {docs} from '../stores/content'
import {questions, favs, revisit, gradeOf, labels} from '../stores/study.js'
import {site} from '../services/publish'
import {$, I, btn, esc, toast} from '../utils/dom.js'

function pools(){
 const a={all:['全部题库',questions],Agent:['Agent',questions.filter(q=>docs[q.i].cat==='Agent')],backend:['后端',questions.filter(q=>docs[q.i].cat==='后端')],star:['我的收藏',favs()],clock:['待复习',revisit()]};
 if(nav.page==='clock'&&nav.filter)a.filtered=[labels[nav.filter],a.clock[1].filter(q=>gradeOf(q)===nav.filter)]
 if(nav.page==='doc')a.doc=[docs[nav.idx].name,docs[nav.idx].qs];
 return a
}
function random(scope){
 if(!site.ready&&!site.failed)return toast('正在核对题库，请稍候')
 const p=pools();
 if(scope==='clock'&&p.filtered)scope='filtered'
 if(p[scope]&&!p[scope][1].length)return toast('当前范围没有可练习的题目')
 if(nav.page==='bank'&&scope==='all')scope=nav.cat==='Agent'?'Agent':'backend';
 popup('随机抽题',`<div class="spaced"><label>抽题范围　<select id="range">${Object.entries(p).filter(([,v])=>v[1].length).map(([k,[n,qs]])=>`<option value="${k}" ${scope===k?'selected':''}>${esc(n)} · ${qs.length} 题</option>`).join('')}</select></label></div><div class="spaced"><label>每轮题量　<select id="amount"><option value="5">5 题</option><option selected value="10">10 题</option><option value="20">20 题</option><option value="999">全部</option></select></label></div><p class="fine spaced">每轮不重复，题量不足时抽取全部。先试着回答，再查看原文。</p>${btn('begin','开始练习'+I('arr'),'primary')}`)
}
function begin(){
 const list=[...(pools()[$('#range').value]?.[1]||[])];
 if(!list.length)return toast('当前范围没有可练习的题目')
 for(let i=list.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 nav.quiz=list.slice(0,+$('#amount').value);nav.pos=0;nav.revealed.clear();nav.viewed.clear();nav.origin={page:nav.page,idx:nav.idx,y:scrollY};go('quiz')
}

export {random,begin}
