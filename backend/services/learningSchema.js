// Keep the same bounds when reading a backup and accepting a sync patch.
export const learningLimit=1750000
export function validPlace(value){
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&
  typeof value.id==='string'&&/^\d+-\d+$/.test(value.id)&&value.id.length<=64&&
  Number.isFinite(value.offset)&&Math.abs(value.offset)<=1000000&&
  (value.width===undefined||Number.isFinite(value.width)&&value.width>0&&value.width<=100000)&&
  (value.paragraph===undefined||Number.isSafeInteger(value.paragraph)&&value.paragraph>=0)&&
  (value.fraction===undefined||Number.isFinite(value.fraction)&&value.fraction>=0&&value.fraction<=1)&&
  Object.keys(value).every(k=>['id','offset','width','paragraph','fraction'].includes(k))
}
