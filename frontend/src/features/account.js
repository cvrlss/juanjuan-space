import {profile} from '../stores/profile.js'
import {$, btn, modal} from '../utils/dom.js'
import {problem} from '../stores/workspace.js'
import { form } from "./modules.js";
import { site } from "../services/publish";
import { offline } from "../stores/content";
import {siteRequest} from '../api/client'
import {hasCopies,clearCopies} from '../services/postRecovery'
function accountLine(){
 if(offline)return '';
 const usage=site.owner&&profile.estimate?.()
 const summary=usage?'<p class="fine capacity">个人同步用量约 '+usage.label+'。题库草稿和外观设置仅保存在本机。</p>':''
 const sync=site.owner?'<div class="row wrap fine"><span role="status">个人记录 · '+profile.status+'</span>'+btn('syncNow','立即同步','quiet')+(profile.merge?btn('mergeGuest','合并本机旧记录','quiet'):'')+'</div>':''
 return '<div id="accountLine"><div class="spread spaced"><span>'+(site.owner?'站长 · admin':'站长管理')+'</span><div class="row">'+(site.owner?btn('password','修改密码','quiet')+btn('logout','退出','outline'):btn('login','站长登录','outline'))+'</div></div>'+sync+summary+'</div>'
}
// v1 used the original identifier in the password salt. Keep it stable across login renames.
async function passProof(password){
 const bytes=new TextEncoder(),key=await crypto.subtle.importKey('raw',bytes.encode(password),'PBKDF2',false,['deriveBits']);
 const result=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes.encode('juanjuan.bond:owner:v1:juan-admin'),iterations:600000},key,256);
 return [...new Uint8Array(result)].map(n=>n.toString(16).padStart(2,'0')).join('')
}
function accountForm(changing=false){
 form(changing?'修改密码':'站长登录',`<label>账号<input name="username" autocomplete="username" required maxlength="60" value="admin" ${changing?'readonly':'autofocus'}></label>
 <label>${changing?'当前密码':'密码'}<input type="password" name="password" required autocomplete="current-password" maxlength="256"></label>
 ${changing?'<label>新密码<input type="password" name="next" minlength="12" maxlength="256" autocomplete="new-password" required placeholder="至少 12 位"></label><label>确认新密码<input type="password" name="confirm" required autocomplete="new-password"></label>':''}
 <p class="fine spaced">${changing?'修改后需要在所有设备重新登录。':'登录后自动同步个人足迹、收藏、进度、计划和笔记，仅自己可见。访客旧记录可在设置里单独合并。随笔和项目可保存私密草稿，主动发布后访客可见。'}</p>`,changing?'确认修改':'登录',async fd=>{
  const f=$('#editor'),name=fd.get('username').trim();
  if(changing&&fd.get('next')!==fd.get('confirm'))return problem('两次输入的新密码不一致。');
  f.inert=true;const b=f.querySelector('[type=submit]'),label=b.textContent;b.textContent='验证中…';
  try{
   const proof=await passProof(fd.get('password'));
   const next=changing?await passProof(fd.get('next')):undefined;
   if(changing)await beforeExit()
   await siteRequest(changing?'password':'login',{name,proof,next});
   if(changing)endSession()
   modal.dataset.dirty='';location.reload()
  }catch(e){f.inert=false;b.textContent=label;problem(e.message)}
 });
 $('#editor').classList.add('accountForm')
}
async function beforeExit(){
 if(hasCopies()&&!confirm('此浏览器还有随笔或项目暂存。退出后将清除本机暂存，已保存的私密草稿不受影响。确认继续？'))throw Error('已取消')
 if(profile.flush&&!await profile.flush()&&!confirm('仍有记录待同步，会保留在本机，重新登录后重试。确认继续？'))throw Error('已取消')
}
function endSession(){
 profile.stop?.()
 try{clearCopies()}catch{alert('无法清理本机暂存，请在浏览器中检查网站存储。')}
 try{localStorage.setItem('jj.signedOut',String(Date.now()))}catch{}
}
if(!offline)window.addEventListener('storage',e=>{
 if(e.key==='jj.signedOut'&&site.owner){profile.stop?.();location.reload()}
})
async function siteLogout(){
 try{await beforeExit();await siteRequest('logout',{});endSession();location.reload()}catch(e){alert(e.message)}
}
export { accountForm, accountLine, siteLogout };
