"""Build the Pages edition from webbuild.py output. Never read user storage."""
import base64, gzip, hashlib, json, re, shutil, zipfile
from pathlib import Path
from html.parser import HTMLParser
D=Path(__file__).resolve().parent
base=D/'site'
out=D/'lazy-site'
out.mkdir(exist_ok=True)
dist=D.parent/'build'
dist.mkdir(exist_ok=True)
s=(base/'index.html').read_text('utf8')
portable=s.rstrip()+'\n'
assert 'id="edition">{}</script>' in s
paths={}
def dump(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':'))
def encode(x):
    return dump(x).replace('<',r'\u003c')
def asset(key,data,ext='json'):
    raw=(dump(data) if ext=='json' else data).encode()
    name=f'data/{key}.{hashlib.sha256(raw).hexdigest()[:14]}.{ext}'
    paths[key]=name
    (out/name).parent.mkdir(exist_ok=True)
    (out/name).write_bytes(raw)
    return raw
def change(a,b):
    global s
    assert s.count(a)==1,(a[:60],s.count(a))
    s=s.replace(a,b)
def between(start,end,new):
    i=s.index(start)
    change(s[i:s.index(end,i)],new)
class Plain(HTMLParser):
    def __init__(self,markup):
        super().__init__()
        self.buf=[]
        self.feed(markup)
        self.close()
    def handle_data(self,text):
        self.buf.append(text)
def plain(text):
    return ''.join(Plain(text).buf).strip()

asset('portable',portable,'txt')
md=s.split('<script id="md-lib">')[1].split('</script>')[0]
integrity='sha256-'+base64.b64encode(hashlib.sha256(asset('md',md,'js')).digest()).decode()
change('<script id="md-lib">'+md+'</script>','')
hashes={}
for key in ['rich','java']:
    start='<script id="'+key+'-lib">'
    js=s.split(start)[1].split('</script>')[0]
    hashes[key]='sha256-'+base64.b64encode(hashlib.sha256(asset(key,js,'js')).digest()).decode()
    change(start+js+'</script>','')
i=s.index('<script>const docs=')+len('<script>const ')
j=s.index(';\n',i)
payload=s[i:j]
pos=0
records={}
for name in ['docs','pics','cc','art','alg']:
    assert payload.startswith(name+'=',pos)
    value,end=json.JSONDecoder().raw_decode(payload,pos+len(name)+1)
    records[name]=value
    pos=end+1
assert end==len(payload)
docs,cc,alg=records['docs'],records['cc'],records['alg']
assert (len(docs),sum(len(d['qs'])for d in docs),len(cc['units']),len(cc['q']),len(alg['rows']))==(28,325,11,80,121)
search={}
pics={}
for n,d in enumerate(docs):
    key='d'+str(n)
    group={key:{'body':d['intro']}}
    search[key]=plain(d['intro'])
    d['intro']=''
    for q in d['qs']:
        key='q'+q['id']
        group[key]={'body':q['a'],'heading':q.pop('h')}
        search[key]=plain(q['a'])
        q['a']=''
    for row in group.values():
        for m in re.finditer(r'<img [^>]*data-pic="(\d+)"[^>]*>',row['body']):
            pics[m[1]]=m[0]
    asset('bank-'+str(n),group)
for n,u in enumerate(cc['units']):
    group={}
    for j,section in enumerate(u['sections']):
        key=f's{n}-{j}'
        group[key]={}
        search[key]=[]
        for k,b in enumerate(section['blocks']):
            if 'html' in b:
                group[key]['b'+str(k)]=b['html']
                search[key].append(plain(b['html']))
                b['html']=''
            else:
                search[key].append('')
    asset('course-'+str(n),group)
review={}
for q in cc['q']:
    key='r'+str(q['id'])
    body='\n'.join(v for t in q['answer'][:2] for v in t.split('~'))
    review[key]={'body':body,'ask':q['answer'][2],'why':q.get('explanation') or ''}
    search[key]=list(review[key].values())
    q['answer']=['','','']
    q['explanation']=''
asset('review',review)
for p in alg['rows']:
    k=str(p['id'])
    asset('algo-'+k,{'a'+k:{'body':p['statement']},'z'+k:{'body':p['explain']},'j'+k:{'code':p['code']}})
    search['a'+k]=plain(p['statement'])
    search['z'+k]=plain(p['explain'])
    search['j'+k]=p['code']
    p['code']=p['statement']=p['explain']=''
asset('search',search)
change(payload,','.join(k+'='+encode(v) for k,v in records.items()))
# The rich editor validates backup fields before their originals are downloaded.
between('for(const text of [...docs.map(d=>d.intro)','bookIndex();',
        'for(const [key,img] of Object.entries('+encode(pics)+'))bankImages.set(key,img);\n')
change('const base=q.h,number=', 'const base=esc(q.t),number=')
change('q.h=v.title===label?base:', 'q.h=v.title===label?(q.heading||base):')
change('const markdown=window.markdownit({html:false,breaks:true});','')
change('const pristineBody='+s.split('const pristineBody=')[1].split('\n')[0],'')
between('const bookTitle=document.title;', 'const sectionKey=', '')
between("const head=document.createElement('head');"," let packed;",'const parts=await portableSource(data).catch(()=>null);\n if(!parts){toast("离线模板下载失败，请重试");return}\n')
# Render lists synchronously. Gate mutations of navigation state on the actual payload.
def gate(signature,code):
    change(signature+'{',signature+'{\n '+code+'\n')
gate("function go(name,i=idx,id='',offset=0)", """if(name==='doc'&&waitForPart('bank-'+i,docs[i].name,()=>go(name,i,id,offset)))return;
 if((name==='drill'||name==='entry'&&findItem(entryId).kind!=='link')&&waitForPart('md','个人笔记',()=>go(name,i,id,offset)))return;""")
gate('function readCourse(i,section=null)',"if(waitForPart('course-'+i,cc.units[i].title,()=>readCourse(i,section)))return;")
gate("function openAlgo(id,tab='desc',origin='list')","if(algoBy[id]&&waitForPart('algo-'+id,algoLabel(id),()=>openAlgo(id,tab,origin)))return;")
gate('function algoPreview(id)',"if(waitForPart('algo-'+id,algoLabel(id),()=>algoPreview(id)))return;")
gate("function ccReview(group='all')","if(waitForPart('review','复习 80 问',()=>ccReview(group)))return;")
gate('function openReview(id)',"if(waitForPart('review','复习 80 问',()=>openReview(id)))return;")
gate('function reopenEdit(key)',"if(waitForPart(editPart(key),'打开已修改的内容',()=>reopenEdit(key)))return;")
gate('function editContent(key)',"if(waitForPart(editPart(key),'打开编辑器',()=>editContent(key)))return;\n if(waitForPart(key.startsWith('j')?'java':'rich','打开编辑器',()=>editContent(key)))return;")
change("case 'intro':go('doc',v);","case 'intro':if(waitForPart('bank-'+v,docs[v].name,()=>el.click()))return;go('doc',v);")
change("case 'show':box.","case 'show':if(waitForPart('bank-'+q.i,docs[q.i].name,()=>el.click()))return;box.")
change('<h2>${q.h}</h2>','<h2>${q.h||esc(q.t)}</h2>')
gate('function editItem(item)',"if(waitForPart('rich','打开编辑器',()=>editItem(item)))return;")
# Full-text index is fetched only for non-empty global searches. Always prioritize local edits.
change("const solution=txt(algoSolution(p));", """const code=p.code||searchText['j'+p.id]||'';
  const solution=p.explain?txt(algoSolution(p)):(searchText['z'+p.id]||'')+' '+txt(algoRecord(p.id).note||'');""")
change("+' '+txt(p.statement)","+' '+(p.statement?txt(p.statement):searchText['a'+p.id]||'')")
change('||p.code.toLowerCase().includes(input)','||code.toLowerCase().includes(input)')
change("solution+' '+p.code","solution+' '+code")
change("d.title,d.text);","d.title,d.intro?d.text:searchText['d'+d.i]||'');")
change("q.t,q.body);","q.t,q.a?q.body:searchText['q'+q.id]||'');")
between("if(sec.body==null)sec.body=", "add('ccLoc'", '')
change("sec.title,sec.body)","sec.title,sectionSearch(sec,n,j))")
change("reviewText(q)+' '+q.answer[2]+' '+q.explanation)", """[reviewText(q),q.answer[2],q.explanation].map((v,k)=>v||searchText['r'+q.id]?.[k]||'').join(' '))""")
change("+' 条结果':'学习模块';","+' 条结果':'学习模块';requestSearch(input);")
# Show usable entry choices in the first network chunk, before the main style and script.
change('script-src \'unsafe-inline\'', "script-src 'self' 'unsafe-inline'")
change('</style></head>\n<body>','</style>')
change('<style>/* LC100-',(D/'boot.html').read_text('utf8')+'\n<style>/* LC100-')
change('<img draggable="false" alt="" width="560"', '<img loading="lazy" fetchpriority="low" decoding="async" draggable="false" alt="" width="560"')
change('<img src="${art.cat[viewAngle]}"', '<img decoding="async" fetchpriority="low" src="${art.cat[viewAngle]}"')
lazy=(D/'lazy.js').read_text('utf8').replace('__RESOURCES__',encode(dict(paths,integrity=dict(hashes,md=integrity)))).replace('</script>',r'<\/script>')
change("loadEdits();go('home');",lazy+"\nloadEdits();go(firstView);clearTimeout(slowBoot);bootPanel.remove();")
assert '<script>const docs=' in s and len(s.encode())<450000
media=sorted(set(re.findall(r'media/[0-9a-f]{24}\.(?:webp|png|gif)',portable)))
assert len(media)==271
(out/'media').mkdir(exist_ok=True)
for path in media:
    if not (out/path).is_file():shutil.copyfile(base/path,out/path)
(out/'index.html').write_bytes(s.encode())
files=['index.html',*paths.values(),*media]
assert len(set(files))==len(files)
print('HTML, gzip before / after',len(portable.encode()),len(gzip.compress(portable.encode())),len(s.encode()),len(gzip.compress(s.encode())), 'entries',len(files))
print('largest single reading gzip',max(len(gzip.compress((out/v).read_bytes())) for k,v in paths.items() if k not in ('search','portable','md','review','rich','java')))
if __name__=='__main__' and '--package' in __import__('sys').argv:
    archive=dist/'juanjuan-pages-lazy.zip'
    with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
        for path in files:z.write(out/path,path)
    from check_release import verify
    verify(archive)
    print('ready',archive.stat().st_size)
