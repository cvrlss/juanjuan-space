"""One content model for the browser, portable edition, search and D1 allow-list."""
from pathlib import Path
import json, re, hashlib, base64, io
from PIL import Image
from build_bank import build_bank, plain
from build_algo import build_algo
from build_course import build_course
from study_cards import organize_topics

root = Path(__file__).resolve().parents[1]
content = root/'content'
src = root/'frontend/src/assets'
out = root/'build/out'

def encode(x):
    return json.dumps(x,ensure_ascii=False,separators=(',',':'))

def generate():
    paths, media, integrity, catalog, groups, search, originals = {}, {}, {}, {}, {}, {}, {}
    def asset(key, data, ext='json'):
        raw = encode(data).encode() if ext=='json' else data
        digest = hashlib.sha256(raw)
        if ext=='js':
            integrity[key]='sha256-'+base64.b64encode(digest.digest()).decode()
        name=f'data/{key}.{digest.hexdigest()[:14]}.{ext}'
        (out/name).parent.mkdir(parents=True,exist_ok=True)
        (out/name).write_bytes(raw)
        paths[key]=name
    def picture(raw,ext):
        assert ext in {'png','gif','webp'}
        with Image.open(io.BytesIO(raw)) as im:
            assert im.format.lower()==ext
            im.verify()
        name=f'media/{hashlib.sha256(raw).hexdigest()[:24]}.{ext}'
        (out/name).parent.mkdir(parents=True,exist_ok=True)
        (out/name).write_bytes(raw)
        media[name]=ext
        return name
    def entry(group,key,fields,**extra):
        assert key not in catalog, f'Duplicate content ID {key}'
        groups[key]=group
        catalog[key]={part:260000 if key.startswith('z') else 150000 for part in fields if part!='heading'} | extra
    docs,pics=build_bank(picture)
    organize_topics(docs)
    course=build_course(content,picture)
    alg=build_algo(content,picture)
    art={k:[picture((src/'art'/(x+'.webp')).read_bytes(),'webp') for x in items] for k,items in
         [('cover',['books','terminal','puzzle']),('portraits',['window-day','window-night']),
          ('cat',['front']+[f'turn{i:02d}' for i in range(1,72)])]}
    art['desk']={key:picture((src/'art'/f'desk-{key}.webp').read_bytes(),'webp')
                 for key in ('study','journal','project','puzzle')}
    art['lake']=picture((src/'lake.png').read_bytes(),'png')
    for n,d in enumerate(docs):
        group=f'bank-{n}'
        key=f'd{n}'
        rows={key:{'body':d.pop('intro')}}
        entry(group,key,rows[key],title=100)
        for card in d['qs']:
            for q in card.get('parts', [card]):
                key='q'+q['id']
                rows[key]={'body':q.pop('a'),'heading':q.pop('h')}
                entry(group,key,rows[key],title=500)
        for key,row in rows.items():
            search[key]={'body':plain(row['body'])}
            for match in re.finditer(r'<img [^>]*data-pic="(\d+)"[^>]*>',row['body']):
                originals[match[1]]=match[0]
        asset(group,rows)
    assert set(originals)==set(pics)
    for n,u in enumerate(course['units']):
        group=f'course-{n}'
        entry(group,f'u{n}',{},title=80)
        rows={}
        for sec in u['sections']:
            key=f"s{n}-{sec['uid']}"
            rows[key]={}; search[key]={}
            captions={}
            for block in sec['blocks']:
                part=block['key']
                if 'html' in block:
                    rows[key][part]=block['html']
                    search[key][part]=plain(block['html'])
                    block['html']=''
                if 'img' in block:
                    captions[part]=800
                    search[key][part]=block['cap']
            entry(group,key,rows[key],title=300,**captions)
        asset(group,rows)
    rows={}
    for q in course['q']:
        key='r'+str(q['id'])
        answer=q.pop('answer')
        rows[key]={'body':'\n'.join(v for t in answer[:2] for v in t.split('~')),
                   'ask':answer[2],'why':q.pop('explanation','') or ''}
        search[key]={**rows[key],'keys':q['keys']}
        entry('review',key,rows[key],title=300)
    asset('review',rows)
    detail={q['id']:{k:q.pop(k) for k in ['keys','sources','img'] if k in q} for q in course['q']}
    asset('course-meta',{'sources':course.pop('sources'),'fig':course.pop('fig'),'detail':detail})
    minimal=[]
    for p in alg['rows']:
        n=str(p['id'])
        group='algo-'+n
        rows={}
        for prefix,field,part in [('a','statement','body'),('z','explain','body'),('j','code','code')]:
            key=prefix+n
            text=p.pop(field)
            rows[key]={part:text}
            search[key]={part:plain(text) if part=='body' else text}
            entry(group,key,rows[key],**({'title':150} if prefix=='a' else {}))
        asset(group,rows)
        minimal.append({k:p[k] for k in ['id','title','topic','onlyTop'] if k in p})
    asset('algo-meta',alg)
    for p in alg['rows']:
        search['a'+str(p['id'])]['tags']=' '.join([p['slug'],*p['tags']])
    asset('search',search)
    asset('md',(src/'vendor/markdown-it.min.js').read_bytes(),'js')
    data=dict(docs=docs,pics=pics,cc=course,alg={'rows':minimal},art=art,originals=originals,
              paths=paths,integrity=integrity)
    for name,value in [('shell',data),('media',media),('catalog',catalog),('groups',groups)]:
        (root/'build'/f'{name}.json').write_bytes(encode(value).encode())
    print(len(catalog),'editable entries,',len(media),'media,',len(paths),'lazy assets')

if __name__=='__main__':
    generate()
