import {DatabaseSync} from 'node:sqlite'
import {migrateSite} from './migrations.mjs'

// Only the D1 operations used by the existing repositories. Statements are
// synchronous so a batch transaction cannot interleave with another request.
export function openSite(path) {
 const db = new DatabaseSync(path, {open:true, allowExtension:false, enableDoubleQuotedStringLiterals:false})
 try {
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=3000; PRAGMA foreign_keys=ON; PRAGMA trusted_schema=OFF')
  if (!db.prepare('SELECT 1 FROM site_owner WHERE id=1').get()) throw Error('Site owner missing')
  migrateSite(db)
 } catch(error) {
  db.close()
  throw error
 }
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
