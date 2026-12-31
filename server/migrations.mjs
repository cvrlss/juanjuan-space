import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {createHash,randomUUID} from 'node:crypto'

// Append-only. SQLite's user_version tracks the migrations applied on ECS.
const migrations=[repairSpringEnding,createPosts,restoreOrderedConsumption,publishJucRevision,publishInterviewRevision,annotateJava,restoreJavaSolutions,extractListBuilders,publishWalkthroughs,applyReviewedJava,repairStackAndConstructor]

function createPosts(db){
 const sql=typeof JJ_POSTS_SQL==='string'?JJ_POSTS_SQL:
  readFileSync(new URL('../backend/migrations/0004_posts.sql',import.meta.url),'utf8')
 db.exec(sql)
}

// Take a consistent snapshot, including committed WAL pages, before changing
// the schema. Never copy account data into the web root or release bundle.
function snapshot(db,version){
 const file=db.prepare('PRAGMA database_list').get().file
 if(!file)return false // In-memory databases have no persistent state.
 const target=file+'.pre-v'+migrations.length+'-'+randomUUID()+'.bak'
 writeFileSync(target,'',{flag:'wx',mode:0o600})
 try{
  db.prepare('VACUUM INTO ?').run(target)
 }catch(error){
  unlinkSync(target)
  throw error
 }
 db.prepare('ATTACH DATABASE ? AS prior').run(target)
 const check=db.prepare('PRAGMA prior.integrity_check').all()
 if(check.length!==1||check[0].integrity_check!=='ok'||
    db.prepare('PRAGMA prior.user_version').get().user_version!==version)
  throw Error('SQLite snapshot verification failed')
 return true
}

// Version 2 only adds publication storage. Abort the upgrade if an existing
// record has changed. Compare inside SQLite without logging any private data.
function verifyPostsUpgrade(db){
 for(const table of ['site_owner','site_sessions','site_throttle','site_learning','site_edits']){
  for(const [a,b] of [['main','prior'],['prior','main']]){
   if(db.prepare(`SELECT * FROM ${a}.${table} EXCEPT SELECT * FROM ${b}.${table} LIMIT 1`).get())
    throw Error('Unexpected changes to '+table+' during the publication upgrade')
  }
 }
}

export function migrateSite(db){
 const version=()=>db.prepare('PRAGMA user_version').get().user_version
 const from=version()
 if(from>=migrations.length)return
 const saved=snapshot(db,from)
 db.exec('BEGIN IMMEDIATE')
 try {
  for(let i=version();i<migrations.length;i++){
   migrations[i](db)
   if(saved&&from===1&&migrations[i]===createPosts)verifyPostsUpgrade(db)
   db.exec('PRAGMA user_version = '+(i+1))
  }
  db.exec('COMMIT')
 }catch(error){
  db.exec('ROLLBACK')
  throw error
 }finally{
  if(saved)db.exec('DETACH DATABASE prior')
 }
}

function repairSpringEnding(db){
 // The published Spring answer overrides the Markdown. Repair only its original
 // duplicated ending, once. A later edit must always win, even during rollout.
 const ending='避免创建不需要的 Bean。'
 const duplicate=ending+'件满足时（类路径存在指定类、用户未自定义相关Bean）才加载自动配置，避免不必要的Bean创建'
 db.prepare(`UPDATE site_edits
   SET fields=json_set(fields,'$.body',replace(json_extract(fields,'$.body'),?,?)),
       rev=rev+1,updated=unixepoch()
   WHERE id='q19-6' AND rev=1 AND instr(json_extract(fields,'$.body'),?)>0`)
   .run(duplicate,ending,duplicate+'</p></li></ul></aside>')
}

// The repeat-delivery card was removed, then its replacement was saved over
// the neighboring ordering question. Repair only this exact pair of revisions.
function restoreOrderedConsumption(db){
 const get=db.prepare('SELECT rev,fields FROM site_edits WHERE id=?')
 const layout=get.get('b20'),repeat=get.get('q20-4'),ordered=get.get('q20-5')
 if(layout?.rev!==1||repeat?.rev!==2||ordered?.rev!==2)return
 const topic=JSON.parse(layout.fields)
 const replacement=JSON.parse(ordered.fields)
 if(JSON.stringify(topic.plan)!=='[["drop","20-4"]]'||
    replacement.title!=='什么是消息重复消费？如何保证消息的幂等性？'||!replacement.body?.trim())return

 // Empty differences select the built-in title and answer. Advance all three
 // revisions so open tabs invalidate both cached answers and their old layout.
 const update=db.prepare('UPDATE site_edits SET fields=?,rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?')
 update.run(ordered.fields,'q20-4',repeat.rev)
 update.run('{}','q20-5',ordered.rev)
 update.run(JSON.stringify({...topic,plan:[]}),'b20',layout.rev)
}

// These four published bodies shadow the revised JUC Markdown. Match the
// exact reviewed text and revision, keeping titles and any later edits.
function publishJucRevision(db){
 useRevisedAnswers(db,[
  ['q14-1', 1,'43116d9024d5aa26f6b03b80434b885dc50d3b4d7c09f6a0775a26ec0be82877'],
  ['q14-2', 2,'9e6d8dab0796c4cfd991a22dc1c75ca0022e828c8cafe56172e4ceb16802e459'],
  ['q14-17',1,'d0ea2e20524bfd00cd62a3ef2c6d5cac25274c9a250ccac5f29e5576401aa330'],
  ['q14-7', 1,'2c60e3017933080f42647103b1f8fe2564983fb96c001180c84b0aee9cd86c4e']
 ])
}

// The revised interview bank replaces four answers and retires the login
// streak and transfer exercises. Invalidate all six old cached bodies.
function publishInterviewRevision(db){
 useRevisedAnswers(db,[
  ['q15-1', 1,'98d580168192d6a8ee50922141a43f3e52d71f8f0fcf987624cffeb5a891831a'],
  ['q15-3', 1,'3b311e2ad707e1d9b8a4eba62660ca8cd4b9019be36116ebad03df06c2029bcd'],
  ['q15-4', 1,'074a5169e8243e228d0f42162f877b62e7f78339bbe8b64a9d6f7a87063329ad'],
  ['q15-7', 1,'4b940ae477d4e6ea8769d1515ef21b2e791169265efdb000e41fabc2551b36d2'],
  ['q16-22',2,'019da32ca6e44a2c2148def1738e15b62dd4e8b41ca6286797daf2fb711e120d'],
  ['q17-1', 1,'69a485d96b080d7ceee6439e18efbd2afb15217fccd79140df6b188218946e7b']
 ])
}

function useRevisedAnswers(db,prior){
 const read=db.prepare("SELECT json_extract(fields,'$.body') AS body FROM site_edits WHERE id=? AND rev=?")
 const publish=db.prepare(`UPDATE site_edits SET fields=json_remove(fields,'$.body'),
   rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?`)
 for(const [id,rev,digest] of prior){
  const body=read.get(id,rev)?.body
  if(typeof body==='string'&&createHash('sha256').update(body).digest('hex')===digest)
   publish.run(id,rev)
 }
}

// Published Java overrides shadow the static answers. Only append comments to
// the reviewed versions. Line numbers refer to the original, SHA-pinned text.
function annotateJava(db){
 const read=db.prepare("SELECT json_extract(fields,'$.code') AS code FROM site_edits WHERE id=? AND rev=?")
 const update=db.prepare(`UPDATE site_edits SET fields=json_set(fields,'$.code',?),
   rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?`)
 function add(id,rev,digest,comments){
  const code=read.get(id,rev)?.code
  if(typeof code!=='string'||createHash('sha256').update(code).digest('hex')!==digest)return
  const lines=code.split('\n')
  for(const [line,suffix] of comments)lines[line-1]+=suffix
  update.run(lines.join('\n'),id,rev)
 }
 add('j3',4,'3176474caae8e18827ce192700fd4ce4c97ae7c8a3d03d57e37e0c4bb40cc9fc',[
  [5,' // 保存当前窗口内的字符'],
  [8,'\n            // 重复字符可能在窗口中间，左端要一直移过它上一次出现的位置'],
  [14,' // 两个端点都算在窗口内']
 ])
 add('j146',6,'3aeac38820d33d41914cbc38160d7162cd52d651a9bc73e2b5970445eaba49d3',[
  [25,'\n            // 此时 head.next 仍是原来的首节点，要先改它的前驱'],
  [42,' // 保存链表节点本身，找到后可直接摘下并移到头部']
 ])
 add('j206',7,'20cdbd11b60709873340c9651b62bd23e5709974ce70d18ff1c4f55d202ef9e3',[
  [11,' // 已反转部分的头，第一轮让原头节点指向 null'],
  [14,' // 改变指向前，先保存未处理部分的入口'],
  [19,' // cur 到达 null 时，pre 就是新的头节点']
 ])
 add('j215',5,'2bc820c7e59d8d73f19bdc4279a1635bc908d0f5d5061a9bda72f7110aec7618',[
  [4,' // 小顶堆，堆顶是保留元素中最小的'],
  [6,'\n        // 超过 k 个就淘汰最小值，保留目前最大的 k 个数'],
  [11,' // 这 k 个数里最小的就是第 k 大']
 ])
 add('j25',3,'579658188c82979bda748efc2b95b253696d127ec5759bbebe66930cd6a94f6d',[
  [21,'\n        // 先确认有完整的 k 个节点再反转，避免改动末尾不足一组的节点'],
  [31,' // 先保存后继，避免反转时丢失剩余节点']
 ])
 add('j15',4,'f581c9a992c996e918a54183bd0d52403ca51fabcfa612ff3c859252b10ffd46',[
  [7,'\n            // 数组已排序，若 nums[i] 已经大于 0，从 i 开始任取三个数的和都大于 0'],
  [18,'\n                // 和偏小就右移 j，和偏大就左移 k']
 ])
 // The owner already annotated the centers and expansion bounds in LC5.
 add('j5',1,'a7ba15b572a4e088281a9b8aef4c5339fb326b9a98c0b5d631dde35f3e6c43b1',[
  [11,'\n                // 奇数时 i 是中心，偶数时 i 是左中心，向左退 (size - 1) / 2 格得到起点']
 ])
}

// Only these two reviewed saves shadow the restored examples. Keep any
// other fields, and never reset a later edit or an unrelated installation.
function restoreJavaSolutions(db){
 const read=db.prepare("SELECT json_extract(fields,'$.code') AS code FROM site_edits WHERE id=? AND rev=?")
 const restore=db.prepare(`UPDATE site_edits SET fields=json_remove(fields,'$.code'),
   rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?`)
 for(const [id,rev,digest] of [
  ['j5',2,'de9d0e7ff5668f62a68558fb2c914c3083c896be03b1879a280007997a101122'],
  ['j200',1,'b15504ccee05c4d9ac44f73e585a5f345c4ff705c2af0acc91566e32e1f13321']
 ]){
  const code=read.get(id,rev)?.code
  if(typeof code==='string'&&createHash('sha256').update(code).digest('hex')===digest)
   restore.run(id,rev)
 }
}

// LC25 and LC206 have custom solutions. Move just the sample list setup
// out of main, keeping the saved algorithms, comments and all other fields.
function extractListBuilders(db){
 const read=db.prepare("SELECT json_extract(fields,'$.code') AS code FROM site_edits WHERE id=? AND rev=?")
 const update=db.prepare(`UPDATE site_edits SET fields=json_set(fields,'$.code',?),
   rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?`)
 for(const [id,rev,digest] of [
  ['j25',4,'19b22751b877baa57bd3a1ee46d053bbbfbead24b1b80488ad5b74d110da8464'],
  ['j206',8,'c91cf41ba37817b8961a661297e9d0ba0d48e9d80ac0a8a704a06fa13f2e80d7']
 ]){
  const code=read.get(id,rev)?.code
  if(typeof code!=='string'||createHash('sha256').update(code).digest('hex')!==digest)continue
  const start=code.indexOf('        Node dummy = new Node(0);',code.indexOf('    public static void main('))
  const end=code.indexOf('        Node head = dummy.next;',start)
  const loop=code.slice(start,end)
  const helper='    static Node buildList(int... values) {\n'+loop.replace(' : vals)',' : values)')+
   '        return dummy.next;\n    }\n'
  const revised=code.replace('        int[] vals = {1, 2, 3, 4, 5};\n','')
   .replace(loop+'        Node head = dummy.next;', '        Node head = buildList(1, 2, 3, 4, 5);')
   .replace('    static void printList(',helper+'    static void printList(')
  update.run(revised,id,rev)
 }
}

// Match only the six saved explanations that shadow the new walkthroughs.
// The separate Java records and any newer explanation edits stay intact.
function publishWalkthroughs(db){
 useRevisedAnswers(db,[
  ['z3',5,'62bad8ee1f1fa352c6c727c80f76906c3bc91f1c06b8d511c57b54852d712a4b'],
  ['z15',3,'f0d7ad605ed40ea15d06df7dda024cfe87a38a187be1e1595f201f37d2ddcdf7'],
  ['z25',1,'ecd9d1d44fc1d0c67dd74d506a0d93b85a357d03de08df41b07fe5ad254d3dd9'],
  ['z146',1,'7228641ce8ff5e92e2c6a8ccb5562b92908f4b8fc1feb7ee530c145ebde7f969'],
  ['z206',1,'fdd247cda6428c208cca2cee682366342163b77ecac42238df1d3f198fe0a5f5'],
  ['z215',1,'453537003dee5498633d632d3d835339984cbfa9a5476e3fd48b918e2b0cb0d0']
 ])
}

// Keep both hand-edited overrides. Only change the reviewed expression in
// each exact save, leaving later revisions and unrelated fields untouched.
function applyReviewedJava(db){
 patchSavedJava(db,[
  ['j33',1,'84b08dd7df00b349819a71fc870c798e5904caf093da1c70d074932e587c388d',
   'int mid = left + (right - left) / 2;', 'int mid = (left + right) / 2;'],
  ['j215',6,'76bb6cc60f27904dbd435ed23edeac5a76375911f04f95b4d1e132612e69b37a',
   'queue.offer(num);', 'queue.add(num);']
 ])
}

function repairStackAndConstructor(db){
 patchSavedJava(db,[
  ['j20',1,'bc18108fd8c5014efde28c385bfb6687a85fad04b75c613e24f16354269fcb2e',
   'stack.push(ch //', 'stack.push(ch); //'],
  ['j146',7,'4e97115e886011a71ea73037d2ed2fc9444f4bad22945370c9f56c27df4fe7d9',
   '        private Node() {} //无参构造\n', '']
 ])
}

function patchSavedJava(db,changes){
 const read=db.prepare("SELECT json_extract(fields,'$.code') AS code FROM site_edits WHERE id=? AND rev=?")
 const update=db.prepare(`UPDATE site_edits SET fields=json_set(fields,'$.code',?),
   rev=rev+1,updated=unixepoch() WHERE id=? AND rev=?`)
 for(const [id,rev,digest,before,after] of changes){
  const code=read.get(id,rev)?.code
  if(typeof code!=='string'||createHash('sha256').update(code).digest('hex')!==digest)continue
  update.run(code.replace(before,after),id,rev)
 }
}
