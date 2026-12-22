import { createFileRoute } from '@tanstack/react-router';
async function handle(request:Request) {
 const {verifiedStudioOwner}=await import('@/lib/studio-auth.server');
 const owner=await verifiedStudioOwner(request);
 if(!owner)return new Response('يلزم تسجيل الدخول',{status:401,headers:{'Cache-Control':'private, no-store'}});
 const {studioApi}=await import('@/lib/studio-api.server');return studioApi(request,owner);
}
export const Route=createFileRoute('/api/studio/$')({server:{handlers:{GET:({request})=>handle(request),POST:({request})=>handle(request)}}});
