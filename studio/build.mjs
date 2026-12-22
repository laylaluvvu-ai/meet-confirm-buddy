import {readFileSync as read,writeFileSync as write} from 'node:fs'
let html=read('editor.html','utf8')
let fonts=[['Ruqaa','ruqaa',400],['Allura','allura',400],['Cormorant','cormorant-garamond',300]].map(([family,file,weight])=>{
let data=read('fonts/'+file+'.woff2').toString('base64')
let license=read('fonts/'+file+'.txt','utf8')
return '/*'+license+'*/\n@font-face{font-family:'+family+';font-weight:'+weight+';font-display:swap;src:url(data:font/woff2;base64,'+data+') format("woff2")}'
}).join('\n')
html=html.replace('/*timerFonts*/',()=>fonts)
for(let [tag,file] of [['eventsCSS','events.css'],['qrLib','qr.js'],['eventsJS','events.js']])html=html.replace('/*'+tag+'*/',()=>read(file,'utf8'))
new Function(html.split('<script>')[1].split('</script>')[0])
write('dist/server/index.js',read('worker.mjs','utf8').replace('HTML_SOURCE',()=>JSON.stringify(html)))
