import {test} from 'node:test'
import assert from 'node:assert/strict'
import {generateRequestDetails,generateVAPIDKeys} from 'web-push'
import {randomBytes} from 'node:crypto'
import {manualReminder,deviceAction,dispatch,notice,reminders} from '../lib/push.mjs'
import {serve} from '../lib/club.mjs'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'

function setup(){
 const map=new Map()
 let revision=1
 const store={
  async getWithMetadata(k){return structuredClone(map.get(k)||null)},
  async get(k){return structuredClone(map.get(k)?.data)},
  async setJSON(k,data,opts={}){
   if(opts.onlyIfNew&&map.has(k)||opts.onlyIfMatch&&map.get(k)?.etag!==opts.onlyIfMatch)return {modified:false}
   map.set(k,{data:structuredClone(data),etag:String(++revision)})
   return {modified:true}
  }
 }
 return store
}
const game={id:1,date:'2026-12-22',time:'10:00',team:'상대',kind:1,place:'구장',info:'',votes:{1:0},rev:0}
async function initial(){
 const store=setup()
 await store.setJSON('club',{members:['a','b','c','d'].map((uid,slot)=>({uid,slot,role:slot,status:slot===3?'retired':'active'})),games:[game]})
 return store
}
const endpoint=id=>'https://web.push.apple.com/test'+id
async function register(store,id,topics){
 const {publicKey}=await (await deviceAction(store,id,{op:'pushInfo'})).json()
 const subscription={endpoint:endpoint(id),keys:{p256dh:generateVAPIDKeys().publicKey,auth:randomBytes(16).toString('base64url')}}
 assert.equal((await deviceAction(store,id,{op:'pushSave',subscription,publicKey,topics})).status,200)
}
test('기기 설정, 가입 권한, 종류별 발송, 만료와 해제',async()=>{
 const s=await initial(),sent=[]
 const send=(sub,payload,opts)=>{const req=generateRequestDetails(sub,payload,opts);assert.ok(req.body.length);sent.push(sub.endpoint)}
 assert.equal((await deviceAction(s,'d',{op:'pushInfo'})).status,403)
 await register(s,'a',['game','join'])
 await register(s,'b',['practice','join'])
 await register(s,'c',['join','game'])
 const info=await (await deviceAction(s,'a',{op:'pushInfo',endpoint:endpoint('a')})).json()
 assert.deepEqual(Object.keys(info).sort(),['publicKey','topics'])
 await dispatch(s,'a',notice('game',game),send)
 assert.deepEqual(sent.splice(0),[endpoint('c'),endpoint('a')])
 await dispatch(s,'a',notice('join'),send)
 assert.deepEqual(sent.splice(0),[endpoint('b'),endpoint('a')])
 await dispatch(s,'a',notice('practice',{...game,kind:2}),send)
 assert.deepEqual(sent.splice(0),[endpoint('b')])
 const a={op:'pushTest',endpoint:endpoint('a')}
 assert.equal((await deviceAction(s,'a',a,send)).status,200)
 assert.equal((await deviceAction(s,'a',a,send)).status,429)
 await deviceAction(s,'a',{...a,op:'pushOff'})
 await dispatch(s,'a',notice('game',game),()=>{throw {statusCode:410}})
 assert.equal((await s.get('webpush-v1')).devices.length,1)
})
test('전날 미투표자만 한 번 알림',async()=>{
 const s=await initial(),sent=[]
 for(const id of ['a','b'])await register(s,id,['remind'])
 const run=()=>reminders(s,'a',Date.parse('2026-12-21T19:00:00+09:00'),d=>sent.push(d.endpoint))
 await run();await run()
 assert.deepEqual(sent,[endpoint('a')])
})
test('저장 후에만 알림을 실행하고 발송 실패 시에도 일정 보존',async()=>{
 const s=await initial(),sent=[]
 const act=a=>serve(s,'a','a',a,undefined,(t,x)=>{sent.push([t,x.id]);throw Error()})
 const r=await act({op:'create',data:{...game,kind:2}})
 assert.equal((await r.json()).pushWarning,true)
 assert.equal((await s.get('club')).games.length,2)
 await act({op:'editEvent',id:2,rev:0,data:{...game,time:'11:00'}})
 assert.equal((await act({op:'deleteEvent',id:2,rev:0})).status,409)
 await act({op:'deleteEvent',id:2,rev:1})
 assert.deepEqual(sent,[['practice',2],['change',2],['cancel',2]])
})
test('알림 열기 → 해당 투표 화면',async()=>{
 const events={}
 let notification,link
 const origin='https://happiness-baseball.netlify.app'
 const self={location:{origin},clients:{openWindow:url=>link=url},registration:{showNotification:(_,n)=>notification=n},addEventListener:(k,f)=>events[k]=f}
 vm.runInNewContext(readFileSync(new URL('../public/push-sw.js',import.meta.url),'utf8'),{self,URL})
 events.push({data:{json:()=>notice('game',game)},waitUntil(){}})
 events.notificationclick({notification:{...notification,close(){}},waitUntil(){}})
 assert.equal(link,origin+'/?event=1')
 events.push({data:{json:()=>notice('approval',{...game,slot:2,category:'p'})},waitUntil(){}})
 events.notificationclick({notification:{...notification,close(){}},waitUntil(){}})
 assert.equal(link,origin+'/?event=1&view=approval')
})
test('경기·훈련 이틀 전과 전날 각각 한 번, 중간에 투표하면 중단',async()=>{
 const s=await initial(),sent=[]
 for(const uid of ['a','b','c'])await register(s,uid,['remind'])
 const db=await s.get('club')
 db.games.push({...game,id:2,kind:2,votes:{1:2}})
 await s.setJSON('club',db)
 const run=day=>reminders(s,'a',Date.parse('2026-12-'+day+'T19:00:00+09:00'),(d,m)=>sent.push([d.endpoint,JSON.parse(m).title]))
 await run(19);assert.equal(sent.length,0)
 await Promise.all([run(20),run(20)])
 assert.equal(sent.length,4)
 assert.ok(sent.every(([e,t])=>e!==endpoint('b')&&t.includes('모레')))
 sent.length=0
 for(const g of db.games)g.votes[0]=2
 await s.setJSON('club',db)
 await run(21);await run(21)
 assert.equal(sent.length,2)
 assert.ok(sent.every(([e,t])=>e===endpoint('c')&&t.includes('내일')))
})
test('감독만 승인 요청 수신, 연속 입력 중복 방지, 승인 후 수정 알림, 역할 변경 적용',async()=>{
 const s=await initial(),sent=[]
 const db=await s.get('club')
 Object.assign(db.games[0],{plays:{},records:{},line:[],subs:[]})
 db.members[2].role=0
 await s.setJSON('club',db)
 await register(s,'b',['approval'])
 const state=await s.get('webpush-v1')
 assert.equal((await deviceAction(s,'a',{op:'pushSave',subscription:state.devices[0].sub,publicKey:state.keys.publicKey,topics:['approval']})).status,403)
 const send=(d,m)=>sent.push([d.endpoint,JSON.parse(m).title])
 const notify=(t,x)=>dispatch(s,'a',notice(t,x),send)
 let rev=0
 const act=async(uid,op,data,inning=1)=>{
  const r=await serve(s,uid,'a',{op,slot:2,id:1,rev:rev++,data,inning},undefined,notify)
  assert.equal(r.status,200,await r.text())
 }
 await act('c','playCell','좌안')
 await act('c','playCell','중안',2)
 await act('c','record',{p:[3,0,0,2,0,0,0,0]})
 await act('b','reviewRecord',{kind:'b',approve:true})
 await act('c','playCell','홈런')
 assert.deepEqual(sent,['타격','투구','타격'].map(k=>[endpoint('b'),'해피니스 · '+k+' 기록 승인 요청']))
 const current=await s.get('club')
 current.members[1].role=2
 await s.setJSON('club',current)
 await dispatch(s,'a',notice('approval',{...game,slot:2,category:'b'}),send)
 assert.equal(sent.length,3)
})
test('경기·훈련 수동 알림 권한, 미정 제외, 재확인, 중복 방지, 자동 알림 독립',async()=>{
 for(const kind of [1,2]){
  const s=await initial(),db=await s.get('club'),sent=[]
  const x=db.games[0]
  x.kind=kind
  db.members.push({uid:'e',status:'active',slot:4,role:0},{uid:'f',status:'active',slot:5,role:3})
  await s.setJSON('club',db)
  for(const uid of ['a','b','c','e'])await register(s,uid,['remind'])
  await register(s,'f',['game'])
  const send=(d,m)=>sent.push([d.endpoint,JSON.parse(m)])
  const call=(uid,op='reminderPreview',now=50000)=>manualReminder(s,uid,'a',{id:1,op,schedule:[x.date,x.time,x.team,kind]},send,now)
  for(const uid of ['e','d'])assert.equal((await call(uid,'reminderSend')).status,403)
  for(const uid of ['a','b','c','f'])assert.deepEqual(await (await call(uid)).json(),{missing:4,eligible:3,sent:0})
  assert.equal(sent.length,0)
  x.votes[0]=1;x.votes[2]=2
  await s.setJSON('club',db)
  const results=await Promise.all([call('b','reminderSend'),call('f','reminderSend')])
  assert.deepEqual(results.map(r=>r.status).sort(),[200,429])
  assert.equal(sent.length,1);assert.equal(sent[0][0],endpoint('e'))
  assert.equal(sent[0][1].title,'해피니스 · '+(kind===2?'훈련':'경기')+' 참석 투표')
  await reminders(s,'a',Date.parse('2026-12-21T19:00:00+09:00'),send)
  assert.equal(sent.length,2)
  if(kind===2)x.att=[true];else x.score=[1,0]
  await s.setJSON('club',db)
  assert.equal((await call('a','reminderSend',90000)).status,409)
 }
})
test('V27 어제 경기의 기존 출석표가 있어도 신규 가입자는 알림을 받고 투표할 수 있다',async()=>{
 const s=await initial(),db=await s.get('club'),x=db.games[0]
 const now=Date.parse('2026-12-21T18:41:00+09:00')
 Object.assign(x,{date:'2026-12-20',votes:{0:1,1:0},att:[false,true],notes:{},records:{},subs:[],plays:{},line:[]})
 db.members[2].role=0
 await s.setJSON('club',db)
 for(const uid of ['a','b','c'])await register(s,uid,['remind'])
 const sent=[],send=(device,msg)=>sent.push([device.endpoint,JSON.parse(msg).id])
 const call=op=>manualReminder(s,'a','a',{op,id:x.id,schedule:[x.date,x.time,x.team,x.kind]},send,now)
 assert.deepEqual(await (await call('reminderPreview')).json(),{missing:1,eligible:1,sent:0})
 assert.equal((await (await call('reminderSend')).json()).sent,1)
 assert.deepEqual(sent,[[endpoint('c'),1]])
 assert.equal((await serve(s,'c','a',{op:'vote',id:1,data:{vote:0,note:''}})).status,200)
 const stored=(await s.get('club')).games[0]
 assert.equal(stored.votes[2],0)
 assert.deepEqual(stored.att,[false,true])
 assert.equal((await (await call('reminderPreview')).json()).missing,0)
 await reminders(s,'a',now,send)
 assert.equal(sent.length,1)
})
