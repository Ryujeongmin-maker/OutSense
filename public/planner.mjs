import {date,time,rank,adjust,hour,merge} from './engine.mjs'
export const keys=['체감온도','강수','바람','대기질','자외선']
export const targets=[20,20,14,17,15,21,17,19]
export const defaultW=()=>[100,100,100,100,100]
export function series(w,a,h=hour()){
 const first=w.time.indexOf(date(h).slice(0,16))
 const n=Math.min(192,w.time.length-first)
 if(first<0||n<28)throw Error('자료가 부족합니다')
 try{return merge(w,a,h,n)}catch{
 const list=merge(w,a,h)
 for(let i=28;i<n;i++){try{list.push(...merge(w,a,h+i,1))}catch{break}}
 return list
 }
}
export function rated(rows,opt,count=24){
 return rank(rows,opt.mode,opt.dur,opt.bias,opt.partial,opt.weights,count).map(x=>adjust(x,opt.mode,opt.training))
}
export function picks(list,n=3){
 const out=[]
 const valid=list.filter(r=>!r.flags.length).sort((a,b)=>b.score-a.score||a.h-b.h)
 for(const r of valid)if(out.length<n&&out.every(x=>Math.abs(x.h-r.h)>=(x.partialStart||r.partialStart?3:2)))out.push(r)
 return out
}
export function week(rows,opt){
 const midnight=rows[0].h-parseInt(time(rows[0].h))
 return Array.from({length:7},(_,i)=>{
 const day=midnight+24*i,idx=Math.max(0,day-rows[0].h),n=day+24-rows[0].h-idx
 const slice=rows.slice(idx,idx+n+opt.dur-1)
 const ok=slice.length>=n+opt.dur-1
 const noAir=!ok||slice.some(x=>x.pm==null||x.dust==null)
 const list=ok?rated(noAir?slice.map(x=>({...x,pm:null,dust:null})):slice,{...opt,partial:opt.partial&&!i},n):[]
 return {day,noAir,list,top:picks(list)}
 })
}
export const scenarios=[
 ['맑은 낮',{}],['강수 확률 90%',{rain:90,mm:4,code:61}],['강풍',{wind:16}],['뇌우',{code:95}],['초미세먼지 증가',{pm:65}],['강한 자외선',{uv:9}],['폭우',{mm:22,rain:100,code:65}]
]
export function verify(opt){
 return scenarios.map(([name,patch])=>{
 const test=Array.from({length:5},(_,i)=>({h:3+i,feel:targets[opt.mode]+opt.bias,wind:1,uv:1,dust:10,pm:5,code:0,mm:0,rain:0,...patch}))
 const result=w=>rated(test,{...opt,training:[],weights:w},1)[0]
 const x=result(opt.weights)
 return {name,x,base:result(defaultW()).score}
 })
}
const icalTime=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const escapeText=s=>s.replace(/\\/g,'\\\\').replace(/\n/g,'\\n').replace(/[,;]/g,'\\$&')
function fold(s){
 let n=0,out=''
 for(const c of s){
 const len=new TextEncoder().encode(c).length
 if(n+len>74){out+='\r\n ';n=1}
 n+=len;out+=c
 }
 return out
}
export function calendar(t,dur,name,city,body){
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//OutSense//Outing KR//KO','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+crypto.randomUUID()+'@outsense','DTSTAMP:'+icalTime(Date.now()),'DTSTART:'+icalTime(t),'DTEND:'+icalTime(t+dur*3600000),'SUMMARY:'+escapeText(name),'LOCATION:'+escapeText(city),'DESCRIPTION:'+escapeText(body),'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
export function weather(x,clock){
 const c=x.code,minute=s=>Number(s.slice(0,2))*60+Number(s.slice(3))
 const t=minute(clock),sun=minute(x.set||'18:00')
 const night=t<minute(x.rise||'06:00')||t>sun+25
 const dusk=Math.abs(t-sun)<=25
 const wet=c>=51,snow=c>=71&&c<=77||c===85||c===86
 const fog=x.pm>=36||x.dust>=81||c===45||c===48
 const kind=snow?'눈':c>=95?'뇌우':wet?'비':fog?'흐릿함':c===3?'흐림':c?'구름 조금':'맑음'
 return {kind,theme:night?'night':dusk?'dusk':wet||c===3?'cloudy':'day',snow,wet,fog}
}
