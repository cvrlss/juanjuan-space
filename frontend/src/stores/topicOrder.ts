import {shallowReactive} from 'vue'
import {docs} from './content'

export type TopicOrder=[string,number,number[]]
const orders=shallowReactive(new Map<string,TopicOrder>())
export const topicOrders=()=>Array.from(orders.values())
export const orderVersion=(category:string)=>orders.get(category)?.[1]??0
export function setOrder(order:TopicOrder){
 orders.set(order[0],order)
}

// Topic IDs also identify content assets and study records. Only sort a copy.
export function topicsIn(category:string){
 const ids=orders.get(category)?.[2]??[]
 const rank=new Map(ids.map((id,i)=>[id,i]))
 return docs.filter(d=>d.cat===category).sort((a,b)=>
  (rank.get(a.i)??ids.length)-(rank.get(b.i)??ids.length))
}
export function topicSequence(){
 return [...new Set(docs.map(d=>d.cat))].flatMap(topicsIn)
}
