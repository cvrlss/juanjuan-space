import { $, byId, count, esc, ico, icon, questions, s } from "./app.js";
import { commit, findItem, hub } from "./space.js";
import { cc, docs } from "./services/model";
import { courseLog } from "./course.js";
import { algoLabel, algoLog } from "./algo.js";
function resumeLabel(){
 const id=hub.log[0]?.id;
 let label;
 if(algoLog(id))label=algoLabel(+id.slice(4));
 else if(courseLog(id))label=cc.units[+id.slice(3)].title;
 else if(id&&findItem(id))label=findItem(id).title;
 else if(id?.startsWith('q'))label=docs[byId[id.slice(1)].i].name;
 else if(s.last)label=docs[byId[s.last].i].name;
 return label?`<span class="last cut">${esc(label)}</span>`:''
}
function sectionTitle(t,pic){return `<h2>${t}</h2>`}
function statsBar(){
 const counts=[3,2,1,0].map(n=>count(questions,n)),total=questions.length;
 return `<div class="confidence" aria-hidden="true">${counts.map((v,i)=>`<i style="width:${100*v/total}%;background:var(--${['green','orange','red','track'][i]})"></i>`).join('')}</div>`
}


Object.assign(ico,{play:'M7 4l12 8-12 8Z',pause:'M8 5v14M16 5v14'});
let localMotion;
function motionOff(){return localMotion??hub.still??matchMedia('(prefers-reduced-motion: reduce)').matches}
function motionButton(){return icon('motion',motionOff()?'play':'pause',motionOff()?'播放首页动效':'暂停首页动效','','playScene')}
function toggleMotion(){
 const value=!motionOff();
 localMotion=commit(h=>h.still=value)?undefined:value;
 $('.welcome').classList.toggle('still',value);
 $('.playScene').outerHTML=motionButton();$('.playScene').focus({preventScroll:true})
}


export { motionButton, motionOff, resumeLabel, sectionTitle, statsBar, toggleMotion };
