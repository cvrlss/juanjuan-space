const assert=require('node:assert/strict')
const ids=p=>p.locator('.topicGrid .card').evaluateAll(els=>els.map(el=>Number(el.dataset.v)))
const saved=p=>p.waitForResponse(r=>r.url().endsWith('/api/topic-order')&&r.request().method()==='PUT')
async function drag(p,touch,cancel=false){
 const grips=p.locator('.topicGrip')
 await p.locator('.topicGrid').evaluate(el=>el.scrollIntoView({block:'start',behavior:'instant'}))
 await p.evaluate(()=>window.scrollBy(0,-140))
 const point=async n=>{
  const rect=await grips.nth(n).boundingBox()
  return {x:rect.x+rect.width/2,y:rect.y+rect.height/2}
 }
 const start=await point(0),end=await point(1)
 const response=cancel?null:saved(p)
 if(touch){
  const session=await p.context().newCDPSession(p)
  for(const [type,points] of [['touchStart',[start]],['touchMove',[end]],['touchEnd',[]]]){
   await session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  }
  await session.detach()
 }else{
  await p.mouse.move(start.x,start.y)
  await p.mouse.down()
  await p.mouse.move(end.x,end.y,{steps:6})
  await p.waitForSelector('.topicItem.after')
  if(cancel)await p.keyboard.press('Escape')
  await p.mouse.up()
 }
 if(response)assert.equal((await response).status(),200)
 await p.waitForSelector('.topicGrid[aria-busy=false]')
}
module.exports=async function topicOrder(owner,guest,login,browser){
 await owner.act('home')
 await owner.act('go','bank')
 await owner.act('grid',1)
 const original=await ids(owner)
 const expected=[original[1],original[0],...original.slice(2)]
 await drag(owner,false,true)
 assert.deepEqual(await ids(owner),original)
 await drag(owner,false)
 assert.deepEqual(await ids(owner),expected)
 await owner.act('grid',0)
 assert.deepEqual(await ids(owner),expected)
 await owner.act('doc',expected[0])
 const next=owner.getByRole('button',{name:'下一篇'})
 await next.waitFor()
 assert.equal(await next.getAttribute('data-v'),String(expected[1]))
 const put=body=>owner.evaluate(async body=>(await fetch('/api/topic-order',{method:'PUT',
  headers:{'X-Juan':'1','Content-Type':'application/json'},body:JSON.stringify(body)})).status,body)
 assert.equal(await put({category:'后端',ids:original,version:0}),409)
 assert.equal(await put({category:'后端',ids:[0,...original.slice(1)],version:1}),400)
 assert.equal(await put({category:'后端',ids:[original[1],...original.slice(1)],version:1}),400)
 const phone=await login(browser,true)
 await phone.act('go','bank')
 await phone.waitForSelector('.topicGrip')
 assert.deepEqual(await ids(phone),expected)
 await phone.act('cat','Agent')
 await phone.act('grid',0)
 const agent=await ids(phone)
 await drag(phone,true)
 const reordered=[agent[1],agent[0],...agent.slice(2)]
 assert.deepEqual(await ids(phone),reordered)
 assert.deepEqual(phone.errors,[])
 await phone.context().close()
 await guest.goto(new URL('/',guest.url()).href)
 await guest.act('go','bank')
 await guest.waitForSelector('.topicGrid .card[data-v="'+expected[0]+'"]')
 await guest.waitForFunction(id=>document.querySelector('.topicGrid .card')?.dataset.v===String(id),expected[0])
 assert.deepEqual(await ids(guest),expected)
 assert.equal(await guest.locator('.topicGrip').count(),0)
 await guest.act('cat','Agent')
 assert.deepEqual(await ids(guest),reordered)
 console.log('Passed: topic handles, mouse, touch, cancel, category isolation, permissions, refresh and navigation')
 return expected
}
