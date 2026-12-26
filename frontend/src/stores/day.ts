import {computed,shallowRef} from 'vue'
export const two=(n:number)=>String(n).padStart(2,'0')
export const dayKey=(d=new Date())=>d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())

// One local calendar shared by the home screen, plan buttons and calendar.
// Recompute after a backgrounded browser wakes, including changes in time zone.
const day=shallowRef(new Date())
export const today=computed(()=>dayKey(day.value))
export const calendarDate=computed(()=>day.value)
let midnight=0
export function refreshDay(){
 const now=new Date()
 if(dayKey(now)!==today.value)day.value=now
 clearTimeout(midnight)
 const next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
 midnight=window.setTimeout(refreshDay,next.getTime()-now.getTime()+30)
 return today.value
}
refreshDay()
window.addEventListener('focus',refreshDay)
window.addEventListener('pageshow',refreshDay)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()})
