import {$, I, ico} from './dom.js'
import {art} from '../stores/content'
import {motionButton} from './decor.js'
// The art is rendered from original meshes and embedded by build.py.
Object.assign(ico,{
 rotate:'M8 9.5C4.5 10 2 11.5 2 14c0 3 4.5 5 10 5s10-2 10-5c0-2.6-2.5-4.1-6.6-4.7M13 6l3 3-3 3',
 dice:'M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM7.5 7.5h.2v.2h-.2zm4.5 4.5h.2v.2H12zm4.5 4.5h.2v.2h-.2z',
 top:'M5 4h14M12 21V8m-6 6 6-6 6 6'
});
function printArt(which,wide=false){
 const i=which==='bank'?0:which==='algo'?2:1;
 return `<span class="objectArt object${i} ${wide?'fullArt':''}" aria-hidden="true">
 <svg viewBox="0 0 260 202" fill="none"><g stroke="currentColor" stroke-width=".85">
 <ellipse cx="134" cy="102" rx="119" ry="59" transform="rotate(-28 134 102)"/>
 <ellipse cx="134" cy="102" rx="134" ry="73" stroke-dasharray="2 6" transform="rotate(-28 134 102)"/></g>
 <g fill="currentColor"><circle cx="221" cy="32" r="3.8"/><circle cx="33" cy="145" r="3"/>
 <path d="M44 37q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9M225 128q1 7 7 8-6 1-7 8-1-7-7-8 6-1 7-8"/></g></svg>
 <img loading="lazy" decoding="async" draggable="false" alt="" width="560" height="560" src="${art.cover[i]}"></span>`
}
function skyDrawing(){
 const stars=[[66,211,10],[122,94,19],[158,66,7],[401,61,14],[466,168,17],[447,332,8],[92,312,7]];
 const dust=[[175,332],[61,166],[149,313],[118,365],[192,57],[430,81],[394,108],[479,242],[458,303],[374,357],[64,257],[402,299],[56,126],[147,144],[484,114],[109,64],[205,110],[452,205],[84,280],[242,28],[359,60],[101,190],[349,314]];
 return `<svg class="skyDrawing" viewBox="0 0 550 400" aria-hidden="true" fill="none">
 <g stroke="currentColor" stroke-width=".9" opacity=".32"><ellipse cx="277" cy="211" rx="234" ry="91" transform="rotate(-18 277 211)"/>
 <ellipse cx="277" cy="211" rx="254" ry="121" stroke-dasharray="2.3 7.5" transform="rotate(-18 277 211)"/></g>
 <g fill="currentColor">${dust.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${.7+i%4*.42}" opacity="${.28+i%3*.18}"/>`).join('')}
 <circle cx="59" cy="292" r="4"/><circle cx="473" cy="116" r="5.5"/></g>
 ${stars.map(([x,y,r],i)=>`<g transform="translate(${x} ${y}) scale(${r/14})"><path class="twinkle" style="animation-delay:-${i*1.27}s" fill="${i%3===1?'var(--honey)':'currentColor'}" d="M0 -14C1.7 -4 3.5 -2 12 0C3.7 1.8 1.4 4 0 14C-1.6 4 -3.5 1.9 -12 0C-3.5 -1.8 -1.6 -4 0 -14Z"/></g>`).join('')}</svg>`
}
// The first turn frame is already sized for the compact mobile illustration.
let viewAngle=matchMedia('(max-width: 620px)').matches&&art.cat.length>1?1:0;
function catRoom(){
 return `<div class="kitRoom">${skyDrawing()}
 <div class="pawShadow"></div>
 <button type="button" id="kitten" aria-label="拖动旋转卷卷，左右键旋转，点击或按回车回到正面" title="拖动旋转，点击回正">
 <img fetchpriority="high" decoding="async" src="${art.cat[viewAngle]}" width="900" height="900" alt="戴圆眼镜、抱着紫色书的毛绒橘猫" draggable="false"></button>
 <div class="turnHelp">${I('rotate','sm')}<span>拖动旋转</span></div>${motionButton()}</div>`
}
// Decode additional angles only on interaction. Keep a small sliding cache.
const priorAngles=new Map();
function preloadTurn(i){
 if(priorAngles.has(i))return priorAngles.get(i);
 const frame=new Image();frame.decoding='async';frame.src=art.cat[i];
 priorAngles.set(i,frame);
 if(priorAngles.size>15)priorAngles.delete(priorAngles.keys().next().value);
 return frame
}
function bindKit(){
 const stage=$('#kitten');if(!stage)return;
 const total=art.cat.length,wrap=n=>(n%total+total)%total;
 let active=null,queued=0,lastX=0,start=0,dragged=false;
 function show(n){
  const i=wrap(Math.round(n));
  if(i===viewAngle)return;
  const delta=wrap(i-viewAngle)>total/2?-1:1;
  viewAngle=i;
  if(!queued)queued=requestAnimationFrame(()=>{
   queued=0;if(!stage.isConnected)return;
   const frame=preloadTurn(viewAngle);
   stage.firstElementChild.src=frame.src;
   preloadTurn(wrap(viewAngle+delta));preloadTurn(wrap(viewAngle+2*delta))
  })
 }
 stage.onpointerdown=e=>{
  if(e.button!==0||active!==null)return;
  active=e.pointerId;stage.setPointerCapture(active);lastX=e.clientX;start=viewAngle;dragged=false;stage.classList.add('holding');
  preloadTurn(wrap(start-1));preloadTurn(wrap(start+1))
 };
 stage.onpointermove=e=>{
  if(e.pointerId!==active)return;
  const dx=e.clientX-lastX;
  if(Math.abs(dx)>3)dragged=true;
  if(dragged)show(start-dx*total/(stage.clientWidth*1.24))
 };
 stage.onlostpointercapture=stage.onpointercancel=()=>{active=null;stage.classList.remove('holding')};
 stage.onclick=e=>{if(!dragged||e.detail===0)show(0);dragged=false};
 stage.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
  e.preventDefault();show(e.key==='Home'?0:viewAngle+(e.key==='ArrowLeft'?3:-3))
 }
}
export {bindKit,catRoom,printArt}
