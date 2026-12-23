const messages:Record<string,string>={
 credentials:'账号或密码不正确。',
 session:'登录已过期，请关闭并保留草稿，重新登录。',
 rate:'尝试次数过多，请十分钟后再试。',
 conflict:'其他设备已更新此项。草稿已保留，请刷新核对后再保存。',
 size:'内容过长，请精简后保存。',
 format:'内容格式有误，请检查后重试。'
}
const unavailable='暂时无法连接网站，请稍后重试。'

export async function siteRequest<T>(path:string,body?:object,method=body?'POST':'GET',keepalive=false,cancel?:AbortSignal):Promise<T>{
 const controller=new AbortController()
 const stop=()=>controller.abort()
 if(cancel?.aborted)stop()
 cancel?.addEventListener('abort',stop,{once:true})
 const timer=setTimeout(()=>controller.abort(),30000)
 try{
  const response=await fetch('/api/'+path,{
   method,keepalive,mode:'same-origin',cache:'no-store',signal:controller.signal,
   headers:{'X-Juan':'1','Content-Type':'application/json'},
   body:body?JSON.stringify(body):undefined
  })
  if(!response.headers.get('Content-Type')?.includes('application/json'))throw Error(unavailable)
  const result=await response.json()
  if(!response.ok)throw Object.assign(Error(messages[result.error]||unavailable),{status:response.status})
  return result
 }catch(error){
  if(controller.signal.aborted||error instanceof TypeError)throw Error('网络异常，请刷新核对是否已保存。')
  throw error
 }finally{clearTimeout(timer);cancel?.removeEventListener('abort',stop)}
}
