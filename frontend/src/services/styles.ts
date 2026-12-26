// Own the lifetime of lazy stylesheets. Vite remembers a preload URL even if
// the request failed, so repeating import() alone can show an unstyled view.
const styles:Record<string,string[]>=JSON.parse(document.getElementById('lazyStyles')?.textContent||'{}')
const sheets=new Map<string,Promise<void>>()

function stylesheet(path:string){
 const existing=sheets.get(path)
 if(existing)return existing
 const link=document.createElement('link')
 link.rel='stylesheet'
 link.crossOrigin=''
 link.href='/'+path
 const job=new Promise<void>((resolve,reject)=>{
  function finish(ok:boolean){
   clearTimeout(timer)
   link.onload=link.onerror=null
   if(ok)return resolve()
   sheets.delete(path)
   link.remove()
   reject(Error('Stylesheet unavailable: '+path))
  }
  const timer=setTimeout(()=>finish(false),25000)
  link.onload=()=>finish(true)
  link.onerror=()=>finish(false)
 })
 sheets.set(path,job)
 document.head.append(link)
 return job
}

export function withStyles<T>(chunk:string,load:()=>Promise<T>):Promise<T>{
 const paths=styles[chunk]
 if(!paths)return load() // The portable edition already includes all CSS.
 // Insert links before import() so the bundler can reuse them. Load code and
 // styles in parallel, but never expose the module until both have succeeded.
 const ready=Promise.all(paths.map(stylesheet))
 return Promise.all([load(),ready]).then(([module])=>module)
}
