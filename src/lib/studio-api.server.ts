import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { supabaseAdmin } from '@/integrations/supabase/client.server';
import { documentSchema,eventIdSchema,invitationCodeSchema,mediaIdSchema,referencedMedia,guestDocument,ownerMediaPath } from './studio-validation';
import { renderStudio } from './studio-render';
type Owner = {userId:string;client:SupabaseClient};
const headers = {'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
export function text(body:string,status=200,type='text/plain') { return new Response(body,{status,headers:{...headers,'Content-Type':`${type}; charset=utf-8`}}); }
const json = (value:unknown) => text(JSON.stringify(value),200,'application/json');
async function read(req:Request,limit:number) {
  if(req.method !== 'POST' || req.headers.get('X-Invitation') !== '1') throw text('',403);
  if(Number(req.headers.get('content-length')) > limit) throw text('',413);
  const body = await req.text(); if(new TextEncoder().encode(body).length > limit) throw text('',413); return body;
}
async function publicContext(code:string,kind:'invitation'|'shared') {
  if(kind === 'shared') {
    const {data,error} = await supabaseAdmin.from('events').select('id,host_id,qr_enabled').eq('public_code',code).eq('qr_enabled',false).maybeSingle();
    if(error) throw error; return data ? {eventId:data.id,ownerId:data.host_id,guestName:''} : null;
  }
  const {data,error} = await supabaseAdmin.from('invitations').select('event_id,guest_name').eq('code',code).maybeSingle();
  if(error) throw error; if(!data) return null;
  const {data:event,error:evError} = await supabaseAdmin.from('events').select('host_id').eq('id',data.event_id).maybeSingle();
  if(evError) throw evError;
  return event ? {eventId:data.event_id,ownerId:event.host_id,guestName:data.guest_name || ''} : null;
}
async function publicDesign(code:string,kind:'invitation'|'shared') {
  const context = await publicContext(code,kind); if(!context) return null;
  const {data,error} = await supabaseAdmin.from('event_studio_designs').select('published_doc').eq('event_id',context.eventId).eq('enabled',true).maybeSingle();
  if(error) throw error;
  return data?.published_doc ? {...context,doc:documentSchema.parse(data.published_doc)} : null;
}
export async function publicStudioDocument(code:string,kind:'invitation'|'shared') {
  const p = await publicDesign(invitationCodeSchema.parse(code),kind);
  return p ? guestDocument(p.doc,code,p.guestName,kind) : null;
}
async function mediaResponse(req:Request,client:SupabaseClient,path:string) {
  const {data,error} = await client.storage.from('invitation-media').download(path);
  if(error || !data) return text('',404);
  const base = {...headers,'Content-Type':data.type || 'application/octet-stream','Content-Security-Policy':"default-src 'none'",'Accept-Ranges':'bytes'};
  const range = req.headers.get('range');
  if(range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if(!m || (!m[1] && !m[2])) return new Response(null,{status:416,headers:{...base,'Content-Range':`bytes */${data.size}`}});
    const start = m[1] ? Number(m[1]) : Math.max(0,data.size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]),data.size-1) : data.size-1;
    if(start > end || start >= data.size) return new Response(null,{status:416,headers:{...base,'Content-Range':`bytes */${data.size}`}});
    return new Response(data.slice(start,end+1),{status:206,headers:{...base,'Content-Range':`bytes ${start}-${end}/${data.size}`,'Content-Length':String(end-start+1)}});
  }
  return new Response(data,{headers:base});
}
export async function studioApi(req:Request,owner?:Owner):Promise<Response> {
  try {
    const url = new URL(req.url),path = url.pathname.replace(/^\/api\/(?:public\/)?studio/,'');
    // Public callers can only view a design/media through an existing guest code. No RSVP writes here.
    if(!owner) {
      if(req.method !== 'GET') return text('',405);
      const view = /^\/view\/(invitation|shared)\/([a-zA-Z0-9]+)$/.exec(path);
      if(view) { const kind = view[1] === 'shared' ? 'shared' : 'invitation',code=invitationCodeSchema.parse(view[2]); const doc=await publicStudioDocument(code,kind); return doc?text(renderStudio(doc,{code,kind}),200,'text/html'):text('',404); }
      const media = /^\/media\/(invitation|shared)\/([a-zA-Z0-9]+)\/([0-9a-f-]{36})$/.exec(path);
      if(media) { const kind=media[1] === 'shared' ? 'shared' : 'invitation',code=invitationCodeSchema.parse(media[2]),uid=mediaIdSchema.parse(media[3]),p=await publicDesign(code,kind); if(!p || !referencedMedia(p.doc,uid))return text('',404); return mediaResponse(req,supabaseAdmin,ownerMediaPath(p.ownerId,p.eventId,uid)); }
      return text('',404);
    }
    const eventId = eventIdSchema.parse(url.searchParams.get('p'));
    const {client,userId} = owner;
    const {data:event,error:evError} = await client.from('events').select('id,host_id,title,qr_enabled,public_code').eq('id',eventId).eq('host_id',userId).maybeSingle();
    if(evError) throw evError; if(!event) return text('',404);
    if(path === '/projects' && req.method === 'GET') return json({[eventId]:event['title']});
    if(!['/draft','/publish','/link','/disable'].includes(path) && !/^\/asset\/[0-9a-f-]{36}$/.test(path)) return text('',404);
    const asset = /^\/asset\/([0-9a-f-]{36})$/.exec(path);
    if(asset) {
      const key = ownerMediaPath(userId,eventId,mediaIdSchema.parse(asset[1]));
      if(req.method === 'GET') return mediaResponse(req,client,key);
      if(req.method !== 'POST') return text('',405);
      if(req.headers.get('X-Invitation') !== '1') return text('',403);
      const mime = (req.headers.get('content-type') || '').split(';')[0] || '';
      if(!/^(image\/(png|jpeg|webp|gif|avif|heic|heif)|audio\/[\w.+-]+|application\/(octet-stream|font-woff|x-font-ttf|x-font-opentype|vnd.ms-fontobject|ogg)|font\/[\w.+-]+)$/.test(mime)) return text('',415);
      if(Number(req.headers.get('content-length')) > 50*1024*1024) return text('',413);
      const body = await req.blob(); if(body.size > 50*1024*1024) return text('',413);
      const {error} = await client.storage.from('invitation-media').upload(key,body,{contentType:mime,upsert:false});
      if(error && !['409','Duplicate'].includes(String(error['statusCode']))) throw error;
      return text('ok');
    }
    const {data:p,error} = await client.from('event_studio_designs').select('draft,published_doc,enabled').eq('event_id',eventId).maybeSingle();
    if(error) throw error;
    if(path === '/draft' && req.method === 'GET') return p?.['draft'] ? json(p['draft']) : text('',404);
    // No new public link: return the same management screen; invitations keep their own codes.
    const management = `/events/${eventId}`;
    if(path === '/link' && req.method === 'GET') return p?.['enabled'] ? text(event['qr_enabled'] === false && event['public_code'] ? `/g/${event['public_code']}` : management) : text('',404);
    if(path === '/disable') { await read(req,512); const r=await client.from('event_studio_designs').update({enabled:false,updated_at:new Date().toISOString()}).eq('event_id',eventId); if(r.error)throw r.error; return text('ok'); }
    if(!['/draft','/publish'].includes(path)) return text('',405);
    const doc = documentSchema.parse(JSON.parse(await read(req,26000000)));
    const patch = path === '/draft' ? {draft:doc} : {published_doc:doc,enabled:true};
    const r = await client.from('event_studio_designs').upsert({event_id:eventId,...patch,updated_at:new Date().toISOString()},{onConflict:'event_id'});
    if(r.error) throw r.error;
    return text(event['qr_enabled'] === false && event['public_code'] ? `/g/${event['public_code']}` : management);
  } catch(error) {
    if(error instanceof Response) return error;
    if(error instanceof z.ZodError || error instanceof SyntaxError) return text('',400);
    console.error('Studio request failed',error instanceof Error ? error.message : 'Unknown error');
    return text('تعذّر تنفيذ الطلب',500);
  }
}
