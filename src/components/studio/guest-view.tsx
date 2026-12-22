import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { loadStudioInvitation } from '@/lib/studio.functions';
import { EditorFrame } from './editor-frame';
export function StudioGuestView({code,kind='invitation',rsvpEnabled=true}:{code:string;rsvpEnabled?:boolean;kind?:'invitation'|'shared'}) {
  const load=useServerFn(loadStudioInvitation);
  const query=useQuery({queryKey:['studio-guest',kind,code],queryFn:()=>load({data:{code,kind}}),retry:false});
  const action=useCallback((name:string)=>{if(name==='rsvp')document.getElementById('existing-rsvp')?.scrollIntoView({behavior:'smooth',block:'start'});},[]);
  if(!query.data)return null;
  return <section aria-label="تصميم الدعوة المتحركة" className="space-y-2"><EditorFrame html={query.data.html} viewer onAction={action}/><p className="text-center text-xs text-muted-foreground">{rsvpEnabled ? "تأكيد الحضور وبطاقة الدخول في نفس هذه الصفحة." : "دعوة للعرض فقط، بدون تأكيد حضور."}</p></section>;
}
