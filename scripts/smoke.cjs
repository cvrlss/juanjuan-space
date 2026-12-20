const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const err=[],req=[];
 p.setDefaultTimeout(12000);p.on('dialog',d=>d.accept());
 p.on('pageerror',e=>{console.error(e);err.push(e.message)});
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))});
 p.on('request',r=>{if(r.url().includes('/data/'))req.push(r.url().split('/').pop().split('.')[0])});
 const a=(s,v)=>'[data-act="'+s+'"]'+(v===undefined?'':'[data-v="'+v+'"]');
 const c=(s,v)=>p.locator(a(s,v)).first().click();
 const wait=()=>p.waitForFunction(()=>!transfers.size);
 const read=f=>p.evaluate(f);
 await p.goto(process.env.BASE);
 console.log('home',await p.title(),await p.locator('main h3').allTextContents(),req);
 assert.deepEqual(req,[]);
 await c('go','bank');assert.deepEqual(req,[]);
 assert.deepEqual(await read(()=>all('.shelf [data-act=cat]').map(el=>[el.dataset.v,el.querySelector('em').textContent,el.classList.contains('on')])),[['后端','17',true],['Agent','11',false]]);
 assert.equal(await p.locator('.grid .card').count(),17);
 await c('cat','Agent');assert.equal(await p.locator('.grid .card').count(),11);
 let release;
 const blocked=new Promise(resolve=>{release=resolve});
 await p.route('**/data/bank-1.*',async route=>{await blocked;await route.continue()},{times:1});
 await read(()=>{document.querySelector('[data-act="doc"][data-v="1"]').click();document.querySelector('[data-act="home"]').click()});
 await p.waitForFunction(()=>transfers.has('bank-1'));release();await wait();
 assert.equal(await read(()=>page),'home');await c('go','bank');await c('cat','Agent');await c('doc',1);
 assert.equal(await read(()=>page),'doc');assert.deepEqual(req.splice(0),['bank-1']);
 await c('home');await c('go','bank');await c('cat','Agent');
 await p.route('**/data/bank-0.*',route=>route.abort(),{times:1});
 await c('doc',0);await p.locator('#partLoad button.primary').click();
 await p.locator('.q').first().waitFor();assert.deepEqual(req,['bank-0','bank-0']);
 assert(await read(()=>byId['0-0'].a.length>25&&byId['2-0'].a===''));
 await c('revise','q0-0');await p.fill('#edit-body','测试新版八股编辑');await p.click('#revForm [type=submit]');
 await p.reload();await c('resume');await p.getByText('测试新版八股编辑').first().waitFor();
 await c('revise','q0-0');assert.equal(await p.locator('#revReset').count(),0);await p.click('#revCancel');
 assert(await read(()=>byId['0-0'].a.includes('测试新版')));
 await c('home');await c('go','course');await c('ccRead',0);
 await p.locator('.ccPaper').waitFor();assert(await read(()=>cc.units[0].sections[0].blocks[0].html.length>0));
 await c('ccReview');await p.locator('#ccQs details').first().waitFor();assert(await read(()=>reviewText(cc.q[0]).length>10));await c('close');
 await c('home');await c('go','algo');await c('ahRead',206);await c('ahTab','code');await p.locator('.javaScroll').waitFor();await c('ahTab','solve');await c('revise','z206');await p.fill('#edit-body','新题解-abc123');await p.click('#revForm [type=submit]');
 await p.reload();await c('resume');await c('ahTab','solve');await p.getByText('新题解-abc123').waitFor();
 console.log('requests',req);assert.deepEqual(req.filter(k=>!['rich','md'].includes(k)),['bank-0','bank-0','bank-0','course-0','review','algo-206','algo-206']);
 await c('home');await c('search');await p.fill('.find','public static void main');
 await p.waitForFunction(()=>available.has('search'));await p.locator('[data-act=ahExplain]').first().waitFor();
 await c('ahExplain');await p.locator('#aBody').waitFor();
 await read(()=>fetchPart('md'));assert(await read(()=>renderNote('**ABC**').includes('<strong>ABC</strong>')));
 await c('home');await c('go','bank');await c('random');await c('begin');await c('show');await p.locator('.answer').waitFor();
 await wait();console.log('mobile, retry, stale request, cache, no reset, resume, search, review, markdown, quiz passed');
 await p.reload();
 const totals=await read(async()=>{
  for(let i=0;i<docs.length;i++)await fetchPart('bank-'+i);
  for(let i=0;i<cc.units.length;i++)await fetchPart('course-'+i);
  await fetchPart('review');
  return [questions.filter(q=>q.a&&q.h).length,cc.units.filter(u=>u.sections.every(s=>s.blocks.some(b=>b.html||b.demo||b.img))).length,cc.q.filter(q=>reviewText(q).trim()).length]
 });
 console.log('complete content',totals);assert.deepEqual(totals,[325,11,80]);
 assert.deepEqual(err,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
