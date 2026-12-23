import {createServer} from 'node:http'
import {timingSafeEqual} from 'node:crypto'
import {createConnection} from 'node:net'
import {Readable} from 'node:stream'
import {dispatch} from '../backend/routes/index.js'
import {openSite} from './sqlite.mjs'

const DB=openSite(process.env.JJ_DB||'/var/lib/juanjuan/site.sqlite')
const compare=(value,stored)=>value.length===stored.length && timingSafeEqual(Buffer.from(value),Buffer.from(stored))
let active=false
async function runJava(code, signal) {
 if (active) return {status:'busy',output:''}
 active=true
 const client=createConnection({path:'/run/juanjuan-java.sock',signal})
 try {
  client.setTimeout(16000,()=>client.destroy(Error('Runner timeout')))
  const size=Buffer.alloc(4)
  size.writeUInt32BE(code.length)
  // Do not half-close the connection. The worker treats EOF as a stop request.
  client.write(Buffer.concat([size,code]))
  let result=''
  client.setEncoding('utf8')
  for await (const chunk of client) {
   result+=chunk
   if(result.length>220000) throw Error('Invalid runner response')
  }
  return JSON.parse(result)
 } catch {
  return {status:'failed',output:''}
 } finally {
  client.destroy()
  active=false
 }
}
const env={DB,compare,runJava}
const server=createServer(async (incoming,out)=>{
 const controller=new AbortController()
 out.once('close',()=>{if(!out.writableEnded)controller.abort()})
 try {
  if(!incoming.url.startsWith('/api/') || !incoming.headers.host) {
   out.writeHead(404).end()
   return
  }
  const headers=new Headers(incoming.headers)
  headers.set('CF-Connecting-IP',incoming.headers['x-real-ip']||'local')
  const method=incoming.method
  const request=new Request('https://'+headers.get('host')+incoming.url,{
   method,headers,signal:controller.signal,
   ...(!['GET','HEAD'].includes(method)?{body:Readable.toWeb(incoming),duplex:'half'}:{})
  })
  const response=await dispatch({request,env})
  const body=Buffer.from(await response.arrayBuffer())
  out.writeHead(response.status,Object.fromEntries(response.headers))
  out.end(body)
 } catch {
  if(!out.headersSent)out.writeHead(400,{'Cache-Control':'no-store'})
  out.end()
 }
})
server.requestTimeout=30000
server.listen(Number(process.env.JJ_PORT||8941),'127.0.0.1')
process.once('SIGTERM',()=>server.close(()=>DB.close()))
