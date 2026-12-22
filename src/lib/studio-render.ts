import { editorHtml } from '@/studio/editor.generated';
import type { StudioDocument } from './studio-validation';
type StudioContext = {ownerId?:string;eventId?:string;title?:string;code?:string;kind?:'invitation'|'shared'};
export function renderStudio(document:StudioDocument|null=null,context:StudioContext={}) {
  const config=JSON.stringify(context).replaceAll('<','\\u003c');
  const boot=`<script data-studio-adapter>
window.STUDIO_CONTEXT=${config};window.STUDIO_OWNER=window.STUDIO_CONTEXT.ownerId||null;
const studioLocation={origin:location.origin==='null'?window.STUDIO_CONTEXT.origin||'':location.origin,pathname:'/studio',search:'?p='+encodeURIComponent(window.STUDIO_CONTEXT.eventId||''),hash:''};
const studioOriginalFetch=window.fetch.bind(window);let studioSeq=0;const studioPending=new Map();
window.addEventListener('message',e=>{if(e.source!==parent||e.data?.studio!=='reply')return;const p=studioPending.get(e.data.id);if(!p)return;studioPending.delete(e.data.id);if(e.data.error)p.reject(Error(e.data.error));else p.resolve(new Response(e.data.status===204?null:new Uint8Array(e.data.body),{status:e.data.status,headers:e.data.headers}));});
window.fetch=async(input,init)=>{const raw=typeof input==='string'?input:null;if(raw&&/^\\/(projects|draft|publish|link|disable|asset)(\\/|\\?|$)/.test(raw)){if(!window.STUDIO_OWNER)return new Response('',{status:403});const id=++studioSeq,body=init?.body instanceof Blob?await init.body.arrayBuffer():init?.body;const h=Object.fromEntries(new Headers(init?.headers));if(init?.body instanceof Blob)h['Content-Type']=init.body.type;return new Promise((resolve,reject)=>{studioPending.set(id,{resolve,reject});parent.postMessage({studio:'request',id,path:raw,method:init?.method||'GET',headers:h,body},'*');});}return studioOriginalFetch(input,init)};
window.studioHostAction=action=>parent.postMessage({studio:'action',action},'*');
<\/script>`;
  const html=document?editorHtml.replace('>null</script',()=>`>${JSON.stringify(document).replaceAll('<','\\u003c')}</script`):editorHtml;
  return html.replace('<script>',boot+'<script>');
}
