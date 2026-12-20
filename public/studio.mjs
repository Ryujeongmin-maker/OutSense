import {date,time,modes,urls,hour} from './engine.mjs'
import {keys,targets,defaultW,rated,picks,series,week,verify,calendar,weather} from './planner.mjs'
const $=id=>document.getElementById(id)
const sign=n=>n>0?'+'+n:String(n)
const round=n=>n==null?'—':+n.toFixed(1)
const dayName=h=>date(h).slice(5,10).replace('-','/')+' ('+'일월화수목금토'[new Date(date(h)).getUTCDay()]+')'
const dt=t=>new Date(t+32400000).toISOString().slice(0,16).replace('T',' ')
const lines=(rows)=>rows.map(([k,v])=>`<div class="pair"><span>${k}</span><strong>${v}</strong></div>`).join('')
const stampText=t=>dt(t).slice(-5)
function save(name,type,body){
 const blob=new Blob([body],{type:type+';charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function scene(current){
 const hero=document.querySelector('.hero'),clock=stampText(Date.now())
 const {kind,theme,snow,wet,fog}=weather(current,clock)
 hero.classList.add('live',theme)
 const dots=Array.from({length:theme==='night'||wet?55:0},(_,i)=>`<i style="left:${(i*47)%101}%;top:${(i*23)%100}%;animation-delay:-${i*.32}s"></i>`).join('')
 hero.insertAdjacentHTML('beforeend',`<div class="art ${fog?'hazy':''}" aria-hidden="true"><div class="orb"></div><i class="cloud"></i><i class="cloud second"></i><div class="land"></div><div class="${snow?'snow':wet?'rain':'stars'}">${dots}</div></div><span class="condition">현재 · ${kind}</span>`)
}
export function studio(ctx){
 const {mode,dur,bias,weights,training,sim,r,rows,all,best,city,cities,pop,reset,write,get,stamp,warning,items,summary,selected,setSlot,setBias}=ctx
 const opt={mode,dur,bias,weights,training,partial:new Date().getUTCMinutes()>0}
 const now=rows[0],top=picks(all),title=modes[mode]+' '+dur+'시간',when=x=>x.h===now.h?'지금':(date(x.h).slice(0,10)===date(now.h).slice(0,10)?'오늘 ':'내일 ')+time(x.h)
 const overview=()=>`${city} · ${title}${sim?' · 시연':''}`
 const sheet=(name,content)=>{pop(name,`<p class="muted">${overview()}</p>${content}`);$('modal').classList.add('studio');$('modal').scrollTop=0}
 scene({...now,code:ctx.current?.weather_code??now.code})
 $('tools').innerHTML=`<button id="weekly">7일 예보</button><button id="regions">지역 비교</button><button id="knn">학습 기록</button><button id="audit">점수 검증</button><button id="health">데이터 상태</button>`
 const message=r.flags.length?when(r)+' 출발 주의 · '+r.flags.join(', '):''
 const first=all.find(x=>x.flags.length)
 const warn=message||(first?when(first)+' 출발 시 주의 · '+first.flags.join(', '):'')
 if(warn)document.querySelector('.hero').insertAdjacentHTML('beforebegin',`<div class="risk" role="status">${warn} · 해당 출발 시간은 추천에서 제외했어요. <a href="https://www.weather.go.kr/" target="_blank" rel="noopener">기상청 특보 확인</a></div>`)
 document.querySelector('.details').insertAdjacentHTML('beforeend','<button class="link" id="report">외출 보고서</button><button class="link" id="ics">캘린더 저장</button>')
 const why=x=>x.peak<20&&!x.wet?'강수 확률 '+x.peak+'%':x.gust<3?'바람 '+round(x.gust)+'m/s':'최저 체감 '+round(x.cold)+'°C'
 const rankHTML=top.map((x,i)=>`<button data-hour="${x.h}" class="choice ${x===r?'chosen':''}"><span>${i+1}</span><div><b>${when(x)}</b><small>${why(x)}</small></div><strong>${x.score}점</strong></button>`).join('')
 document.querySelector('.stats').insertAdjacentHTML('afterend',`<section class="panel picks"><div class="flex row"><h2>추천 출발 시간 TOP 3</h2><small>2시간 간격 이상</small></div><div class="three">${rankHTML||'주의 조건으로 추천 가능한 시간이 없어요.'}</div></section>`)
 document.querySelectorAll('[data-hour]').forEach(b=>b.onclick=()=>setSlot(+b.dataset.hour-now.h))
 const report=(x,start)=>[
 (sim?'[시연] ':'')+'OutSense · 외출 보고서',overview(),dt(start)+' ~ '+dt(start+dur*3600000)+' (한국 시간)',
 '외출 점수 '+x.score+'점 · '+(x.flags.length?'추천 제외 '+x.flags.join(', '):'주의 조건 미해당'),
 '체감 '+round(x.cold)+'~'+round(x.hot)+'°C · 최대 강수 확률 '+x.peak+'% · 강수량 '+round(x.amount)+'mm',
 '최대 풍속 '+round(x.gust)+'m/s · 초미세먼지 '+(x.noAir?'미반영':round(x.air)+'㎍/㎥')+' · UV '+round(x.uvMax),
 '일출 '+(x.rise||'—')+' · 일몰 '+(x.set||'—'),
 '감점 내역 · '+x.loss.map(([k,n])=>k+' −'+round(n)).join(', '),
 '개인 선호 보정 '+sign(x.delta)+'점',
 x===r?'준비물 · '+items.map(a=>a[2]).join(', ')+'\\n\\n'+summary:'',
 '조회 '+dt(stamp)+' · '+(sim?'가상 자료':'Open-Meteo / CAMS')+' '+warning,
 '자체 외출 지표이며 공식 기상특보와 다릅니다.'
 ].filter(Boolean).join('\n').replaceAll('\\n','\n')
 const getStart=x=>x.h===now.h&&x.h===hour()?Math.floor(Date.now()/60000)*60000:x.h*3600000
 function schedule(x){
 const start=getStart(x)
 if(start+60000<Date.now()){alert('이미 지난 출발 시간입니다. 예보를 새로고침하세요.');return}
 if(x.flags.length&&!confirm('주의 조건이 있는 시간입니다. 그래도 일정을 저장할까요?'))return
 save('OutSense-'+date(x.h).slice(0,10)+'.ics','text/calendar',calendar(start,dur,(sim?'[시연] ':'')+city+' '+modes[mode],city,report(x,start)))
 }
 $('ics').onclick=()=>schedule(r)
 $('report').onclick=()=>{
 const body=report(r,getStart(r))
 sheet('외출 보고서','<div class="paper" id="paper"></div><button class="primary wide" id="txt">텍스트 파일 저장</button><button class="box" id="print">인쇄 / PDF 저장</button><button class="box" id="saveDate">일정 파일 저장</button><p class="muted">.ics 파일을 캘린더 앱에서 열어 일정을 추가하세요.</p>')
 $('paper').textContent=body;$('txt').onclick=()=>save('OutSense-report.txt','text/plain','\uFEFF'+body);$('print').onclick=()=>window.print();$('saveDate').onclick=()=>schedule(r)
 }
 $('weekly').onclick=()=>{
 const days=week(rows,opt)
 sheet('7일 외출 예보',`<div class="days">${days.map(({day,top,noAir,list},i)=>{
 const x=top[0]
 return `<button class="dayrow" data-day="${i}" ${!x?'disabled':''}><b>${dayName(day)}</b>${x?`<span>${x.h===now.h?'지금':time(x.h)} · ${weather(x,time(x.h)).kind}<small>${noAir?'기상만 반영':'대기질 포함'}</small></span><strong>${x.score}점</strong>`:list.length?'모든 시간 주의':'자료 부족'}</button>`}).join('')}</div><div id="dayinfo"></div><p class="muted">하루의 최고 점수 시간입니다. 날짜를 누르면 후보별 일정을 저장할 수 있어요. 하루 중 대기질 자료가 빠진 경우 해당 날짜 전체에서 대기질을 제외합니다.</p>`)
 const show=i=>{
 document.querySelectorAll('[data-day]').forEach(b=>b.classList.toggle('active',+b.dataset.day===i))
 $('dayinfo').innerHTML=days[i].top.map((x,j)=>`<div class="pair"><div>${x.h===now.h?'지금':time(x.h)} · ${x.score}점<small>체감 ${round(x.cold)}°C · 강수 ${x.peak}%</small></div><button class="link" data-plan="${j}">일정 저장</button></div>`).join('')
 document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>schedule(days[i].top[+b.dataset.plan]))
 }
 document.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>show(+b.dataset.day))
 const i=days.findIndex(d=>d.top.length);if(i>=0)show(i)
 }
 $('settings').onclick=()=>{
 sheet('맞춤 설정',`<h3>선호 체감온도</h3><div id="prefs">${['추위를 타요','보통','더위를 타요'].map((s,i)=>`<button class="box ${bias===4-i*4?'primary':''}" data-temp="${4-i*4}">${s}</button>`).join('')}</div><p>기준 ${targets[mode]+bias}°C · 100%가 기본 감점입니다.</p>${keys.map((s,i)=>`<label class="slider">${s}<input type="range" min="0" max="200" step="10" value="${weights[i]}" data-range="${i}"><output>${weights[i]}%</output></label>`).join('')}<p class="answer" id="outcome"></p><button class="box" id="zero">기본값 복원</button><button id="done" class="primary">적용 완료</button><p class="muted">변경 즉시 기기에 저장합니다. 주의 시간 제외 기준은 가중치와 무관합니다.</p>`)
 const preview=()=>{
 const y=picks(rated(rows,opt))[0]
 $('outcome').textContent=y?`추천 ${when(y)} · ${y.score}점`:'추천 가능한 시간이 없어요.'
 }
 preview()
 document.querySelectorAll('[data-range]').forEach(el=>el.oninput=()=>{weights[+el.dataset.range]=+el.value;el.nextElementSibling.textContent=el.value+'%';write('weights',weights);preview();reset()})
 document.querySelectorAll('[data-temp]').forEach(b=>b.onclick=()=>{setBias(+b.dataset.temp);$('settings').click()})
 $('zero').onclick=()=>{weights.splice(0,5,...defaultW());write('weights',weights);setBias(0);$('settings').click()}
 $('done').onclick=()=>$('modal').close()
 }
 $('knn').onclick=()=>{
 const log=training.filter(e=>e.mode===mode),yes=log.filter(e=>e.vote>0),ratio=log.length?Math.round(yes.length*100/log.length):0
 sheet('내 학습 기록',`<h3>${log.length}회 평가 · 전체 활동 ${training.length}회</h3><div class="meter"><i style="width:${ratio}%"></i></div><small>좋아요 ${yes.length}회 ${log.length?'('+ratio+'%)':''} · 불편해요 ${log.length-yes.length}회</small>${lines([['좋아요 평균 체감온도',yes.length?round(yes.reduce((a,b)=>a+b.feel,0)/yes.length)+'°C':'자료 없음'],['선택한 시각 · 학습 전',r.base+'점'],['KNN 선호 보정',sign(r.delta)+'점'],['최종 점수',r.score+'점']])}<h3>가장 비슷한 과거 평가</h3>${r.nearest.map(({example:e,d},i)=>`<div class="pair"><div>${i+1}. ${cleanName(e.city)} · ${time(e.h)}<small>체감 ${e.feel}°C · 강수 ${e.rain}% · 거리 ${d.toFixed(2)}</small></div><strong>${e.vote>0?'좋아요':'불편해요'}</strong></div>`).join('')||'<p>대시보드 하단에서 현재 조건을 평가해 보세요.</p>'}<small>거리 0은 네 가지 조건이 같은 경우입니다. 거리가 가까울수록 큰 가중치를 줍니다. 점수 상한과 하한은 보정 후 적용합니다.</small>`)
 }
 $('audit').onclick=()=>{
 const v=verify(opt)
 const sensitivity=weights.map((n,i)=>{
 const scores=[0,100,200].map(level=>{const w=[...weights];w[i]=level;return rated(rows,{...opt,weights:w})[selected].score})
 return [keys[i],scores.join(' / ')]
 })
 sheet('점수 검증',`<h3>동일한 조건에서 한 항목씩 변경</h3><p class="muted">가상 낮 시간 · 선호 온도 · 학습 미적용. 오른쪽은 기본 가중치와 내 가중치의 점수입니다.</p>${lines(v.map(({name,x,base})=>[name+(x.flags.length?' · 제외':''),base+' / '+x.score]))}<h3>선택한 시간의 민감도</h3><p class="muted">실제 선택 조건에서 한 가중치만 0%, 100%, 200%로 바꾼 점수입니다.</p>${lines(sensitivity)}<details><summary>공식과 설계 이유</summary><p>100점에서 활동 중 최대 항목별 감점에 가중치를 곱해 합산하고 반올림해 뺍니다. 선호 온도 ±3°C 밖에서 1°C당 1.15점, 풍속 2m/s 초과분에 활동별 2~5점, UV 2 초과분에 2.5~3.5점을 적용합니다.</p><p>비는 확률×0.36, 강수량×6(최대 40), 강수 코드 22 중 최댓값에 활동 계수를 곱합니다. 대기질은 초미세먼지 10 초과분과 미세먼지 25 초과분×0.48 중 큰 값에 0.6~0.95를 곱합니다. 야간 22~06시는 18점 감점합니다.</p><p>바람의 영향을 크게 받는 자전거, 비를 피하기 어려운 피크닉 등에 더 큰 감점을 줬습니다. 선호도는 ±8점까지 보정합니다.</p></details><p class="muted">자체 설계한 지표의 일관성 검사입니다. 실제 사용자 만족도나 예측 정확도를 입증하는 자료는 아닙니다.</p>`)
 }
 $('health').onclick=()=>{
 sheet('데이터 수집 상태',lines([['기상',sim?'시연':warning.includes('저장')?'저장 자료':'조회 성공'],['대기질',sim?'시연':now.pm==null?'미수신':warning.includes('저장')?'저장 자료':'조회 성공'],['조회 시각',dt(stamp)],['현재 기상 기준',ctx.current?.time?.replace('T',' ')||'미제공'],['시간별 기상 범위',rows.length+'시간'],['광화문·덕수궁',$('people').textContent.includes('추정')?'조회 성공':'확인 필요']])+`<p>${$('people').textContent}</p><small>기상과 인구 정보는 화면 활성 시 10분 간격으로 재조회합니다. 원본 갱신 시각은 서로 다릅니다. 시연 중에도 인구는 실제 자료입니다.</small><button class="primary wide" id="retryAll">지금 다시 조회</button>`)
 $('retryAll').onclick=()=>{$('modal').close();ctx.fetchPeople();$('refresh').click()}
 }
 $('regions').onclick=()=>{
 if(sim){sheet('지역 비교','<p>시연 데이터는 모든 지역에 동일합니다. 실제 예보 모드로 돌아가 비교하세요.</p><button class="primary wide" id="backLive">실제 예보로 전환</button>');$('backLive').onclick=()=>{$('modal').close();$('sample').click()};return}
 const names=Object.keys(cities),others=names.filter(n=>n!==city&&String(cities[n])!==String(cities[city]))
 const options=others.map(n=>`<option value="${names.indexOf(n)}">${cleanName(n)}</option>`).join('')
 sheet('지역 비교',`<p>${when(r)} 출발 · 기준 지역 포함 최대 5곳</p><div class="compareSelect">${[0,1,2,3].map(i=>`<select aria-label="비교 지역 ${i+1}"><option value="">추가 지역 선택</option>${options}</select>`).join('')}</div><button class="primary wide" id="runCompare">같은 시간으로 비교</button><div id="results" aria-live="polite">전국 검색에서 방문하거나 즐겨찾기에 저장한 지역도 목록에 나와요.</div>`)
 const choices=[...document.querySelectorAll('.compareSelect select')]
 choices[0].selectedIndex=1;choices[1].selectedIndex=2
 const box=$('results'),btn=$('runCompare')
 btn.onclick=async()=>{
 const set=[city,...choices.filter(x=>x.value!=='').map(x=>names[+x.value])]
 if(set.length<2||new Set(set.map(n=>String(cities[n]))).size!==set.length){box.textContent='서로 다른 지역을 두 곳 이상 선택하세요.';return}
 btn.disabled=true;box.textContent='기상과 대기질을 비교하고 있어요…'
 const batch=await Promise.all(set.map(async name=>{
 try{const [w,a]=await Promise.allSettled(urls(...cities[name]).map(get))
 return {name,data:series(w.value,a.value,now.h)}
 }catch{return {name}}}))
 if(!box.isConnected)return
 btn.disabled=false
 const success=batch.filter(x=>x.data),noAir=success.some(x=>x.data.slice(selected,selected+dur+(selected?0:1)).some(y=>y.pm==null||y.dust==null))
 const results=success.map(({name,data})=>({name,x:rated(noAir?data.map(o=>({...o,pm:null,dust:null})):data,opt)[selected]})).sort((a,b)=>Number(!!a.x.flags.length)-Number(!!b.x.flags.length)||b.x.score-a.x.score)
 const winner=results.find(o=>!o.x.flags.length)
 box.innerHTML=`<p class="answer">${results.length<2?'비교 가능한 자료가 부족해요.':winner?'추천 지역 · '+cleanName(winner.name):'모든 지역에 주의 조건이 있어요.'}</p>${results.map(({name,x})=>`<div class="pair"><div><b>${cleanName(name)}</b><small>체감 ${round(x.cold)}°C · 강수 ${x.peak}% · 최대 풍속 ${round(x.gust)}m/s</small><small>${x.flags.join(', ')}</small></div><strong>${x.score}점</strong></div>`).join('')}<small>${noAir?'대기질 누락으로 모든 지역에서 대기질 제외':'기상·대기질 기준'} ${batch.filter(x=>!x.data).map(o=>cleanName(o.name)+' 조회 실패').join(', ')}</small>`
 }
 }
}
function cleanName(s){return String(s).replace(/[<>&"']/g,'')}
