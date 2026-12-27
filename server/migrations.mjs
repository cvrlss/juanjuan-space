import {readFileSync,writeFileSync,unlinkSync} from 'node:fs'
import {randomUUID} from 'node:crypto'

// Append-only. SQLite's user_version tracks the migrations applied on ECS.
const migrations=[repairSpringEnding,createPosts,restoreOrderedConsumption]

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
