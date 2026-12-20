from pathlib import Path
import re,html,json,zipfile,hashlib
from markdown_it import MarkdownIt
from html.parser import HTMLParser
from PIL import Image
import io,base64
here=Path(__file__).resolve().parent
out=here
md=MarkdownIt('commonmark',{'html':True}).enable('table')
class Text(HTMLParser):
    def __init__(self):
        self.v=[]
        super().__init__()
    def handle_data(self,d):self.v.append(d)
def plain(s):
    p=Text();p.feed(s);return ''.join(p.v).strip()
imgs=[]
def image(m):
    idx=len(imgs)
    imgs.append(m[2])
    w,h=Image.open(io.BytesIO(base64.b64decode(m[2].split(',',1)[1]))).size
    return f'<img loading="lazy" style="width:{min(w,round(550*w/h))}px;aspect-ratio:{w}/{h}" tabindex="0" role="button" data-pic="'+str(idx)+'" alt="'+html.escape(m[1])+'">'
def render(s):
    v=re.split(r'(?m)^:::(info|warning|color2)\n\n',s)
    h=md.render(v[0])
    for typ,rest in zip(v[1::2],v[2::2]):
        x,extra=rest.split('\n\n:::\n',1)
        h+='<aside class="'+typ+'">'+md.render(x)+'</aside>'+md.render(extra)
    return h
def data(x):return json.dumps(x,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
docs=[]
raw=[]
files=['Agent/🍠Agent开发框架.md', 'Agent/⭐vibe coding.md', 'Agent/🥛memory记忆管理.md', 'Agent/⭐上下文管理、上下文压缩.md', 'Agent/🎨Agent范式.md', 'Agent/🥛多agent协作.md', 'Agent/🍬自进化.md', 'Agent/🥝MCP.md', 'Agent/🔏Skill.md', 'Agent/🍢RAG.md', 'Agent/🍬Harness Engineering.md', '后端/🍠JavaSE.md', '后端/🍿Java集合.md', '后端/⭐JVM.md', '后端/🍠JUC.md', '后端/🥝MySQL高频重点手撕.md', '后端/🥛MySQL.md', '后端/🗄️MyBatis.md', '后端/🍗Redis.md', '后端/🎨Spring.md', '后端/🍫消息队列.md', '后端/🍿设计模式.md', '后端/🧀计算机网络.md', '后端/❤️操作系统.md', '后端/🎨分布式.md', '后端/🍿Linux.md', '后端/🍎场景题.md', '后端/🍫智力题.md']
if files:
    for i,file in enumerate(files):
        src=(here/"笔记"/file).read_text(encoding="utf-8-sig").strip()+"\n"
        s=re.sub(r'(?m)^!\[([^]\n]+)\]\((data:image/[^)]+)\)$',image,src)
        # SQL tasks have the prompt inside a callout.
        s=re.sub(r'(?m)^:::\w+\n\n(## .+)\n\n:::\n',r'\1\n',s)
        sect=re.split(r'(?m)^## (.+)\n',s)
        title,intro=sect[0].split('\n',1)
        name=re.sub(r'^[^\w]+','',Path(file).stem)
        d=dict(cat=file.split('/')[0],name=name,title=title[2:],intro=render(intro),qs=[])
        raw.append('<h1>'+html.escape(d['title'])+'</h1>'+d['intro'])
        for j,(q,body) in enumerate(zip(sect[1::2],sect[2::2])):
            a=render(body);q=md.renderInline(q)
            assert a.strip() and ':::' not in a
            d['qs'].append(dict(id=f'{i}-{j}',t=plain(q),h=q,a=a))
            raw.append('<h2>'+q+'</h2>'+a)
        assert d['qs']
        docs.append(d)
allhtml=''.join(raw)
print(len(docs),sum(len(d['qs']) for d in docs),len(imgs),allhtml.count('<pre>'),allhtml.count('<table>'),allhtml.count('<aside '))
assert not re.search(r'<(?:script|iframe|object|embed|form|style)\b| on\w+=',allhtml,re.I)
def read(n):return (here/n).read_text(encoding='utf8')
cat=read('cat.svg').strip()
painting='data:image/png;base64,'+base64.b64encode((here/'lake.png').read_bytes()).decode()
scene='<div class="landscape" aria-hidden="true">'+read('breeze.svg')+'</div>'
favicon='data:image/svg+xml;base64,'+base64.b64encode(cat.encode()).decode()
def picture(name):
    return 'data:image/webp;base64,'+base64.b64encode((here/'art'/(name+'.webp')).read_bytes()).decode('ascii')
# The 72 azimuth samples stay local. Frame zero is also the high-resolution still.
art={'cover':[picture('books'),picture('terminal'),picture('puzzle')],'cat':[picture('front')]+[picture(f'turn{i:02d}') for i in range(1,72)]}
from course_build import build_course
course,binary=build_course(here)
from algo_build import build_algo
alg,algoImgs=build_algo(here)
site=read('index.html').replace('<!--LOGO-->',cat).replace('ICON_SRC',favicon)

for marker,content in [('/*STYLE*/','/* LC100-ACM | https://github.com/lysheon/LC100-ACM\n'+read('Hot100/LICENSE-LC100-ACM.txt')+'\n*/\n'+read('style.css')+read('space.css')+read('course.css')+read('juan.css').replace('LAKE_ASSET',painting)+read('outline.css')+read('studio.css')+read('editor.css')+read('algo.css')),('/*CODE*/','\n'.join(read(n+'.js') for n in ['app','algo','editor','decor','studio','space','modules','course','chapter','outline','actions'])),('<!--VISTA-->',scene),('/*MD*/',read('markdown-it.min.js')),('/*RICH*/',read('writer/rich.min.js')),('/*JAVA*/',read('writer/java.min.js')),('/*DOCS*/',data(docs)),('/*IMAGES*/',data(imgs)),('/*COURSE*/',data(course)),('/*ART*/',data(art)),('/*ALGO*/',data(alg)),('<!--CCBIN-->',binary+algoImgs)]:
    assert site.count(marker)==1
    site=site.replace(marker,content)
(out/'卷卷空间.html').write_text(site,encoding='utf8')
