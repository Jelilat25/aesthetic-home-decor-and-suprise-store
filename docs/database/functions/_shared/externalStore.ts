// Server client only. No private key belongs in source or browser code.
import { createClient } from "npm:@supabase/supabase-js@2";
export function externalStore() {
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url || !key) throw new Error("Server configuration missing.");
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{
  const headers=new Headers(input instanceof Request ? input.headers : undefined);
  if(init?.headers) new Headers(init.headers).forEach((value,name)=>headers.set(name,value));
  if(headers.get("Authorization")===`Bearer ${key}` && !key.startsWith("eyJ")) headers.delete("Authorization");
  headers.set("apikey",key);
  return fetch(input,{...init,headers});
 }}});
 return {client,key};
}