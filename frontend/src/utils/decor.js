import {$,ico,icon} from './dom.js'
import {commit,hub} from '../stores/workspace.js'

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


export { motionButton, motionOff, toggleMotion };
