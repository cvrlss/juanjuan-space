"""Convert the local, user-editable algorithm material into an offline pack."""
from pathlib import Path
from markdown_it import MarkdownIt
from PIL import Image
import base64, json, html, re
md=MarkdownIt('commonmark',{'html':False}).enable('table')
def problem(source):
    stem,rest=source.split('### 示例',1)
    samples,tail=rest.split('### 提示',1)
    result=md.render(stem)
    parts=re.split(r'(?m)^- (?=输入)',samples)
    result+=md.render(parts[0])
    for i,ex in enumerate(parts[1:],1):
        ex=re.sub(r'(?m)^- (?=输出|解释)','',ex.strip())
        ex=re.sub(r'[，,]\s*(?=输出：|解释：)','\n',ex)
        result+=f'<h3>示例 {i}</h3><aside class="info">'+''.join('<p>'+md.renderInline(line)+'</p>' for line in ex.splitlines() if line.strip())+'</aside>'
    return result+md.render('### 提示\n'+tail)
def solution(q):
    paras=[]
    for s in q['solution']:
        if not s.strip():continue
        for t in re.split(r'(?<=。)(?=(?:时间复杂度|每个操作的时间复杂度|添加 O\())',s.strip()):
            t=html.escape(t)
            if t.startswith(('时间复杂度','添加 O(')):t='<strong>'+t+'</strong>'
            if t.startswith(('注：','原题要求','本地编译')):t='<aside class="warning">'+t+'</aside>'
            else:t='<p>'+t+'</p>'
            paras.append(t)
    if q['supplement']:
        paras.append('<h3>补充说明</h3>')
        for x in q['supplement']:paras.append('<pre><code>'+html.escape(x)+'</code></pre>')
    return ''.join(paras)
def build_algo(root):
    folder=root/'Hot100'
    rows=json.loads((folder/'questions.json').read_text('utf8'))
    pack=json.loads((folder/'ranking.json').read_text('utf8'))
    ids={str(q['id']) for q in rows}
    assert len(rows)==len(ids)==100
    assert len(set(q['topic'] for q in rows))==17
    extra=json.loads((folder/'codetop-extra.json').read_text('utf8'))
    assert len(extra)==21
    for q in extra:
        assert q['official'].startswith('https://leetcode.cn/problems/'+q['slug']+'/solutions/')
        q['onlyTop']=True
    rows.extend(extra)
    ids={str(q['id']) for q in rows}
    overall=pack['companies']['0']
    assert len(rows)==len(ids)==121 and ids==set(overall['frequency'])
    assert len(set(overall['order']))==50 and set(map(str,overall['order']))<=ids
    assert len(pack['companies'])==23 and all(set(c['frequency'])<=ids for c in pack['companies'].values())
    assert sum(len(q['supplement'])for q in rows)==13
    images={};bins=[]
    for q in rows:
        assert q['solution'] and q['code'] and re.fullmatch('[a-z0-9-]+',q['slug'])
        q['statement']=problem(q.pop('description'))
        q['explain']=solution(q)
        del q['solution'],q['supplement']
        for src in q['images']+q['diagrams']:
            assert re.fullmatch(r'\d+-[id]\d+\.png',src)
            path=folder/'img'/src
            with Image.open(path) as im:images[src]=im.size;im.verify()
            bins.append('<script type="application/octet-stream" id="algo-img-'+src+'">'+base64.b64encode(path.read_bytes()).decode('ascii')+'</script>')
    assert len(images)==len(bins)==124
    print('Algo:',len(rows),'problems',len(images),'images',len(pack['companies'])-1,'companies')
    return dict(pack,rows=rows,images=images),''.join(bins)
