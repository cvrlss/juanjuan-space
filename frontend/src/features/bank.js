import {s,save} from '../stores/study.js'
import {record} from '../stores/workspace.js'
import {nav} from '../router/navigation'
import {mountView} from '../router/mount'
import Bank from '../views/Bank.vue'
import Document from '../views/Document.vue'
import Stats from '../views/Stats.vue'
import Review from '../views/Review.vue'
import Quiz from '../views/Quiz.vue'

export function bank(){mountView(Bank,{category:nav.cat,list:s.list})}
export function doc(){mountView(Document)}
export function stats(){mountView(Stats)}
export function review(){mountView(Review)}
export function practice(){
 const q=nav.quiz[nav.pos]
 mountView(Quiz)
 s.seen[q.id]=true
 save()
 record('q'+q.id)
}
export function finish(){
 mountView(Quiz,{finished:true})
 scrollTo(0,0)
}
