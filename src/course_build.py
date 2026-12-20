"""Build the offline reading module. Original figures are kept byte-for-byte."""
import base64,json,re
from pathlib import Path
from PIL import Image
from markdown_it import MarkdownIt
md=MarkdownIt('commonmark',{'html':False}).enable('table')
def build_course(root):
    folder=root/'Claude Code'
    questions=json.loads((folder/'questions.json').read_text('utf8'))
    links=json.loads((folder/'sources.json').read_text('utf8'))
    assert len(questions)==80 and len(links)==25 and [q['id'] for q in questions]==list(range(1,81))
    lessons=[];used=set();bins=[];images={}
    for f in sorted((folder/'img').glob('*.png')):
        n=int(f.stem)
        with Image.open(f) as im:
            w,h=im.size;im.verify()
        images[n]={'w':w,'h':h}
        bins.append(f'<script type="application/octet-stream" id="cc-img-{n}">'+base64.b64encode(f.read_bytes()).decode('ascii')+'</script>')
    for n in range(1,12):
        source=(folder/f'{n:02d}.md').read_text('utf-8-sig').strip()
        data=re.split(r'(?m)^## \[([0-9\-]+)\] ([^\n]+)\n',source)
        title=data.pop(0).strip()
        assert title.startswith('# ') and '\n' not in title,title
        lesson={'title':title[2:],'sections':[],'size':len(re.sub(r'\s','',source))}
        for r,header,content in zip(data[::3],data[1::3],data[2::3]):
            span=list(map(int,r.split('-')))
            ids=list(range(span[0],span[-1]+1))
            if n==11:ids=[]
            for qid in ids:
                q=questions[qid-1];assert q['topic']==n-1
                q['sec']=len(lesson['sections'])
            blocks=[]
            for raw in re.split(r'(?m)^(@\d+\s+[^\n]+|![a-zA-Z]+)$',content):
                raw=raw.strip()
                if not raw:continue
                if raw.startswith('@'):
                    idx,caption=raw[1:].split(' ',1)
                    idx=int(idx);used.add(idx);assert idx in images
                    blocks.append(dict(img=idx,cap=caption))
                elif raw.startswith('!'):
                    assert raw in ['!budget','!loop'],raw
                    blocks.append(dict(demo=raw[1:]))
                else:
                    blocks.append(dict(html=md.render(raw).replace('<a href=','<a rel="noopener noreferrer" target="_blank" href=')))
            lesson['sections'].append(dict(title=header,ids=ids,blocks=blocks))
        assert lesson['sections']
        lessons.append(lesson)
    assert all('sec' in q for q in questions)
    print('CC:',len(lessons),'chapters',sum(len(x['sections'])for x in lessons),'sections',len(used),'inline images, extra',set(images)-used)
    for x in set(images)-used:
        assert 1<=x<=80 and 'img' in questions[x-1]
        questions[x-1]['extra']=x
    assert all(x['url'].startswith('https://') for x in links)
    return dict(units=lessons,q=questions,sources=links,fig=images),''.join(bins)

