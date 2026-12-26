import {esc,isURL} from '../utils/dom.js'
export const bankImages=new Map()

// Rebuild allowed markup in an inert tree. Do not transfer arbitrary attributes or CSS.
const richTags=new Set('P DIV BR HR UL OL LI H1 H2 H3 H4 H5 H6 STRONG B I EM U S DEL MARK SUB SUP CODE PRE ASIDE BLOCKQUOTE A SPAN TABLE THEAD TBODY TFOOT TR TH TD'.split(' '));
const reviewPrefix='<!--jj-rich-v1-->';
export const minColumnWidth=64;
// The cell attributes are the source of truth. Never copy table/col CSS from pasted HTML.
function sizeTable(table){
 const row=table.rows[0]
 if(!row||![...row.cells].some(c=>c.hasAttribute('colwidth')))return
 const cols=document.createElement('colgroup'),wrap=document.createElement('div')
 let total=0,fixed=true
 for(const cell of row.cells){
  const widths=(cell.getAttribute('colwidth')||'').split(',').map(Number)
  for(let i=0;i<cell.colSpan;i++){
   const col=document.createElement('col')
   if(widths[i])col.style.width=widths[i]+'px'
   else fixed=false
   total+=widths[i]||minColumnWidth
   cols.append(col)
  }
 }
 table.style[fixed?'width':'minWidth']=total+'px'
 table.prepend(cols)
 wrap.className='tableWrapper'
 table.replaceWith(wrap)
 wrap.append(table)
}
const reviewHTML=v=>v.startsWith(reviewPrefix)?v.slice(reviewPrefix.length):v.split('\n').map(t=>'<p>'+esc(t)+'</p>').join('');
function cleanRich(input,personal=false){
 const src=document.createElement('template'),out=document.createElement('template');
 src.innerHTML=input;
 const color=v=>/^(?:#[\da-f]{3,8}|rgb\(\d{1,3}, \d{1,3}, \d{1,3}\))$/i.test(v)?v:'';
 function walk(node,parent,level){
  if(node.nodeType===3){parent.append(document.createTextNode(node.data));return}
  if(node.nodeType!==1||level>70||node.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
  let tag=node.tagName;
  if(tag==='IMG'){
   const markup=bankImages.get(node.dataset.bankPic??node.dataset.pic);
   if(markup){const tpl=document.createElement('template');tpl.innerHTML=markup;parent.append(tpl.content)}
   else if(personal&&/^data:image\/(?:gif|png|webp|jpe?g);base64,[\w+/=]+$/i.test(node.getAttribute('src'))){
    const img=document.createElement('img');img.src=node.getAttribute('src');img.alt=node.alt;parent.append(img)
   }else if(node.alt)parent.append(document.createTextNode('〔图片 · '+node.alt+'〕'));
   return
  }
  if(['STYLE','SCRIPT','OBJECT','IFRAME','TEMPLATE','NOSCRIPT','FORM','INPUT','TEXTAREA','LABEL','META'].includes(tag))return;
  let child=parent;
  const st=node.style;
  if(tag==='DEL'||tag==='STRIKE')tag='S';
  if(tag==='SPAN'&&node.classList.contains('bookMark'))tag='MARK';
  if(richTags.has(tag)){
   child=document.createElement(tag.toLowerCase());
   if(tag==='A'){
    const url=node.getAttribute('href')||'';
    if(isURL(url)){child.setAttribute('href',url);child.target='_blank';child.rel='noopener noreferrer'}
   }
   if(tag==='OL'&&/^\d{1,6}$/.test(node.getAttribute('start')))child.start=node.start;
   if(tag==='UL'&&node.dataset.type==='taskList')child.dataset.type='taskList';
   if(tag==='LI'&&node.dataset.type==='taskItem'){
    child.dataset.type='taskItem';child.dataset.checked=String(node.dataset.checked==='true')
   }
   if(tag==='CODE'&&/^language-[a-z0-9_-]+$/i.test(node.className))child.className=node.className;
   if(tag==='ASIDE'){
    child.className=['info','color2','warning','extra'].includes(node.className)?node.className:'info';
    if(/^\d{1,12}$/.test(node.dataset.pick))child.dataset.pick=node.dataset.pick
   }
   if(tag==='MARK')child.style.backgroundColor=color(st.backgroundColor)||'#ffe1a0';
   if(tag==='SPAN'){
    if(color(st.color))child.style.color=st.color;
    else if(st.color==='var(--ink, var(--primary))'||st.color.startsWith('var(--ink,'))child.style.color='#7350bd';
    if(color(st.backgroundColor))child.style.backgroundColor=st.backgroundColor;
    if(/^(12|14|16|18|20|24|28|32)px$/.test(st.fontSize))child.style.fontSize=st.fontSize;
    if(/^(bold|[6-9]00)$/.test(st.fontWeight))child.style.fontWeight='bold';
    if(st.fontStyle==='italic')child.style.fontStyle='italic';
    if(['underline','line-through'].includes(st.textDecorationLine))child.style.textDecoration=st.textDecorationLine;
    if(/^hljs-[\w-]+$/.test(node.className)&&parent.closest('pre'))child.className=node.className
   }
   if(/^(P|DIV|H[1-6]|TD|TH|LI)$/.test(tag)){
    if(['left','center','right'].includes(st.textAlign))child.style.textAlign=st.textAlign;
    if(/^(1|1\.25|1\.5|1\.8|2|2\.5)$/.test(st.lineHeight))child.style.lineHeight=st.lineHeight;
    if(/^[2468]em$/.test(st.paddingLeft))child.style.paddingLeft=st.paddingLeft;
    if(['TD','TH'].includes(tag))for(const key of ['colspan','rowspan']){
     const n=Number(node.getAttribute(key));if(Number.isInteger(n)&&n>1&&n<=50)child.setAttribute(key,n)
    }
   }
   if((tag==='TD'||tag==='TH')&&node.hasAttribute('colwidth')){
    const widths=node.getAttribute('colwidth').split(',');
    if(widths.length===child.colSpan&&widths.every(w=>/^\d{1,4}$/.test(w)&&+w<=4096)&&widths.some(Number))
     child.setAttribute('colwidth',widths.map(w=>+w?Math.max(minColumnWidth,+w):0).join(','))
   }
   if((tag==='SPAN'&&!child.attributes.length)||(tag==='DIV'&&node.classList.contains('tableWrapper')))child=parent;
   else parent.append(child)
  }
  for(const n of node.childNodes)walk(n,child,level+1)
  if(tag==='TABLE')sizeTable(child)
 }
 for(const n of src.content.childNodes)walk(n,out.content,0);
 return out.innerHTML
}

export {cleanRich,reviewHTML,reviewPrefix}
