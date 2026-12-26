// A disposable SQLite instance and fresh Chrome profiles. No production writes.
const assert=require('node:assert/strict')
const focus=p=>p.evaluate(()=>window.dispatchEvent(new Event('focus')))
const title=async(p,term)=>{
 await p.fill('.find',term)
 await p.waitForFunction(()=>!document.querySelector('#info').textContent.includes('正在搜索全文'))
 return p.locator('.hits button b').first().innerText()
}
async function study(p){
 await p.act('search')
 for(const [term,first] of [['Redis','Redis'],['MySQL','MySQL'],['LC 1','1. 两数之和'],['#1','1. 两数之和'],['1','1. 两数之和'],['随笔','随笔'],['我的项目','我的项目']]){
  assert.equal(await title(p,term),first)
 }
 await p.act('close')
 await p.act('go','bank')
 await p.act('doc',14)
 await p.waitForSelector('#q14-0 .answer')
 assert(await p.locator('#q14-0').evaluate(el=>el.getBoundingClientRect().top<260))
 assert.equal(await p.locator('.topicHead h1').innerText(),'JUC')
 assert.equal(await p.locator('[data-act=home]:visible').count(),1)
 await p.click('.readerMore')
 await p.waitForSelector('#readerTools [data-v=stats]')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#readerTools',{state:'detached'})
 await p.click('#q14-0 [data-n="1"]')
 await p.click('#q14-1 [data-n="2"]')
 await p.act('questionPlan','14-0')
 await p.act('home')
 await p.click('#plan .taskOpen span')
 await p.waitForSelector('#q14-0.focused')
 await p.locator('#top .dockedHome').tap()
 const tick=p.locator('#plan .taskTick')
 assert.equal(await tick.getAttribute('aria-pressed'),'false')
 await tick.click()
 assert.equal(await tick.getAttribute('aria-pressed'),'true')
 await p.act('dropTask')
 await p.click('.planUndo button')
 assert.equal(await tick.getAttribute('aria-pressed'),'true')
 await p.act('go','clock')
 await p.act('filter',1)
 assert.equal(await p.locator('.results button').count(),1)
 await p.act('random','clock')
 assert.equal(await p.locator('#range option:checked').innerText(),'未掌握 · 1 题')
 await p.act('begin')
 await p.waitForSelector('#q14-0')
 await p.act('show')
 await p.act('hide')
 await p.act('show')
 await p.act('hide')
 await p.act('next')
 assert.match(await p.locator('.dochead').innerText(),/已查看 1 \/ 1/)
 await p.act('again')
 await p.act('next')
 assert.match(await p.locator('.dochead').innerText(),/已查看 0 \/ 1/)
 await p.act('end')
 await p.act('filter',2)
 await p.act('random','clock')
 assert.equal(await p.locator('#range option:checked').innerText(),'模糊 · 1 题')
 await p.act('begin')
 await p.waitForSelector('#q14-1')
 console.log('Study passed: ranked searches, compact reader, plan open/tick/undo, filtered practice, answer count and reset')
}
async function delayIndex(p,url){
 let release
 const paused=new Promise(resolve=>{release=resolve})
 // Delay only the initial empty index. All later updates use the real fixture.
 await p.route('**/api/library?view=index',async route=>{await paused;await route.fulfill({json:{owner:false,items:[]}})},{times:1})
 await p.goto(url+'?delayed=1#/study',{waitUntil:'domcontentloaded'})
 try{
  await p.waitForSelector('.unit-bank')
  assert.match(await p.innerText('.unit-bank'),/正在核对/)
  assert.doesNotMatch(await p.innerText('.unit-bank'),/282/)
  await p.act('go','bank')
  await p.waitForSelector('.topicPlaceholders')
  assert.equal(await p.locator('.topicItem').count(),0)
 }finally{release()}
 await p.waitForSelector('.topicGrid .card')
}

async function versions({open,url}){
 assert.equal(url,'https://local-juanjuan.test/')
 const computer=await open(1380,850,true),phone=await open(390,844,true),visitor=await open(390,844)
 const write=async(path,fields)=>{
  const status=await computer.evaluate(async({path,fields})=>(await fetch('/api/'+path,{
   method:'PUT',headers:{'X-Juan':'1','Content-Type':'application/json'},body:JSON.stringify(fields)
  })).status,{path,fields})
  assert.equal(status,200,path)
 }
 const publish=(version,label)=>write('edit',{key:'q14-0',version,
  fields:{title:'临时标题'+label,body:'<p>隔离答案'+label+'</p>'.repeat(11)}})
 const read=async p=>{
  await p.act('go','bank');await p.act('doc',14)
  await p.waitForSelector('#q14-0 .answer')
  await p.ready()
 }
 const wake=async p=>{
  const indexed=p.waitForResponse(r=>r.url().endsWith('/api/library?view=index'))
  await focus(p);await indexed
 }
 const expectVersion=async(p,label)=>{
  await p.locator('#q14-0 .answer').filter({hasText:'隔离答案'+label}).waitFor()
  assert.match(await p.innerText('#q14-0 h2'),new RegExp('临时标题'+label))
  assert.match(await p.innerText('.tocItems'),new RegExp('临时标题'+label))
 }
 try{
  await delayIndex(visitor,url)
  await visitor.act('home')
  await visitor.waitForSelector('.unit-bank')
  assert.doesNotMatch(await visitor.innerText('.unit-bank'),/正在核对/)
  await read(phone);await read(visitor)
  const target=await visitor.locator('.q').nth(5).getAttribute('id')
  await visitor.act('locate',target)
  const top=()=>visitor.locator('#'+target).evaluate(el=>el.getBoundingClientRect().top)
  await visitor.waitForSelector('.dockedLinks .readerBack')
  assert.equal(await visitor.locator('[data-act=home]:visible').count(),1)
  const at=await top()
  await publish(0,'甲')
  await Promise.all([wake(phone),wake(visitor)])
  await expectVersion(phone,'甲');await expectVersion(visitor,'甲')
  await visitor.ready()
  assert(Math.abs(await top()-at)<6,'Keep the active question at the same position')
  await phone.act('revise','q14-0')
  await phone.fill('#edit-body','手机尚未提交的答案')
  await publish(1,'乙')
  await wake(phone)
  await phone.waitForSelector('#toast.show')
  assert.match(await phone.innerText('#edit-body'),/手机尚未提交/)
  await phone.click('#revExit')
  await expectVersion(phone,'乙')
  await visitor.act('home')
  await wake(visitor);await visitor.ready()
  await read(visitor)
  await expectVersion(visitor,'乙')
  await visitor.act('search')
  assert.match(await title(visitor,'隔离答案乙'),/临时标题乙/)
  // Updating only the body should also refresh a search left open on another device.
  await write('edit',{key:'q14-0',version:2,fields:{title:'临时标题乙',body:'<p>隔离答案丙</p>'}})
  await wake(visitor)
  await visitor.waitForFunction(()=>document.querySelector('#info')?.textContent==='找到 0 条结果')
  assert.match(await title(visitor,'隔离答案丙'),/临时标题乙/)
  await visitor.act('close')
  // A failed part request must leave the last good answer readable and retryable.
  await write('edit',{key:'q14-0',version:3,fields:{title:'临时标题乙',body:'<p>隔离答案丁</p>'}})
  await visitor.route('**/api/library?part=bank-14',r=>r.fulfill({status:503,json:{error:'offline'}}),{times:1})
  await wake(visitor)
  await visitor.waitForSelector('.reader [role=status] button')
  assert.match(await visitor.innerText('#q14-0 .answer'),/隔离答案丙/)
  await visitor.click('.reader [role=status] button')
  await visitor.locator('#q14-0 .answer').filter({hasText:'隔离答案丁'}).waitFor()
  await visitor.act('locate',target)
  const next=await visitor.locator('.q').nth(6).getAttribute('id')
  await visitor.locator('.tocLink[aria-current][data-v="'+target+'"]').waitFor()
  await write('bank',{topic:14,version:0,op:'drop',target:target.slice(1)})
  await wake(visitor)
  await visitor.waitForSelector('#'+target,{state:'detached'})
  await visitor.locator('.tocLink[aria-current][data-v="'+next+'"]').waitFor()
  await visitor.act('home');await visitor.act('go','bank')
  const ids=await visitor.locator('.topicGrid .card').evaluateAll(els=>els.map(el=>+el.dataset.v))
  await write('topic-order',{category:'后端',ids:ids.slice().reverse(),version:0})
  await wake(visitor)
  await visitor.waitForFunction(id=>document.querySelector('.topicGrid .card')?.dataset.v===String(id),ids.at(-1))
  console.log('Library passed: delayed index, remote titles, visible answer, reader anchor, open editor, cached parts, search, retry, adjacent question, topic order')
 }finally{for(const p of [computer,phone,visitor])await p.context().close()}
}
async function drafts({open,newPage,url}){
 const owner=await open(390,844,true)
 const context=owner.context()
 try{
  let p=owner
  for(const [page,content] of [['essays','没有标题的文字'],['projects','项目没写完']]){
   await p.goto(url+'#/'+page)
   await p.waitForSelector('.inkBtn')
   await p.click('.inkBtn')
   if(page==='projects'){
    await p.fill('.postForm [name=tech]','浏览器测试')
    await p.selectOption('.postForm select','books')
   }
   await p.fill('.postForm textarea',content)
   await p.locator('.postForm [role=status]').filter({hasText:'已暂存到本机'}).waitFor()
   await p.close({runBeforeUnload:false})
   p=await newPage(context)
   await p.goto(url+'#/'+page)
   await p.waitForSelector('.recoverPost')
   await p.click('.previewToggle')
   await p.waitForSelector('.recoverPost',{state:'detached'})
   assert.doesNotMatch(await p.innerText('body'),new RegExp(content))
   await p.click('.previewToggle')
   await p.click('.recoverPost')
   await p.waitForSelector('.postForm textarea')
   assert.equal(await p.inputValue('.postForm textarea'),content)
   if(page==='projects'){
    assert.equal(await p.inputValue('.postForm [name=tech]'),'浏览器测试')
    assert.equal(await p.inputValue('.postForm select'),'books')
   }
   await p.fill('.postForm [name=title]','恢复测试')
   if(page==='essays'){
    await p.locator('.postForm textarea').press('Control+s')
    await p.waitForSelector('.savedDraft')
    assert.equal(await p.locator('.recoverPost').count(),0)
   }else{
    await p.click('.closeEdit')
    await p.act('settings')
    p.once('dialog',dialog=>dialog.accept())
    await p.act('logout')
    await p.waitForSelector('.loginLink[data-act=login]')
    assert(!await p.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('jj.admin.composer.'))))
   }
  }
  console.log('Composer passed: untitled text, tab loss, project fields, private restore, visitor mode, save and clear on logout')
 }finally{await context.close()}
}
module.exports=async function experience(fixture){
 assert.equal(fixture.url,'https://local-juanjuan.test/')
 const guest=await fixture.open(390,844)
 try{await study(guest)}finally{await guest.context().close()}
 await versions(fixture)
 await drafts(fixture)
}
