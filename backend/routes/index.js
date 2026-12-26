import {checkOrigin,reply,fail,parse} from '../middleware/http.js'
import {session} from '../middleware/session.js'
import {ownerRepository} from '../repositories/owner.js'
import {revisionRepository} from '../repositories/revisions.js'
import {learningRepository} from '../repositories/learning.js'
import {learning} from './learning.js'
import {postRepository} from '../repositories/posts.js'
import {readPosts,writePost} from './posts.js'
import {library,edit,orderTopics} from './library.js'
import {changeBank} from './bank.js'
import {authenticate,logout} from './account.js'

const endpoints=new Map([
 ['GET /api/posts',readPosts],
 ['GET /api/author',ctx=>readPosts(ctx,true)],
 ['PUT /api/author',writePost],
 ['GET /api/learning',learning],
 ['PUT /api/learning',learning],
 ['GET /api/library',library],
 ['PUT /api/edit',edit],
 ['PUT /api/bank',changeBank],
 ['PUT /api/topic-order',orderTopics],
 ['POST /api/logout',logout],
 ['POST /api/java',async ({auth,req,runJava})=>{
  await auth.requireOwner()
  if(!runJava)fail(404,'route')
  const {code}=await parse(req,400000)
  if(typeof code!=='string'||!code.trim())fail(400,'format')
  const bytes=new TextEncoder().encode(code)
  if(bytes.length>192000)fail(413,'size')
  return reply(await runJava(bytes,req.signal))
 }],
 ['POST /api/login',ctx=>authenticate(ctx,false)],
 ['POST /api/password',ctx=>authenticate(ctx,true)]
])

export async function dispatch({request:req,env}){
 try{
  if(!env.DB)return reply({error:'unavailable'},503)
  const url=new URL(req.url)
  checkOrigin(req,url)
  const handle=endpoints.get(req.method+' '+url.pathname)
  if(!handle)fail(404,'route')
  const now=Math.floor(Date.now()/1000)
  const owners=ownerRepository(env.DB)
  const auth=await session(req,owners,now)
  return await handle({req,params:url.searchParams,now,auth,owners,posts:postRepository(env.DB),personal:learningRepository(env.DB),revisions:revisionRepository(env.DB),
   runJava:env.runJava,compare:env.compare})
 }catch(err){
  return err.status&&err.status<500?reply({error:err.message},err.status):reply({error:'unavailable'},503)
 }
}
