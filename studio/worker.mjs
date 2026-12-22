const html=HTML_SOURCE
const reply=(body,status=200,type='text/plain')=>new Response(body,{status,headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const jsonReply=x=>reply(JSON.stringify(x),200,'application/json')
const validName=x=>typeof x==='string'&&x.trim()&&x.length<=60
async function readInput(req){
 if(req.method!=='POST'||req.headers.get('X-Invitation')!=='1'||+req.headers.get('content-length')>48000)return null
 try{return JSON.parse(await req.text())}catch{return null}
}
async function putGuest(b,key,g,etag){
 let {people,answers,...meta}=g
 return b.put(key,JSON.stringify(g),{onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'},customMetadata:{info:btoa(unescape(encodeURIComponent(JSON.stringify(meta))))}})
}
async function roster(req,b,id){
 let prefix='guests/'+id+'/'
 if(req.method==='GET'){
 let rows=[],cursor
 do{
 let batch=await b.list({prefix,include:['customMetadata'],cursor})
 for(let f of batch.objects)rows.push({...JSON.parse(decodeURIComponent(escape(atob(f.customMetadata.info)))),token:f.key.slice(prefix.length)})
 cursor=batch.truncated?batch.cursor:null
 }while(cursor)
 return jsonReply(rows.sort((a,b)=>b.created-a.created))
 }
 let x=await readInput(req)
 if(!x)return reply('',400)
 if(x.action==='add'&&validName(x.label)&&Number.isInteger(x.limit)&&x.limit>=0&&x.limit<=50){
 let token=crypto.randomUUID()
 await putGuest(b,prefix+token,{label:x.label.trim(),limit:x.limit,created:Date.now(),p:new URL(req.url).searchParams.get('p')||'main',status:'waiting',count:0})
 return jsonReply({token})
 }
 if(!/^[a-f0-9-]{36}$/.test(x.token))return reply('',400)
 let key=prefix+x.token,f=await b.get(key)
 if(!f)return reply('',404)
 let g=JSON.parse(await f.text())
 if(x.action==='details')return jsonReply(g)
 if(x.action!=='enter'||g.status!=='yes'||!g.code||g.code!==x.code||g.entered)return reply('',409)
 g.entered=Date.now()
 return await putGuest(b,key,g,f.etag)?jsonReply(g):reply('',409)
}
async function ticket(req,b,id,token){
 let key='guests/'+id+'/'+token,f=await b.get(key)
 if(!f||!await b.head('v/'+id))return reply('',404)
 let g=JSON.parse(await f.text())
 if(req.method!=='GET'){
 let x=await readInput(req)
 if(!x)return reply('',400)
 if(x.action==='opened'){
 if(g.status!=='yes')return reply('',409)
 if(g.opened)return jsonReply({ok:true})
 g.opened=Date.now()
 }else{
 if(g.status!=='waiting')return reply('',409)
 if(!['yes','no'].includes(x.action)||!validName(x.name)||!Array.isArray(x.people)||x.people.length>g.limit||!x.people.every(validName))return reply('',400)
 Object.assign(g,{status:x.action,name:x.name.trim(),people:x.action==='yes'?x.people:[],answered:Date.now()})
 if(x.action==='yes'){
 let doc=JSON.parse(await (await b.get('v/'+id)).text())
 let questions=doc[0]?.[0]?.questions||[],values=x.answers||[]
 if(!Array.isArray(values)||values.length!==questions.length||questions.length>20)return reply('',400)
 g.answers=[]
 for(let [i,q] of questions.entries()){
 let value=values[i]
 if(typeof value!=='string'||value.length>500||(q.required&&!value.trim())||(value&&q.options?.length&&!q.options.includes(value)))return reply('',400)
 g.answers.push({label:q.label,value:value.trim()})
 }
 g.hasAnswers=!!g.answers.length
 }
 g.count=g.people.length
 if(g.status==='yes')g.code=crypto.randomUUID()
 }
 if(!await putGuest(b,key,g,f.etag))return reply('',409)
 }
 return jsonReply(g)
}
export default {async fetch(req,{BUCKET}){
const path=new URL(req.url).pathname,user=req.headers.get('oai-authenticated-user-id')
let personal=path.match(/^\/(invite|ticket)\/([a-f0-9]{64})\/([a-f0-9-]{36})$/)
if(personal){
 let [,kind,id,token]=personal
 if(kind==='ticket')return ticket(req,BUCKET,id,token)
 if(!await BUCKET.head('guests/'+id+'/'+token))return reply('',404)
 return this.fetch(new Request(new URL('/v/'+id,req.url)),{BUCKET})
}
let resource=path.match(/^\/media\/([a-f0-9]{64})\/([0-9a-f-]{36})$/)
if(resource){
 let [,owner,uid]=resource,manifest=await BUCKET.get('v/'+owner)
 if(!manifest)return reply('',404)
 let data=JSON.parse(await manifest.text())
 if(!data.flat().some(a=>['src','music','track','file','ticketArt'].some(k=>a?.[k]==='media:'+uid)))return reply('',404)
 let f=await BUCKET.get('asset/'+owner+'/'+uid,{range:req.headers})
 if(!f)return reply('',404)
 let headers={'Content-Type':f.customMetadata.mime,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'",'Accept-Ranges':'bytes'}
 if(f.range?.length!=null){let {offset,length}=f.range;headers['Content-Range']='bytes '+offset+'-'+(offset+length-1)+'/'+f.size;return new Response(f.body,{status:206,headers})}
 return new Response(f.body,{headers})
}
if(/^\/v\/[a-f0-9]{64}$/.test(path)){
let file=await BUCKET.get(path.slice(1))
if(!file)return reply('لم تُنشر الدعوة',404)
let published=JSON.parse(await file.text())
for(let a of published.flat())for(let k of ['src','track','music','file','ticketArt'])if(/^media:[0-9a-f-]{36}$/.test(a?.[k]))a[k]='/media/'+path.slice(3)+'/'+a[k].slice(6)
let json=JSON.stringify(published).replaceAll('<','\\u003c')
return reply(html.replace('>null</script',()=> '>'+json+'</script'),200,'text/html')
}
let match=path.match(/^\/attend\/([a-f0-9]{64})$/)
if(match){
if(req.method!=='POST'||req.headers.get('X-Invitation')!=='1')return reply('',403)
let published=await BUCKET.head('v/'+match[1])
if(published?.customMetadata?.attendance!=='yes')return reply('',404)
if(+req.headers.get('content-length')>512)return reply('',413)
let name=(await req.text()).trim().normalize('NFC')
if(!name||name.length>80)return reply('',400)
let suffix=encodeURIComponent(name)
await BUCKET.put('responses/'+match[1]+'/'+suffix,'1',{customMetadata:{name:suffix}})
return reply('ok')}
if(!user)return reply('يلزم تسجيل الدخول',401)
if(path==='/')return reply(html,200,'text/html')
if(!path.startsWith('/asset/')&&!['/roster','/draft','/publish','/projects','/link','/disable','/responses'].includes(path))return reply('',404)
let id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('invite:'+user))),v=>v.toString(16).padStart(2,'0')).join('')
let p=new URL(req.url).searchParams.get('p')||'main'
if(!/^(main|[0-9a-f-]{36})$/.test(p))return reply('',400)
let prefix='draft/'+id
if(path==='/projects'){
let names={},cursor
do{let result=await BUCKET.list({prefix:prefix+'/',include:['customMetadata'],cursor})
for(let f of result.objects)names[f.key.split('/').pop()]=decodeURIComponent(f.customMetadata?.title||'دعوة')
cursor=result.truncated?result.cursor:null}while(cursor)
return reply(JSON.stringify(names),200,'application/json')}
if(p!=='main')id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id+p))),v=>v.toString(16).padStart(2,'0')).join('')
if(path==="/roster")return roster(req,BUCKET,id)
let asset=path.match(/^\/asset\/([0-9a-f-]{36})$/)
if(asset){
 let key='asset/'+id+'/'+asset[1]
 if(req.method==='POST'&&req.headers.get('X-Invitation')==='1'){
 let mime=(req.headers.get('content-type')||'application/octet-stream').split(';')[0].toLowerCase()
 if(!/^(image\/(png|jpeg|webp|gif|avif|heic|heif)|audio\/[\w.+-]+|application\/(octet-stream|font-woff|x-font-ttf|x-font-opentype|vnd.ms-fontobject|ogg)|font\/[\w.+-]+)$/i.test(mime))return reply('',415)
 if(await BUCKET.head(key))return reply('ok')
 await BUCKET.put(key,req.body,{customMetadata:{mime}})
 return reply('ok')
 }
 let f=await BUCKET.get(key)
 return f?new Response(f.body,{headers:{'Content-Type':f.customMetadata.mime,'X-Content-Type-Options':'nosniff','Cache-Control':'private, no-store','Content-Security-Policy':"default-src 'none'"}}):reply('',404)
}
if(path.startsWith('/asset/'))return reply('',404)
let key=path==='/draft'?prefix+(p==='main'?'':'/'+p):'v/'+id
if(path==='/responses'){
let names=[],cursor
do{let result=await BUCKET.list({prefix:'responses/'+id+'/',include:['customMetadata'],cursor})
for(let f of result.objects)names.push(decodeURIComponent(f.customMetadata.name))
cursor=result.truncated?result.cursor:null}while(cursor)
return reply(JSON.stringify(names),200,'application/json')}
if(path==='/link')return await BUCKET.head(key)?reply('/v/'+id):reply('',404)
if(req.method==='GET'&&path==='/draft'){let f=await BUCKET.get(key);return f?reply(f.body,200,'application/json'):reply('',404)}
if(req.method!=='POST'||req.headers.get('X-Invitation')!=='1')return reply('',403)
if(path==='/disable'){await BUCKET.delete(key);return reply('ok')}
if(+req.headers.get('content-length')>26000000)return reply('',413)
let data=await req.text()
if(data.length>26000000||!Array.isArray(JSON.parse(data)))return reply('',400)
let doc=JSON.parse(data)
let attendance=doc.flat().some(a=>a?.action==='rsvp'&&!a.hidden)?'yes':'no'
await BUCKET.put(key,data,{customMetadata:{attendance,title:encodeURIComponent(String(JSON.parse(data)[0]?.[0]?.title||'دعوة').slice(0,80))}})
return reply('/v/'+id)
}}
