/**
 * Presentation only. Accept rich text already validated by the content loader.
 * This function is not a sanitizer. Never write the result back on page load.
 */
type Kind='q'|'d'|'s'|'r'|'a'|'z'
const cache=new Map<string,string>()
const inlineOnly='ul,ol,li,p,pre,table,div,blockquote,h1,h2,h3,h4'
const labelled=/^([^：:，。！？；\n]{1,22}?)(?:：|:(?![:/\d]))(?=\s*\S)/
const group=/^[^：:，。；！？\n]{1,32}[:：]$/
const manual=/^(?:[a-zA-Z][.、)]\s*|\d+[.、）)]\s*|[①-⑳])/
const topic=/^(?:[\w@][\w+./()@-]*(?: [A-Za-z0-9_+.-]+){0,2}|[\u4e00-\u9fff]{2,10})(?=是一种|是指|是一个|用于|适用于|适合|指的是|主要用于|的作用是|是基于|负责| = )/
const concepts=/^(?:使用 OR 连接的条件|使用不等于操作符|LangChain|LangGraph|ReAct|Plan-Executor|Reflection|Tool-Use Agent|Multi-Agent|Memory Agent|Harness Engineering|Rerank|Prompt 工程|主动拉取|被动推送|快速失败（Fail-Fast）|双亲委派机制|隐式类型转换|联合索引|前缀索引|覆盖索引|最左前缀原则|读未提交|读已提交|可重复读|可串行化|聚簇索引|非聚簇索引|间隙锁|临键锁|记录锁|乐观锁|悲观锁|偏向锁|轻量级锁|重量级锁|公平锁|非公平锁|强引用|弱引用|软引用|虚引用|召回率|精准率)/
// Prefer a whole SQL example over several adjacent code fragments.
const predicate=/\b(?:WHERE|ORDER BY|GROUP BY|LIKE) +[a-zA-Z0-9_*'`][a-zA-Z0-9_*'`,()<>!=.% +?/-]*[a-zA-Z0-9_')`%?]|\b[A-Za-z]\s*(?:[<>]=?|=)\s*\?(?: (?:AND|OR) [A-Za-z]\s*(?:[<>]=?|=)\s*\?)*|\([a-zA-Z](?:, *[a-zA-Z])+\)/g
const sql=/\b(?:SHOW (?:PROCESSLIST|PROFILE|STATUS|VARIABLES|INDEX|TABLES)|EXPLAIN(?: ANALYZE)?|SELECT \*|ORDER BY|GROUP BY|LEFT JOIN|RIGHT JOIN|INNER JOIN|FOR UPDATE|IS NOT NULL|IS NULL|NOT IN|NOT EXISTS|NOT NULL|PRIMARY KEY|UNION ALL|START TRANSACTION|CREATE INDEX|ALTER TABLE|DELETE FROM|INSERT INTO|Using (?:index condition|index|where|filesort|temporary)|SELECT|UPDATE|DELETE|INSERT|JOIN|WHERE|HAVING|LIMIT|DISTINCT|UNION|LIKE|OFFSET|BETWEEN|COUNT\(\*\)|NULL|COMMIT|ROLLBACK|TRUNCATE|REPLACE|Extra|key_len|long_query_time|performance_schema|binlog|redo log|undo log|relay log|key|value|rows|type)\b/g
const identifiers=/(?:\b(?:[A-Za-z]\w*\.)+[A-Za-z_]\w*(?:\(\))?|\b[A-Za-z_]\w*\([^()\n，。]{0,24}\)|\b[a-zA-Z][a-zA-Z0-9]*_[a-zA-Z0-9_]+|\b[a-z]+[A-Z]\w*|@[A-Za-z][\w.]*|\b(?:synchronized|volatile|transient|static|final|finally|abstract|public|private|protected|boolean|int|double|float|long|short|byte|char|void|return|throw|throws|instanceof|null|true|false|HashMap|HashSet|ArrayList|LinkedList|ConcurrentHashMap|ThreadLocal|ThreadPoolExecutor|CompletableFuture|ReentrantLock|StringBuilder|StringBuffer|String|Integer|Collection|Map|List|Set|Queue|ExecutorService|Runnable|Callable|Thread|DefaultListableBeanFactory|ApplicationContext|BeanFactory|FactoryBean|ClassLoader|jstack|jmap|jstat|jps|redis-cli|CLAUDE\.md)\b|-(?:Xms|Xmx|Xmn|XX:[+\-]?\w+)|\b(?:tools|resources|prompts)\/(?:list|call|read|get)\b)/g
const algorithm=/O\([^。；，\n]{1,32}?\)+|[a-zA-Z]\w*(?:\.[a-zA-Z]\w*)?(?:\[[^[\]\n，。]{1,20}\])+|\b[a-zA-Z]\w*(?:\.[a-zA-Z]\w*)?\b(?:\(\))?(?: (?:\+|-|\*|\/|==|>=|<=|!=|=|>|<) (?:\w+(?:\[[\w +-]+\])?|\d+))*/g
const shell=/\b(?:ls|cd|pwd|mkdir|rmdir|rm|cp|mv|touch|cat|more|less|head|tail|vi|vim|nano|chgrp|grep|sed|awk|chmod|chown|ps|top|kill|killall|df|du|free|netstat|ss|lsof|ping|curl|wget|find|tar|gzip|gunzip|zip|unzip|ssh|scp|systemctl|sudo|man|echo|export|source|which|whoami|history|jobs|nohup|sort|uniq|wc|xargs)\b/g

function textNodes(el:ParentNode){
 const walker=document.createTreeWalker(el as Node,NodeFilter.SHOW_TEXT)
 const nodes:Text[]=[]
 for(let n=walker.nextNode();n;n=walker.nextNode())nodes.push(n as Text)
 return nodes
}

// Move existing nodes, including whitespace, instead of rebuilding sentences.
function wrapText(node:Text,start:number,end:number,tag:string){
 const middle=start?node.splitText(start):node
 if(end-start<middle.length)middle.splitText(end-start)
 const mark=document.createElement(tag)
 middle.replaceWith(mark)
 mark.append(middle)
}
function emphasize(el:Element,start:number,end:number){
 let offset=0
 for(const node of textNodes(el)){
  const a=Math.max(0,start-offset),b=Math.min(node.length,end-offset)
  offset+=node.length
  if(b>a&&node.data.slice(a,b).trim()&&!node.parentElement?.closest('strong,b,code,a,pre'))
   wrapText(node,a,b,'strong')
  if(offset>=end)break
 }
}
function heading(el:Element){
 const p=document.createElement('p')
 p.append(...el.childNodes)
 emphasize(p,0,p.textContent!.length)
 return p
}
function splitLines(root:DocumentFragment){
 for(const p of root.querySelectorAll('p')){
  if(p.attributes.length||!p.querySelector(':scope > br')||p.closest('table,pre,li'))continue
  const lines=[document.createElement('p')]
  for(const n of [...p.childNodes]){
   if(n.nodeName==='BR')lines.push(document.createElement('p'))
   else lines[lines.length-1].append(n.cloneNode(true))
  }
  if(lines.every(l=>l.textContent?.trim())&&lines.some(l=>labelled.test(l.textContent!.trim())||manual.test(l.textContent!.trim())))p.replaceWith(...lines)
 }
}
// Flatten category + sublist into the same heading/list pattern as the MySQL notes.
function sections(root:DocumentFragment){
 for(const list of [...root.querySelectorAll('ul,ol')].reverse()){
  if(list.closest('[data-type],pre,table')||list.attributes.length)continue
  const items=[...list.children]
  if(!items.length||items.some(i=>i.tagName!=='LI'||i.attributes.length))continue
  const groups=items.map(li=>{
   const sub=li.lastElementChild
   if(!sub?.matches('ul,ol')||li.querySelectorAll(':scope > ul,:scope > ol').length!==1)return
   const label=document.createElement('div')
   for(const n of li.childNodes){
    if(n===sub)break
    label.append(n.cloneNode(true))
   }
   const tail=[...li.childNodes].slice([...li.childNodes].indexOf(sub)+1)
   if(tail.some(n=>n.textContent?.trim()))return
   const text=label.textContent!.trim()
   if(!text||text.length>36||/[。；！？]/.test(text)||label.querySelector('br,table,pre,img'))return
   if(label.firstElementChild?.matches('p')&&label.children.length===1)label.firstElementChild.replaceWith(...label.firstElementChild.childNodes)
   if(label.querySelector(inlineOnly))return
   return {label,sub,tail}
  })
  if(list.tagName==='UL'&&groups.some(Boolean)){
   const blocks=document.createDocumentFragment()
   let plain:HTMLElement|undefined,i=0
   for(const n of [...list.childNodes]){
    if(n.nodeType!==1){(plain||blocks).append(n);continue}
    const group=groups[i++]
    if(group){
     blocks.append(heading(group.label),group.sub,...group.tail)
     plain=undefined
    }else{
     if(!plain){plain=document.createElement('ul');blocks.append(plain)}
     plain.append(n)
    }
   }
   list.replaceWith(blocks)
  }else if(list.tagName==='OL'&&items.every(li=>{
   const text=li.textContent!.trim()
   return !li.querySelector('ol,ul,br')&&!/^(?:第|步骤|阶段|先|然后|最后)/.test(text)&&
    (labelled.test(text)||list.closest('aside.warning')&&
      (concepts.test(text)||li.querySelector(':scope > strong:first-child')))
  })){
   const bullets=document.createElement('ul')
   bullets.append(...list.childNodes)
   list.replaceWith(bullets)
  }
 }
}
function solutionSteps(root:DocumentFragment){
 for(const p of root.querySelectorAll('p')){
  const text=p.textContent!
  if(p.attributes.length||p.children.length||p.closest('li,pre,table')||
     /[“”「」]|^(时间复杂度|空间复杂度|复杂度分析|辅助空间)/.test(text.trim())||manual.test(text.trim()))continue
  const steps=text.split(/(?<=。)(?=\s*\S)/)
  if(steps.length>1)p.replaceWith(...steps.map(t=>{
   const step=document.createElement('p')
   step.textContent=t
   return step
  }))
 }
}
function decorate(root:DocumentFragment,kind:Kind){
 const bullets=new Set<Element>()
 for(const el of root.querySelectorAll('li,p')){
  if(el.closest('pre,table,[data-type]')||el.matches('li')&&el.firstElementChild?.matches('p'))continue
  const raw=el.textContent!,text=raw.trim(),offset=raw.length-raw.trimStart().length
  if(!text)continue
  const block=el.tagName==='P'&&!el.attributes.length&&!el.closest('li')
  if(block&&group.test(text)){
   emphasize(el,offset,offset+text.length)
   continue
  }
  let lead=''
  for(const n of el.childNodes){
   if(n instanceof Element&&n.matches('ul,ol,br,pre,table'))break
   lead+=n.textContent
   if(lead.trimStart().length>23)break
  }
  const label=lead.trim().match(labelled)?.[1]
  if(label&&!/^(?:https?|ftp|mailto|[0-9]+)$/i.test(label)){
   emphasize(el,offset,offset+label.trimEnd().length)
   if(block&&!el.querySelector('pre,br,img')&&!manual.test(text))bullets.add(el)
  }else if(kind==='q'||kind==='d'){
   const intro=text.match(concepts)?.[0]||text.match(topic)?.[0]
   if(intro)emphasize(el,offset,offset+intro.length)
  }
  if(block&&kind==='r'&&el.parentNode===root&&root.children.length>1)bullets.add(el)
  if(block&&kind==='z'&&!el.querySelector('img,br')&&!manual.test(text)){
   if(/^(时间复杂度|空间复杂度|复杂度分析|辅助空间)/.test(text)){
    emphasize(el,offset,offset+text.length)
   }else if(!el.querySelector('strong')||el.querySelector('strong')!.textContent!==text)bullets.add(el)
  }
 }
 for(const p of bullets){
  const before=p.previousElementSibling
  const list=before?.tagName==='UL'&&!before.hasAttribute('data-type')?before:document.createElement('ul')
  if(!list.parentNode)p.before(list)
  // Only merge through whitespace. Never move an item past an intervening sentence.
  let tail=list.nextSibling
  while(tail&&tail!==p&&tail.nodeType===3&&!tail.textContent?.trim()){
   list.append(tail);tail=list.nextSibling
  }
  if(tail!==p)continue
  const li=document.createElement('li')
  li.append(...p.childNodes);list.append(li);p.remove()
 }
}
function markCode(root:DocumentFragment,kind:Kind,key:string){
 const rules=kind==='z'||kind==='a'?[algorithm]
  :key.startsWith('q25-')?[shell,identifiers]
  :key.startsWith('q16-')?[predicate,sql,identifiers]
  :[sql,identifiers]
 for(const node of textNodes(root)){
  if(!node.parentElement||node.parentElement.closest('pre,code,a,strong,b,h1,h2,h3,h4,h5,h6,kbd,mark,th'))continue
  const spans:[number,number][]=[]
  for(const rule of rules){
   for(const m of node.data.matchAll(rule)){
    const start=m.index!,end=start+m[0].length
    if(kind==='a'&&(/^[A-Z][A-Z]+$/.test(m[0])||m[0].length>24))continue
    if((kind==='a'||kind==='z')&&/^(?:Java|Python|ACM|LeetCode|CodeTop|Hot|TreeNode|ListNode|BFS|DFS|ASCII|URL|API|UTF|KMP|Trie|Hash|Map|Queue|DP|I|II|III|IV|V|VI|VII|VIII|IX|X)$/.test(m[0]))continue
    if(!spans.some(([a,b])=>start<b&&end>a))spans.push([start,end])
   }
  }
  for(const [start,end] of spans.sort((a,b)=>b[0]-a[0]))wrapText(node,start,end,'code')
 }
}

const accents=['teal','apricot','violet','blue']
export function formatDocument(html:string,key:string,first?:number):string{
 if(!html||!['q','d','s','r','a','z'].includes(key[0]))return html
 const kind=key[0] as Kind
 const id=key+':'+(first??'')+'\0'+html
 const cached=cache.get(id)
 if(cached!==undefined)return cached
 const template=document.createElement('template')
 template.innerHTML=html
 const root=template.content,original=root.textContent
 if(kind==='q'&&first!==undefined){
  // Keep the semantic class for the editor. Only the reader uses this accent.
  root.querySelectorAll('aside').forEach((box,i)=>{
   box.setAttribute('data-accent',accents[(first+i)%accents.length])
  })
 }
 if(kind==='q'||kind==='d'){
  for(const span of root.querySelectorAll<HTMLElement>('span[style]')){
   if(span.closest('pre,code,a')||!/^color:\s*#(?:2058a8|096956|995409|1c304b|526580);?$/i.test(span.getAttribute('style')!.trim()))continue
   const text=span.textContent!.trim()
   if(text.length>=2&&text.length<=24&&!/[：，。；！？]/.test(text)&&!span.closest('strong')&&!span.querySelector('strong'))emphasize(span,0,span.textContent!.length)
   span.replaceWith(...span.childNodes)
  }
  splitLines(root)
  sections(root)
 }
 if(kind==='z')solutionSteps(root)
 decorate(root,kind)
 markCode(root,kind,key)
 if(root.textContent!==original)return html
 const result=template.innerHTML
 if(cache.size>=384)cache.delete(cache.keys().next().value!)
 cache.set(id,result)
 return result
}
