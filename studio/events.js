const hub=$('hub'),pass=$('pass'),personalRoute=studioLocation.pathname.startsWith('/invite/'),ticketPath=studioLocation.pathname.replace('/invite/','/ticket/')
let ticketData,guestRows=[],eventId,eventLink
const dateLabel=t=>t?new Date(t).toLocaleString('ar-SA-u-ca-gregory',{dateStyle:'short',timeStyle:'short'}):''
const rosterUrl=()=>'/roster?p='+encodeURIComponent(eventId)
async function eventAPI(url,data){
 let r=await fetch(url,data?{method:'POST',headers:{'X-Invitation':'1'},body:JSON.stringify(data)}:{})
 if(!r.ok)throw Error()
 return r.json()
}
function eventButton(parent,label,fn,css){
 let b=btn(parent,label,async()=>{b.disabled=true;try{await fn()}catch{alert('تعذّر تنفيذ الطلب. حدّثي البيانات وحاولي مجددًا.')}finally{b.disabled=false}},css)
 return b
}
function sheet(title){
 pass.replaceChildren()
 let top=el(pass,'div',null,'bar')
 el(top,'h2',title);btn(top,'إغلاق',()=>pass.close())
 if(!pass.open)pass.showModal();pass.scrollTop=0
}
function eventView(){
 hub.replaceChildren()
 if(!hub.open)hub.showModal()
 return el(hub,'div')
}
function editEvent(id){
 if(id===pid)hub.close()
 else switchTo(id)
}
function eventsHome(){
 let wrap=eventView()
 el(wrap,'div','استوديو الدعوات','eyebrow')
 let top=el(wrap,'div',null,'bar spread')
 el(top,'h1','مناسباتي')
 btn(top,'＋ مناسبة جديدة',()=>fresh(false),'primary')
 let search=el(wrap,'input');search.placeholder='بحث باسم المناسبة'
 let cards=el(wrap,'div',null,'cards')
 function paint(){
 cards.replaceChildren()
 for(let o of $('projects').options){
 if(!o.textContent.includes(search.value.trim()))continue
 let c=el(cards,'div',null,'card')
 el(c,'div',o.value===pid?'المشروع الحالي':'دعوة تفاعلية','eyebrow')
 el(c,'h2',o.textContent)
 let bar=el(c,'div',null,'bar')
 btn(bar,'المحرّر',()=>editEvent(o.value))
 btn(bar,'الضيوف والباركودات',()=>eventRoster(o.value),'primary')
 }
 if(!cards.children.length)el(cards,'p','ما فيه مناسبة بهذا الاسم.')
 }
 search.oninput=paint;paint()
}
async function eventRoster(id,gate){
 eventId=id
 let wrap=eventView(),head=el(wrap,'div',null,'bar spread')
 btn(head,'→ مناسباتي',eventsHome)
 btn(head,'فتح المحرّر',()=>editEvent(id))
 el(wrap,'h1',Array.from($('projects').options).find(o=>o.value===id)?.textContent||'المناسبة')
 let bar=el(wrap,'div',null,'bar spread')
 el(bar,'h2','الضيوف والباركودات')
 btn(bar,'تحديث',()=>eventRoster(id))
 let status=el(wrap,'p','جارٍ تحميل الضيوف…'),suffix='?p='+encodeURIComponent(id)
 try{
 let [rows,link,legacy]=await Promise.all([eventAPI(rosterUrl()),fetch('/link'+suffix),eventAPI('/responses'+suffix)])
 if(!wrap.isConnected)return
 guestRows=rows
 eventLink=link.ok?studioLocation.origin+(await link.text()).replace('/v/','/invite/'):''
 status.textContent=eventLink?'رابط الدعوة متاح لمن يملكه. أرسلي لكل ضيف رابطه الشخصي الآمن.':'لتفعيل الروابط افتحي المحرّر ثم مشاركة ثم تحديث رابط العرض.'
 btn(bar,'＋ إضافة ضيف',newGuest,'primary')
 let filters=el(wrap,'div',null,'bar'),card=el(wrap,'div',null,'card')
 let search=el(card,'input');search.placeholder='بحث باسم المدعو أو الاسم المسجّل'
 let listBox=el(card,'div'),test=()=>true
 function drawList(){
 listBox.replaceChildren()
 for(let g of rows.filter(test).filter(g=>(g.label+' '+(g.name||'')).includes(search.value.trim()))){
 let row=el(listBox,'div',null,'guestRow')
 let who=el(row,'div',g.label)
 el(who,'small',g.name?'سجّل باسم '+g.name:'لم يسجّل اسمًا')
 let answer=el(row,'div',g.status==='yes'?'أكّد الحضور':g.status==='no'?'اعتذر':'بانتظار الرد',g.status==='yes'?'ok':'')
 el(answer,'small',g.status==='yes'?'المرافقون '+g.count:dateLabel(g.answered))
 let code=el(row,'div',g.entered?'تم الدخول':g.opened?'فُتح الباركود':g.status==='yes'?'لم يُفتح':'لم يصدر')
 el(code,'small',dateLabel(g.entered||g.opened))
 btn(row,'التفاصيل',()=>guestDetails(g))
 }
 if(!listBox.children.length)el(listBox,'p',rows.length?'لا توجد نتائج مطابقة.':'أضيفي أول ضيف لتخصيص رابطه وتحديد عدد المرافقين.')
 }
 for(let [label,predicate] of [['الكل',test],['أكّدوا',g=>g.status==='yes'],['بانتظار الرد',g=>g.status==='waiting'],['اعتذروا',g=>g.status==='no'],['عُرض لهم الرمز',g=>g.opened],['لم يُعرض لهم',g=>g.status==='yes'&&!g.opened],['دخلوا',g=>g.entered]]){
 let b=btn(filters,'',()=>{test=predicate;for(let item of filters.children)item.classList.toggle('chosen',item===b);drawList()},'stat'+(predicate===test?' chosen':''))
 el(b,'b',rows.filter(predicate).length);el(b,'span',label)
 }
 el(wrap,'p','إجمالي الحضور المؤكّد مع المرافقين '+rows.reduce((n,g)=>n+(g.status==='yes'?1+g.count:0),0))
 search.oninput=drawList;drawList()
 if(legacy.length){el(wrap,'h2','تأكيدات الرابط العام بدون باركود');el(wrap,'p',legacy.join('، '))}
 if(gate){let g=rows.find(g=>g.code===gate);if(g)guestDetails(g);else alert('رمز غير صالح لهذه المناسبة أو الحساب.')}
 }catch{status.textContent='تعذّر تحميل القائمة. تحققي من الاتصال ثم اضغطي تحديث.'}
}
function newGuest(){
 sheet('إضافة ضيف')
 let name=el(el(pass,'label','اسم المدعو'),'input');name.maxLength=60
 let count=el(el(pass,'label','الحد الأعلى للمرافقين'),'input');Object.assign(count,{type:'number',min:0,max:50,value:0})
 el(pass,'p','رابط واحد لهذا المدعو وباركود واحد يشمل مرافقيه بعد التأكيد.')
 eventButton(pass,'حفظ الضيف',async()=>{
 if(!name.value.trim()||!count.value||!count.checkValidity())return alert('أدخلي الاسم وعدد المرافقين من ٠ إلى ٥٠.')
 let result=await eventAPI(rosterUrl(),{action:'add',label:name.value,limit:+count.value})
 pass.close();await eventRoster(eventId)
 let row=guestRows.find(g=>g.token===result.token);if(row)guestDetails(row)
 },'primary')
}
function guestDetails(g){
 sheet(g.label)
 el(pass,'p','المرافقون المسموح بهم '+g.limit)
 if(eventLink){
 let link=el(pass,'input');link.dir='ltr';link.readOnly=true;link.value=eventLink+'/'+g.token
 eventButton(pass,'نسخ الرابط الخاص',async()=>{try{await navigator.clipboard.writeText(link.value);el(pass,'small','نُسخ الرابط')}catch{link.select();el(pass,'small','انسخي الرابط المحدد')}})
 }else el(pass,'p','حدّثي رابط العرض من المحرّر لتفعيل رابط الضيف.')
 if(!g.name)return
 el(pass,'p','الاسم المسجّل • '+g.name+' · '+dateLabel(g.answered))
 if(g.status==='no'){el(pass,'p','اعتذر عن الحضور');return}
 let people=el(pass,'p','المرافقون '+g.count)
 if(g.count)eventAPI(rosterUrl(),{action:'details',token:g.token}).then(x=>people.textContent='المرافقون • '+x.people.join('، ')).catch(()=>people.textContent='تعذّر تحميل المرافقين')
 if(g.hasAnswers){let answers=el(pass,'div');eventAPI(rosterUrl(),{action:'details',token:g.token}).then(x=>{el(answers,'h3','إجابات النموذج');for(let item of x.answers){el(answers,'small',item.label);el(answers,'p',item.value||'بدون إجابة')}}).catch(()=>answers.textContent='تعذّر تحميل الإجابات')}
 el(pass,'p',g.opened?'عُرض الباركود للضيف • '+dateLabel(g.opened):'لم يُعرض الباركود للضيف')
 paintCode(g)
 if(g.entered)el(pass,'p','سبق تسجيل الدخول • '+dateLabel(g.entered))
 else eventButton(pass,'تسجيل دخول المجموعة',async()=>{
 if(!confirm('تسجيل دخول '+g.name+' مع المرافقين؟'))return
 await eventAPI(rosterUrl(),{action:'enter',token:g.token,code:g.code})
 pass.close();await eventRoster(eventId)
 },'primary')
}
function paintCode(g,parent=pass,art='',layout={}){
 let qr=qrcode(0,'M')
 qr.addData(g?studioLocation.origin+'/?p='+g.p+'&gate='+g.code:'PREVIEW ONLY');qr.make()
 let box=el(parent,'div',null,'ticketArt'),img=art?el(box,'img'):null
 let node=el(box,'div');node.innerHTML=qr.createSvgTag(6)
 function position(){
 if(!img?.naturalWidth)return
 let ratio=img.naturalWidth/img.naturalHeight
 let w=(layout.size||42)*Math.min(1,1/ratio),h=w*ratio
 node.className='qrStamp'
 Object.assign(node.style,{width:w+'%',left:(w/2+(100-w)*(layout.x??50)/100)+'%',top:(h/2+(100-h)*(layout.y??50)/100)+'%'})
 }
 if(img){img.alt='';img.onload=position;img.onerror=()=>img.remove();img.src=art}
 return position
}
function formDesigner(existing){
 sheet('نموذج تأكيد الحضور')
 let config=settings(),art=config.ticketArt||'',layout={size:42,x:50,y:50,...config.ticketLayout}
 el(pass,'p','الاسم والمرافقون موجودون تلقائيًا. الأسئلة وخلفية الباركود مشتركة بين صفحات هذه المناسبة والزر العائم.')
 let rows=el(pass,'div')
 function add(q={}){
 if(rows.children.length>=20)return alert('يمكن إضافة ٢٠ سؤالًا.')
 let row=el(rows,'div',null,'qLine')
 let label=el(row,'input');label.type='text';label.placeholder='اكتبي السؤال';label.value=q.label||'';label.maxLength=150
 let choices=el(row,'input');choices.type='text';choices.placeholder='خيارات مفصولة بفاصلة، أو اتركيه لإجابة نصية';choices.value=(q.options||[]).join('، ');choices.maxLength=500
 let bar=el(row,'div',null,'bar')
 let check=el(el(bar,'label','إلزامي '),'input');check.type='checkbox';check.checked=!!q.required
 btn(bar,'حذف السؤال',()=>row.remove())
 row.question=()=>({label:label.value.trim(),required:check.checked,options:choices.value.split(/[,،]/).map(t=>t.trim()).filter(Boolean)})
 }
 for(let q of config.questions||[])add(q)
 btn(pass,'＋ إضافة سؤال',()=>add())
 el(pass,'h3','خلفية بطاقة الباركود')
 let tools=el(pass,'div',null,'bar'),canvas=el(pass,'div'),ranges=el(pass,'div')
 let remove=btn(tools,'إزالة الخلفية',()=>{art='';refresh()})
 let upload=btn(tools,'رفع صورة',()=>pick('image/png,image/jpeg,image/webp',async file=>{
 try{let raw=await dataFrom(file),im=new Image();im.src=raw;await im.decode();art=raw;refresh()}catch{alert('تعذّر فتح الصورة. جرّبي ملف PNG أو JPG.')}
 }))
 function refresh(){
 canvas.replaceChildren();ranges.replaceChildren();remove.hidden=!art;upload.textContent=art?'استبدال الخلفية':'رفع صورة'
 if(!art)return
 el(canvas,'small','معاينة برمز تجريبي')
 let position=paintCode(null,canvas,art,layout)
 for(let [key,title] of [['size','حجم الباركود'],['x','الموضع الأفقي'],['y','الموضع العمودي']]){
 let slider=el(el(ranges,'label',title),'input')
 Object.assign(slider,{type:'range',min:key==='size'?25:0,max:100,value:layout[key],dir:'ltr'})
 slider.oninput=()=>{layout[key]=+slider.value;position()}
 }
 }
 refresh()
 btn(pass,existing?'حفظ التعديلات':'إضافة النموذج لهذه الصفحة',()=>{
 let questions=Array.from(rows.children,r=>r.question())
 if(questions.some(q=>!q.label))return alert('اكتبي نص كل سؤال أو احذفي السؤال الفارغ.')
 Object.assign(config,{questions,ticketArt:art,ticketLayout:layout})
 if(!existing){
 let h=Math.min(pageLength()*.85,380+questions.length*84)
 index=list().push({...layer('تأكيد الحضور','form'),attendanceForm:true,zone:true,w:W()*.9,h,y:Math.max(h/2,Math.min(pageLength()-h/2,visibleY()))})-1
 }
 pass.close();change();pane('props')
 },'primary saveReply')
}
function renderReply(n,live){
 if(personalRoute&&ticketData?.status!=='waiting'){
 eventButton(n,ticketData?.status==='yes'?'فتح الباركود':'تم الاعتذار',showTicket,'primary');return
 }
 if(live&&embedded&&!personalRoute){el(n,'p','للتأكيد افتح رابطك الشخصي.');return}
 el(n,'h2','تأكيد الحضور')
 replyFields(n,ticketData||{limit:2},!live)
 if(!live)for(let child of n.children)child.inert=true
}
function replyFields(parent,g,staticView=false){
 let name=el(el(parent,'label','الاسم'),'input');name.maxLength=60;name.autocomplete='name'
 let count=el(el(parent,'label','عدد المرافقين'),'select')
 for(let i=0;i<=g.limit;i++)el(count,'option',String(i)).value=i
 let group=el(parent,'div')
 count.onchange=()=>{
 while(group.children.length>+count.value)group.lastElementChild.remove()
 while(group.children.length<+count.value)el(el(group,'label','اسم المرافق '+(group.children.length+1)),'input').maxLength=60
 }
 let questions=settings().questions||[]
 let fields=questions.map(q=>{
 let select=q.options.length>0
 let field=el(el(parent,'label',q.label+(q.required?' *':'')),select?'select':'input')
 if(select){el(field,'option','اختاري الإجابة').value='';for(let option of q.options)el(field,'option',option).value=option}
 else field.maxLength=500
 return field
 })
 el(parent,'p','تصل الأسماء والإجابات إلى منظّم المناسبة ويُسجّل وقت عرض الباركود.')
 let bar=el(parent,'div',null,'bar')
 for(let action of ['yes','no'])eventButton(bar,action==='yes'?'تأكيد الحضور':'اعتذار',async()=>{
 if(staticView)return
 let people=action==='yes'?Array.from(group.querySelectorAll('input'),x=>x.value.trim()):[]
 let answers=fields.map(f=>f.value.trim())
 if(!name.value.trim()||people.includes(''))return alert('يرجى إكمال الأسماء')
 if(action==='yes'&&questions.some((q,i)=>q.required&&!answers[i]))return alert('يرجى الإجابة عن الأسئلة الإلزامية')
 if(!personalRoute){sheet('معاينة فقط');if(action==='yes')paintCode(null,pass,settings().ticketArt,settings().ticketLayout);else el(pass,'p','تمت معاينة الاعتذار');return}
 if(!confirm(action==='yes'?'إرسال التأكيد النهائي؟':'إرسال الاعتذار النهائي؟'))return
 ticketData=await eventAPI(ticketPath,{action,name:name.value.trim(),people,answers})
 ticketButton()
 for(let box of show.querySelectorAll('.replyBox')){box.replaceChildren();renderReply(box,true)}
 await displayTicket(ticketData)
 },action==='yes'?'primary':'')
}
async function displayTicket(g){
 if(g.status==='no'){sheet('تم تسجيل اعتذارك');return}
 if(g.status==='yes'){
 sheet('باركود الدخول')
 el(pass,'p',g.name+' · عدد المرافقين '+g.count)
 paintCode(g,pass,settings().ticketArt,settings().ticketLayout)
 el(pass,'p','احتفظ بصورة للباركود وأبرزه عند الدخول مع مرافقيك.')
 pass.scrollTop=0
 if(!g.opened&&pass.open){
 try{await eventAPI(ticketPath,{action:'opened'})}catch{await new Promise(resolve=>setTimeout(resolve,1200));await eventAPI(ticketPath,{action:'opened'})}
 }
 return
 }
 sheet('تأكيد الحضور')
 replyFields(pass,g)
}
async function showTicket(){ticketData=await eventAPI(ticketPath);await displayTicket(ticketData)}
function ticketButton(){
 $('rsvpButton')?.remove()
 let b=eventButton(document.body,ticketData.status==='yes'?'فتح الباركود':ticketData.status==='no'?'تم الاعتذار':'تأكيد الحضور',showTicket,'primary')
 b.id='rsvpButton'
}
async function startInvite(){
 if(personalRoute){
 try{ticketData=await eventAPI(ticketPath);ticketButton()}catch{return alert('تعذّر فتح رابط الدعوة. يرجى إعادة المحاولة.')}
 }
 preview(0)
}
