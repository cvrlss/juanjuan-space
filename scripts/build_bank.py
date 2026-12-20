from pathlib import Path
import re,html,json
from markdown_it import MarkdownIt
from html.parser import HTMLParser
from PIL import Image
import io,base64
here=Path(__file__).resolve().parents[1]/'content/interview'

md=MarkdownIt('commonmark',{'html':True}).enable('table')
class Text(HTMLParser):
    def __init__(self):
        self.v=[]
        super().__init__()
    def handle_data(self,d):self.v.append(d)
def plain(s):
    p=Text();p.feed(s);return ''.join(p.v).strip()

def image(m,imgs,media):
    idx=m[3]
    assert idx not in imgs
    imgs[idx]=media(base64.b64decode(m[2].split(",",1)[1],validate=True),m[2].split("/")[1].split(";")[0])
    w,h=Image.open(io.BytesIO(base64.b64decode(m[2].split(',',1)[1]))).size
    return f'<img loading="lazy" style="width:{min(w,round(550*w/h))}px;aspect-ratio:{w}/{h}" tabindex="0" role="button" data-pic="'+str(idx)+'" alt="'+html.escape(m[1])+'">'
def render(s):
    v=re.split(r'(?m)^:::(info|warning|color2)\n\n',s)
    h=md.render(v[0])
    for typ,rest in zip(v[1::2],v[2::2]):
        x,extra=rest.split('\n\n:::\n',1)
        h+='<aside class="'+typ+'">'+md.render(x)+'</aside>'+md.render(extra)
    return h

def build_bank(media, here=here):
    imgs={}
    docs=[]
    seen=set()
    files=json.loads((here/'bank.json').read_text('utf8'))
    assert len(set(files.values()))==len(files), 'Duplicate document'
    assert set(files.values())=={p.relative_to(here).as_posix() for p in (here).glob('*/*.md')}, 'Update content/interview/bank.json'
    for i in range(len(files)):
        file=files[str(i)]
        src=(here/file).read_text(encoding="utf-8-sig").strip()+"\n"
        s=re.sub(r'(?m)^!\[([^]\n]+)\]\((data:image/[^)]+)\) <!-- pic:(\d+) -->$',lambda m:image(m,imgs,media),src)
        # SQL tasks have the prompt inside a callout.
        s=re.sub(r'(?m)^:::\w+\n\n(## .+)\n\n:::\n',r'\1\n',s)
        sect=re.split(r'(?m)^## (.+)\n',s)
        title,intro=sect[0].split('\n',1)
        name=re.sub(r'^[^\w]+','',Path(file).stem)
        d=dict(cat={'agent':'Agent','backend':'后端'}[file.split('/')[0]],name=name,title=title[2:],intro=render(intro),qs=[])
        assert not re.search(r'<(?:script|iframe|object|embed|form|style)\b| on\w+=',d['intro'],re.I)
        for q,body in zip(sect[1::2],sect[2::2],strict=True):
            marker=re.fullmatch(r'(.+) <!-- q:(\d+-\d+) -->',q)
            assert marker, f'{file}: 缺少题目永久 ID {q[:60]}'
            q,key=marker.groups()
            assert key not in seen and key.startswith(str(i)+'-'),key
            seen.add(key)
            a=render(body);q=md.renderInline(q)
            assert a.strip() and ':::' not in a
            d['qs'].append(dict(id=key,t=plain(q),h=q,a=a))
            assert not re.search(r'<(?:script|iframe|object|embed|form|style)\b| on\w+=',q+a,re.I)
        assert d['qs']
        docs.append(d)
    return docs,imgs
