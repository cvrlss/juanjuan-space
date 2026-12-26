// Public reads never select drafts, private revision numbers or editing times.
// Keep the currently published copy intact when saving a new draft.
export function postRepository(db){
 const sql=(query,...args)=>db.prepare(query).bind(...args)
 const guard='EXISTS(SELECT 1 FROM site_sessions WHERE digest=? AND expires>?)'
 const owned='id=? AND kind=? AND rev=? AND '+guard
 const saved=' RETURNING id,rev,published'
 const updates={
  draft:'draft=?',
  publish:'live=?,draft=NULL,published=?',
  withdraw:'draft=coalesce(draft,live),live=NULL,published=NULL'
 }
 return {
  read(kind,id,author){
   const query=author
    ?'SELECT id,rev,published,updated,draft IS NOT NULL AS hasDraft,coalesce(draft,live) AS content FROM site_posts WHERE kind=? AND id=?'
    :'SELECT id,published,live AS content FROM site_posts WHERE kind=? AND id=? AND live IS NOT NULL'
   return sql(query,kind,id).first()
  },
  list(kind,offset,limit,author){
   const doc=author?'coalesce(draft,live)':'live'
   const extra=author?',rev,updated,draft IS NOT NULL AS hasDraft':''
   const order=author?'ORDER BY updated DESC,id DESC':'AND live IS NOT NULL ORDER BY published DESC,id DESC'
   const project=kind==='project'?`,json_extract(${doc},'$.tech') AS tech,
    json_extract(${doc},'$.cover') AS cover,substr(json_extract(${doc},'$.body'),1,161) AS excerpt`:''
   return sql(`SELECT id,published,json_extract(${doc},'$.title') AS title${project}${extra}
    FROM site_posts WHERE kind=? ${order} LIMIT ? OFFSET ?`,kind,limit,offset).all()
  },
  write({id,kind,rev,action,content},digest,now){
   const payload=content?JSON.stringify(content):null
   if(!id){
    const live=action==='publish'
    return sql(`INSERT INTO site_posts(kind,rev,draft,live,updated,published)
     SELECT ?,1,?,?,?,? WHERE ${guard}${saved}`,kind,live?null:payload,live?payload:null,now,live?now:null,digest,now).first()
   }
   const match=[id,kind,rev,digest,now]
   if(action==='delete')return sql('DELETE FROM site_posts WHERE live IS NULL AND '+owned+' RETURNING id',...match).first()
   const args=action==='publish'?[payload,now]:action==='draft'?[payload]:[]
   const condition=action==='withdraw'?' AND live IS NOT NULL':''
   return sql(`UPDATE site_posts SET ${updates[action]},updated=?,rev=rev+1 WHERE ${owned}${condition}${saved}`,
    ...args,now,...match).first()
  }
 }
}
