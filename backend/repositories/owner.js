// Keep the account and session writes in a single D1 batch.
export function ownerRepository(db){
 const sql=(query,...args)=>db.prepare(query).bind(...args)
 return {
  findSession:(digest,now)=>sql('SELECT 1 FROM site_sessions WHERE digest=? AND expires>?',digest,now).first(),
  revoke:digest=>sql('DELETE FROM site_sessions WHERE digest=?',digest).run(),
  findOwner:()=>sql('SELECT name,salt,verifier FROM site_owner WHERE id=1').first(),
  recordAttempt:(bucket,expires)=>sql(
   'INSERT INTO site_throttle(bucket,hits,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',
   bucket,expires
  ).first(),
  async changePassword(owner,name,salt,verifier){
   const [result]=await db.batch([
    sql('UPDATE site_owner SET name=?,salt=?,verifier=? WHERE id=1 AND salt=?',name,salt,verifier,owner.salt),
    sql('DELETE FROM site_sessions WHERE EXISTS(SELECT 1 FROM site_owner WHERE salt=?)',salt)
   ])
   return result.meta.changes
  },
  async signIn(owner,name,previous,digest,now,expires){
   const result=await db.batch([
    ...(owner.name!==name?[sql('UPDATE site_owner SET name=? WHERE id=1 AND name=? AND salt=?',name,owner.name,owner.salt)]:[]),
    sql('DELETE FROM site_sessions WHERE digest=? OR expires<=?',previous,now),
    sql('DELETE FROM site_throttle WHERE expires<=?',now),
    sql('INSERT INTO site_sessions(digest,expires) SELECT ?,? WHERE EXISTS(SELECT 1 FROM site_owner WHERE salt=? AND name=?)',
        digest,expires,owner.salt,name)
   ])
   return result.at(-1).meta.changes
  }
 }
}
