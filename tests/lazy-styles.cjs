// Only use the disposable local site. Interrupt one CSS response, never a real visitor.
const assert=require('node:assert/strict')
const {open,select}=require('./browse.cjs')

module.exports=async (browser,url)=>{
 assert(url.startsWith('https://127.0.0.1:'))
 for(const broken of ['reading','algorithm']){
  const p=await open(browser,url,true)
  try{
   const calls={}
   assert.equal(await p.locator('link[rel=stylesheet][href*="algorithm-"]').count(),0)
   await p.route('**/assets/*.css',route=>{
    const name=new URL(route.request().url()).pathname.split('/').pop().split('-')[0]
    calls[name]=(calls[name]||0)+1
    if(name===broken&&calls[name]===1)return route.fulfill({status:503,body:'temporary failure'})
    return route.continue()
   })
   // Activate without a hover or pointerdown prefetch.
   await p.locator(select('go','algo')).first().evaluate(b=>b.click())
   await p.waitForSelector('#partLoad[open] .primary:visible')
   assert.equal(await p.locator('.aRow').count(),0)
   await p.click('#partLoad .primary')
   await p.waitForSelector('.aRow')
   for(const name of ['reading','algorithm']){
    assert.equal(calls[name],name===broken?2:1)
    const sheets=await p.evaluate(name=>[...document.styleSheets]
     .filter(s=>s.href?.includes('/assets/'+name+'-')).map(s=>s.cssRules.length),name)
    assert.equal(sheets.length,1)
    assert(sheets[0]>0)
   }
   await p.act('ahRead',1)
   await p.waitForSelector('#aBody h1')
   await p.setViewportSize({width:844,height:390})
   await p.waitForFunction(()=>document.querySelector('#aBody').clientHeight>=180)
   assert(await p.evaluate(()=>{
    const body=document.querySelector('#aBody').getBoundingClientRect()
    const text=document.querySelector('#aBody .aProse p').getBoundingClientRect()
    return text.top>=body.top&&text.top+32<=body.bottom&&document.documentElement.scrollWidth<=innerWidth
   }))
   await p.setViewportSize({width:390,height:844})
   await p.act('ahTab','code')
   await p.waitForSelector('.javaScroll')
   assert.deepEqual(p.errors,[])
  }finally{await p.context().close()}
 }
 console.log('Passed: shared and page CSS retry, landscape statement and portrait Java')
}
