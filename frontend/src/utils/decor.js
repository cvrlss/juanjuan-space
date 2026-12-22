import {byId, s} from '../stores/study.js'
import {$, esc, ico, icon} from './dom.js'
import {commit, findItem, hub} from '../stores/workspace.js'
import { cc, docs } from "../stores/content";
import { courseLog } from "../stores/course.js";
import { algoLabel, algoLog } from "../stores/algorithm.js";
function resumeLabel(){
 const id=hub.log[0]?.id;
 let label;
 if(algoLog(id))label=algoLabel(+id.slice(4));
 else if(courseLog(id))label=cc.units[+id.slice(3)].title;
 else if(id&&findItem(id))label=findItem(id).title;
 else if(id?.startsWith('q')&&byId[id.slice(1)])label=docs[byId[id.slice(1)].i].name;
 else if(byId[s.last])label=docs[byId[s.last].i].name;
 return label?`<span class="last cut">${esc(label)}</span>`:''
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


export { motionButton, motionOff, resumeLabel, toggleMotion };
