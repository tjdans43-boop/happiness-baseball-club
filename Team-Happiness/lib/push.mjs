import {voteClosed} from './club.mjs'
import * as push from 'web-push'
import {z} from 'zod'

const key='webpush-v1'
const publicDevice=z.object({
 endpoint:z.string().max(2500).refine(s=>{
  try{
   const u=new URL(s)
   if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||s!==u.href)return false
   return (u.hostname==='fcm.googleapis.com'&&/^\/((fcm|wp)\/send|wp)\/.+/.test(u.pathname))||
    (/^([a-z0-9-]+\.)*push\.apple\.com$/.test(u.hostname)&&u.pathname.length>1)||
    (u.hostname==='updates.push.services.mozilla.com'&&u.pathname.startsWith('/wpush/'))
  }catch{return false}
 }),
 keys:z.object({auth:z.string().regex(/^[\w-]{22}$/),p256dh:z.string().regex(/^B[\w-]{86}$/)})
})
const flags=z.array(z.enum(['game','practice','change','remind','line','score','mom','join','approval'])).min(1).max(9)
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}})
const load=store=>store.getWithMetadata(key,{type:'json'})
async function mutate(store,fn){
 for(let i=0;i<5;i++){
  const prior=await load(store)
  const state=prior?.data??{keys:push.generateVAPIDKeys(),devices:[]}
  const out=fn(state)
  if(out?.skip)return out
  const result=await store.setJSON(key,state,prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true})
  if(result.modified)return out
 }
 throw Error('notification storage busy')
}
async function deliver(state,device,message,send=push.sendNotification){
 const subject=process.env.URL||'https://happiness-baseball.netlify.app'
 return send(device.sub,JSON.stringify(message),{TTL:message.type==='remind'?14400:43200,timeout:3500,
  vapidDetails:{...state.keys,subject}})
}
export async function deviceAction(store,uid,a,send){
 const db=await store.get('club',{type:'json'})
 const me=db?.members.find(m=>m.uid===uid&&m.status==='active')
 if(!me)return reply({error:'승인된 팀원만 알림을 설정할 수 있습니다.'},403)
 const slot=me.slot
 const same=d=>d.slot===slot&&d.sub.endpoint===a.endpoint
 if(a.op==='pushInfo'){
  let state=(await load(store))?.data
  if(!state)state=await mutate(store,s=>s)
  return reply({publicKey:state.keys.publicKey,topics:state.devices.find(same)?.topics.filter(t=>t!=='approval'||me.role===1)||[]})
 }
 if(a.op==='pushSave'){
  const sub=publicDevice.parse(a.subscription),topics=flags.parse(a.topics)
  if(topics.includes('approval')&&me.role!==1)return reply({error:'기록 승인 요청 알림은 감독만 설정할 수 있습니다.'},403)
  const result=await mutate(store,s=>{
   if(s.keys.publicKey!==a.publicKey)return {skip:true}
   const old=s.devices.find(d=>d.sub.endpoint===sub.endpoint)
   s.devices=s.devices.filter(d=>d.sub.endpoint!==sub.endpoint)
   const own=s.devices.filter(d=>d.slot===slot)
   if(own.length>=8)s.devices=s.devices.filter(d=>d!==own[0])
   s.devices.push({slot,sub,topics,lastTest:old?.lastTest||0})
   return {ok:true}
  })
  return result.ok?reply(result):reply({error:'알림 설정을 다시 열어 주세요.'},409)
 }
 if(a.op==='pushOff'){
  await mutate(store,s=>{s.devices=s.devices.filter(d=>!same(d))})
  return reply({ok:true})
 }
 if(a.op==='pushTest'){
  const out=await mutate(store,s=>{
   const d=s.devices.find(same)
   if(!d||Date.now()-d.lastTest<30000)return {skip:true}
   d.lastTest=Date.now()
   return {s,d}
  })
  if(out.skip)return reply({error:'알림을 켜고 테스트는 30초 간격으로 시도해 주세요.'},429)
  try{
   await deliver(out.s,out.d,{type:'test',title:'해피니스 · 테스트 알림',body:'이 기기에서 알림을 받을 수 있어요.'},send)
   return reply({ok:true})
  }catch{return reply({error:'테스트 전송에 실패했습니다. 알림을 껐다가 다시 켜 주세요.'},502)}
 }
 return reply({error:'알림 요청을 확인하세요.'},400)
}
export function notice(type,x){
 if(type==='approval')return {type,id:x.id,slot:x.slot,category:x.category,
  title:'해피니스 · '+(x.category==='b'?'타격':'투구')+' 기록 승인 요청',
  body:x.date.slice(5).replace('-','/')+' · '+x.team+' 경기에서 승인할 기록이 있어요.'}
 const name=x?.kind===2?'훈련':'경기'
 const title={game:'경기 참석 투표',practice:'훈련 참석 투표',change:name+' 일정 변경',cancel:name+' 일정 취소',line:'선발 라인업 확정',score:'경기 결과 등록',mom:'오늘의 MOM 선정',remind:(x?.days===0?'':x?.days===2?'모레 ':'내일 ')+name+' 참석 투표',join:'신규 가입 신청'}[type]
 if(!title)return
 const details=x?[x.date.slice(5).replace('-','/'),x.time,x.team].join(' · '):''
 return {type,id:x?.id,title:'해피니스 · '+title,body:type==='join'?'새 가입 신청을 확인해 주세요.':details+(type==='score'?' · '+x.score.join(' : '):type==='remind'?' · 참석 여부를 알려주세요.':'')}
}
export async function dispatch(store,owner,message,send){
 const state=(await load(store))?.data
 if(!state?.devices.length)return
 const db=await store.get('club',{type:'json'})
 const members=new Map(db.members.filter(m=>m.status==='active').map(m=>[m.slot,m]))
 const game=db.games.find(g=>g.id===message.id)
 if(message.id&&message.type!=='cancel'&&!game)return
 const expired=new Set()
 const targets=state.devices.filter(d=>{
  const m=members.get(d.slot)
  if(!m){expired.add(d.sub.endpoint);return false}
  if(!d.topics.includes(message.type==='cancel'?'change':message.type))return false
  if(message.type==='approval')return m.role===1&&!!game?.pending?.[message.slot]?.[message.category]
  if(message.type==='join')return m.uid===owner||m.role===1
  if(message.type==='remind')return !voteClosed(game)&&game.votes[d.slot]==null&&game.ownerAttendance?.[d.slot]==null
  return true
 })
 return deliverBatch(store,state,targets,message,send,expired)
}
async function deliverBatch(store,state,targets,message,send,expired){
 const sent=new Set()
 let failed=0
 await Promise.all(Array.from({length:Math.min(16,targets.length)},async()=>{
  while(targets.length){
   const d=targets.pop()
   try{await deliver(state,d,message,send);sent.add(d.slot)}
   catch(e){if([404,410].includes(e.statusCode))expired.add(d.sub.endpoint);else failed++}
  }
 }))
 if(expired.size)await mutate(store,s=>{s.devices=s.devices.filter(d=>!expired.has(d.sub.endpoint))})
 return {failed,sent:sent.size}
}
export async function forgetDeviceOwner(store,slot){
 if((await load(store))?.data)await mutate(store,s=>{s.devices=s.devices.filter(d=>d.slot!==slot)})
}
export async function reminders(store,owner,now=Date.now(),send){
 const db=await store.get('club',{type:'json'})
 const dates=[1,2].map(days=>new Date(+now+(9+24*days)*3600000).toISOString().slice(0,10))
 for(const x of db?.games||[]){
  const days=dates.indexOf(x.date)+1
  if(!days||voteClosed(x))continue
  const reminderKey='push-reminder-'+x.id+(days===2?'-2':'')
  const old=await store.getWithMetadata(reminderKey,{type:'json'})
  if(old?.data.date===x.date)continue
  const lock=await store.setJSON(reminderKey,{date:x.date},old?{onlyIfMatch:old.etag}:{onlyIfNew:true})
  if(lock.modified)await dispatch(store,owner,notice('remind',{...x,days}),send)
 }
}
export async function manualReminder(store,uid,owner,a,send,now=Date.now()){
 const db=await store.get('club',{type:'json'})
 const me=db?.members.find(m=>m.uid===uid&&m.status==='active')
 if(!me||!(uid===owner||[1,2,3].includes(me.role)))return reply({error:'임원진만 발송할 수 있습니다.'},403)
 const x=db.games.find(g=>g.id===a.id)
 if(!x)return reply({error:'해당 일정을 찾을 수 없어요. 새로고침 후 다시 확인해 주세요.'},409)
 if(x.scheduled)return reply({error:'아직 투표를 시작하지 않았습니다.'},409)
 if(voteClosed(x))return reply({error:x.score?'경기 결과가 저장되어 투표가 마감됐어요.':'훈련 출석이 확정되어 투표가 마감됐어요.'},409)
 const schedule=[x.date,x.time,x.team,x.kind]
 if(JSON.stringify(a.schedule)!==JSON.stringify(schedule))return reply({error:'일정이 변경됐어요. 새로고침 후 다시 확인해 주세요.'},409)
 const slots=new Set(db.members.filter(m=>m.status==='active'&&x.votes[m.slot]==null&&x.ownerAttendance?.[m.slot]==null).map(m=>m.slot))
 const state=(await load(store))?.data
 const targets=(state?.devices||[]).filter(d=>slots.has(d.slot)&&d.topics.includes('remind'))
 const count={missing:slots.size,eligible:new Set(targets.map(d=>d.slot)).size}
 if(a.op==='reminderPreview'||!targets.length)return reply({...count,sent:0})
 if(a.op!=='reminderSend')return reply({error:'잘못된 요청입니다.'},400)
 // Keep manual requests independent of both scheduled reminders.
 const key='manual-reminder-'+x.id
 const prior=await store.getWithMetadata(key,{type:'json'})
 const wait=()=>reply({error:'방금 이 일정에 알림을 보냈어요. 중복 발송 방지를 위해 30초 후 다시 시도해 주세요.'},429)
 if(prior&&now-prior.data.at<30000)return wait()
 const lock=await store.setJSON(key,{at:now},prior?{onlyIfMatch:prior.etag}:{onlyIfNew:true})
 if(!lock.modified)return wait()
 const message=notice('remind',{...x,days:0})
 const {sent,failed}=await deliverBatch(store,state,targets,message,send,new Set())
 return reply({...count,sent,failed})
}
