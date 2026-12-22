import { createServerFn } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { z } from 'zod';
import { eventIdSchema, invitationCodeSchema } from './studio-validation';
export const loadEditor = createServerFn({method:'GET'})
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({eventId:eventIdSchema}))
  .handler(async ({data,context}) => {
    const {data:event,error} = await context.supabase.from('events').select('id,host_id,title').eq('id',data.eventId).eq('host_id',context.userId).maybeSingle();
    if(error || !event) throw new Error('هذه المناسبة غير متاحة لحسابك');
    setResponseHeader('Cache-Control','private, no-store');
    const {renderStudio} = await import('./studio-render');
    return {html:renderStudio(null,{ownerId:context.userId,eventId:event.id,title:event.title}),ownerId:context.userId,title:event.title};
  });
export const loadStudioInvitation = createServerFn({method:'GET'})
  .inputValidator(z.object({code:invitationCodeSchema,kind:z.enum(['invitation','shared']).default('invitation')}))
  .handler(async ({data}) => {
    setResponseHeader('Cache-Control','private, no-store');
    const {publicStudioDocument} = await import('./studio-api.server');
    const {renderStudio} = await import('./studio-render');
    const doc = await publicStudioDocument(data.code,data.kind);
    return doc ? {html:renderStudio(doc,{code:data.code,kind:data.kind})} : null;
  });
