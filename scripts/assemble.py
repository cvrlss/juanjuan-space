"""Assemble both editions from data, Vite assets and a named HTML template."""
import base64
import hashlib
import gzip
import json
import re
import shutil
from pathlib import Path
from string import Template
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[1]
pages = root/'backend'
frontend = root/'frontend'
src = frontend/'src/assets'
build = root/'build'
web = build/'web'
portable = build/'portable'
out = build/'out'

def read(path):
    return path.read_text('utf8')

def encode(value):
    return json.dumps(value,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')

def as_url(raw,ext):
    return 'data:image/'+ext+';base64,'+base64.b64encode(raw).decode()

def shell(assets, data, styles=''):
    return Template(read(frontend/'index.html')).substitute(
        favicon=as_url((src/'cat.svg').read_bytes(),'svg+xml'),logo=read(src/'cat.svg'),
        scene=read(src/'breeze.svg'),boot=read(frontend/'boot.html')+styles,assets=assets,data=data)

def tag(name, value):
    return '<script type="application/json" id="'+name+'">'+encode(value)+'</script>'

def offline_edition(sheet, media):
    # Actively enumerate what is allowed into an exported copy.
    js=read(portable/'app.js')
    css,=portable.glob('*.css')
    parts={k:json.loads(read(out/path)) for k,path in sheet['paths'].items() if path.endswith('.json')}
    fields={'catalog':encode(sheet),'parts':encode(parts),'markdown':read(src/'vendor/markdown-it.min.js'),
            'css':read(css),'bundle':js,'edition':'{}','media':'{}'}
    start,end=shell('<!--STYLE-->','<!--PAYLOAD-->').split('<!--PAYLOAD-->')
    head,body=start.split('<!--STYLE-->')
    template=[head+'<style id="css">',{'id':'css'},'</style>'+body]
    for key in ['catalog','parts','media','edition','source-shell','markdown','bundle']:
        kind='' if key in ('markdown','bundle') else ' type="application/json"'
        template.extend([f'<script id="{key}"{kind}>',{'id':key},'</script>'])
    template.append(tag('licenses',read(out/'licenses.txt'))+end)
    fields['source-shell']=encode(template)
    for name,field in fields.items():
        assert '</script' not in field.lower(), name
    raw=encode({'template':template,'fields':fields,'paths':list(media)}).encode()
    url='data/portable.'+hashlib.sha256(raw).hexdigest()[:14]+'.txt'
    (out/url).write_bytes(raw)
    with (build/'卷卷空间.html').open('w',encoding='utf8',newline='\n') as target:
        for part in template:
            if isinstance(part,str):target.write(part)
            elif part['id']=='media':
                target.write('{')
                for i,(name,ext) in enumerate(media.items()):
                    if i:target.write(',')
                    target.write(encode(name)+':'+encode(as_url((out/name).read_bytes(),ext)))
                target.write('}')
            else:target.write(fields[part['id']])
    return url

def lazy_styles(manifest,entry):
    # Keep the same dependency order as the bundle, including shared reader CSS.
    def collect(key,seen,paths):
        if key in seen:return
        seen.add(key)
        chunk=manifest[key]
        for dep in chunk.get('imports',[]):collect(dep,seen,paths)
        paths.extend(p for p in chunk.get('css',[]) if p not in paths)
    result={}
    for key in entry.get('dynamicImports',[]):
        paths=[]
        collect(key,{'frontend/src/main.ts'},paths)
        if paths:result[manifest[key]['name']]=paths
    return result

def online(sheet):
    manifest=json.loads(read(web/'.vite/manifest.json'))
    entry=manifest['frontend/src/main.ts']
    for chunk in manifest.values():
        assert (web/chunk['file']).is_file(),chunk['file']
    for file in (web/'assets').glob('*'):
        assert file.is_file()
    shutil.copytree(web/'assets',out/'assets',dirs_exist_ok=True)
    tags=[f'<link rel="preload" href="{path}" as="style">' for path in entry.get('css',[])]
    styles=''.join(f'<link rel="stylesheet" href="{path}">' for path in entry.get('css',[]))
    for key in entry.get('imports',[]):
        tags.append(f'<link rel="modulepreload" href="{manifest[key]["file"]}">')
    tags.append(f'<script type="module" src="{entry["file"]}"></script>')
    data=tag('catalog',sheet)+tag('edition',{})+tag('lazyStyles',lazy_styles(manifest,entry))
    page=shell('\n'.join(tags),data,styles).encode()
    (out/'index.html').write_bytes(page)
    (out/'_routes.json').write_bytes(b'{"version":1,"include":["/api/*"],"exclude":[]}')
    (out/'_headers').write_bytes((pages/'headers.txt').read_bytes())
    for file in out.rglob('*'):
        if not file.is_file():continue
        assert file.stat().st_size < 25*1024*1024 and file.suffix not in {'.sql','.db','.env','.py'}
        if file.parent.name in ['media','data']:
            assert hashlib.sha256(file.read_bytes()).hexdigest()[:14] in file.name
    critical=[out/path for path in entry.get('css',[])]+[out/entry['file']]
    critical.extend(out/manifest[key]['file'] for key in entry.get('imports',[]))
    print('HTML, gzip, critical gzip with CSS + JS:',len(page),len(gzip.compress(page)),
          len(gzip.compress(page))+sum(len(gzip.compress(x.read_bytes())) for x in critical))

def assemble():
    sheet,media,catalog,groups=[json.loads(read(build/(name+'.json'))) for name in ['shell','media','catalog','groups']]
    assert set(catalog)==set(groups)
    assert all(name in sheet['paths'] for name in groups.values())
    licenses=[read(portable/'licenses.md'),read(src/'vendor/LICENSE'),read(root/'content/algorithm/LICENSE-LC100-ACM.txt')]
    (out/'licenses.txt').write_bytes(('\n\n'.join(licenses)+'\n').encode())
    sheet['paths']['portable']=offline_edition(sheet,media)
    online(sheet)
    for name in ['catalog.json','groups.json']:shutil.copyfile(build/name,pages/name)
    cards = [[[q['id'],[p['id'] for p in q.get('parts',[])]] for q in d['qs']] for d in sheet['docs']]
    (pages/'cards.json').write_text(json.dumps(cards,separators=(',',':')),encoding='utf8')
    categories = [d['cat'] for d in sheet['docs']]
    (pages/'categories.json').write_text(json.dumps(categories),encoding='utf8')
    # Publish from a fresh output tree. Never ship stale files or local Wrangler state.
    public=pages/'public'
    with TemporaryDirectory(dir=build) as temp:
        if public.exists():public.rename(Path(temp)/'previous')
        try:out.rename(public)
        except Exception:
            if (Path(temp)/'previous').exists():(Path(temp)/'previous').rename(public)
            raise
    print('Ready:',len(catalog),'editable keys and',len(sheet['paths']),'lazy assets')

if __name__=='__main__':assemble()
