// The Pages deploy token need not have D1 administration privileges.
// Bootstrap only on the first authenticated request on a pre-sync database.
export function learningRepository(db){
 const sql=(q,...args)=>db.prepare(q).bind(...args)
 return {
  async read(since){
   try{
    return await sql('SELECT rev, CASE WHEN rev<>? THEN records END AS records FROM site_learning WHERE owner=1',since).first()
   }catch(error){
    if(!String(error).includes('no such table: site_learning'))throw error
    await db.prepare('CREATE TABLE IF NOT EXISTS site_learning (owner INTEGER PRIMARY KEY CHECK(owner=1), rev INTEGER NOT NULL, records TEXT NOT NULL)').run()
    return sql('SELECT rev,records FROM site_learning WHERE owner=1').first()
   }
  },
  save(rev,records,digest,now){
   const valid='EXISTS(SELECT 1 FROM site_sessions WHERE digest=? AND expires>?)'
   return rev===0
    ?sql('INSERT OR IGNORE INTO site_learning(owner,rev,records) SELECT 1,1,? WHERE '+valid+' RETURNING rev',records,digest,now).first()
    :sql('UPDATE site_learning SET records=?,rev=rev+1 WHERE owner=1 AND rev=? AND '+valid+' RETURNING rev',records,rev,digest,now).first()
  }
 }
}
