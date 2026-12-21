import {shallowRef} from 'vue'
import type {Question} from '../stores/content'
// Left edge of the breadcrumb while the sticky header takes over its home action.
export const homeDock=shallowRef<number|null>(null)
export const nav = {
 page:'home', idx:0, cat:'后端',filter:0,quiz:[] as Question[],pos:0,
 revealed:new Set<string>(),origin:{page:'home',idx:0,y:0},findIndex:0,scrollT:0,ready:false,
 ccIndex:0,ccTarget:null as number|null,ccFocus:0
}
