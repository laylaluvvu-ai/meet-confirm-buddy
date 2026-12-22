import { useEffect,useRef,useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
type Props={html:string;ownerId?:string;eventId?:string;onAction?:(action:string)=>void;viewer?:boolean};
export function EditorFrame({html,ownerId,eventId,onAction,viewer=false}:Props) {
  const frame=useRef<HTMLIFrameElement>(null);
  const [active,setActive]=useState(true);
  useEffect(()=>{
    let alive=true;
    const abort=new AbortController();
    const listener=async(e:MessageEvent)=>{
      if(e.source!==frame.current?.contentWindow || !e.data || typeof e.data!=='object')return;
      if(e.data.studio==='action' && typeof e.data.action==='string'){onAction?.(e.data.action);return;}
      if(e.data.studio!=='request'||!ownerId||!eventId)return;
      const {id,path,method}=e.data;
      if(typeof path!=='string'||!/^\/(projects|draft|publish|link|disable|asset)(\/|\?|$)/.test(path)||!['GET','POST'].includes(method))return;
      const parsed=new URL(path,window.location.origin);
      if(parsed.searchParams.get('p')!==eventId && parsed.pathname!=='/projects')return;
      parsed.searchParams.set('p',eventId);
      try {
        const {data}=await supabase.auth.getSession();
        if(!alive)return;
        if(data.session?.user.id!==ownerId){setActive(false);return;}
        const headers=new Headers(e.data.headers);headers.set('Authorization',`Bearer ${data.session.access_token}`);
        const r=await fetch('/api/studio'+parsed.pathname+parsed.search,{method,headers,body:method==='POST'?e.data.body:undefined,cache:'no-store',signal:abort.signal});
        const body=Array.from(new Uint8Array(await r.arrayBuffer()));
        if(alive)frame.current?.contentWindow?.postMessage({studio:'reply',id,status:r.status,headers:Object.fromEntries(r.headers),body},'*');
      } catch {if(alive)frame.current?.contentWindow?.postMessage({studio:'reply',id,error:'تعذّر الاتصال'},'*');}
    };
    window.addEventListener('message',listener);
    return ()=>{alive=false;abort.abort();window.removeEventListener('message',listener);};
  },[ownerId,eventId,onAction]);
  if(!active)return <p>انتهت الجلسة. أعيدي فتح الاستوديو بعد تسجيل الدخول.</p>;
  return <iframe ref={frame} key={`${ownerId||'guest'}:${eventId||'viewer'}`} title={viewer?'الدعوة المتحركة':'استوديو الدعوات'} srcDoc={html} sandbox="allow-scripts allow-modals allow-downloads" allow="autoplay; clipboard-write" className={viewer?'block h-[min(78vh,850px)] min-h-[480px] w-full rounded-2xl border border-border bg-card':'block h-[calc(100dvh-210px)] min-h-[560px] w-full rounded-2xl border border-border bg-card'} />;
}
