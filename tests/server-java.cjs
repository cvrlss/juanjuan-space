// Only run against the separate acceptance service with its disposable account.
const assert=require('node:assert/strict')
const {open,task,chromium}=require('./browse.cjs')
const {BASE,E2E_PASSWORD,E2E_DIR}=process.env
assert(BASE==='https://127.0.0.1:19661/'&&E2E_PASSWORD&&E2E_DIR,'Private test tunnel required')
async function signIn(b,phone=false){
 const p=await open(b,BASE,phone)
 p.setDefaultTimeout(22000)
 await p.act('settings')
 await p.act('login')
 await p.fill('[name=password]',E2E_PASSWORD)
 await p.click('#editor button[type=submit]')
 await p.waitForSelector('html.canEdit',{state:'attached'})
 return p
}
async function source(p,text){
 await p.click('#edit-code')
 await p.keyboard.press('Control+a')
 await p.keyboard.insertText(text)
}
const main=body=>'public class Main {\n public static void main(String[] args){\n  '+body+'\n }\n}'
async function execute(p,expected,match){
 const res=p.waitForResponse(r=>r.url().endsWith('/api/java'))
 await p.click('.javaRun:visible')
 const reply=await res
 const data=await reply.json()
 assert.equal(data.status,expected,'Expected '+expected+', got '+data.status+' '+String(data.output).slice(0,125))
 await p.locator('.javaRun').filter({hasText:'运行'}).waitFor()
 if(match)assert.match(await p.locator('.javaResult pre').textContent(),match)
 return data
}
async function api(p,path,method,body){
 return p.evaluate(async ([path,method,body])=>{
  const r=await fetch('/api/'+path,{method,headers:{'X-Juan':'1','Content-Type':'application/json'},body:JSON.stringify(body)})
  return [r.status,await r.json()]
 },[path,method,body])
}
async function check(b){
 const guest=await open(b,BASE)
 await task(guest)
 assert.equal(await guest.locator('.javaRun').count(),0)
 assert.equal((await api(guest,'java','POST',{code:main('')}))[0],401)
 const p=await signIn(b)
 await task(p)
 assert.equal(await p.locator('.javaResult').count(),0)
 const writes=[]
 p.on('request',req=>{if(req.url().endsWith('/api/edit'))writes.push(req.url())})
 await execute(p,'ok',/\[\[3\], \[20, 9\], \[15, 7\]\]/)
 await p.click('.javaSummary')
 assert(!await p.locator('.javaResult pre').isVisible())
 await p.click('.javaSummary')
 await p.act('revise','j103')
 await p.waitForSelector('.revTools .javaRun')
 const edited=main('System.out.println("测试 <b>hello</b>");')
 await source(p,edited)
 await execute(p,'ok',/测试 <b>hello<\/b>/)
 assert.equal(await p.locator('.javaResult pre b').count(),0)
 await p.screenshot({path:E2E_DIR+'/accept-desktop.png'})
 await source(p,main('int a = ;'))
 await p.getByText(/上次运行/).first().waitFor()
 await execute(p,'compile',/第 3 行/)
 await source(p,main('throw new IllegalStateException("demo");'))
 await execute(p,'exception',/IllegalStateException: demo[\s\S]*第 3 行/)
 for(const code of ['class A {}',main('')+'\nclass A {public static void main(String...a){}}']){
  await source(p,code)
  await execute(p,'entry',/main/)
 }
 await source(p,main('for(int i=0;i<1000000;i++)System.out.println("123456789");'))
 const out=await execute(p,'limit')
 assert.equal(out.output.length,32768)
 await source(p,main('while(true){}'))
 await execute(p,'timeout')
 await p.click('.javaRun')
 await p.waitForSelector('.javaRun.halting')
 await p.waitForTimeout(900)
 await p.click('.javaRun.halting')
 await p.getByText('已停止',{exact:true}).waitFor()
 await p.waitForTimeout(1800)
 await source(p,main('System.out.print(6*7);'))
 await execute(p,'ok',/^42$/)
 assert.equal(writes.length,0)
 assert(!(JSON.stringify((await api(guest,'library','GET'))[1])).includes('6*7'))
 console.log('Passed: guest denied, real tree example, draft, literal HTML, stale output, errors, entry, cap, timeout, stop and rerun')
 await p.click('#revForm [type=submit]')
 await p.waitForSelector('#revForm',{state:'detached'})
 assert.equal(writes.length,1)
 await guest.reload()
 await task(guest)
 assert.match(await guest.locator('.javaScroll').innerText(),/6\*7/)
 await p.act('revise','z103')
 await p.fill('#edit-body','验收题解')
 await p.click('#revForm [type=submit]')
 await p.waitForSelector('#revForm',{state:'detached'})
 const phone=await signIn(b,true)
 await task(phone)
 await phone.getByText('验收题解').first().waitFor()
 await phone.act('ahTab','code')
 await phone.act('revise','j103')
 await phone.waitForSelector('.revTools .javaRun')
 await source(phone,main('System.out.println("手机草稿");'))
 await execute(phone,'ok',/手机草稿/)
 await phone.screenshot({path:E2E_DIR+'/accept-mobile.png'})
 const box=await phone.locator('.revTools .javaRun').boundingBox()
 assert(box&&box.x>=0&&box.x+box.width<=phone.viewportSize().width)
 await phone.act('ahTab','desc')
 await phone.act('ahTab','code')
 assert.match(await phone.locator('#edit-code').innerText(),/手机草稿/)
 await phone.context().clearCookies()
 await phone.click('.javaRun:visible')
 await phone.getByText(/登录已过期/).first().waitFor()
 assert.match(await phone.locator('#edit-code').innerText(),/手机草稿/)
 for(const v of [guest,p,phone])assert.deepEqual(v.errors,[])
 console.log('Passed: separate explicit publish, second client, solution, mobile draft and session expiry')
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{await check(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
