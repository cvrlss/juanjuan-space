import {checkOrigin,reply,fail} from '../middleware/http.js'
import {session} from '../middleware/session.js'
import {ownerRepository} from '../repositories/owner.js'
import {revisionRepository} from '../repositories/revisions.js'
import {library,edit} from './library.js'
import {authenticate,logout} from './account.js'

const endpoints=new Map([
 ['GET /api/library',library],
 ['PUT /api/edit',edit],
 ['POST /api/logout',logout],
 ['POST /api/login',ctx=>authenticate(ctx,false)],
 ['POST /api/password',ctx=>authenticate(ctx,true)]
])

// Upgrade the existing bound database on application startup. Fixed, idempotent DDL.
// No request parameter, user-supplied SQL or credential is involved.
let ready
async function upgrade(db){
 const check=db.prepare("SELECT COUNT(*) AS remaining FROM sqlite_master WHERE name IN ('site_history','keep_edits')")
 if((await check.first()).remaining){
  const [before,,,after]=await db.batch([
   db.prepare('SELECT COUNT(*) AS n FROM site_edits'),
   db.prepare('DROP TRIGGER IF EXISTS keep_edits'),
   db.prepare('DROP TABLE IF EXISTS site_history'),
   db.prepare('SELECT COUNT(*) AS n FROM site_edits')
  ])
  if(before.results[0].n!==after.results[0].n)throw Error('Unexpected change to current edits')
 }
 if((await check.first()).remaining!==0)throw Error('Database upgrade required')
}

export async function dispatch({request:req,env}){
 try{
  if(!env.DB)return reply({error:'unavailable'},503)
  const url=new URL(req.url)
  checkOrigin(req,url)
  const handle=endpoints.get(req.method+' '+url.pathname)
  if(!handle)fail(404,'route')
  ready??=upgrade(env.DB).catch(error=>{ready=undefined;throw error})
  await ready
  const now=Math.floor(Date.now()/1000)
  const owners=ownerRepository(env.DB)
  const auth=await session(req,owners,now)
  const response=await handle({req,params:url.searchParams,now,auth,owners,revisions:revisionRepository(env.DB)})
  response.headers.set('X-Juan-Schema','latest-only')
  return response
 }catch(err){
  return err.status&&err.status<500?reply({error:err.message},err.status):reply({error:'unavailable'},503)
 }
}
