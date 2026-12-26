export type FieldMap = Record<string,string>
export type Edits = Record<string,FieldMap>
export interface StudyTask {id:string;title:string;day:string;done:boolean;read?:string}
export interface CourseProgress {
 pos?:number;progress?:number;section?:number;offset?:number;done?:boolean;star?:boolean
 marks?:Record<string,{star?:boolean;note?:string}>
}
export interface AlgorithmProgress {grade?:number;star?:boolean;note?:string;privateSolution?:boolean}
export interface Workspace {
 algo?:Record<string,AlgorithmProgress>
 cc?:Record<string,CourseProgress>
 title:string; compact:boolean; lake?:boolean; plush?:boolean; still?:boolean
 mods:StudyModule[]
 log:Array<{id:string;time:number}>
 plans:StudyTask[]
 edits?:Edits
}
export type Section = {uid:number; title:string; blocks:Array<{key:string;html?:string;cap?:string;img?:number}>}
export type Question = {parts?:Question[]; primary?:boolean; groupTitle?:string; section?:string; toc?:string; id:string; t:string; h?:string; heading?:string; a:string; i:number; j:number; body:string}
export type Topic = {title:string; name:string; i:number; cat:string; intro:string; qs:Question[]}
export type Algorithm = {id:number;title:string;topic:string;onlyTop?:boolean;difficulty:string;official?:string;images:string[];diagrams:string[];tags:string[];slug:string;statement:string;code:string;explain:string}
export interface Shell {
  docs:Topic[];pics:FieldMap; originals:FieldMap;art:{cover:string[];cat:string[];lake:string;portraits:string[];desk:FieldMap}
  cc:{units:Array<{title:string;sections:Section[]}>; q:Array<{id:number; title:string; keys?:string;answer:string[];topic:number;explanation:string}>}
  alg:{rows:Algorithm[]}
  paths:FieldMap;integrity:FieldMap
}

export type ItemKind='link'|'card'|'note'
export interface StudyItem {
 id:string
 title:string
 kind:ItemKind
 star:boolean
 body:string
 richHTML?:string
 updated:number
}
export interface StudyModule {
 id:string
 name:string
 icon:string
 color:number
 items:StudyItem[]
}
export type TopicPlace = {
 id:string
 offset:number
 width?:number
 paragraph?:number
 fraction?:number
}
export interface Progress {
 positions:Record<string,TopicPlace>
 grades:Record<string,number>
 stars:Record<string,boolean>
 seen:Record<string,boolean>
 last:string
 dark:boolean
 size:number
 list:boolean
 recite:boolean
 offset:number
}
