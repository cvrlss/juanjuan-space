import {offline,retiredIds} from '../stores/content'
import {published,versions} from '../stores/revisions'
import {cleanRich,reviewHTML,reviewPrefix} from './richText.js'

const bookFields=new Map()
// Retain old local answers in personal backups without applying them to a merged card.
const retiredQuestion={fields:{title:{limit:500},body:{rich:true}}}
function verifyEdits(edits,ingest=false){
 if(edits===undefined)return;
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 if(!obj(edits))throw Error('edits');
 for(const [key,entry] of Object.entries(edits)){
  const item=bookFields.get(key)||(key.startsWith('q')&&retiredIds.has(key.slice(1))&&retiredQuestion);
  if(!item||!obj(entry))throw Error('entry');
  for(const [part,value] of Object.entries(entry)){
   const f=item.fields[part];
   if(!Object.hasOwn(item.fields,part)||f.demo||typeof value!=='string'||value.length>(f.limit||150000))throw Error('field');
   if(!f.rich&&(!value.trim()||!f.long&&/[\n\r]/.test(value)))throw Error('text');
   if(ingest&&f.rich)entry[part]=cleanRich(value);
   if(ingest&&f.review&&value.startsWith(reviewPrefix))entry[part]=reviewPrefix+cleanRich(reviewHTML(value))
  }
 }
}
// Each public revision is a complete diff against the built-in entry. An omitted
// field can mean the owner deliberately returned it to the built-in value.
function hasPublicRevision(key){
 return !offline&&Object.hasOwn(versions,key)
}
function activeChanges(key,edits){
 if(hasPublicRevision(key))return published[key]||{}
 return edits?.[key]||{}
}
function revisionValues(key,edits){
 const values={},changes=activeChanges(key,edits);
 for(const [part,f] of Object.entries(bookFields.get(key).fields))if(!f.demo)values[part]=changes[part]??f.text;
 return values
}
function applyEdits(edits,keys=Object.keys(edits||{})){
 for(const key of keys)bookFields.get(key)?.write(revisionValues(key,edits||{}))
}
/** @type {import('../stores/content').Edits} */
const edition={};

export {activeChanges,applyEdits,bookFields,edition,hasPublicRevision,revisionValues,verifyEdits}
