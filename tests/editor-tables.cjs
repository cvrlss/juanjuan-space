const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {open,chromium}=require('./browse.cjs')

async function dragColumn(p,mobile,dx){
 const cell=p.locator('#edit-body th').first()
 await cell.scrollIntoViewIfNeeded()
 const rect=await cell.boundingBox()
 const x=Math.round(rect.x+rect.width)-2,y=Math.round(rect.y+rect.height/2)
 if(mobile){
  const session=await p.context().newCDPSession(p)
  const touch=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y}]:[]})
  await touch('touchStart',x)
  await touch('touchMove',x+dx)
  await touch('touchEnd')
  await session.detach()
 }else{
  await p.mouse.move(x,y)
  await p.waitForSelector('#edit-body .column-resize-handle')
  await p.mouse.down()
  await p.mouse.move(x+dx,y,{steps:5})
  await p.mouse.up()
 }
 const expected=Math.max(64,Math.round(rect.width)+dx)
 assert.equal(await cell.getAttribute('colwidth'),String(expected))
 assert(Math.abs((await cell.boundingBox()).width-expected)<2)
 return expected
}

async function resize(p,mobile,key){
 await p.act('revise',key)
 const body=p.locator('#edit-body')
 await body.focus()
 await p.keyboard.press('Control+a')
 await body.evaluate(el=>{
  const data=new DataTransfer()
  data.setData('text/html','<table><tr><th>索引</th><th colwidth="9999999" style="width:9999999px">用途</th></tr><tr><td>主键</td><td>唯一标识</td></tr></table>')
  el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))
 })
 assert.equal(await body.locator('[colwidth]').count(),0)
 const width=await dragColumn(p,mobile,mobile?165:-90)
 assert.equal(await body.locator('td').first().getAttribute('colwidth'),String(width))
 await p.click('#revForm [type=submit]')
 await p.waitForSelector('#revForm',{state:'detached'})
 return width
}
async function verify(p,selector,width){
 const table=p.locator(selector+' .tableWrapper > table')
 await table.waitFor()
 assert.equal(await table.count(),1)
 assert.equal(await table.locator('th').first().getAttribute('colwidth'),String(width))
 assert(Math.abs((await table.locator('td').first().boundingBox()).width-width)<2)
 assert.deepEqual(await table.locator('td').allTextContents(),['主键','唯一标识'])
 assert(await table.evaluate(t=>{
  const cell=t.rows[1].cells[0],box=cell.getBoundingClientRect()
  const range=document.createRange()
  range.selectNodeContents(cell.querySelector('p')||cell)
  const lines=[...range.getClientRects()].filter(r=>r.width>0)
  return [...t.querySelectorAll('th,td')].every(c=>getComputedStyle(c).textAlign==='center')&&
   lines.length===1&&Math.abs(lines[0].left+lines[0].right-box.left-box.right)<3
 }),'The resized column must keep its label centered on one line')
}
async function readWideTable(p){
 // An author resize creates a colgroup with one or more unassigned columns.
 await p.act('revise','q16-9')
 const width=await dragColumn(p,true,105)
 const cells=await p.locator('#edit-body table :is(td,th)').allTextContents()
 await p.click('#revForm [type=submit]')
 await p.waitForSelector('#revForm',{state:'detached'})
 const table=p.locator('#q16-9 .tableWrapper table')
 const toggle=p.locator('#q16-9 .tableTools button')
 await table.waitFor()
 assert(await table.evaluate(t=>t.classList.contains('byRow')&&
  t.rows[1].cells[1].dataset.heading===t.rows[0].cells[1].textContent&&
  getComputedStyle(t.rows[1].cells[1],'::before').textAlign==='center'&&
  getComputedStyle(t.rows[1].cells[1]).textAlign==='center'&&
  [...t.rows[1].cells].every(c=>c.offsetWidth>t.offsetWidth*.75)))
 await toggle.click()
 assert(await table.evaluate(t=>{
  const key=t.rows[1].cells[0]
  const x=key.getBoundingClientRect().left
  t.scrollLeft=t.scrollWidth
  return getComputedStyle(key).textAlign==='center'&&t.scrollLeft>0&&Math.abs(key.getBoundingClientRect().left-x)<2&&
   t.rows[1].cells[1].offsetWidth>120&&document.documentElement.scrollWidth<=innerWidth+1
 }))
 await toggle.click()
 await p.setViewportSize({width:1280,height:850})
 await toggle.waitFor({state:'hidden'})
 assert(Math.abs((await table.locator('td').first().boundingBox()).width-width)<2)
 await p.setViewportSize({width:390,height:880})
 await toggle.waitFor()
 assert.equal(await toggle.count(),1)
 assert.deepEqual(await table.locator(':is(td,th)').allTextContents(),cells)
 await p.act('revise','q16-9')
 assert.equal(await p.locator('#edit-body th').first().getAttribute('colwidth'),String(width))
 assert.equal(await p.locator('#edit-body .tableTools,#edit-body .byRow').count(),0)
}
async function offline(browser,mobile){
 const p=await open(browser,pathToFileURL('build/卷卷空间.html').href,mobile)
 p.setDefaultTimeout(5000)
 try{
  await p.act('go','bank')
  await p.act('doc',16)
  const width=await resize(p,mobile,'q16-0')
  await verify(p,'#q16-0 .answer',width)
  if(mobile)assert(await p.locator('#q16-0 .answer .tableWrapper').evaluate(el=>
   el.scrollWidth>el.clientWidth&&document.documentElement.scrollWidth<=innerWidth+1))
  await p.act('revise','q16-0')
  await verify(p,'#edit-body',width)
  await p.locator('#edit-body th').first().click()
  await p.click('.revTools [data-cmd=table]')
  await p.click('.revMenu [data-option=autoWidth]')
  assert.equal(await p.locator('#edit-body [colwidth]').count(),0)
  assert.equal(await p.locator('#edit-body col').first().evaluate(c=>c.style.width),'')
  await p.keyboard.press('Control+z')
  await verify(p,'#edit-body',width)
  if(mobile){
   await p.click('#revForm [type=submit]')
   await p.waitForSelector('#revForm',{state:'detached'})
   await readWideTable(p)
  }
  assert.deepEqual(p.errors,[])
  console.log('Passed: resize, read, reopen, reset, undo',mobile?'touch':'mouse')
 }finally{await p.context().close()}
}
module.exports={offline,resize,verify}
if(require.main===module)(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{for(const mobile of [false,true])await offline(b,mobile)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
