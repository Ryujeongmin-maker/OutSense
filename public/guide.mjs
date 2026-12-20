import {time,date,modes} from './engine.mjs'
export const fmt=n=>n==null?'자료 없음':String(+n.toFixed(1))
export const label=(r,now)=>r.h===now.h?'지금':(date(r.h).slice(0,10)===date(now.h).slice(0,10)?'오늘 ':'내일 ')+time(r.h)
export function sun(r){
 if(!r.rise||!r.set)return '일출·일몰 정보 없음'
 return `일출 ${r.rise} · 일몰 ${r.set}`
}
export function changes(a,b){
 if(!a)return []
 const notes=[]
 for(const [k,t,txt] of [['rain',40,'강수 확률 40%'],['pm',35,'초미세먼지 35㎍/㎥'],['wind',6,'풍속 6m/s'],['uv',6,'자외선 지수 6']]){
 if(a[k]==null||b[k]==null)continue
 if(a[k]<t&&b[k]>=t)notes.push(txt+' 이상으로 상승')
 if(a[k]>=t&&b[k]<t)notes.push(txt+' 미만으로 하락')
 }
 if(Math.abs(a.feel-b.feel)>=3)notes.push('체감온도 '+fmt(b.feel-a.feel)+'°C 변화')
 return notes
}
export function compare(now,best){
 if(best.flags?.length)return '주의 조건으로 추천 가능한 시간이 없어요.'
 if(now.h===best.h)return '지금 출발이 가장 높은 점수예요. 나중으로 미룰 필요가 없어요.'
 const gain=best.score-now.score
 if(now.flags?.length)return label(best,now)+' 출발은 지금의 주의 조건을 피할 수 있어요.'
 const dif=now.loss.map(([k,v])=>[k,v-best.loss.find(x=>x[0]===k)[1]]).sort((a,b)=>b[1]-a[1])[0]
 return `${label(best,now)}에 출발하면 지금보다 ${gain}점 높아요. `+(dif[1]>=0.5?`${dif[0]} 감점이 ${fmt(dif[1])}점 줄어요.`:'선호 보정과 여러 조건을 함께 반영했어요.')
}
export function reply(q,{all,r,best,mode,dur,crowd}){
 const now=all[0],s=q.replace(/\s+/g,'')
 const clock=s.match(/(오전|오후|저녁|밤|아침)?(\d{1,2})(?:시|:00)/)
 let x=/지금|현재/.test(s)?now:/추천시간/.test(s)?best:r
 if(clock){
 let n=+clock[2]
 if(n>23||(/오전|오후|저녁|밤|아침/.test(clock[1])&&(n>12||n===0)))return '시각을 다시 입력해 주세요.'
 if(/오후|저녁|밤/.test(clock[1])&&n<12)n+=12
 if(clock[1]==='오전'&&n===12)n=0
 x=all.find(v=>parseInt(time(v.h))===n)
 if(!x||(/내일/.test(s)&&date(x.h).slice(0,10)===date(now.h).slice(0,10))||(/오늘/.test(s)&&date(x.h).slice(0,10)!==date(now.h).slice(0,10)))return '요청한 시각은 앞으로 24개 출발 시간 범위를 벗어나요.'
 }else if(/내일/.test(s)){
 const tomorrow=all.filter(y=>date(y.h).slice(0,10)!==date(now.h).slice(0,10))
 if(!tomorrow.length)return '아직 내일 예보가 비교 범위에 없어요.'
 x=tomorrow.reduce((a,b)=>a.score>=b.score?a:b)
 }
 const prefix=`${label(x,now)} 출발 · ${modes[mode]} ${dur}시간\n`
 if(/혼잡|인구|사람|붐비/.test(s))return '광화문·덕수궁 기준 · '+crowd
 if(/일출|일몰|해가|해뜨|해지|노을/.test(s))return prefix+sun(x)
 if(/언제|몇시|비교|추천해|가장|최적/.test(s)&&!clock&&!/내일/.test(s))return compare(now,best)+(best.flags?.length?'':' 최고 '+best.score+'점이에요.')
 const parts=[]
 if(/우산|비(?!교)|강수|눈이|젖/.test(s))parts.push(`강수 확률 최대 ${x.peak}%, 예상 누적 강수량 ${fmt(x.amount)}mm. `+(x.wet||x.peak>=30||x.amount>0?'우산을 챙기세요.':'우산이 필요할 가능성은 낮아요.'))
 if(/옷|입|온도|춥|추워|더워|패딩|기온/.test(s))parts.push(`체감 ${fmt(x.cold)}~${fmt(x.hot)}°C예요. ${x.cold<5?'패딩과 목도리':x.cold<12?'두꺼운 외투':x.cold<18?'가벼운 재킷':x.cold<23?'긴팔':'반소매'} 차림을 추천해요.`)
 if(/먼지|공기|마스크/.test(s))parts.push(x.noAir||x.pm==null?'대기질 자료가 없어요.':`초미세먼지 최대 ${fmt(x.air)}㎍/㎥. ${x.air>=35?'마스크를 준비하세요.':'현재 마스크 추천 기준 미만이에요.'}`)
 if(/바람|풍속/.test(s))parts.push('최대 풍속 '+fmt(x.gust)+'m/s예요.')
 if(/자외선|선크림/.test(s))parts.push('자외선 지수 최대 '+fmt(x.uvMax)+(x.uvMax>=3?' · 자외선 차단제를 챙기세요.':'예요.'))
 if(/왜|점수|어때|좋아|괜찮|외출|산책|러닝|자전거|통학|나가/.test(s)||(!parts.length&&clock))parts.push(`외출 점수 ${x.score}점. `+(x.loss[0][1]?`가장 큰 감점은 ${x.loss[0][0]}(${fmt(x.loss[0][1])}점)이에요.`:'기상 감점이 없어요.')+` 개인 선호 보정은 ${x.delta}점이에요.`)
 return parts.length?prefix+parts.join('\n'):'날씨와 외출 조건에 관한 질문을 이해할 수 있어요. 예를 들어 “오후 5시에 우산 필요해?”처럼 물어보세요.'
}
export function crowdSummary(row,now=Date.now()){
 const at=Date.parse(row.PPLTN_TIME.replace(' ','T')+'+09:00')
 if(!Number.isFinite(at)||now-at>7200000||at-now>600000)throw Error()
 const level=row.AREA_CONGEST_LVL
 const range=[row.AREA_PPLTN_MIN,row.AREA_PPLTN_MAX].map(Number)
 const next=Array.isArray(row.FCST_PPLTN)&&row.FCST_PPLTN.find(x=>x.FCST_TIME>row.PPLTN_TIME&&['여유','보통'].includes(x.FCST_CONGEST_LVL))
 return level+' · '+(range.every(Number.isFinite)?range.map(n=>n.toLocaleString('ko')).join('~')+'명 추정 · ':'')+row.PPLTN_TIME+' 기준. '+(/약간 붐빔|붐빔|혼잡/.test(level)?(next?'방문을 '+next.FCST_TIME+'경으로 미뤄 보세요.':'한산한 시간으로 방문을 미뤄 보세요.'):'현재 방문을 고려해 보세요.')
}
