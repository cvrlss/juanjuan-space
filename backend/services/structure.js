// Replay structural changes against the current built-in cards. No answers or
// position-based IDs are copied into the plan, even when a topic is reordered.
export function arrange(base,plan){
 const cards=base.map(([id,parts])=>({id,parts:[...parts],section:id,standalone:!parts.length}))
 for(const [op,target,id] of plan){
  const i=cards.findIndex(c=>c.id===target),card=cards[i]
  if(op==='insert'){
   const index=target===null?cards.length:i+1
   cards.splice(index,0,{id,parts:[],standalone:true,section:cards[index-1]?.section})
  }else if(card){
   if(op==='part')card.parts.push(id)
   if(op==='hide')card.parts=card.parts.filter(p=>p!==id)
   if(op==='drop')cards.splice(i,1)
  }
 }
 return cards
}
