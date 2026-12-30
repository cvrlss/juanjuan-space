"""Convert the local, user-editable algorithm material into an offline pack."""
from pathlib import Path
from markdown_it import MarkdownIt
from PIL import Image
import  json, html, re
md=MarkdownIt('commonmark',{'html':False}).enable('table')
def problem(source):
    stem,rest=source.split('### 示例',1)
    samples,tail=rest.split('### 提示',1)
    # Keep constraints with the statement. Do not expose a separate hints or
    # follow-up section in the reader. The source material remains unchanged.
    constraints=re.split(r'(?m)^(?:###\s+)?进阶(?:：|:|\s*$)',tail,1)[0]
    result=md.render(stem)+md.render(constraints)
    parts=re.split(r'(?m)^- (?=输入)',samples)
    result+=md.render(parts[0])
    for i,ex in enumerate(parts[1:],1):
        ex=re.sub(r'(?m)^- (?=输出|解释)','',ex.strip())
        ex=re.sub(r'[，,]\s*(?=输出：|解释：)','\n',ex)
        result+=f'<h3>示例 {i}</h3><aside class="info">'+''.join('<p>'+md.renderInline(line)+'</p>' for line in ex.splitlines() if line.strip())+'</aside>'
    return result
def step_html(text):
    # Only code spans are markup. Comparisons and Java fragments stay literal.
    return re.sub(r'`([^`]+)`',r'<code>\1</code>',html.escape(text))

def worked_solution(q):
    # Keep the walkthrough and the program's exact stdout separate, including
    # indentation in tree examples. The reader already supplies the main heading.
    method,*steps,cost=q['solution']
    assert steps and q['supplement'] and q['output'].strip(),q['id']
    parts=['<p><strong>'+html.escape(method.removeprefix('解题思路 · '))+'</strong></p>','<ol>']
    for step in steps:
        parts.append('<li>'+step_html(step)+'</li>')
    parts.append('</ol><h3>示例推演</h3>')
    for trace in q['supplement']:
        parts.append('<pre><code>'+html.escape(trace)+'</code></pre>')
    parts.append('<h3>示例输出</h3><pre><code>'+html.escape(q['output'])+'</code></pre>')
    if q.get('change'):
        parts.append('<aside class="info"><p><strong>关键点</strong>　'+step_html(q['change'])+'</p></aside>')
    parts.append('<p><strong>'+html.escape(cost)+'</strong></p>')
    return ''.join(parts)

def solution(q):
    if 'output' in q:
        return worked_solution(q)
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
def build_algo(root,media):
    folder=root/'algorithm'
    rows=json.loads((folder/'hot100/questions.json').read_text('utf8'))
    pack=json.loads((folder/'codetop/ranking.json').read_text('utf8'))
    ids={str(q['id']) for q in rows}
    assert len(rows)==len(ids)==100
    assert len(set(q['topic'] for q in rows))==17
    extra=json.loads((folder/'codetop/questions.json').read_text('utf8'))
    for q in extra:
        assert q['official'].startswith('https://leetcode.cn/problems/'+q['slug']+'/solutions/')
        q['onlyTop']=True
    rows.extend(extra)
    ids={str(q['id']) for q in rows}
    overall=pack['companies']['0']
    assert len(rows)==len(ids) and ids==set(overall['frequency'])
    assert len(set(overall['order']))==50 and set(map(str,overall['order']))<=ids
    assert all(set(c['frequency'])<=ids for c in pack['companies'].values())
    images={}
    for q in rows:
        assert q['solution'] and q['code'] and re.fullmatch('[a-z0-9-]+',q['slug'])
        q['statement']=problem(q.pop('description'))
        q['explain']=solution(q)
        for field in ('solution','supplement','output','change'):
            q.pop(field,None)
        for src in q['images']+q['diagrams']:
            assert re.fullmatch(r'\d+-[id]\d+\.png',src)
            path=folder/'img'/src
            with Image.open(path) as im:images[src]=im.size;im.verify()
            images[src]=[*images[src],media(path.read_bytes(),'png')]
    print('Algo:',len(rows),'problems',len(images),'images',len(pack['companies'])-1,'companies')
    return dict(pack,rows=rows,images=images)
