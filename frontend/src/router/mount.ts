import { render, h, type Component } from 'vue'
// Unmount the previous route before rendering a fresh page, including consecutive
// visits to the same component. Reader subscriptions end with that component.
export function mountView(view:Component,props:Record<string,unknown>={},el=document.getElementById('view')!){
 render(null,el)
 el.replaceChildren()
 render(h(view,props),el)
}