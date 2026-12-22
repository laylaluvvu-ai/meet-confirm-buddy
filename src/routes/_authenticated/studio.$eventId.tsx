import { createFileRoute,Link } from '@tanstack/react-router';
import { queryOptions,useSuspenseQuery } from '@tanstack/react-query';
import { loadEditor } from '@/lib/studio.functions';
import { EditorFrame } from '@/components/studio/editor-frame';
import { Button } from '@/components/ui/button';
const options=(eventId:string)=>queryOptions({queryKey:['studio-editor',eventId],queryFn:()=>loadEditor({data:{eventId}}),retry:false});
export const Route=createFileRoute('/_authenticated/studio/$eventId')({
  head:()=>({meta:[{title:'تصميم دعوة متحركة — دعوة'},{name:'description',content:'صممي دعوة متحركة لمناسبتك مع الحفاظ على روابط المدعوين وتأكيد الحضور.'},{property:'og:title',content:'استوديو الدعوات — دعوة'},{property:'og:description',content:'تصميم متحرك خاص بمناسبتك.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary'},{name:'robots',content:'noindex, nofollow'}]}),
  loader:({context,params})=>context.queryClient.ensureQueryData(options(params.eventId)),
  component:StudioPage,
  errorComponent:()=> <p className="py-12 text-center">تعذّر فتح الاستوديو. تأكدي أن المناسبة تخص حسابك وحاولي مجددًا.</p>,
  notFoundComponent:()=> <p>المناسبة غير موجودة.</p>,
});
function StudioPage(){
  const {eventId}=Route.useParams();const data=useSuspenseQuery(options(eventId)).data;
  return <section className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="font-serif text-xl font-bold text-primary">تصميم دعوة متحركة</h1><p className="text-sm text-muted-foreground">{data.title} — الحفظ مسودة؛ «تفعيل التصميم للمدعوين» يعرضه داخل روابطهم الحالية فقط.</p></div><Button asChild variant="outline"><Link to="/events/$eventId" params={{eventId}}>العودة للمناسبة</Link></Button></div><EditorFrame html={data.html} ownerId={data.ownerId} eventId={eventId}/></section>;
}
