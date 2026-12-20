import {studio} from './studio.mjs'
import {series,rated,picks,defaultW} from './planner.mjs'
import {fmt,reply,compare,changes,crowdSummary,sun} from './guide.mjs'
import {modes,hour,date,time,urls,merge,rank,demo,adjust} from './engine.mjs'
const $=id=>document.getElementById(id), read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{$('notice').textContent='이 브라우저에서 저장이 차단됐습니다.'}}
const paths={
 pin:'M20 10Q20 15 12 22Q4 15 4 10A8 8 0 1 1 20 10M15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
 refresh:'M21 4v6h-6M3 20v-6h6M21 10A9 9 0 0 0 4 7m-1 7a9 9 0 0 0 17 3',
 temp:'M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0M12 10v8m-1 0h2M18 6h2m-2 4h2',
 rain:'M2 12a10 10 0 0 1 20 0ZM12 12v7a2 2 0 0 0 4 0M12 2v-1',
 air:'M2 8h11a3 3 0 1 0-3-3M3 12h16a2 2 0 1 0-2-2M5 16h9a3 3 0 1 1-3 3',
 sun:'M17 12a5 5 0 1 1-10 0a5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
 dust:'M2 10h8m-8 4h12M4 6h2m9 1h1m3 4h1m-2 6h1m-9 2h1',
 star:'M10 3q0 8 8 9-8 1-8 9-1-8-8-9 7-1 8-9ZM19 1v6m-3-3h6',
 save:'M6 3h12v18l-6-4-6 4Z',
 shirt:'M8 3q4 6 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6Z',
 bag:'M8 6V4q4-4 8 0v2M4 21V11q0-5 5-5h6q5 0 5 5v10ZM8 21v-7h8v7',
 water:'M12 2Q-2 19 12 22Q26 19 12 2ZM8 15l2 3',
 walk:'M15 4a1.5 1.5 0 1 1-3 0a1.5 1.5 0 1 1 3 0M6 12l2-3 5-2 3 5 4 1M13 7l-3 7 5 3v5m-5-8-2 5-4 2',
 bike:'M9 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M23 16a4 4 0 1 1-8 0a4 4 0 1 1 8 0M5 16l4-8h7l-5 8H5M7 5h3m-2 0 3 11m8 0-4-13h3'}
const icon=k=>'<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const colors=['#fff1e4;color:#ec8740','#e5f2ff;color:#367ec2','#def6ee;color:#139678','#ececfc;color:#6867c1','#fff5d7;color:#cf9000']
const tile=(k,i)=>'<div class="tile" style="background:'+colors[i]+'">'+icon(k)+'</div>'
const cities={'서울 중구':[37.56,126.99],'서울 강남':[37.5,127.03],'서울 마포':[37.56,126.91],'경기 의왕':[37.34,126.97],'의왕캠퍼스':[37.31,126.96],'성남 판교':[37.39,127.11],'수원':[37.26,127.03],'인천':[37.46,126.71],'충주':[36.99,127.93],'청주':[36.64,127.49],'대전':[36.35,127.38],'세종':[36.48,127.29],'춘천':[37.88,127.73],'강릉':[37.75,128.9],'전주':[35.82,127.15],'광주':[35.16,126.85],'대구':[35.87,128.6],'울산':[35.54,129.31],'부산':[35.18,129.08],'제주':[33.5,126.53]}
const weights=read('weights',defaultW())
let examples=read('examples',[]),testExamples=[]
let city=read('city','서울 중구'),mode=read('mode',0),dur=read('dur',1),bias=read('bias',0),sim=false,rows,seq=0,selected=-1,metric=0,stamp,current,warning='',checked=new Set(),plans=read('plans',[])

const pop=(t,html)=>{$('modal').classList.remove('studio');$('title').textContent=t;$('body').innerHTML=html;$('modal').showModal()}
$('close').onclick=()=>$('modal').close()
$('refresh').innerHTML=icon('refresh')
$('duration').value=dur
$('duration').onchange=e=>{dur=+e.target.value;write('dur',dur);reset()}
function reset(){selected=-1;checked.clear();render()}
function controls(){
 favoritesBar()
 $('place').innerHTML=icon('pin')+city
 $('modes').innerHTML=modes.map((m,i)=>'<button aria-pressed="'+(mode===i)+'" class="'+(mode===i?'on':'')+'">'+icon(['walk','bag','air','bike','sun','bag','walk','star'][i])+m+'</button>').join('')
 Array.from($('modes').children).forEach((b,i)=>b.onclick=()=>{mode=i;write('mode',i);reset()})
}
cities['광화문·덕수궁']=[37.571,126.977]
const valid=xy=>Array.isArray(xy)&&xy.length===2&&xy.every(Number.isFinite)&&xy[0]>=32.8&&xy[0]<=38.7&&xy[1]>=124&&xy[1]<=132
const clean=s=>String(s).replace(/[^가-힣ㄱ-ㅎ0-9a-zA-Z .,·()-]/g,'').trim().slice(0,48)
let favorites=read('favorites',[]).filter(x=>valid(x.xy)&&x.name===clean(x.name))
for(const f of favorites)cities[f.name]=f.xy
const last=read('last',null)
if(last&&valid(last.xy)&&last.name===clean(last.name))cities[last.name]=last.xy
if(!Object.hasOwn(cities,city))city='서울 중구'
function choose(name,xy){
 if(!valid(xy)){alert('국내 지역을 선택해 주세요.');return}
 city=clean(name)
 cities[city]=xy
 if(city!=='현재 위치'){write('city',city);write('last',{name:city,xy})}
 $('modal').close();load()
}
function favoritesBar(){
 const xy=cities[city],idx=favorites.findIndex(f=>String(f.xy)===String(xy))
 $('star').textContent=idx>=0?'★':'☆'
 $('star').title=idx>=0?'즐겨찾기 해제':'즐겨찾기 추가'
 $('star').onclick=()=>{
 if(idx>=0)favorites.splice(idx,1)
 else{
 const name=city==='현재 위치'?'저장 위치 '+xy.join(', '):city
 if(city==='현재 위치'&&!confirm('현재 좌표를 이 기기의 즐겨찾기에 저장할까요?'))return
 favorites.push({name,xy})
 }
 write('favorites',favorites);favoritesBar()
 }
 $('quick').replaceChildren()
 for(const f of favorites){const b=document.createElement('button');b.textContent='★ '+f.name;b.className='box';b.onclick=()=>choose(f.name,f.xy);$('quick').append(b)}
}
function mapPicker(){
 pop('지도에서 선택',`<div class="map" id="map"></div><div class="flex row"><button class="box" id="minus">− 축소</button><small id="coords"></small><button class="box" id="plus">＋ 확대</button></div><button class="primary wide" id="pick">중심 위치 선택</button><small>지도를 누르거나 드래그해 중심점을 옮기세요. © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 기여자</a></small><p id="mapmsg"></p>`)
 const el=$('map')
 let [lat,lon]=cities[city],z=11,start
 const draw=()=>{
 const size=256*2**z,x=(lon+180)/360*size,y=(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*size
 const w=el.clientWidth,h=el.clientHeight
 const move=(dx,dy)=>{
 lon=Math.max(124,Math.min(132,(x+dx)/size*360-180))
 lat=Math.max(32.8,Math.min(38.7,Math.atan(Math.sinh(Math.PI*(1-2*(y+dy)/size)))*180/Math.PI))
 draw()
 }
 el.replaceChildren()
 $('coords').textContent=lat.toFixed(3)+', '+lon.toFixed(3)
 for(let i=Math.floor((x-w/2)/256);i<=(x+w/2)/256;i++)for(let j=Math.floor((y-h/2)/256);j<=(y+h/2)/256;j++){
 const img=new Image();img.alt='';img.style.left=(i*256-x+w/2)+'px';img.style.top=(j*256-y+h/2)+'px'
 img.src=`https://tile.openstreetmap.org/${z}/${i}/${j}.png`
 img.onerror=()=>{if(img.isConnected&&$('mapmsg'))$('mapmsg').textContent='지도를 불러오지 못했어요. 지역 검색도 사용할 수 있습니다.'}
 el.append(img)}
 el.onpointerdown=e=>{start=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId)}
 el.onpointerup=e=>{if(!start)return;let dx=start[0]-e.clientX,dy=start[1]-e.clientY;start=null;if(Math.hypot(dx,dy)<6){const b=el.getBoundingClientRect();dx=e.clientX-b.left-w/2;dy=e.clientY-b.top-h/2}move(dx,dy)}
 }
 $('plus').onclick=()=>{z=Math.min(16,z+1);draw()}
 $('minus').onclick=()=>{z=Math.max(6,z-1);draw()}
 $('pick').onclick=()=>{let xy=[+lat.toFixed(3),+lon.toFixed(3)];choose('지도 '+xy.join(', '),xy)}
 draw()
}
let lastSearch=0
$('place').onclick=()=>{
 pop('전국 지역 검색',`<form class="flex" id="loc"><input class="search" id="query" maxlength="60" placeholder="시·군·구, 읍·면·동 또는 장소" aria-label="지역 검색" required><button class="primary">검색</button></form><div class="flex"><button class="box" id="gps">현재 위치</button><button class="box" id="mapBtn">지도에서 선택</button></div><p id="hint">자주 찾는 지역</p><div id="choices"></div><small>전국 검색은 지명만 OpenStreetMap 및 Open-Meteo에 보냅니다. GPS는 소수점 둘째 자리까지 반올림합니다. © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap 기여자</a></small>`)
 const box=$('choices'),hint=$('hint')
 function add(name,xy){const b=document.createElement('button');b.className='box';b.textContent=name;b.onclick=()=>choose(name,xy);box.append(b)}
 const local=()=>{box.replaceChildren();for(const [n,xy] of Object.entries(cities))if(n.includes($('query').value.trim())&&n!=='현재 위치')add(n,xy);hint.textContent='목록에 없으면 검색을 눌러 주세요.'}
 $('query').oninput=local;local()
 $('loc').onsubmit=async e=>{
 e.preventDefault()
 const q=$('query').value.trim();if(!q)return
 if(Date.now()-lastSearch<1100){hint.textContent='잠시 후 다시 검색해 주세요.';return}
 lastSearch=Date.now();const key=lastSearch
 local();hint.textContent='전국에서 검색 중…'
 const query=encodeURIComponent(q)
 const sources=[['https://nominatim.openstreetmap.org/search?countrycodes=kr&format=jsonv2&accept-language=ko&limit=6&q='+query,x=>x.map(a=>[a.display_name.split(', ').slice(0,3).join(' '),[+a.lat,+a.lon]])],['https://geocoding-api.open-meteo.com/v1/search?language=ko&countryCode=KR&count=8&name='+query,x=>(x.results||[]).map(a=>[[a.admin1,a.admin2,a.name].filter(Boolean).join(' '),[a.latitude,a.longitude]])]]
 let found=0
 for(const [url,parse] of sources){
 try{const res=await fetch(url,{signal:AbortSignal.timeout(5000)});if(!res.ok)continue
 const list=parse(await res.json());if(!box.isConnected||key!==lastSearch||$('query').value.trim()!==q)return
 for(let [name,xy] of list)if(valid(xy)){add(clean(name),xy);found++}
 if(found)break}catch{}
 }
 hint.textContent=found?'검색 결과를 선택하세요.':box.children.length?'저장된 지역에서 찾았어요.':'검색 결과가 없어요. 지도를 이용하거나 지명을 바꿔 보세요.'
 }
 $('mapBtn').onclick=mapPicker
 $('gps').onclick=()=>navigator.geolocation.getCurrentPosition(p=>choose('현재 위치',[+p.coords.latitude.toFixed(2),+p.coords.longitude.toFixed(2)]),()=>alert('위치 권한을 확인하거나 지역을 선택해 주세요.'),{timeout:8000})
}
let crowd='조회 중',enabled=read('alerts',false),prev=null
async function fetchPeople(){
 try{
 const response=await fetch('/api/crowd',{signal:AbortSignal.timeout(9500)})
 crowd=crowdSummary(await response.json())
 }catch{crowd='실시간 자료를 받지 못했어요. 서울시 지도에서 확인해 주세요.'}
 $('people').textContent=crowd
}
$('goSeoul').onclick=()=>{sim=false;choose('광화문·덕수궁',cities['광화문·덕수궁']);scrollTo(0,0)}
function alarmUI(msg){
 $('alarm').textContent=enabled?'알림 끄기':'알림 켜기'
 $('alarmText').textContent=msg||(enabled?'다음 조회부터 변화 감지 중':'화면을 열어 둔 동안 강수·먼지·바람·자외선·체감온도 변화를 확인해요.')
}
$('alarm').onclick=async()=>{
 enabled=!enabled;write('alerts',enabled);prev=rows&&!sim?{city,row:rows[0]}:null
 if(enabled&&window.Notification&&Notification.permission==='default')try{await Notification.requestPermission()}catch{}
 alarmUI()
}
function monitor(){
 if(!enabled||sim||!rows||Date.now()-stamp>600000)return
 const notes=prev?.city===city?changes(prev.row,rows[0]):[]
 prev={city,row:rows[0]}
 if(notes.length){
 const body=city+' · '+notes.join(', ')
 alarmUI(body);$('notice').textContent+=' '+body
 if(window.Notification&&Notification.permission==='granted')try{new Notification('OutSense 환경 변화',{body})}catch{}
 }else alarmUI('변화 감지 중 · 현재 시간대 예보 기준 · 화면이 열린 동안만 작동')
}
alarmUI();fetchPeople()
setInterval(()=>{if(!document.hidden)fetchPeople()},600000)
async function get(url){const r=await fetch(url,{signal:AbortSignal.timeout(9500)});if(!r.ok)throw Error();const {hourly,current,daily}=await r.json();return {...hourly,current,daily}}
async function load(){
 const id=++seq,start=hour(),key='cache:'+cities[city].join(',')
 controls();$('tools').replaceChildren();$('ask').onclick=()=>pop('외출 질문','<p>예보가 필요해요. 연결 상태를 확인해 주세요.</p>');current=null;rows=null;warning='';$('notice').textContent='';$('status').textContent='예보 확인 중';$('content').innerHTML='<div class="hero"><h2>외출하기 좋은 시간을 찾고 있어요…</h2></div>'
 $('sample').textContent=sim?'실시간 예보로 돌아가기':'시연 데이터 보기'
 if(sim){rows=demo();stamp=Date.now();warning='발표용 가상 데이터입니다. 실제 지역 예보와 다릅니다.'}
 else{
 const [w,a]=await Promise.allSettled(urls(...cities[city]).map(get))
 if(id!==seq)return
 try{rows=series(w.value,a.value,start);current=w.value.current;stamp=Date.now();if(city!=='현재 위치')write(key,{w:w.value,a:a.value,stamp})}
 catch{const c=read(key,null);if(c&&Date.now()-c.stamp<6*3600000){try{rows=series(c.w,c.a,start);stamp=c.stamp;warning='조회 실패 · 최근 6시간 이내 저장된 예보를 표시합니다.'}catch{}}}
 if(!rows){$('status').textContent='연결 실패';$('status').className='warn';$('content').innerHTML='<div class="hero"><div><h2>예보를 불러오지 못했어요</h2><p>인터넷 연결을 확인하거나 시연용 예시를 살펴보세요.</p><button class="primary" id="retry">다시 시도</button>　<button id="tryDemo">시연 모드</button></div></div>';$('retry').onclick=load;$('tryDemo').onclick=$('sample').onclick;return}
 if(rows.slice(0,28).some(r=>r.pm==null||r.dust==null)){warning+=' 대기질 자료 부족 · 미세먼지를 제외한 점수입니다.';rows.slice(0,28).forEach(r=>r.pm=r.dust=null)}
 }
 $('notice').textContent=warning;$('status').className=warning?'warn':''
 $('status').textContent=sim?'시연 모드':new Date(stamp+32400000).toISOString().slice(5,16).replace('T',' ')+' 조회 · 10분마다 갱신'
 monitor();reset()
}
$('refresh').onclick=load
$('sample').onclick=()=>{sim=!sim;load()}
setInterval(()=>{if(!sim&&!$('modal').open&&!document.hidden)load()},600000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sim&&(!rows||rows[0].h!==hour()||Date.now()-stamp>600000))load()})
function render(){
 controls();if(!rows)return
 const training=sim?testExamples:examples
 const minute=new Date().getUTCMinutes()
 const all=rated(rows,{mode,dur,bias,weights,partial:minute>0,training}),best=picks(all)[0]||all[0]
 if(selected<0)selected=all.indexOf(best)
 const r=all[selected],label=x=>(date(x).slice(0,10)===date(rows[0].h).slice(0,10)?'오늘 ':'내일 ')+time(x)
 const when=selected?label(r.h):'지금',range=when+' ~ '+(date(r.h).slice(0,10)!==date(r.h+dur).slice(0,10)?'다음 날 ':'')+time(r.h+dur).slice(0,3)+String(selected?0:minute).padStart(2,'0')
 const coat=r.cold<5?'패딩과 목도리':r.cold<12?'두꺼운 외투':r.cold<18?'가벼운 재킷':r.cold<23?'긴팔 셔츠':'시원한 반소매'
 const items=[['shirt',0,coat,'최저 체감 '+Math.round(r.cold)+'°C']]
 if(r.wet||r.peak>=30||r.amount>0)items.push(['rain',1,'접이식 우산','강수 확률 최대 '+r.peak+'%'])
 if(!r.noAir&&r.air>=35)items.push(['dust',3,'마스크','초미세먼지 최대 '+Math.round(r.air)+'㎍/㎥'])
 if(r.uvMax>=3)items.push(['sun',4,'자외선 차단제','최대 UV 지수 '+r.uvMax.toFixed(1)])
 if(mode===3)items.push(['bike',2,'자전거 헬멧','라이딩 장비 확인'])
 items.push(['water',1,'물병',dur+'시간 '+modes[mode]+' 준비'],['bag',2,mode===1?'교통카드':'휴대폰','출발 전 확인'])
 if(mode>=4)items.push(['bag',4,['등산화','돗자리','리드줄','여분 배터리'][mode-4],modes[mode]+' 준비'])
 const reason=r.flags.length?'주의 조건이 있어 이 시간은 추천에서 제외했어요.':r.score<45?'외출 여건이 좋지 않아요. 일정을 조정해 보세요.':r.loss[0][1]>=9?r.loss[0][0]+'에 유의하세요. '+coat+' 차림을 추천해요.':coat+' 차림으로 나가보세요.'
 const stats=[['temp','체감온도',Math.round(r.feel)+'°C'],['rain','강수 확률',r.rain+'%'],['dust','초미세먼지',r.pm==null?'미제공':Math.round(r.pm)+'<small style="display:inline"> ㎍/㎥</small>'],['air','풍속',r.wind.toFixed(1)+' m/s'],['sun','자외선',r.uv.toFixed(1)]]
 const degrees=Math.round(r.cold)===Math.round(r.hot)?Math.round(r.cold):Math.round(r.cold)+'~'+Math.round(r.hot)
 const text=range+' · '+modes[mode]+' · '+r.score+'점'
 $('content').innerHTML='<section class="hero"><div><div class="tag flex">'+icon('star')+(r.flags.length?'추천 제외 시간':r===best?'추천 출발 시간':'선택한 출발 시간')+'</div><h2 class="big">'+when+' <span class="score">외출 '+r.score+'점</span></h2><p>'+dur+'시간 동안 체감 '+degrees+'°C, 강수 확률은 최대 '+r.peak+'%예요. '+reason+'</p><div class="flex"><button class="primary" id="brief">'+icon('star')+'맞춤 브리핑</button><button class="box" id="save">'+icon('save')+'계획 저장</button></div></div></section><div class="stats" aria-label="선택한 출발 시간의 예보">'+stats.map(([k,t,v],i)=>'<div class="stat">'+tile(k,i)+'<div><small>'+t+'</small><b>'+v+'</b></div></div>').join('')+'</div><div class="grid"><section class="panel"><div class="flex row"><h2>시간별 예보</h2><div class="tabs" id="tabs">'+['외출 점수','기온','강수'].map((x,i)=>'<button class="'+(i===metric?'on':'')+'">'+x+'</button>').join('')+'</div></div><div class="muted sub">좌우로 넘겨 24시간을 비교하고 출발 시간을 선택하세요.</div><div class="chart" id="chart">'+all.map((x,i)=>{
 const v=[x.score,Math.round(x.temp),x.rain][metric],val=metric===1?(v+30)*1.3:v
 return '<button class="bar '+(i===selected?'chosen':'')+'" aria-label="'+label(x.h)+' '+v+'"><b>'+v+['','°','%'][metric]+'</b><span><i style="height:'+Math.min(100,Math.max(3,val))+'%"></i></span><small>'+(i?time(x.h).slice(0,2)+'시':'지금')+'</small></button>'
 }).join('')+'</div><div class="line flex row"><small>'+range+'</small><button class="link" id="best">추천 시간 보기</button></div></section><section class="panel"><div class="flex row"><h2>외출 준비물</h2><small id="count"></small></div>'+items.map(([k,c,t,d])=>'<label class="check">'+tile(k,c)+'<span><b>'+t+'</b><small>'+d+'</small></span><input type="checkbox" '+(checked.has(t)?'checked':'')+'></label>').join('')+'</section></div>'
 $('content').insertAdjacentHTML('beforeend','<section class="panel learn"><div><h2>이 조건에서 '+modes[mode]+', 어떠세요?</h2><p class="muted">비슷한 날씨에 남긴 평가를 바탕으로 점수를 조정해요. · '+training.filter(e=>e.mode===mode).length+'건 학습 · '+(r.delta>0?'+':'')+r.delta+'점 반영</p></div><div class="flex"><button class="box" id="good">좋아요</button><button class="box" id="bad">불편해요</button><button class="link" id="clear">학습 초기화</button></div></section>')
 const vote=v=>{
 const i=training.findIndex(e=>e.mode===mode&&e.h===r.h&&e.city===city)
 if(i>=0)training.splice(i,1)
 training.unshift({city,mode,h:r.h,feel:r.feel,wind:r.wind,rain:r.rain,pm:r.pm,vote:v})
 training.splice(100)
 if(!sim)write('examples',training)
 render()
 }
 $('good').onclick=()=>vote(1);$('bad').onclick=()=>vote(-1)
 $('clear').onclick=()=>{if(confirm('모든 활동의 평가 기록을 초기화할까요?')){training.length=0;if(!sim)write('examples',[]);reset()}}
 if(current&&Number.isFinite(current.temperature_2m)){
 const line=document.createElement('p');line.className='muted current';line.textContent='현재 '+current.time.slice(11)+' 기준 · 기온 '+current.temperature_2m+'°C · 체감 '+current.apparent_temperature+'°C · 습도 '+current.relative_humidity_2m+'% · 바람 '+current.wind_speed_10m+' m/s　|　아래는 '+when+' 출발 예보'
 $('content').querySelector('.hero').after(line)
 }
 const chart=$('chart');chart.scrollLeft=Math.max(0,(selected-4)*(chart.children[0].offsetWidth+4))
 Array.from(chart.children).forEach((b,i)=>b.onclick=()=>{selected=i;checked.clear();render()})
 Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>{metric=i;render()})
 $('best').onclick=reset
 const count=()=>$('count').textContent=checked.size+' / '+items.length+' 완료'
 document.querySelectorAll('.check input').forEach((b,i)=>b.onchange=()=>{checked[b.checked?'add':'delete'](items[i][2]);count()});count()
 $('save').onclick=()=>{let plan=(sim?'[시연] ':'')+city+' · '+date(r.h).slice(5,10)+' '+(selected?time(r.h):time(r.h).slice(0,3)+String(minute).padStart(2,'0'))+' · '+dur+'시간 '+modes[mode]+' · '+r.score+'점\n'+items.map(x=>x[2]).join(', ');plans=[plan,...plans.filter(x=>x!==plan)].slice(0,30);write('plans',plans);$('historyBtn').click()}
 const now=all[0],benefit=best.flags.length?'추천 가능한 시간이 없어요.':compare(now,best)
 const compareRows=[['외출 점수',v=>v.score+'점'],['최저 체감',v=>fmt(v.cold)+'°C'],['최대 강수 확률',v=>v.peak+'%'],['누적 강수량',v=>v.amount==null?'—':fmt(v.amount)+'mm'],['최대 풍속',v=>fmt(v.gust)+'m/s'],['초미세먼지 최대',v=>v.noAir?'—':fmt(v.air)+'㎍/㎥']]
 const daylight=r.rise&&r.set&&(time(r.h)<r.rise||time(r.h)>=r.set)?'출발 시 해가 떠 있지 않은 시간이에요.':''
 const mountStudio=()=>studio({mode,dur,bias,weights,training,sim,r,rows,all,best,city,cities,pop,reset,write,get,stamp,warning,items,selected,fetchPeople,current,setSlot:i=>{selected=i;checked.clear();render()},setBias:v=>{bias=v;write('bias',v);reset()},get summary(){return summary}})
 const context={all,r,best,mode,dur}
 const summary=`${text}\n${benefit}\n${reply('옷차림 우산',{...context,crowd}).split('\n').slice(1).join('\n')}\n${sun(r)}. ${daylight}\n${mode===3?'바람이 강한 구간을 확인하세요. 최대 풍속 '+fmt(r.gust)+'m/s.':mode===2?'러닝은 대기질을 더 중요하게 반영했어요.':mode===1?'통학·출근은 강수 감점을 30% 줄였어요.':mode===4?'등산은 바람과 자외선의 영향을 크게 반영해요.':mode===5?'피크닉은 비와 자외선에 더 민감하게 평가해요.':mode===6?'반려견 산책은 비와 대기질에 더 큰 비중을 두었어요.':mode===7?'야외 촬영은 바람과 비에 더 큰 비중을 두었어요.':'산책은 쾌적한 체감온도를 기준으로 평가했어요.'}\n${reason}`
 $('content').querySelector('.hero').insertAdjacentHTML('afterend',`<div class="details"><span>${icon('sun')}${sun(r)}</span><span>${icon('rain')}${dur}시간 예상 강수량 ${r.amount==null?'미제공':fmt(r.amount)+'mm'}</span><button class="link" id="askNow">${icon('star')}외출 비서에게 질문</button></div>`)
 $('content').querySelector('.learn').insertAdjacentHTML('beforebegin',`<div class="grid analysis"><section class="panel"><h2>지금과 추천 시간 비교</h2><table><thead><tr><th>${dur}시간 기준</th><th>지금</th><th>${best===now?'지금':label(best.h)} 추천</th></tr></thead><tbody>${compareRows.map(([name,f])=>`<tr><th>${name}</th><td>${f(now)}</td><td>${f(best)}</td></tr>`).join('')}</tbody></table><p class="tag">${benefit}</p></section><section class="panel"><h2>점수 산출 근거</h2><small>${when} · 감점 막대 한 칸은 최대 40점</small>${r.loss.map(([k,n])=>`<div class="loss"><span>${k}</span><i><em style="width:${Math.min(100,n*2.5)}%"></em></i><b>−${fmt(n)}</b></div>`).join('')}<div class="line"><small>100점에서 총 ${Math.round(r.loss.reduce((s,x)=>s+x[1],0))}점 감점<br>개인 선호 ${r.delta>0?'+':''}${r.delta}점 · ${r.flags.length?"주의 조건 상한 24점":"0~100점 범위"}</small><h2>최종 ${r.score}점</h2></div></section></div>`)
 mountStudio()
 $('brief').onclick=()=>{
 pop('맞춤 브리핑',`<p>${summary}</p><p>준비물 · ${items.map(x=>x[2]).join(', ')}</p><small>활동별 규칙과 기기 내 KNN 선호도 학습 기반 · ${r.delta}점 보정</small><button class="primary wide" id="more">추가 질문하기</button>`)
 $('more').onclick=()=>$('ask').click()
 }
 $('askNow').onclick=()=>$('ask').click()
 $('ask').onclick=()=>{
 if(!rows){pop('외출 질문','<p>예보를 먼저 불러와 주세요.</p>');return}
 pop('외출 비서에게 질문',`<p class="muted">${sim?'시연 · ':''}${city} · ${text}<br>외출에 관한 질문을 이 기기에서 해석해요. 시각을 생략하면 선택한 출발 시간을 사용해요.</p><div id="chips"></div><form id="question"><input id="questionText" maxlength="130" class="search" placeholder="예: 내일 오전 9시 우산 필요해?" required aria-label="외출 질문"><button class="primary wide">답변 보기</button></form><div class="answer" role="status" id="answer">${benefit}</div>`)
 const respond=q=>$('answer').textContent=reply(q,{...context,crowd})
 for(const q of ['지금과 비교해 줘','왜 이 점수야?','옷차림은?','우산 필요해?','일몰은 언제야?','혼잡도는?']){
 const b=document.createElement('button');b.className='box';b.textContent=q;b.onclick=()=>{$('questionText').value=q;respond(q)};$('chips').append(b)}
 $('question').onsubmit=e=>{e.preventDefault();respond($('questionText').value)}
 }

}
$('historyBtn').onclick=()=>{
 pop('저장한 계획','<p class="muted">이 기기에 최근 30개까지 저장합니다.</p>'+(plans.length?'':'저장한 계획이 없습니다.'))
 plans.forEach((s,i)=>{const p=document.createElement('p');p.className='history';p.textContent=s+' ';const b=document.createElement('button');b.textContent='삭제';b.className='link';b.onclick=()=>{plans.splice(i,1);write('plans',plans);$('historyBtn').click()};p.append(b);$('body').append(p)})
}
$('settings').onclick=()=>{
 pop('맞춤 설정','<p>체감온도 선호</p>'+['추위를 많이 타요','보통이에요','더위를 많이 타요'].map((x,i)=>'<button class="box '+(bias===4-i*4?'primary':'')+'">'+x+'</button>').join('')+'<p class="muted">선호 온도가 활동별 기준에서 최대 4°C 달라집니다.</p>')
 document.querySelectorAll('#body button').forEach((b,i)=>b.onclick=()=>{bias=4-i*4;write('bias',bias);$('modal').close();reset()})
}
$('info').onclick=()=>pop('외출 점수 계산 기준','<p>현재 시각이 속한 시간부터 24개 출발 후보를 비교합니다. 각 후보는 정시 기준으로 선택한 시간 수만큼 예보를 묶습니다. 지금 출발하면 종료 시각과 겹치는 마지막 시간대까지 포함합니다.</p><p>100점에서 체감온도 편차, 강수 확률과 강수량, 강수 예보, 풍속, 미세먼지와 초미세먼지, 자외선, 심야(22~06시) 감점을 뺍니다. 동점이면 이른 시간을 추천합니다.</p><p>산책과 통학은 20°C, 러닝은 14°C, 자전거는 17°C를 기본으로 합니다. 자전거는 바람, 러닝과 자전거는 대기질에 더 민감합니다.</p><small>Open-Meteo 기상 및 CAMS 대기질 모델의 시간별 예보입니다. 센서 실측값과 다를 수 있습니다. 점수는 자체 설계한 참고 지표입니다. 사용자 평가는 활동별로 체감온도·비·풍속·초미세먼지가 유사한 최근접 사례 최대 3개를 찾아 거리에 따라 가중하고 ±8점 이내로 반영합니다. 강수량은 시간별 예보 합계이며 현재 출발 시 일부 시간대도 온전히 포함합니다. 일출·일몰과 광화문 혼잡도는 별도 참고 정보입니다. 상단 수치는 선택한 출발 시각 기준입니다.</small>')
load()
