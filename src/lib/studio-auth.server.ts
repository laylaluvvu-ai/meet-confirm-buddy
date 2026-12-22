import { createClient } from '@supabase/supabase-js';
export async function verifiedStudioOwner(request:Request) {
 const token=request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
 if(!token || token.split('.').length!==3)return null;
 const url=process.env['SUPABASE_URL'],key=process.env['SUPABASE_PUBLISHABLE_KEY'];
 if(!url||!key)throw new Error('Cloud authentication configuration missing');
 const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{headers:{Authorization:`Bearer ${token}`},fetch:(input,init)=>{
  const headers=new Headers(init?.headers);headers.set('apikey',key);return fetch(input,{...init,headers});
 }}});
 const {data,error}=await client.auth.getUser(token);
 if(error||!data.user?.email_confirmed_at || data.user.is_anonymous)return null;
 return {userId:data.user.id,client};
}
