export function revisionRepository(db){
 const sql=(query,...args)=>db.prepare(query).bind(...args)
 return {
  index:()=>sql("SELECT id,rev,json_extract(fields,'$.title') AS title FROM site_edits").all(),
  snapshot:()=>sql('SELECT id,rev,fields FROM site_edits').all(),
  byKeys:keys=>sql('SELECT id,rev,fields FROM site_edits WHERE id IN (SELECT value FROM json_each(?))',JSON.stringify(keys)).all(),
  revision:(key,rev)=>sql('SELECT fields FROM site_history WHERE id=? AND rev=?',key,rev).first(),
  history:(key,before)=>sql('SELECT rev,updated FROM site_history WHERE id=? AND rev<? ORDER BY rev DESC LIMIT 21',key,before).all(),
  // Enforce both the session and the expected revision in the write itself.
  save(key,version,fields,digest,now){
   const guard='EXISTS(SELECT 1 FROM site_sessions WHERE digest=? AND expires>?)'
   const payload=JSON.stringify(fields)
   return version===0
    ?sql('INSERT OR IGNORE INTO site_edits(id,rev,fields,updated) SELECT ?,1,?,? WHERE '+guard+' RETURNING rev',
         key,payload,now,digest,now).first()
    :sql('UPDATE site_edits SET fields=?,updated=?,rev=rev+1 WHERE id=? AND rev=? AND '+guard+' RETURNING rev',
         payload,now,key,version,digest,now).first()
  }
 }
}
