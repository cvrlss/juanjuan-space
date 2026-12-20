import re,json,gzip,hashlib,sys
from pathlib import Path
from zipfile import ZipFile
root=Path(__file__).resolve().parent
out=root/'public'
out.mkdir(exist_ok=True)
# Keep obsolete hashed assets away from the next upload without deleting earlier builds.
if (out/'data').is_dir():
    with ZipFile(root.parent/'build'/'juanjuan-pages-lazy.zip') as z:
        for old in (out/'data').glob('*'):
            if old.relative_to(out).as_posix() not in z.namelist() and re.fullmatch(r'[\w-]+\.[0-9a-f]{14}\.[a-z]+',old.name):
                (root/'.retired').mkdir(exist_ok=True)
                old.replace(root/'.retired'/old.name)
with ZipFile(root.parent/'build'/'juanjuan-pages-lazy.zip') as z:
    html=z.read('index.html').decode()
    assert 'go(firstView)' in html and '/*DOCS*/' not in html
    catalog={}
    for f in z.namelist():
        if f=='index.html':continue
        assert re.fullmatch(r'(?:media|data)/[\w.-]+',f)
        if not (out/f).is_file():z.extract(f,out)
        assert hashlib.sha256((out/f).read_bytes()).hexdigest()[:14] in f
        if f.endswith('.json') and not f.startswith('data/search.'):
            for key,values in json.loads(z.read(f)).items():
                fields={}
                if key[0] in 'dqsar':fields['title']={'d':100,'q':500,'s':300,'a':150,'r':300}[key[0]]
                if key.startswith('s'):catalog['u'+key[1:].split('-')[0]]={'title':80}
                for part in values:
                    if part!='heading':fields[part]=260000 if key.startswith('z') else 150000
                catalog[key]=fields
    for i,u in enumerate(json.JSONDecoder().raw_decode(html.split(',cc=',1)[1])[0]['units']):
        for j,sec in enumerate(u['sections']):
            for k,b in enumerate(sec['blocks']):
                if 'img' in b:catalog[f's{i}-{j}']['b'+str(k)]=800
    assert len(catalog)==862,len(catalog)
    (root/'catalog.json').write_text(json.dumps(catalog),'utf8')
    listing=set(z.namelist())|{'_headers','_routes.json'}
def change(a,b):
    global html
    assert html.count(a)==1,(a,html.count(a))
    html=html.replace(a,b)
change('edits?.[key]?.[part]??f.text','edits?.[key]?.[part]??window.jjSite?.published[key]?.[part]??f.text')
change("popup('学习设置',`","popup('学习设置',`${accountLine()}")
change("case 'settings':settings();break;", """case 'login':accountForm();break;
 case 'logout':siteLogout();break;
 case 'password':accountForm(true);break;
 case 'settings':settings();break;""")
change('内容修改、自建模块、笔记和进度保存在当前浏览器。修改只对当前浏览器生效，不会同步到其他设备。','站长保存的题库修改对所有人可见。自建模块、笔记、草稿和学习进度仅保存在当前浏览器。')
change("function editContent(key){","function editContent(key){\n if(!site.owner){toast('请先在学习设置中登录站长账号');return}")
change("function reopenEdit(key){","function reopenEdit(key){\n if(!site.owner){toast('请先在学习设置中登录站长账号');return}")
change('loadEdits();go(firstView);clearTimeout(slowBoot);bootPanel.remove();',(root/'account.js').read_text('utf8')+"""
loadEdits();go(firstView);clearTimeout(slowBoot);bootPanel.remove();
requestAnimationFrame(()=>setTimeout(startLibrary,0));""")
change('<style>/* LC100-',"""<style>
html:not(.canEdit) .bookEdit{display:none!important}
#editor.accountForm input{display:block;width:100%;margin:8px 0 16px;padding:12px;font:inherit;font-size:16px;background:var(--inset);border-radius:10px;color:var(--txt);border:1px solid var(--line)}
#accountLine .row{gap:8px}
</style><style>/* LC100-""")
change("if(available.has('course-'+n)||Object.hasOwn(hub.edits?.[key]||{},'b'+k))", "if(available.has('course-'+n)||Object.hasOwn(hub.edits?.[key]||{},'b'+k)||Object.hasOwn(site.published[key]||{},'b'+k))")
change("else hydrate(payload)","else {hydrate(payload);startLibrary()}")
change("\n  if(page==='home'){if(items.some(([, ,v])=>v.title))home()}","""
  if(page==='home'){if(items.some(([, ,v])=>v.title))home()}
  else if(page==='algoTask') {
   for(const id of ['a','z','j'].map(prefix=>prefix+algoCurrent))if(changes[id])refreshRevision(id)
  }else if(page==='doc'||page==='chapter'){
   for(const id of Object.keys(changes)){
    if(page==='doc'&&(id==='d'+idx||id.startsWith('q'+idx+'-')&&document.getElementById(id))||
       page==='chapter'&&(id==='u'+ccIndex||id.startsWith('s'+ccIndex+'-')))refreshRevision(id)
   }
  }""")
(out/'index.html').write_bytes(html.encode())
(out/'_routes.json').write_text('{"version":1,"include":["/api/*"],"exclude":[]}',encoding='utf8')
(out/'_headers').write_text('/*\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Referrer-Policy: strict-origin-when-cross-origin\n/data/*\n  Cache-Control: public, max-age=31536000, immutable\n/media/*\n  Cache-Control: public, max-age=31536000, immutable\n',encoding='utf8')
assert {f.relative_to(out).as_posix() for f in out.rglob('*') if f.is_file()}==listing,'Unexpected or stale release files'
print('Built',len(html.encode()),len(gzip.compress(html.encode())),hashlib.sha256(html.encode()).hexdigest()[:12])