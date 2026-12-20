import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from '../lib/club.mjs'
import handler from '../netlify/functions/team.mjs'
test('Google login required and config does not expose owner UID', async()=>{
 process.env.CLUB_PROJECT_ID='sample'
 process.env.CLUB_API_KEY='test'
 process.env.CLUB_OWNER_UID='hidden'
 const res=await handler(new Request('https://example.org/api/team?config=1'))
 assert.equal((await res.json()).authDomain,'sample.firebaseapp.com')
 assert.equal((await handler(new Request('https://example.org/api/team'))).status,401)
})
test('회원 승인, 권한 분리, 경기와 훈련, 동시 투표, DH 임시저장, 공개, 기록',async()=>{
 let state
 const files=new Map()
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data,opt){
 if(state?opt.onlyIfMatch!==state.etag:!opt.onlyIfNew)return {modified:false}
 state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}},
 async get(k){return files.get(k)},async set(k,v){files.set(k,v)},async delete(k){files.delete(k)}}
 async function call(i,a,code=200,photo){
 const r=await serve(store,String(i),'0',a,photo),d=await r.json()
 assert.equal(r.status,code,JSON.stringify(d));return d}
 const p=num=>({op:'profile',data:{n:'선수'+num,num,p:0,q:9,e:0,hand:0,born:'1995-01-01',school:'',role:0,img:''}})
 await call(1,p(1));assert.equal((await call(1)).state,'pending')
 await call(0,p(0))
 for(let i=1;i<=4;i++){
 if(i>1)await call(i,p(i))
 let {id,rev}=(await call(0)).waiting[0]
 await call(0,{op:'approve',id,rev,role:i%4})}
 assert.equal((await call(3)).players[1].born,undefined)
 await call(4,{op:'bank',data:null},403)
 await call(3,{op:'approve',id:1},403)
 for(const kind of [0,1,2])await call(3,{op:'create',data:{kind,team:'팀',date:'2027-03-01',time:'09:00',place:'천안',info:''}})
 await Promise.all([1,2,3,4].map(i=>call(i,{op:'vote',id:3,data:{vote:i%3,note:'비고'}})))
 assert.equal(Object.keys((await call(4)).games[2].votes).length,4)
 const line={op:'line',id:1,rev:0,data:{dh:true,pub:false,slots:Array.from({length:10},(_,i)=>[i<5?i:-i,(i+1)%10]),guests:Object.fromEntries([5,6,7,8,9,10].map(i=>[-i,'외부'+i])),bench:[-10]}}
 for(const i of [0,2,3,4])await call(i,line,403)
 await call(1,line)
 for(const i of [0,1,2,3,4])assert.equal((await call(i)).games[0].line.length,i===1?10:0)
 await call(1,line,409)
 line.rev++;line.data.pub=true;for(const i of [0,2,3,4])await call(i,line,403)
 await call(1,line)
 assert.equal((await call(4)).games[0].bench[0],-10)
 await call(1,{op:'subs',id:1,rev:2,data:[{slot:0,out:0,id:-10,inning:3,half:0,kind:1,k:1}]})
 await call(4,{op:'record',id:1,rev:3,slot:4,data:{b:[3,1,0,0,0,0,0,0,0,0,0,0],p:null,ok:true}})
 assert.equal((await call(4)).games[0].records[4].ok,false)
 const score={op:'score',id:1,rev:4,data:{score:[0,0],board:[[],[]],away:0,err:0,other:Array(6).fill(0),win:'',loss:''}}
 await call(4,score,403)
 await call(0,score)
 await call(4,{op:'vote',id:1,data:{vote:0,note:''}},400)
 score.rev++;score.data.score=[1,0];await call(3,score)
 assert.deepEqual((await call(4)).games[0].score,[1,0])
 const request=p(5);request.data.role=1
 await call(5,request)
 assert.equal((await call(5)).state,'pending')
 const {id,rev}=(await call(0)).waiting[0]
 await call(0,{op:'approve',id,rev,role:0})
 const change={...request,rev:(await call(5)).players[5].rev,slot:5}
 await call(5,change)
 assert.equal((await call(5)).players[5].role,0)
 line.id=2;line.rev=0;await call(5,line,403)
 change.rev++;await call(0,change);await call(5,line)
 change.rev++;change.data.role=0;await call(0,change)
 line.rev++;await call(5,line,403)

 const remove=(id,rev)=>({op:'deleteEvent',id,rev})
 for(const i of [2,3,4])await call(i,remove(3,4),403)
 await call(1,remove(3,0),409)
 await call(1,remove(3,4))
 await call(0,remove(3,4),409)
 await call(0,remove(1,6))
 assert.deepEqual((await call(4)).games.map(g=>g.id),[2])
 await call(0,remove(2,1))
 assert.equal((await call(4)).games.length,0)
 const fresh=await call(0,{op:'create',data:{kind:2,team:'새 훈련',date:'2027-03-02',time:'09:00',place:'천안',info:''}})
 assert.equal(fresh.id,4)
 await call(0,remove(1,0),409)
 assert.equal((await call(4)).games[0].team,'새 훈련')
})

test('감독은 전체 선수 포지션 수정 가능, 소유자 권한 및 생년월일 보호',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){
  const r=await serve(store,String(id),'0',a)
  assert.equal(r.status,status);return r.json()
 }
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'1990-01-02',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i%4})
 }
 for(const slot of [0,2,3,4]){
  const player=(await call(1)).players[slot]
  assert.equal(player.born,undefined)
  const body={op:'profile',slot,rev:player.rev,data:{...player,p:5,q:3,born:''}}
  for(const i of [2,3,4])if(i!==slot)await call(i,body,403)
  if(slot===0)await call(1,{...body,data:{...body.data,role:1}},403)
  await call(1,body)
  await call(1,body,409)
  const revised=(await call(0)).players[slot]
  assert.deepEqual([revised.p,revised.q,revised.born,revised.role],[5,3,'1990-01-02',player.role])
 }
})

test('연습경기 12번 이상, 투수 타격, 복수 DH, 교체 및 리그 제한',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(a,status=200){
  const r=await serve(store,'coach','coach',a)
  assert.equal(r.status,status);return r.json()
 }
 await call({op:'profile',data:{n:'감독',num:7,p:0,q:9,e:0,hand:0,born:'',school:'',role:1}})
 for(const kind of [1,0])await call({op:'create',data:{kind,team:'팀',date:'2027-01-01',time:'09:00',place:'천안',info:''}})
 const guests=Object.fromEntries(Array.from({length:25},(_,j)=>[-j-1,'선수'+j]))
 const slots=Array.from({length:12},(_,j)=>[-j-1,Math.min(j,9)])
 const req={op:'line',id:1,rev:0,data:{slots,guests,dh:false,pub:false}}
 await call({...req,id:2},400)
 await call(req)
 req.rev++;req.data.pub=true
 slots[1][1]=0;await call(req,400);slots[1][1]=1
 await call(req)
 assert.deepEqual((await call()).games[0].line,slots)
 req.rev++;slots[0][1]=9;slots.push([-13,0]);req.data.dh=true
 await call(req)
 assert.equal((await call()).games[0].line.filter(r=>r[1]===9).length,4)
 req.rev++;slots.splice(12,0,[-14,9],[-15,9]);await call(req)
 const sub={op:'subs',id:1,rev:4,data:[{slot:14,out:-13,id:-16,inning:2,half:0,kind:0,k:9}]}
 await call(sub,400);sub.data[0].slot=9;sub.data[0].out=-10;await call(sub)
})
