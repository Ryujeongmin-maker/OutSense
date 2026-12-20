import assert from 'node:assert/strict'
import {demo,rank,adjust,merge,date,fields,hour} from './public/engine.mjs'
import server from './worker/index.js'
const data=demo(),start=hour(),w={time:data.map(x=>date(x.h).slice(0,16))}
fields.forEach(k=>w[k]=data.map(()=>10))
assert.equal(merge(w,null,start)[0].pm,null)
assert.throws(()=>merge({},null))
for(let mode=0;mode<8;mode++)for(let d=1;d<=4;d++)for(let bias of [-4,0,4]){
 const x=rank(data,mode,d,bias)
 assert.equal(x.length,24)
 assert(x.every(r=>r.score>=0&&r.score<=100))
 assert.equal(x[0].peak,Math.max(...data.slice(0,d).map(y=>y.rain)))
 const e={...x[0],mode,vote:1}
 assert(adjust(x[0],mode,[e]).delta>0)
 assert.equal(adjust(x[0],mode+1,[e]).delta,0)
 assert(adjust(x[0],mode,[{...e,vote:-1}]).delta<0)
}
for(const path of ['/','/app.mjs','/engine.mjs','/sky.svg','/guide.mjs','/extra.css']){
 const r=await server.fetch(new Request('https://example.org'+path),{})
 assert.equal(r.status,path==='/api/brief'?503:200)
}
console.log('All 96 preference configurations and six routes passed')
import {changes,reply,crowdSummary} from './public/guide.mjs'
const all=rank(data,0,2),ctx={all,r:all[0],best:all[2],mode:0,dur:2,crowd:'보통'}
assert.match(reply('우산 필요해?',ctx),/강수량/)
assert.match(reply('일몰 언제야',ctx),/17:24/)
assert.equal(changes({rain:20},{rain:70}).length,1)
assert.match(crowdSummary({PPLTN_TIME:'2026-12-12 12:30',AREA_CONGEST_LVL:'보통'},Date.parse('2026-12-12T12:45+09:00')),/보통/)
assert.throws(()=>crowdSummary({PPLTN_TIME:'2020-01-01 00:00'}))
assert.equal(all[0].amount,data[0].mm+data[1].mm)
import {rated,picks,verify,week,defaultW,weather,calendar} from './public/planner.mjs'
const opt={mode:0,dur:4,bias:0,training:[],partial:true,weights:defaultW()}
for(let mode=0;mode<8;mode++){
 const v=verify({...opt,mode})
 assert.equal(v[0].x.score,100)
 assert(v.slice(1).every(a=>a.x.score<100))
 assert(v.filter(a=>a.x.flags.length).every(a=>a.x.score<=24))
 const noWeight=verify({...opt,mode,weights:[0,0,0,0,0]})
 assert.equal(picks(noWeight.filter(a=>a.x.flags.length).map(a=>a.x)).length,0)
 for(let k=0;k<5;k++){
 const w=defaultW();w[k]=200
 const high=rated(data,{...opt,mode,weights:w}),normal=rated(data,{...opt,mode})
 assert(high.every((x,i)=>x.score<=normal[i].score))
 }
}
for(let h=0;h<24;h++){
 const sample=demo(h)
 const candidates=picks(rated(sample,opt))
 assert.equal(candidates.length,3)
 assert(candidates.every(x=>candidates.every(y=>x.h===y.h||Math.abs(x.h-y.h)>=(x.partialStart||y.partialStart?3:2))))
 const days=week(sample,opt)
 assert.equal(days.length,7)
 assert(days.every(x=>x.top.length>0))
 assert(days.slice(1).every(x=>x.list.length===24))
}
assert(week(data.map(o=>({...o,pm:null})),opt).every(x=>x.noAir))
assert.equal(weather({...data[0],code:75},'01:00').snow,true)
assert.equal(weather({...data[0],code:0},'01:00').theme,'night')
const ics=calendar(Date.parse('2026-12-18T23:00:00+09:00'),3,'산책','서울, 중구','가'.repeat(100))
assert(ics.includes('DTSTART:20261218T140000Z')&&ics.includes('DTEND:20261218T170000Z'))
assert(ics.split('\r\n').every(x=>Buffer.byteLength(x)<=75))
for(const path of ['/studio.mjs','/planner.mjs','/studio.css','/land.svg']){
 const r=await server.fetch(new Request('https://example.org'+path),{});assert.equal(r.status,200)
}
console.log('7 scenarios x 8 modes, sensitivity, 24 start hours, calendar, weather, risk and assets passed')
