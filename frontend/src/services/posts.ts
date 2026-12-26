import {siteRequest} from '../api/client'

export type Kind='essay'|'project'
export type Action='draft'|'publish'|'withdraw'|'delete'
export type Content={title:string;body:string;url?:string;tech?:string;cover?:string}
type RecordInfo={id:number;published:number|null;updated?:number;rev?:number;hasDraft?:number}
export type Summary=RecordInfo&{title:string;tech?:string;cover?:string;excerpt?:string}
export type Post=RecordInfo&{content:Content}
type Page={items:Summary[];more:boolean}

export const covers=[
 ['laptop','电脑'],['cat','窗边小猫'],['night','晚安'],['books','书本'],['terminal','终端'],['puzzle','魔方']
] as const

export function listing(kind:Kind,owner:boolean,offset:number,signal:AbortSignal){
 return siteRequest<Page>((owner?'author':'posts')+'?kind='+kind+'&offset='+offset,undefined,'GET',false,signal)
}
export function readPost(kind:Kind,id:number,owner:boolean,signal:AbortSignal){
 return siteRequest<Post>((owner?'author':'posts')+'?kind='+kind+'&id='+id,undefined,'GET',false,signal)
}
export function writePost(kind:Kind,action:Action,entry:Post){
 const {id,rev,content}=entry
 return siteRequest<RecordInfo>('author',{kind,id,rev,action,
  content:action==='draft'||action==='publish'?content:undefined
 },'PUT')
}
