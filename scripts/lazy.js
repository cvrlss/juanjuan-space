// Web edition only. Keep descriptors in the catalog, attach original values
// on first use. References in quizzes, history and the editor remain stable.
const resources=__RESOURCES__, available=new Set(), transfers=new Map();
let markdown, searchText={}, searchTimer, searchFailed=false;
function hydrate(values){
 for(const [id,fields] of Object.entries(values)){
  const item=bookFields.get(id);
  for(const [field,text] of Object.entries(fields)){
   if(field==='heading')byId[id.slice(1)].heading=text;
   else item.fields[field].text=text
  }
  item.write(revisionValues(id))
 }
}
function fetchPart(key){
 if(available.has(key))return Promise.resolve();
 if(transfers.has(key))return transfers.get(key);
 const url=resources[key];
 const job=(async()=>{
  if(Object.hasOwn(resources.integrity,key)){
   const script=new Promise((resolve,reject)=>{
    const tag=document.createElement('script');
    tag.integrity=resources.integrity[key];tag.src=url;
    const timer=setTimeout(()=>{tag.remove();reject(Error('timeout'))},25000);
    tag.onload=()=>{clearTimeout(timer);resolve()};
    tag.onerror=()=>{clearTimeout(timer);tag.remove();reject(Error('markdown'))};
    document.head.append(tag)
   });
   await Promise.all([script,key==='rich'?fetchPart('md'):null]);
   if(key==='md')markdown=window.markdownit({html:false,breaks:true})
  }else{
   const control=new AbortController(),timer=setTimeout(()=>control.abort(),key==='search'?60000:25000);
   try{
    const res=await fetch(url,{signal:control.signal,mode:'same-origin',cache:'force-cache'});
    if(!res.ok||!res.headers.get('content-type')?.includes('application/json'))throw Error('resource');
    const payload=await res.json();
    if(key==='search')searchText=payload;
    else hydrate(payload)
   }finally{clearTimeout(timer)}
  }
  available.add(key)
 })().finally(()=>transfers.delete(key));
 transfers.set(key,job);
 return job
}
// Use a second dialog so that a failed request never destroys the current
// search, editor or quiz. A cancelled response may populate the cache only.
const loading=document.createElement('dialog');
loading.id='partLoad';
loading.setAttribute('aria-label','加载学习内容');
document.body.append(loading);
let ticket=0;
// In the short window before the spinner appears, a new action supersedes
// the previous one, including navigation to an already cached page.
document.addEventListener('click',e=>{
 if(!loading.open&&e.target.closest('[data-act]'))ticket++
},true);
document.addEventListener('keydown',e=>{
 if(!loading.open&&(e.key==='Escape'||(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'))ticket++
},true);
function stopPart(){ticket++;loading.close()}
loading.oncancel=e=>{e.preventDefault();stopPart()};
function waitForPart(key,label,resume){
 if(!key||available.has(key))return false;
 const id=++ticket;
 loading.innerHTML='<div role="status"><strong></strong><p>正在加载内容…</p></div><div class="row"><button class="outline">取消</button><button class="primary" hidden>重试</button></div>';
 loading.querySelector('strong').textContent=label;
 const [cancel,retry]=loading.querySelectorAll('button');
 cancel.onclick=stopPart;
 retry.onclick=()=>waitForPart(key,label,resume);
 const show=()=>{if(!loading.open)loading.showModal()};
 const timer=setTimeout(()=>{if(id===ticket)show()},180);
 fetchPart(key).then(()=>{
  clearTimeout(timer);
  if(id!==ticket)return;
  loading.close();resume()
 },()=>{
  clearTimeout(timer);
  if(id!==ticket)return;
  loading.querySelector('p').textContent='内容加载失败，请检查网络后重试。';
  retry.hidden=false;show()
 });
 return true
}
function editPart(key){
 const n=key.slice(1).split('-')[0];
 if(isAlgoEdit(key))return 'algo-'+n;
 if(key[0]==='r')return 'review';
 return ('su'.includes(key[0])?'course-':'bank-')+n
}
function requestSearch(input){
 clearTimeout(searchTimer);
 const el=$('#info'),box=$('.find:not(.ccFind)');
 if(!input||available.has('search'))return;
 if(searchFailed){
  el.append(' · 正文未加载 ');
  const retry=document.createElement('button');
  retry.textContent='重试';retry.className='quiet blue';
  retry.onclick=()=>{searchFailed=false;hits()};el.append(retry);return
 }
 el.append(' · 正在搜索全文…');
 searchTimer=setTimeout(async()=>{
  if(!modal.open||!box.isConnected)return;
  try{await fetchPart('search')}catch{searchFailed=true}
  if(modal.open&&box.isConnected&&box.value.trim().toLowerCase()===input)hits()
 },300)
}
function sectionSearch(sec,n,j){
 const key=sectionKey(n,j);
 return sec.blocks.map((b,k)=>{
  if(b.img)return b.cap;
  if(available.has('course-'+n)||Object.hasOwn(hub.edits?.[key]||{},'b'+k))return txt(b.html||'');
  return searchText[key]?.[k]||''
 }).join(' ')
}
async function portableSource(data){
 const r=await fetch(resources.portable,{mode:'same-origin'});
 if(!r.ok)throw Error();
 const source=await r.text(),marker='<script type="application/json" id="edition">{}</script>';
 if(!source.includes(marker)||!source.endsWith('</html>\n'))throw Error();
 return [source.replace(marker,()=>marker.replace('{}',()=>JSON.stringify(data).replaceAll('<','\\u003c')))]
}
