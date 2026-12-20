// Static reading starts immediately. A revision contains only the edited fields of one entry.
const site=window.jjSite={owner:false,published:{},versions:{},publish:publishEntry};
async function siteRequest(path,body,method=body?'POST':'GET'){
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),30000);
 try{
  const r=await fetch('/api/'+path,{method,headers:{'X-Juan':'1','Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:ctl.signal});
  if(!r.headers.get('Content-Type')?.includes('application/json'))throw Error('暂时无法连接网站，请稍后重试。');
  const result=await r.json();
  if(!r.ok)throw Error(({credentials:'账号或密码不正确。',session:'登录已过期，请关闭并保留草稿，重新登录。',rate:'尝试次数过多，请十分钟后再试。',conflict:'其他设备已更新此项。草稿已保留，请刷新核对后再保存。',size:'内容过长，请精简后保存。',format:'内容格式有误，请检查后重试。'})[result.error]||'暂时无法连接网站，请稍后重试。');
  return result
 }catch(e){if(e.name==='AbortError'||e instanceof TypeError)throw Error('网络异常，请刷新核对是否已保存。');throw e}
 finally{clearTimeout(timer)}
}
async function checkLibrary(){
 const {owner,items}=await siteRequest('library');
 const changes={},versions={};
 for(const [id,rev,record] of items){
  if(!bookFields.has(id))continue;
  verifyEdits({[id]:record},true);
  changes[id]=record;versions[id]=rev
 }
 site.published=changes;site.versions=versions;site.owner=owner===true;
 Object.assign(edition,changes);applyEdits(hub.edits,Object.keys(changes));
 document.documentElement.classList.toggle('canEdit',site.owner);
 if(items.length&&!modal.open){
  if(page==='home'){if(items.some(([, ,v])=>v.title))home()}
  else if(['bank','course','algo','star','journal','clock'].includes(page)&&!document.activeElement?.matches('input,textarea,select')){
   const y=scrollY;go(page);scrollTo(0,y)
  }
 }
 if($('#accountLine'))$('#accountLine').outerHTML=accountLine()
}
let checking;
function startLibrary(){
 if(!checking)checking=checkLibrary().catch(()=>{
  site.failed=true;checking=null;
  if($('#accountLine'))$('#accountLine').outerHTML=accountLine();
  toast('网站更新暂时未加载，当前显示本地版本')
 });
 return checking
}
async function publishEntry(key,fields){
 if(!site.owner)throw Error('请先登录站长账号。');
 verifyEdits({[key]:fields},true);
 if(JSON.stringify(fields)===JSON.stringify(site.published[key]||{}))return true;
 const {rev}=await siteRequest('edit',{key,version:site.versions[key]||0,fields},'PUT');
 site.published[key]=fields;site.versions[key]=rev;edition[key]=fields;
 if(hub.edits?.[key]&&!(key.startsWith('z')&&algoRecord(key.slice(1)).note)){
  if(!commit(h=>delete h.edits[key])){delete hub.edits[key];alert('网站已保存，本机旧修改未清理。请备份后刷新。')}
 }
 applyEdits(hub.edits,[key]);
 return true
}
function accountLine(){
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