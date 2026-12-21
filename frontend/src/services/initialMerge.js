// This private fragment selects the two browsers for the one-off import.
// It is never sent to the server and cannot authenticate a visitor.
export async function invited(){
 const value=location.hash
 if(!/^#join-[a-f0-9]{36}$/.test(value))return false
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))
 return location.hash===value&&Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')===
  '1f7c51c4cb42aa7017304633e5960c06ea0de8c889c02eb4ef60661fb4949a32'
}
