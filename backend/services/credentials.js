const enc = new TextEncoder()
const hex = bytes => Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
export const hash = async value => hex(await crypto.subtle.digest('SHA-256',enc.encode(value)));
export async function verifier(proof,salt){
 // The login form applies PBKDF2-SHA256 with 600000 iterations before
 // transmission. Bind that secret again to an independent, random server salt.
 const key=await crypto.subtle.importKey('raw',enc.encode(proof),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:12000,hash:'SHA-256'},key,256))
}

export function matches(actual,expected){
 return crypto.subtle.timingSafeEqual(enc.encode(actual),enc.encode(expected))
}
