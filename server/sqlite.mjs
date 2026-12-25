import {DatabaseSync} from 'node:sqlite'

// Only the D1 operations used by the existing repositories. Statements are
// synchronous so a batch transaction cannot interleave with another request.
export function openSite(path) {
 const db = new DatabaseSync(path, {open:true, allowExtension:false, enableDoubleQuotedStringLiterals:false})
 db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF')
 if (!db.prepare('SELECT 1 FROM site_owner WHERE id=1').get()) throw Error('Site owner missing')
 // The published Spring answer overrides the Markdown. Repair only its original
 // duplicated ending, once. A later edit must always win, even during rollout.
 const ending='避免创建不需要的 Bean。'
 const duplicate=ending+'件满足时（类路径存在指定类、用户未自定义相关Bean）才加载自动配置，避免不必要的Bean创建'
 db.prepare(`UPDATE site_edits
   SET fields=json_set(fields,'$.body',replace(json_extract(fields,'$.body'),?,?)),
       rev=rev+1,updated=unixepoch()
   WHERE id='q19-6' AND rev=1 AND instr(json_extract(fields,'$.body'),?)>0`)
   .run(duplicate,ending,duplicate+'</p></li></ul></aside>')
 function prepare(sql) {
  const query=db.prepare(sql)
  return {
   bind(...args) {
    return {
     first:()=>query.get(...args)??null,
     all:()=>({results:query.all(...args)}),
     run:()=>({meta:{changes:query.run(...args).changes}})
    }
   },
   run:()=>query.run()
  }
 }
 function batch(statements) {
  db.exec('BEGIN IMMEDIATE')
  try {
   const result=statements.map(statement=>statement.run())
   db.exec('COMMIT')
   return result
  } catch(error) {
   db.exec('ROLLBACK')
   throw error
  }
 }
 return {prepare,batch,close:()=>db.close()}
}
