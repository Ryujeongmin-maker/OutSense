let saved,until=0
async function population(){
 if(Date.now()<until)return saved
 const tail='/sample/json/citydata_ppltn/1/5/'+encodeURIComponent('광화문·덕수궁')
 const result=await Promise.any(['http://openapi.seoul.go.kr:8088','https://openapi.seoul.go.kr'].map(async base=>{
 const resp=await fetch(base+tail,{signal:AbortSignal.timeout(7000)})
 if(!resp.ok)throw Error()
 const json=await resp.json()
 const data=json['SeoulRtd.citydata_ppltn']??json.citydata_ppltn??Object.values(json).find(Array.isArray)
 const row=(data?.row??data)?.[0]
 if(!row?.AREA_CONGEST_LVL||!row.PPLTN_TIME||!row.AREA_NM?.includes('광화문'))throw Error()
 return Object.fromEntries(['AREA_NM','AREA_CONGEST_LVL','AREA_PPLTN_MIN','AREA_PPLTN_MAX','PPLTN_TIME','FCST_PPLTN'].map(k=>[k,row[k]]))
 }))
 saved=result;until=Date.now()+180000;return result
}
export default {async fetch(request){
 const path=new URL(request.url).pathname
 if(path==='/api/crowd'){
 try{return Response.json(await population(),{headers:{'Cache-Control':'public,max-age=120'}})}
 catch{return Response.json({unavailable:true},{status:503})}
 }
 if(!Object.hasOwn(files,path))return new Response('Not found',{status:404})
 return new Response(files[path],{headers:{'Content-Type':(path.endsWith('.mjs')?'text/javascript':path.endsWith('.svg')?'image/svg+xml':path.endsWith('.css')?'text/css':'text/html')+'; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}})
}}
