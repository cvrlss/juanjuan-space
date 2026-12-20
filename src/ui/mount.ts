import { render, h, type Component } from 'vue'
// Reader screens keep their incremental DOM updates. Dispose Vue before a route hands off.
export function clearView(){
 const el=document.getElementById('view')!
 render(null,el)
 el.replaceChildren()
}
export function mountView(view:Component,props:Record<string,unknown>,el=document.getElementById('view')!){
 render(null,el)
 el.replaceChildren()
 render(h(view,props),el)
}