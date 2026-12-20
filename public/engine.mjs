export const modes=['산책','통학·출근','러닝','자전거','등산','피크닉','반려견 산책','야외 촬영']
export const fields=['temperature_2m','apparent_temperature','precipitation_probability','wind_speed_10m','uv_index','relative_humidity_2m','weather_code','precipitation']
export const hour=()=>Math.floor(Date.now()/3600000)
export const date=h=>new Date((h+9)*3600000).toISOString()
export const time=h=>date(h).slice(11,16)
export function urls(lat,lon){
 const q='?latitude='+lat+'&longitude='+lon+'&timezone=Asia%2FSeoul&forecast_days=8&wind_speed_unit=ms&hourly='
 return ['https://api.open-meteo.com/v1/forecast'+q+fields.join(',')+'&daily=sunrise,sunset&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code','https://air-quality-api.open-meteo.com/v1/air-quality'+q.replace('days=8','days=7').replace('&wind_speed_unit=ms','')+'pm2_5,pm10']
}
export function merge(w,a,start=hour(),length=28){
 return Array.from({length},(_,i)=>{
 const h=start+i,t=date(h).slice(0,16),j=w.time.indexOf(t),k=a?.time.indexOf(t)
 const [temp,feel,rain,wind,uv,rh,code,mm]=fields.map(f=>w[f]?.[j])
 if(![temp,feel,rain,wind,uv,rh,code].every(Number.isFinite))throw Error('기상 자료 부족')
 const day=w.daily?.time.indexOf(t.slice(0,10))
 return {h,mm:mm??null,rise:w.daily?.sunrise[day]?.slice(11,16),set:w.daily?.sunset[day]?.slice(11,16),temp,feel,rain,wind,uv,rh,code,pm:a?.pm2_5?.[k]??null,dust:a?.pm10?.[k]??null}
 })
}
export function rank(rows,mode,duration,bias=0,partial=false,weights=[100,100,100,100,100],count=24){
 const target=[20,20,14,17,15,21,17,19][mode]+bias
 return rows.slice(0,count).map((r,i)=>{
 const span=rows.slice(i,i+duration+(partial&&i===0?1:0))
 const max=f=>Math.max(...span.map(x=>x[f]))
 const loss=[
 ['체감온도',Math.min(33,Math.max(0,maxTemp()-3)*1.15)],
 ['강수',Math.max(max('rain')*.36,Math.min(40,max('mm')*6),span.some(x=>x.code>=51)?22:0)*[1,.7,1,1,1.3,1.45,1.15,1.2][mode]],
 ['바람',Math.max(0,max('wind')-2)*[2,2,2,5,4,3,2,3.5][mode]],
 ['대기질',Math.max(0,max('pm')-10,(max('dust')-25)*.48)*[.6,.6,.95,.95,.9,.6,.85,.6][mode]],
 ['자외선',Math.max(0,max('uv')-2)*(mode===4||mode===5?3.5:2.5)],
 ['심야',span.some(x=>+time(x.h).slice(0,2)<6||+time(x.h).slice(0,2)>=22)?18:0]]
 loss.slice(0,5).forEach((x,i)=>x[1]*=weights[i]/100)
 const flags=[]
 if(span.some(x=>x.code>=95))flags.push('뇌우 예보')
 if(max('mm')>=15)flags.push('시간당 강수량 15mm 이상')
 if(max('wind')>=14)flags.push('풍속 14m/s 이상')
 if(span.some(x=>x.feel>=35||x.feel<=-15))flags.push('체감온도 35°C 이상 또는 −15°C 이하')
 if(span.some(x=>[66,67,75,86].includes(x.code)))flags.push('어는 비 또는 강한 눈')
 const noAir=span.some(x=>x.pm==null||x.dust==null)
 if(noAir)loss[3][1]=0
 function maxTemp(){return Math.max(...span.map(x=>Math.abs(x.feel-target)))}
 const score=Math.max(0,100-Math.round(loss.reduce((s,x)=>s+x[1],0)))
 return {...r,partialStart:partial&&i===0,flags,noAir,amount:span.some(x=>x.mm==null)?null:Math.round(span.reduce((v,x)=>v+x.mm,0)*10)/10,score,loss:loss.sort((a,b)=>b[1]-a[1]),peak:max('rain'),cold:Math.min(...span.map(x=>x.feel)),hot:max('feel'),uvMax:max('uv'),air:noAir?null:max('pm'),gust:max('wind'),wet:span.some(x=>x.code>=51)}
 })
}
export function demo(start=hour()){
 return Array.from({length:192},(_,i)=>{
 let h=start+i,n=(h+9)%24,x=Math.cos((n-14)*Math.PI/12)
 return {h,rise:"07:24",set:"17:24",mm:n<11?2:0,temp:Math.round(10+7*x),feel:Math.round(8+8*x),rain:n<11?65:10,wind:n<11?4:2,pm:n<12?39:14,dust:48,uv:Math.round(Math.max(0,x*4)),code:n<11?61:1,rh:60}
 })
}

// Local weighted k-nearest-neighbor preference estimate, bounded to ±8 points.
export function adjust(r,mode,examples){
 const nearest=examples.filter(e=>e.mode===mode).map(e=>({
   example:e,d:Math.hypot((e.feel-r.feel)/6,(e.rain-r.rain)/30,(e.wind-r.wind)/3,((e.pm??15)-(r.pm??15))/20),vote:e.vote
 })).sort((a,b)=>a.d-b.d).slice(0,3)
 const weights=nearest.map(e=>Math.exp(-e.d))
 const delta=Math.round(8*nearest.reduce((n,e,i)=>n+weights[i]*e.vote,0)/(0.6+weights.reduce((s,x)=>s+x,0)))
 const score=Math.min(r.flags?.length?24:100,Math.max(0,r.score+delta))
 return {...r,nearest,base:r.score,delta,score}
}
