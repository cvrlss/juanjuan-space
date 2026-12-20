"""Build the offline reading module. Original figures are kept byte-for-byte."""
import json,re
from pathlib import Path
from PIL import Image
from markdown_it import MarkdownIt
md=MarkdownIt('commonmark',{'html':False}).enable('table')
def build_course(root,media):
    folder=root/'Claude Code'
    questions=json.loads((folder/'questions.json').read_text('utf8'))
    links=json.loads((folder/'sources.json').read_text('utf8'))
    assert questions and links and [q["id"] for q in questions]==list(range(1,len(questions)+1))
    lessons=[];used=set();images={}
    for f in sorted((folder/'img').glob('*.png')):
        n=int(f.stem)
        with Image.open(f) as im:
            w,h=im.size;im.verify()
        images[n]={'w':w,'h':h}
        images[n]['url']=media(f.read_bytes(),'png')
    for n in range(1,12):
        source=(folder/f'{n:02d}.md').read_text('utf-8-sig').strip()
        data=re.split(r'(?m)^## \[([0-9\-]+)\] ([^\n]+) <!-- s:(\d+-\d+) -->\n',source)
        title=data.pop(0).strip()
        assert title.startswith('# ') and '\n' not in title,title
        lesson={'title':title[2:],'sections':[],'size':len(re.sub(r'\s','',source))}
        for r,header,key,content in zip(data[::4],data[1::4],data[2::4],data[3::4],strict=True):
            assert key.startswith(str(n-1)+'-') and not re.search(r'(?m)^## ',content), header
            span=list(map(int,r.split('-')))
            ids=list(range(span[0],span[-1]+1))
            if n==11:ids=[]
            for qid in ids:
                q=questions[qid-1];assert q['topic']==n-1
                q['sec']=len(lesson['sections'])
            blocks=[]
            segments=re.split(r'(?m)^<!-- b:(\d+) -->\n',content)
            assert not segments[0].strip()
            for bid,raw in zip(segments[1::2],segments[2::2],strict=True):
                raw=raw.strip()
                assert raw
                if raw.startswith('@'):
                    idx,caption=raw[1:].split(' ',1)
                    idx=int(idx);used.add(idx);assert idx in images
                    blocks.append(dict(img=idx,cap=caption))
                elif raw.startswith('!'):
                    assert raw in ['!budget','!loop'],raw
                    blocks.append(dict(demo=raw[1:]))
                else:
                    blocks.append(dict(html=md.render(raw).replace('<a href=','<a rel="noopener noreferrer" target="_blank" href=')))
                blocks[-1]['key']='b'+bid
            assert len({b['key'] for b in blocks})==len(blocks)>0
            lesson['sections'].append(dict(uid=int(key.split('-')[1]),title=header,ids=ids,blocks=blocks))
        assert lesson['sections']
        lessons.append(lesson)
    assert all('sec' in q for q in questions)
    print('CC:',len(lessons),'chapters',sum(len(x['sections'])for x in lessons),'sections',len(used),'inline images, extra',set(images)-used)
    for x in set(images)-used:
        assert 1<=x<=len(questions) and 'img' in questions[x-1]
        questions[x-1]['extra']=x
    assert all(x['url'].startswith('https://') for x in links)
    return dict(units=lessons,q=questions,sources=links,fig=images)

