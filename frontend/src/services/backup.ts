import {KEY,OLD,valid} from '../stores/study.js'
import {checkSpace} from '../stores/workspace.js'
import type {Progress,Workspace} from '../types/content'

type Backup={data:Progress;hub:Workspace|null}
export function readBackup(text:string):Backup{
 const input:unknown=JSON.parse(text)
 if(!input||typeof input!=='object'||!('app' in input)||!('data' in input))throw Error('backup')
 if(input.app===OLD)return {data:valid(input.data),hub:null}
 if(input.app!==KEY||!('hub' in input))throw Error('backup')
 return {data:valid(input.data),hub:checkSpace(input.hub,true)}
}
