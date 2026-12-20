import {$, btn, modal} from '../utils/dom.js'
import {problem} from '../stores/workspace.js'
import { form } from "./modules.js";
import { site } from "../services/publish";
import { offline } from "../stores/content";
import {siteRequest} from '../api/client'
function accountLine(){
 if(offline)return '';
 return '<div class="spread spaced" id="accountLine"><span>'+(site.owner?'站长 · admin':'站长管理')+'</span><div class="row">'+(site.owner?btn('password','修改密码','quiet')+btn('logout','退出','outline'):btn('login','站长登录','outline'))+'</div></div>'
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
 <p class="fine spaced">${changing?'修改后需要在所有设备重新登录。':'仅站长可修改公开内容。私人笔记、进度和草稿不会上传。请在自己的设备上登录，用完后退出。'}</p>`,changing?'确认修改':'登录',async fd=>{
  const f=$('#editor'),name=fd.get('username').trim();
  if(changing&&fd.get('next')!==fd.get('confirm'))return problem('两次输入的新密码不一致。');
  f.inert=true;const b=f.querySelector('[type=submit]'),label=b.textContent;b.textContent='验证中…';
  try{
   const proof=await passProof(fd.get('password'));
   const next=changing?await passProof(fd.get('next')):undefined;
   await siteRequest(changing?'password':'login',{name,proof,next});
   modal.dataset.dirty='';location.reload()
  }catch(e){f.inert=false;b.textContent=label;problem(e.message)}
 });
 $('#editor').classList.add('accountForm')
}
async function siteLogout(){
 try{await siteRequest('logout',{});location.reload()}catch(e){alert(e.message)}
}
export { accountForm, accountLine, siteLogout };
