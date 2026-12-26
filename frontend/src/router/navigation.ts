import {shallowRef} from 'vue'
import type {Question} from '../stores/content'
// Keep return actions accessible when their breadcrumb leaves the viewport.
export const homeDock=shallowRef(false)
const readerLists=['bank','clock','stats','star','journal'] as const
export const nav = {
 page:'home', idx:0, cat:'后端',filter:0,quiz:[] as Question[],pos:0,
 docOrigin:{page:'bank' as typeof readerLists[number],cat:'后端',y:0},
 revealed:new Set<string>(),viewed:new Set<string>(),origin:{page:'home',idx:0,y:0},findIndex:0,scrollT:0,ready:false,
 ccIndex:0,ccTarget:null as number|null,ccFocus:0
}

export function rememberReaderList(category:string){
 // Keep the source list through question jumps, reading mode changes and quizzes.
 if(nav.page==='doc'||(nav.page==='quiz'&&nav.origin.page==='doc'))return
 const page=readerLists.find(name=>name===nav.page)
 nav.docOrigin=page?{page,cat:nav.cat,y:window.scrollY}:{page:'bank',cat:category,y:0}
}
