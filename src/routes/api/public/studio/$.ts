import { createFileRoute } from '@tanstack/react-router';
export const Route=createFileRoute('/api/public/studio/$')({server:{handlers:{
 GET:async({request})=>{const {studioApi}=await import('@/lib/studio-api.server');return studioApi(request);},
 POST:async({request})=>{const {studioApi}=await import('@/lib/studio-api.server');return studioApi(request);},
}}});
