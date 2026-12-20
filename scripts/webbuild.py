"""Derive a static site from the final portable HTML. No personal browser state is read."""
import base64,gzip,re,hashlib,tarfile,io
from pathlib import Path
from PIL import Image
D=Path(__file__).resolve().parent
out=D/'site'
assets=out/'media'
assets.mkdir(parents=True,exist_ok=True)
s=(D.parent/'src/卷卷空间.html').read_text('utf8')
assert '<script type="application/json" id="edition">{}</script>' in s
files={}
def save(content,ext):
    binary=base64.b64decode(content,validate=True)
    with Image.open(io.BytesIO(binary)) as p:
        assert p.format.lower()==ext
        p.verify()
    name='media/'+hashlib.sha256(binary).hexdigest()[:24]+'.'+ext
    files[name]=len(binary)
    (out/name).write_bytes(binary)
    return name
s,n=re.subn(r'data:image/(gif|webp|png);base64,([A-Za-z0-9+/=]{130,})',lambda m:save(m[2],m[1]),s)
assert n==108,n
s,n=re.subn(r'(<script type="application/octet-stream" id="(?:cc|algo)-img-[^"]+">)([A-Za-z0-9+/=]+)</script>',lambda m:m[1]+save(m[2],'png')+'</script>',s)
assert n==163,n
def change(a,b,n=1):
    global s
    assert s.count(a)==n,(a,s.count(a))
    s=s.replace(a,b)
change("img-src data:;", "img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none';")
change("const newId=()=>crypto.randomUUID();", """const newId=()=>crypto.randomUUID?.()||'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,k=>(+k^(crypto.getRandomValues(new Uint8Array(1))[0]&15>>+k/4)).toString(16));""")
change("function fillAlgoPictures(scope){","""function courseAsset(el){
 const v=el.textContent;
 return v.startsWith('media/')?v:'data:image/png;base64,'+v
}
function fillAlgoPictures(scope){""")
for val in ["$('#cc-img-'+el.dataset.ccimg)","document.getElementById('algo-img-'+el.dataset.algimg)"]:
    change("'data:image/png;base64,'+"+val+".textContent","courseAsset("+val+")")
change("function editionFile(){",r"""// Fetch drawings on demand only when exporting a portable edition.
async function offlineParts(parts){
 const pages=parts.join('').split(/(media\/[0-9a-f]{24}\.(?:png|gif|webp))/g);
 const resources=new Map(), positions=[];
 for(let i=1;i<pages.length;i+=2){
  if(!resources.has(pages[i])){resources.set(pages[i],null);positions.push(pages[i])}
 }
 if(!positions.length)return parts;
 const button=document.querySelector('[data-act="edition"]');
 if(button)button.disabled=true;
 let done=0;
 const total=positions.length;
 async function fetchImage(){
  while(positions.length){
   const url=positions.pop(),r=await fetch(url,{mode:'same-origin'});
   if(!r.ok)throw Error('asset');
   const blob=await r.blob();
   const src=await new Promise((ok,fail)=>{
    const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=fail;f.readAsDataURL(blob)
   });
   resources.set(url,src.substring(src.indexOf(',')+1));
   if(button)button.textContent='打包配图 '+(++done)+' / '+total
  }
 }
 try{
  const all=await Promise.allSettled(Array.from({length:5},fetchImage));
  if(all.some(x=>x.status!=='fulfilled'))throw Error('incomplete');
  for(let i=1;i<pages.length;i+=2){
   const url=pages[i],type=url.split('.').pop();
   const bin=pages[i-1].endsWith('">')&&pages[i-1].slice(-125).includes('application/octet-stream');
   pages[i]=(bin?'':'data:image/'+type+';base64,')+resources.get(url)
  }
  return pages
 }finally{
  if(button){button.disabled=false;button.textContent='导出修订版网页'}
 }
}
async function editionFile(){""")
change("const a=document.createElement('a'),url=URL.createObjectURL(new Blob(parts,", """let packed;
 try{packed=await offlineParts(parts)}catch{toast('配图下载未完成，请检查网络后重试');return}
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob(packed,""")
change('移动文件、换浏览器或清理数据前，请先备份。','修改只对当前浏览器生效，不会同步到其他设备。切换网址、浏览器或清理数据前，请先备份。')
change("请在普通浏览器中打开此文件","请使用普通浏览器访问")
assert not re.search(r'(?i)(?:AKIA[A-Z0-9]{16}|LTAI[a-zA-Z0-9]{18,}|ghp_[A-Za-z0-9]{32,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|sk-[a-zA-Z0-9_-]{25,}|C:[/\\]+Users[/\\]+Administrator)',s)
b=s.encode()
(out/'index.html').write_bytes(b)
(out/'index.html.gz').write_bytes(gzip.compress(b,compresslevel=9,mtime=0))
with tarfile.open(D/'juan-site.tar','w',format=tarfile.USTAR_FORMAT) as bundle:
    for name in ['index.html','index.html.gz',*sorted(files)]:
        info=bundle.gettarinfo(str(out/name),arcname=name)
        info.uid=info.gid=info.mtime=0
        info.mode=0o644
        info.uname=info.gname=''
        with (out/name).open('rb') as f:bundle.addfile(info,f)
print('index, gz, assets, total images MB, home art bytes',len(b),(out/'index.html.gz').stat().st_size,len(files),round(sum(files.values())/1e6,2),sum(size for name,size in list(files.items()) if name.endswith('.webp') and name in re.search(r',art=(.*?),alg=',s)[1].split(',"media/')[0]))
print('sha256',hashlib.file_digest(open(D/'juan-site.tar','rb'),'sha256').hexdigest())