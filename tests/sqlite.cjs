// Exercise the ECS database adapter and the real application without a remote
// account, network access or a copy of a working database.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const {chromium}=require('./browse.cjs')
const url='https://local-juanjuan.test/'
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto')
const errors=[]
async function newPage(context){
 const p=await context.newPage()
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e))
 p.act=async (act,v)=>p.locator('[data-act="'+act+'"]'+(v==null?'':'[data-v="'+v+'"]')+':visible').first().click()
 p.ready=async()=>{await p.locator('.reader [role=status]').waitFor({state:'detached'});await p.waitForLoadState('networkidle')}
 await p.goto(url,{waitUntil:'networkidle'})
 await p.act('go','home')
 await p.waitForSelector('#plan')
 return p
}

function migrated(openSite,dbpath){
 const latest=13
 const db=new DatabaseSync(dbpath)
 const ending='避免创建不需要的 Bean。'
 const tail='</p></li></ul></aside>'
 const old={body:'<aside><ul><li><p>'+ending+'件满足时（类路径存在指定类、用户未自定义相关Bean）才加载自动配置，避免不必要的Bean创建'+tail}
 const insert=db.prepare('INSERT INTO site_edits VALUES(?,?,?,1)')
 const read=()=>db.prepare("SELECT rev,fields FROM site_edits WHERE id='q19-6'").get()
 // Rehearse the live v1 upgrade, including records still in the WAL.
 db.exec("PRAGMA journal_mode=WAL; DROP TABLE site_posts; PRAGMA user_version=1")
 db.prepare('INSERT INTO site_learning VALUES(1,12,?)').run(JSON.stringify({'grades/11-0':3,'stars/11-0':true,title:'已保存的标题'}))
 db.exec("INSERT INTO site_sessions VALUES('fixture',10); INSERT INTO site_throttle VALUES('example',1,20)")
 insert.run('q19-6',4,JSON.stringify(old))
 const prior=()=>fs.readdirSync(path.dirname(dbpath)).filter(x=>x.startsWith(path.basename(dbpath)+'.pre-v'+latest+'-')&&x.endsWith('.bak'))
 openSite(dbpath).close()
 assert.equal(prior().length,1)
 const file=path.join(path.dirname(dbpath),prior()[0])
 if(process.platform!=='win32')assert.equal(fs.statSync(file).mode&0o077,0)
 const snapshot=new DatabaseSync(file,{readOnly:true})
 try{
  assert.equal(snapshot.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
  assert.equal(snapshot.prepare('PRAGMA user_version').get().user_version,1)
  assert.equal(snapshot.prepare("SELECT name FROM sqlite_master WHERE name='site_posts'").get(),undefined)
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
  for(const table of ['site_owner','site_learning','site_edits','site_sessions','site_throttle']){
   const rows=conn=>conn.prepare('SELECT * FROM '+table).all()
   assert.equal(rows(snapshot).length,1)
   assert.deepEqual(rows(snapshot),rows(db))
  }
 }finally{snapshot.close()}
 openSite(dbpath).close()
 assert.equal(prior().length,1)
 // Rehearse v2 with the repeat-delivery answer saved over the ordering card.
 const layout={plan:[['drop','20-4']],titles:{},bodies:{}}
 const replacement={title:'什么是消息重复消费？如何保证消息的幂等性？',body:'<aside><p>保留我的新版答案</p></aside>'}
 const mq=()=>db.prepare("SELECT id,rev,fields FROM site_edits WHERE id IN ('b20','q20-4','q20-5') ORDER BY id")
  .all().map(row=>[row.id,row.rev,JSON.parse(row.fields)])
 insert.run('b20',1,JSON.stringify(layout))
 insert.run('q20-4',2,JSON.stringify({body:'<p>原重复消费答案</p>'}))
 insert.run('q20-5',2,JSON.stringify(replacement))
 const original=mq()
 for(const key of ['b20','q20-4','q20-5']){
  db.prepare('UPDATE site_edits SET rev=rev+1 WHERE id=?').run(key)
  db.exec('PRAGMA user_version=2')
  const newer=mq()
  openSite(dbpath).close()
  assert.deepEqual(mq(),newer,'Respect intervening edits to '+key)
  db.prepare('UPDATE site_edits SET rev=rev-1 WHERE id=?').run(key)
 }
 assert.deepEqual(mq(),original)
 db.exec('PRAGMA user_version=2')
 openSite(dbpath).close()
 const repaired=[['b20',2,{...layout,plan:[]}],['q20-4',3,replacement],['q20-5',3,{}]]
 assert.deepEqual(mq(),repaired)
 assert.equal(read().rev,4)
 openSite(dbpath).close()
 assert.deepEqual(mq(),repaired)
 console.log('Upgrade passed: restore MQ ordering card, keep replacement verbatim, skip newer edits')
 // A matching JUC question number and revision alone cannot identify a body.
 const edited={title:'保留标题',body:'<aside class="info"><p>独立编辑的答案</p></aside>'}
 for(const [key,rev] of [['q14-1',1],['q14-2',2],['q14-7',1],['q14-17',2]])insert.run(key,rev,JSON.stringify(edited))
 const juc=()=>db.prepare("SELECT * FROM site_edits WHERE id LIKE 'q14-%' ORDER BY id").all()
 const custom=juc()
 db.exec('PRAGMA user_version=3')
 openSite(dbpath).close()
 assert.deepEqual(juc(),custom)
 assert.deepEqual(mq(),repaired)
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 for(const key of ['q15-1','q15-3','q15-4','q15-7','q16-22','q17-1']){
  insert.run(key,key==='q16-22'?2:1,JSON.stringify(edited))
 }
 const edits=()=>db.prepare('SELECT * FROM site_edits ORDER BY id').all()
 const before=edits()
 db.exec('PRAGMA user_version=4')
 openSite(dbpath).close()
 assert.deepEqual(edits(),before,'Keep independent edits even when the revision number matches')
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 // Exercise a real v5 Java revision, a changed body and a newer save.
 const java=`import java.util.*;
class Solution {
    public int findKthLargest(int[] nums, int k) {
    PriorityQueue<Integer> queue = new PriorityQueue<>();
    for (int num : nums) {
        queue.offer(num);
        if (queue.size() > k) {
            queue.poll();
        }
    }
    return queue.peek();
}
    public static void main(String[] args) {
        Solution s = new Solution();
        int[] nums = {3, 2, 1, 5, 6, 4};
        int k = 2;
        int result = s.findKthLargest(nums, k);
        System.out.println(result); // 5
    }
}`
 insert.run('z215',1,JSON.stringify({body:'<p>自定义题解</p>'}))
 insert.run('j5',1,JSON.stringify({code:'// independent edit'}))
 insert.run('j215',6,JSON.stringify({code:java}))
 const saved=edits()
 db.exec('PRAGMA user_version=5')
 openSite(dbpath).close()
 assert.deepEqual(edits(),saved,'Never annotate different text or a newer save')
 db.exec("UPDATE site_edits SET rev=5 WHERE id='j215'; PRAGMA user_version=5")
 openSite(dbpath).close()
 const after=edits()
 assert.deepEqual(after.filter(r=>r.id!=='j215'),saved.filter(r=>r.id!=='j215'))
 const updated=after.find(r=>r.id==='j215')
 assert.equal(updated.rev,7)
 const annotated=JSON.parse(updated.fields).code
 assert.match(annotated,/超过 k 个就淘汰最小值/)
 assert.match(annotated,/return queue\.peek\(\); \/\/ 这 k 个数里最小的就是第 k 大/)
 assert.equal(annotated.replace(/^ *\/\/.*\n/gm,'').replace(/ \/\/ (?:小顶堆|这 k 个).*$/gm,''),java.replace('queue.offer(num);','queue.add(num);'))
 openSite(dbpath).close()
 assert.deepEqual(edits(),after,'Do not append comments twice')
 db.exec("UPDATE site_edits SET rev=2 WHERE id='j5'; PRAGMA user_version=6")
 insert.run('j200',1,JSON.stringify({code:'// independent DFS edit'}))
 const customJava=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),customJava,'Keep independent Java saves even when their revisions match')
 db.exec('PRAGMA user_version=7')
 insert.run('j25',4,JSON.stringify({code:'// independent group reversal'}))
 insert.run('j206',8,JSON.stringify({code:'// independent list reversal'}))
 const customLists=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),customLists,'Only extract buildList from the reviewed Java examples')
 db.exec('PRAGMA user_version=8')
 insert.run('z3',5,JSON.stringify({body:'<p>独立保存的滑动窗口题解</p>'}))
 insert.run('z25',2,JSON.stringify({body:'<p>后来修改的分组反转题解</p>'}))
 const savedSolutions=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),savedSolutions,'Preserve Java and unrecognized or newer walkthroughs')
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 // v9 has an annotated queue example. A newer revision of the same text
 // and a different binary search at the reviewed revision must both win.
 const queue={code:annotated.replace('queue.add(num);','queue.offer(num);'),note:'keep'}
 const restoreQueue=db.prepare("UPDATE site_edits SET rev=?,fields=? WHERE id='j215'")
 restoreQueue.run(7,JSON.stringify(queue))
 insert.run('j33',1,JSON.stringify({code:'int mid = left + (right - left) / 2; // independent'}))
 db.exec('PRAGMA user_version=9')
 const independent=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),independent)
 restoreQueue.run(6,JSON.stringify(queue))
 db.exec('PRAGMA user_version=9')
 openSite(dbpath).close()
 const reviewed=edits()
 const applied=reviewed.find(r=>r.id==='j215')
 assert.equal(applied.rev,7)
 assert.deepEqual(JSON.parse(applied.fields),{...queue,code:annotated})
 assert.deepEqual(reviewed.filter(r=>r.id!=='j215'),independent.filter(r=>r.id!=='j215'))
 openSite(dbpath).close()
 assert.deepEqual(edits(),reviewed)
 // Matching snippets alone must not change another user's saved program.
 insert.run('j20',1,JSON.stringify({code:'stack.push(ch // independent edit'}))
 insert.run('j146',7,JSON.stringify({code:'class Node {\n        private Node() {} //无参构造\n}'}))
 db.exec('PRAGMA user_version=10')
 const customPrograms=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),customPrograms)
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 // The diagram migration must not replace unrelated saves at the same revisions.
 insert.run('z46',2,JSON.stringify({body:'<p>自定义回溯模板</p>'}))
 insert.run('j92',3,JSON.stringify({code:'// independent reversal'}))
 insert.run('z92',3,JSON.stringify({body:'<p>另一份链表图解</p>'}))
 db.exec('PRAGMA user_version=11')
 const savedDiagrams=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),savedDiagrams)
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 db.exec("UPDATE site_edits SET rev=4 WHERE id='z92'; PRAGMA user_version=12")
 const customArrows=edits()
 openSite(dbpath).close()
 assert.deepEqual(edits(),customArrows,'Preserve independent LC92 code and explanation at the reviewed revisions')
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 console.log('Upgrade passed: annotate reviewed Java once, preserve newer saves and custom explanations')
 db.exec('DELETE FROM site_learning; DELETE FROM site_edits; DELETE FROM site_sessions; DELETE FROM site_throttle; PRAGMA user_version=0')
 console.log('Upgrade passed: private v1 snapshot, WAL, same owner, sessions, edits, records and no duplicate on restart')
 // Existing ECS databases predate the publication table.
 db.exec('DROP TABLE site_posts')
 insert.run('q19-6',1,JSON.stringify(old))
 openSite(dbpath).close()
 assert.equal(read().rev,2)
 assert.equal(db.prepare('SELECT count(*) AS n FROM site_posts').get().n,0)
 assert.equal(db.prepare('PRAGMA user_version').get().user_version,latest)
 assert.equal(JSON.parse(read().fields).body,'<aside><ul><li><p>'+ending+tail)
 db.prepare("UPDATE site_edits SET fields=?,rev=3 WHERE id='q19-6'").run(JSON.stringify(old))
 db.exec('PRAGMA user_version=0') // Simulate an unmigrated database with a manual edit.
 openSite(dbpath).close()
 assert.equal(read().rev,3)
 assert.deepEqual(JSON.parse(read().fields),old)
 // Even an identical first revision inserted later must not trigger the repair.
 db.exec('DELETE FROM site_edits')
 insert.run('q19-6',1,JSON.stringify(old))
 openSite(dbpath).close()
 assert.equal(read().rev,1)
 db.exec('DELETE FROM site_edits')
 db.close()
 return openSite(dbpath)
}

async function run(b,folder){
 const password=crypto.randomBytes(32).toString('hex')
 const {openSite}=await import('../server/sqlite.mjs')
 const bundled=require('esbuild').buildSync({entryPoints:['backend/routes/index.js'],platform:'node',target:'node22',format:'esm',bundle:true,write:false})
 const {dispatch}=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'))
 const {verifier,random}=await import('../backend/services/credentials.js')
 const proof=crypto.pbkdf2Sync(password,'juanjuan.bond:owner:v1:juan-admin',600000,32,'sha256').toString('hex')
 const salt=random(),auth=await verifier(proof,salt)
 const dbpath=path.join(folder,'demo-'+crypto.randomUUID()+'.sqlite')
 const seed=new DatabaseSync(dbpath)
 for(const f of fs.readdirSync('backend/migrations').sort())seed.exec(fs.readFileSync(path.join('backend/migrations',f),'utf8'))
 seed.prepare("INSERT INTO site_owner VALUES(1,'admin',?,?)").run(salt,auth)
 seed.close()
 const DB=migrated(openSite,dbpath)
 const env={DB,compare:(a,c)=>a.length===c.length&&crypto.timingSafeEqual(Buffer.from(a),Buffer.from(c))}
 const base=path.resolve('backend/public')
 const log=[]
 const open=async(width=1366,height=768,login=false)=>{
  const context=await b.newContext({viewport:{width,height},isMobile:width<600,hasTouch:width<600,timezoneId:'Asia/Shanghai',locale:'zh-CN'})
  await context.route('**/*',async r=>{
   const q=r.request(),u=new URL(q.url())
   if(u.origin+'/'!==url) return r.abort()
   if(u.pathname.startsWith('/api/')){
    const h=await q.allHeaders()
    const request=new Request(q.url(),{method:q.method(),headers:h,body:q.postDataBuffer()||undefined})
    const response=await dispatch({request,env})
    log.push([width,u.pathname,q.method(),response.status])
    return r.fulfill({headers:Object.fromEntries(response.headers),body:await response.text(),status:response.status})
   }
   const file=path.join(base,u.pathname==='/'?'index.html':u.pathname)
   if(file.startsWith(base+path.sep)&&fs.existsSync(file))return r.fulfill({path:file})
   return r.fulfill({status:404})
  })
  const p=await newPage(context)
  if(!login)return p
  await p.act('settings');await p.act('login')
  await p.fill('[name=password]',password)
  const loaded=p.waitForResponse(r=>r.url().includes('/api/learning?')&&r.status()===200)
  await p.click('#editor button[type=submit]')
  await loaded
  await p.waitForSelector('html.canEdit',{state:'attached'})
  await p.ready()
  return p
 }
 const settled=async p=>{await p.waitForFunction(()=>!localStorage['jj.admin.outbox.v1']);await p.ready()}
 const wake=async p=>{
  const done=p.waitForResponse(r=>r.url().includes('/api/learning?')&&r.status()===200)
  await p.evaluate(()=>window.dispatchEvent(new Event('focus')))
  await done;await p.ready()
 }
 const inspect=()=>JSON.parse(DB.prepare('SELECT records FROM site_learning LIMIT 1').bind().first()?.records||'{}')

 try{
  await require('./readers.cjs')({open,newPage,url})
  // Reopen a browser with the previous home page's exact preference keys.
  for(const owner of [false,true]){
   const p=await open(1280,850,owner)
   const study={size:19,dark:true,list:true,recite:true}
   const space={still:true,lake:false,compact:true,algoView:{source:'top'}}
   const guest={...space,title:'本机标题',mods:[],plans:[],log:[]}
   const seed=owner?{'jj.admin.preferences.v1':{study,space}}:
    {'jj.guest.preferences.v1':study,'zhizhan.space.v1':guest}
   await p.evaluate(values=>{
    for(const [k,v] of Object.entries(values))localStorage.setItem(k,JSON.stringify(v))
   },seed)
   await p.goto(url)
   await p.waitForSelector('.appleDoors')
   await p.waitForLoadState('networkidle')
   if(!owner)assert.equal(await p.innerText('#houseTitle'),guest.title)
   assert(await p.evaluate(()=>document.documentElement.classList.contains('dark')&&
    document.documentElement.style.getPropertyValue('--read')==='19px'))
   await p.act('go','home')
   await p.waitForSelector('.homeCourses.compact')
   await p.waitForSelector('#kitten')
   await p.act('go','bank')
   await p.waitForSelector('.topicGrid.list')
   await p.act('settings')
   await p.locator('#modal [data-act=scene][data-v=cat]').click()
   await p.reload()
   await p.waitForLoadState('networkidle')
   await p.act('home')
   await p.waitForSelector('.studyCat')
   const saved=await p.evaluate(()=>Object.fromEntries(Object.entries(localStorage)
    .filter(([k])=>['jj.admin.preferences.v1','jj.guest.preferences.v1','zhizhan.space.v1'].includes(k))
    .map(([k,v])=>[k,JSON.parse(v)])))
   const prefs=owner?saved['jj.admin.preferences.v1']:{study:saved['jj.guest.preferences.v1'],space:saved['zhizhan.space.v1']}
   assert.deepEqual(prefs.study,study)
   for(const [k,v] of Object.entries({...space,plush:false}))assert.deepEqual(prefs.space[k],v)
   // The algorithm list can mount before the account preferences arrive.
   await p.act('go','algo')
   await p.waitForSelector('.aTitle em')
   if(owner)await p.context().route('**/api/library?view=index',async route=>{
    await p.waitForSelector('.aTitle em')
    await route.fallback()
   })
   await p.reload({waitUntil:'networkidle'})
   assert.equal(await p.innerText('.aTitle em'),'CodeTop')
   assert.equal(await p.locator('.aRow').count(),121)
   await p.context().close()
  }
  console.log('Upgrade passed: guest and owner theme, font, layout, scene, recitation and algorithm settings')
  const a=await open(1366,768,true),d=await open(390,844,true)
  const add=async(p,name)=>{
   await p.fill('#tasktitle',name)
   await p.press('#tasktitle','Enter')
   await settled(p)
  }
  await add(a,'电脑计划')
  await add(d,'手机计划')
  await wake(a)
  for(const p of [a,d]){
   await p.getByText('电脑计划',{exact:true}).first().waitFor()
   await p.getByText('手机计划',{exact:true}).first().waitFor()
  }
  assert(log.some(r=>r[1]==='/api/learning'&&r[3]===409),'Stale writes must rebase')
  await a.act('go','bank');await a.act('doc',14);await a.waitForSelector('#q14-0 .answer')
  await a.act('fav','14-0')
  await a.click('#q14-0 [data-n="3"]')
  const target=await a.locator('.q[data-id]').nth(13).getAttribute('data-id')
  await a.act('locate','q'+target)
  await a.waitForFunction(id=>location.hash.endsWith('/'+id),target)
  // The fragment changes before the scroll event replaces the regular shortcut.
  // Target the actual docked control rather than racing the disappearing button.
  await a.locator('#top .dockedHome').click()
  await a.act('go','bank');await a.act('doc',16);await a.waitForSelector('#q16-0 .answer')
  const first=await a.locator('.q[data-id]').first().getAttribute('data-id')
  await a.act('home');await settled(a)
  const records=inspect()
  assert.equal(records['place/14'].id,target)
  assert.equal(records['place/16'].id,first)
  assert.equal(records['stars/14-0'],true)
  assert.equal(records['grades/14-0'],3)
  await d.fill('#tasktitle','输入中的计划')
  await wake(d)
  assert.equal(await d.inputValue('#tasktitle'),'输入中的计划')
  await d.act('go','journal')
  await d.act('visit','d14')
  await d.waitForSelector('#q'+target+'.focused')
  await d.waitForSelector('#q14-0 .grade.on[data-n="3"]')
  await d.locator('#top .dockedHome').tap();await settled(d)
  await a.act('settings')
  await a.waitForSelector('#accountLine .capacity')
  const large={id:crypto.randomUUID(),title:'大笔记',body:'中'.repeat(590000),kind:'note',star:false,updated:Date.now()}
  const backup={app:'zhizhan.study.v2',data:{grades:{},stars:{},seen:{}},hub:{title:'测试',mods:[
   {id:crypto.randomUUID(),name:'测试',icon:'book',color:0,items:[large]}
  ],log:[],plans:[]}}
  await a.setInputFiles('#load',{name:'backup.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))})
  await a.waitForSelector('#modal .capacity:has-text("超出同步上限")')
  assert.equal(await a.locator('#modal [data-act=confirm]').count(),0)
  await a.act('close')
  await a.act('newMod')
  await a.fill('#editor [name=name]','面试复盘')
  await a.click('#editor [type=submit]')
  await a.act('newItem')
  await a.waitForSelector('#noteUsage')
  await a.fill('#edit-title','同步验证')
  await a.fill('#edit-body','这段输入需要保留')
  a.once('dialog',dialog=>dialog.accept())
  await a.setInputFiles('#pick input',{name:'中文.md',mimeType:'text/markdown',buffer:Buffer.from('中'.repeat(301000))})
  await a.waitForSelector('#feedback:has-text("超出同步上限")')
  assert.match(await a.innerText('#edit-body'),/这段输入需要保留/)
  await a.click('#revForm [type=submit]')
  await a.waitForSelector('#revForm',{state:'detached'})
  await settled(a)
  const row=Object.entries(inspect()).find(([k])=>k.startsWith('item/'))?.[1]
  assert.match(row?.body,/这段输入需要保留/)
  assert(!log.some(r=>r[3]===413))
  console.log('Capacity passed: oversized Chinese backups and Markdown leave current data intact')
  await require('./posts.cjs')({open,url,inspect})
  await require('./experience.cjs')({open,newPage,url})
  assert.deepEqual(errors,[])
  console.log('SQLite passed: one-time migration, isolated guests, conflict rebase, cross-device history and in-progress input')
 }finally{
  for(const ctx of b.contexts())await ctx.close()
  DB.close()
 }
}

;(async()=>{
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'jj-test-'))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{await run(browser,folder)}
 finally{
  await browser.close()
  for(const entry of fs.readdirSync(folder))fs.unlinkSync(path.join(folder,entry))
  fs.rmdirSync(folder)
 }
})().catch(e=>{console.error(e.stack?.replace(/data:text.*?:\d+:\d+/g,'[bundled route]')||e);process.exitCode=1})
