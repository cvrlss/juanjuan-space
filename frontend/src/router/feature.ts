import {fetchPart,waitUntil} from '../services/loader'
import {withStyles} from '../services/styles'
const loaders={
 posts:()=>withStyles('Posts',()=>import('../views/Posts.vue')),
 bank:()=>withStyles('bank',()=>import('../features/bank.js')),
 personal:()=>withStyles('personal',()=>import('../features/personal')),
 algo:async()=>{
  const [view]=await Promise.all([withStyles('algorithm',()=>import('../features/algorithm.js')),fetchPart('algo-meta')])
  view.initialize()
  return view
 },
 course:async()=>{
  const [view]=await Promise.all([withStyles('chapter',()=>import('../features/chapter.js')),fetchPart('course-meta')])
  return view
 }
}
type Key=keyof typeof loaders
type Modules={[K in Key]:Awaited<ReturnType<typeof loaders[K]>>}
export const feature:Partial<Modules>={}
const loading=new Map<Key,Promise<void>>()
function load(key:Key){
 if(feature[key])return Promise.resolve()
 const job=loading.get(key)
 if(job)return job
 const request=loaders[key]().then(view=>{Object.assign(feature,{[key]:view})}).finally(()=>loading.delete(key))
 loading.set(key,request)
 return request
}
export function waitForFeature(key:Key,resume:()=>void){
 return !feature[key] && waitUntil(()=>load(key),{posts:'个人空间',algo:'算法',bank:'八股题库',course:'Claude Code',personal:'个人学习记录'}[key],resume)
}
export function prefetchFeature(key:Key) {
 const connection=(navigator as Navigator & {connection?:{saveData:boolean;effectiveType:string}}).connection
 if(connection?.saveData||connection?.effectiveType?.includes('2g'))return
 load(key).catch(()=>{})
}
