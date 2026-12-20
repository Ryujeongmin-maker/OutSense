import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
const files=Object.fromEntries(['index.html','app.mjs','engine.mjs','sky.svg','guide.mjs','extra.css','planner.mjs','studio.mjs','studio.css','land.svg'].map(n=>['/'+n,read('public/'+n,'utf8')]))
mkdirSync('worker',{recursive:true})
write('worker/index.js','const files='+JSON.stringify(files)+';files["/"]=files["/index.html"];\n'+read('server.mjs','utf8'))
