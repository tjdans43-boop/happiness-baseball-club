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
 await call(4,{op:'playCell',id:1,rev:3,slot:4,inning:1,data:'좌안'})
 assert.equal((await call(4)).games[0].pending[4].b[1],'좌안')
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

test('탈퇴, 복귀와 배번 재사용, 보호 계정, 영구 삭제와 재가입, 기록 보존',async()=>{
 let state
 const photos=new Map()
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}},async set(k,v){photos.set(k,v)},async delete(k){photos.delete(k)}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const data=await r.json();assert.equal(r.status,status,JSON.stringify(data));return data}
 const profile=(i,num=i)=>({op:'profile',data:{n:'선수'+i,num,p:0,q:9,e:0,hand:0,born:'1990-01-02',school:'',role:0,img:i===2?'data:image/jpeg;base64,/9j/AAAA':''}})
 async function join(i,num,role=0){
  await call(i,profile(i,num))
  const {id,rev}=(await call(0)).waiting[0]
  await call(0,{op:'approve',id,rev,role})
 }
 await call(0,profile(0));await join(1,1,1);await join(2,2);await join(3,3);await join(4,4,1)
 for(const date of ['2020-01-01','2099-01-01']){
  const {id}=await call(0,{op:'create',data:{kind:1,date,team:'test',time:'09:00',place:'천안',info:''}})
  await call(2,{op:'vote',id,data:{vote:0,note:'참석'}})
  await call(1,{op:'line',id,rev:1,data:{slots:Array.from({length:9},(_,i)=>[i<5?i:-i,i]),guests:{'-5':'가','-6':'나','-7':'다','-8':'라'},pub:true,dh:false}})
 }
 await call(1,{op:'attend',id:1,rev:2,data:[true,true,true,true,true]},403)
 // Simulate a V19 game that already has an attendance sheet.
 state.data.games[0].att=[true,true,true,true,true]
 state.data.games[0].rev++
 for(const i of [2,3])await call(1,{op:'playCell',id:1,slot:i,rev:i+1,inning:1,data:Array(i).fill('삼진').join('\n')})
 const leave={op:'retire',slot:2,rev:2}
 for(const slot of [0,1,4])await call(1,{...leave,slot},403)
 await call(3,leave,403);await call(1,leave)
 assert.equal((await call(2)).state,'retired')
 await call(2,profile(2),403);await call(2,{op:'vote',id:2,data:{vote:1,note:''}},403)
 const [past,future]=(await call(1)).games
 assert.equal(past.records[2].b[0],2);assert.equal(past.att[2],true)
 assert.equal(future.pub,false);assert.equal(future.slots[2][0],null);assert.equal(future.votes[2],undefined)
 await join(5,2)
 const restore={op:'restore',slot:2,rev:3,num:2}
 await call(0,restore,400);await call(1,{...restore,num:16})
 assert.equal((await call(2)).me,2)
 const del={op:'purge',slot:2,rev:4,confirm:'선수2'}
 await call(1,{...del,confirm:'오류'},400);await call(3,del,403)
 await call(0,del);assert.equal(photos.size,0)
 const d=await call(0)
 assert.ok(!JSON.stringify(state).includes('선수2'))
 assert.equal(d.games[0].records[2],undefined);assert.equal(d.games[0].records[3].b[0],3)
 assert.equal(d.games[0].att[2],null);assert.equal(d.games[0].att[3],true)
 assert.equal((await call(2)).state,'new')
 await join(2,16);assert.equal((await call(2)).me,6)
 await call(0,{op:'retire',slot:4,rev:2})
 await call(1,{op:'purge',slot:4,rev:3,confirm:'선수4'},403)
 await call(0,{op:'purge',slot:4,rev:3,confirm:'선수4'})
})

import {parseCell,derive} from '../lib/batting.mjs'
test('기존 약어, 복수 타석, 득점과 타점, 모호한 표기 보류',()=>{
 assert.deepEqual(derive({1:'중안(1타점)',2:'좌안, 도루',3:'삼진',4:'1플',5:'볼넷, 사구',6:'희플, 1타점',7:'홈런(2타점), 득점'}).b,[5,2,0,0,1,4,1,1,1,1,1,1])
 assert.deepEqual(parseCell('2루타, 3루타, 홈런').b,[3,0,1,1,1,1,0,0,0,0,0,1])
 assert.deepEqual(derive({1:'중안',2:'기타'}).missed,['2'])
})
test('종료 전 이닝 입력·수정·삭제, 임원 권한, 수기와 투수 기록 보존',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i%4})
 }
 for(const kind of [1,0,2])await call(0,{op:'create',data:{kind,team:'경기',date:'2026-12-20',time:'10:00',place:'구장',info:''}})
 const hit={op:'playCell',id:1,rev:0,slot:4,inning:1,data:'중안(1타점)'}
 await call(1,{...hit,id:3},403)
 await call(4,{...hit,slot:3},403)
 await call(4,hit)
 const read=async()=> (await call(4)).games[0]
 assert.equal((await read()).records[4],undefined)
 assert.equal((await read()).pending[4].summary[1],1)
 const pitch={op:'record',id:1,slot:4,rev:1,data:{p:[3,0,0,2,0,0,0],ok:true}}
 await call(4,pitch)
 const review=(kind,rev,approve=true)=>({op:'reviewRecord',slot:4,id:1,rev,data:{kind,approve}})
 for(const who of [0,2,3,4])await call(who,review('b',2),403)
 await call(1,review('b',2))
 assert.equal((await read()).records[4].b[5],1)
 assert.equal((await read()).records[4].p,null)
 await call(1,review('p',3))
 assert.deepEqual((await read()).records[4].p,pitch.data.p)
 await call(4,{...hit,rev:4,data:'삼진'})
 await call(4,{...hit,rev:5,inning:2,data:'좌안,도루'})
 await call(4,{...pitch,rev:6,data:{p:[6,0,0,4,0,0,0]}})
 assert.equal((await read()).records[4].b[0],1)
 assert.equal((await read()).records[4].p[0],3)
 await call(1,review('b',6),409)
 await call(1,review('p',7,false))
 assert.equal((await read()).records[4].p[0],3)
 await call(1,review('b',8))
 assert.equal((await read()).records[4].b[0],2)
 assert.equal((await read()).records[4].b[8],1)
 await call(0,{...hit,rev:9,data:'기타'},400)
 await call(0,{...hit,rev:9,data:''})
 assert.equal((await read()).records[4].b[0],2)
 await call(1,review('b',10))
 assert.equal((await read()).records[4].b[0],1)
 await call(1,{...pitch,rev:11,data:{b:Array(12).fill(0),p:null}},400)
 await call(1,{op:'plays',id:1,rev:11,data:{plays:{}}},403)
 await call(3,{...hit,rev:11,data:'좌안'})
 assert.equal((await read()).records[4].b[0],1)
 await call(1,review('b',12))
 assert.equal((await read()).records[4].b[0],2)
})

test('MOM은 경기 종료 후 감독만 선정·변경·취소, 0번 슬롯도 지원',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i%4})
 }
 for(const kind of [1,2])await call(0,{op:'create',data:{kind,team:'경기',date:'2026-12-20',time:'10:00',place:'구장',info:''}})
 const mom={op:'mom',id:1,rev:0,data:0}
 await call(1,mom,400);await call(1,{...mom,id:2},403)
 await call(0,{op:'score',id:1,rev:0,data:{score:[2,0],board:[[],[]],away:0,err:0,other:Array(6).fill(0),win:'',loss:''}})
 mom.rev++
 for(const id of [0,2,3,4])await call(id,mom,403)
 await call(1,{...mom,data:99},400);await call(1,mom);await call(1,mom,409)
 assert.equal((await call(4)).games[0].mom,0)
 await call(1,{op:'playCell',id:1,rev:2,slot:0,inning:1,data:'홈런'})
 const game=(await call(4)).games[0]
 assert.equal(game.records[game.mom].b[4],1)
 await call(1,{...mom,rev:3,data:2});await call(1,{...mom,rev:4,data:null})
 assert.equal((await call(4)).games[0].mom,undefined)
})

test('V10 그라운드 홈런과 수비별 아웃',()=>{
 const r=parseCell('그라운드 홈런, 1땅, 2땅, 3땅, 좌플, 중플, 우플, 희플')
 assert.deepEqual(r.unknown,[])
 assert.deepEqual(r.b,[7,0,0,0,1,1,0,0,0,0,1,1])
})
test('V10 진행 점수와 종료 권한, 이닝 보호, 투수 결정',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i%4})
 }
 for(const kind of [1,2])await call(0,{op:'create',data:{kind,team:'경기',date:'2026-12-20',time:'10:00',place:'구장',info:''}})

 let rev=0
 async function act(id,op,data,status=200,slot=0){
  await call(id,{op,id:1,rev,data,slot,inning:7},status)
  if(status===200)rev++
 }
 const data={score:[3,1],board:[['3'],['1']].map(r=>r.concat(Array(6).fill('–'))),away:0,err:0,other:Array(6).fill(0),win:'',loss:''}
 for(let i=0;i<4;i++)await act(i,'liveScore',data)
 await act(4,'liveScore',data,403)
 const game=(await call(4)).games[0]
 assert.deepEqual(game.liveScore,[3,0]) // No approved pitcher yet. Ignore the old manual opponent score.
 assert.equal(game.score,undefined)
 await act(3,'extendBoard',8)
 await act(4,'shrinkBoard',8,403)
 await act(3,'shrinkBoard',8)
 await act(3,'playCell','그라운드 홈런')
 await act(3,'shrinkBoard',7,400)
 await act(3,'playCell','')
 await act(3,'shrinkBoard',7)
 assert.equal((await call(4)).games[0].board[0].length,6)
 await act(1,'record',{b:null,p:[6,2,0,4,1,1,0,1],ok:true})
 await act(1,'decision',1,400)
 for(let i=0;i<4;i++)await act(i,'score',data)
 await act(4,'score',data,403)
 await act(3,'liveScore',data,400)
 await act(4,'decision',1,403)
 await act(2,'decision',2,400)
 for(const d of [1,3,4,0,1])await act(3,'decision',d)
 const final=(await call(4)).games[0]
 assert.equal(final.liveScore,undefined)
 assert.equal(final.decisions[0],1)
 assert.equal(final.records[0].p[7],1)
 await act(3,'score',{...data,score:[0,1]},400)
 await act(3,'decision',0)
 await act(3,'score',{...data,score:[0,1]})
 await act(3,'decision',2)
})

test('V11 가입 이후 경기별 임시 선수 연결, 충돌과 중복 방지',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:i===4?'김도윤':'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i&&i!==4)await call(0,{op:'approve',id:i+1,rev:1,role:i})
 }
 for(let id=1;id<=3;id++){
  await call(0,{op:'create',data:{kind:1,team:'연습 상대'+id,date:'2026-12-0'+id,time:'10:00',place:'구장',info:''}})
  const slots=Array.from({length:9},(_,i)=>[-i-1,i])
  const guests=Object.fromEntries(slots.map(([i])=>[i,i===-1?'김도윤':'용병'+(-i)]))
  await call(1,{op:'line',id,rev:0,data:{slots,guests,bench:[],pub:true,dh:false}})
  await call(1,{op:'record',id,rev:1,slot:-1,data:{b:null,p:[6,1,0,2,0,0,0,0],ok:true}})
  await call(1,{op:'playCell',id,rev:2,slot:-1,inning:1,data:'홈런'})
  await call(1,{op:'subs',id,rev:3,data:[{slot:0,out:-1,id:1,inning:3,half:0,kind:3,k:0}]})
  await call(0,{op:'score',id,rev:4,data:{score:[2,0],board:[[],[]],away:0,err:0,other:Array(6).fill(0),win:'',loss:''}})
  await call(1,{op:'mom',id,rev:5,data:-1})
  await call(0,{op:'decision',id,rev:6,slot:-1,data:1})
 }
 assert.equal((await call(0)).links.length,0)
 await call(0,{op:'approve',id:5,rev:1,role:0})
 const snapshot=await call(1)
 assert.equal(snapshot.links.length,3)
 const data=[1,2].map(id=>({id,rev:7,guest:-1}))
 const op={op:'linkGuest',slot:4,rev:snapshot.players[4].rev,separate:false,data}
 for(const i of [2,3,4]){assert.equal((await call(i)).links,undefined);await call(i,op,403)}
 await call(1,{...op,data:[data[0],{...data[1],guest:-2}]},409)
 assert.equal((await call(1)).games[0].mom,-1)
 await call(0,{...op,separate:true,data:[data[0]]})
 assert.equal((await call(0)).links[0].separate,true)
 await call(1,op,409)
 data[0].rev++
 await call(1,op)
 await call(1,op,409)
 const read=await call(4)
 for(const x of read.games.slice(0,2)){
  assert.equal(x.mom,4);assert.equal(x.decisions[4],1)
  assert.equal(x.guests[-1],undefined);assert.equal(x.plays[4][1],'홈런')
  assert.equal(x.records[4].b[4],1);assert.equal(x.records[4].p[0],6)
  assert.equal(x.records[-1],undefined)
  assert.equal(x.line[0][0],4);assert.equal(x.slots[0][0],4)
  assert.equal(x.subs[0].out,4);assert.equal(x.subs[0].slot,0)
 }
 assert.equal(read.games[2].mom,-1)
 await call(1,{op:'record',id:3,rev:7,slot:4,data:{b:null,p:[3,0,0,0,0,0,0],ok:true}})
 assert.equal((await call(0)).links[0].blocked,true)
 await call(0,{...op,data:[{id:3,rev:8,guest:-1}]},400)
})

test('V12 등판 순서만 변경 · 권한, 경기별 유지, 중복 방지, 임시 선수 연결',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){const r=await serve(store,String(id),'0',a);const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d}
 for(let i=0;i<5;i++){
  await call(i,{op:'profile',data:{n:i===4?'김도윤':'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i&&i!==4)await call(0,{op:'approve',id:i+1,rev:1,role:i})
 }
 for(let id=1;id<=3;id++){
  await call(0,{op:'create',data:{kind:1,team:'연습 상대'+id,date:'2026-12-0'+id,time:'10:00',place:'구장',info:''}})
  const slots=Array.from({length:9},(_,i)=>[-i-1,i])
  const guests=Object.fromEntries(slots.map(([i])=>[i,i===-1?'김도윤':'용병'+(-i)]))
  await call(1,{op:'line',id,rev:0,data:{slots,guests,bench:[],pub:true,dh:false}})
  await call(1,{op:'record',id,rev:1,slot:-1,data:{b:null,p:[6,1,0,2,0,0,0,0],ok:true}})
  await call(1,{op:'playCell',id,rev:2,slot:-1,inning:1,data:'홈런'})
  await call(1,{op:'subs',id,rev:3,data:[{slot:0,out:-1,id:1,inning:3,half:0,kind:3,k:0}]})
  await call(0,{op:'score',id,rev:4,data:{score:[2,0],board:[[],[]],away:0,err:0,other:Array(6).fill(0),win:'',loss:''}})
  await call(1,{op:'mom',id,rev:5,data:-1})
  await call(0,{op:'decision',id,rev:6,slot:-1,data:1})
 }
 assert.equal((await call(0)).links.length,0)
 await call(0,{op:'approve',id:5,rev:1,role:0})
 const snapshot=await call(1)
 assert.equal(snapshot.links.length,3)

 const before=snapshot.games[0]
 let rev=before.rev
 async function sort(user,data,status=200){
  await call(user,{op:'pitchOrder',id:1,rev,data},status)
  if(status===200)rev++
 }
 await sort(4,[1,-1],403)
 await sort(1,[-1,-1],400)
 await sort(1,[1,3],400)
 await sort(1,[1],400)
 for(const id of [0,1,2,3])await sort(id,[1,-1])
 await call(1,{op:'pitchOrder',id:1,rev:rev-1,data:[-1,1]},409)
 const read=await call(1)
 assert.deepEqual(read.games[0],{...before,rev,pitchOrder:[1,-1]})
 assert.equal(read.games[1].pitchOrder,undefined)
 await call(1,{op:'linkGuest',slot:4,rev:snapshot.players[4].rev,separate:false,data:[{id:1,rev,guest:-1}]})
 const linked=(await call(0)).games[0]
 assert.deepEqual(linked.pitchOrder,[1,4])
 assert.equal(linked.decisions[4],1)
 assert.equal(linked.mom,4)
})

test('V13 한 이닝 여러 타석을 따로 계산하고 기존 쉼표 기록을 보존',()=>{
 assert.deepEqual(derive({1:'좌안\n2루타(2타점)'}).b,[2,1,1,0,0,2,0,0,0,0,0,0])
 assert.deepEqual(derive({1:'홈런\n2루타(2타점)\n볼넷, 득점'}).b,[2,0,1,0,1,3,1,0,0,0,0,2])
 assert.equal(parseCell('홈런, 2루타(2타점)').b[5],2)
 assert.deepEqual(derive({1:'좌안\n잘못된입력'}).missed,['1'])
})
test('기존 수기 합계는 승인 때만 교체되고 삭제 후 되살아나지 않음',async()=>{
let state
const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
const api=async(id,a)=>(await serve(store,String(id),'0',a)).json()
for(let i=0;i<3;i++){
 await api(i,{op:'profile',data:{n:['관리자','감독','김도윤'][i],num:i+1,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
 if(i)await api(0,{op:'approve',id:i+1,rev:1,role:i===1?1:0})
}
await api(0,{op:'create',data:{kind:1,team:'연습 상대',date:'2026-12-20',time:'10:00',place:'구장',info:''}})
Object.assign(state.data.games[0],{line:[[2,0],[1,1]],pub:true})
const b=[3,0,0,0,0,0,0,0,2,0,0,0], p=[6,2,1,0,0,0,0,1]
state.data.games[0].records[2]={b,p,ok:true}
const hit={op:'playCell',id:1,rev:0,slot:2,inning:1,data:'삼진'}
await api(2,hit)
const record=async()=>(await api(2)).games[0].records[2]
assert.deepEqual((await record()).b,b)
await api(1,{op:'reviewRecord',id:1,slot:2,rev:1,data:{kind:'b',approve:true}})
assert.equal((await record()).b[0],1)
await api(1,{...hit,rev:2,data:''})
assert.equal((await record()).b,null)
assert.deepEqual((await record()).p,p)
})

test('V23 정식 선발의 타격과 임시 투구를 연결하고 종류별로만 삭제',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 const call=async(uid,a,status=200)=>{
  const r=await serve(store,String(uid),'0',a)
  const d=await r.json();assert.equal(r.status,status,JSON.stringify(d));return d
 }
 for(let i=0;i<3;i++){
  await call(i,{op:'profile',data:{n:['관리자','감독','이태경'][i],num:i+8,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i===1?1:0})
 }
 await call(0,{op:'create',data:{kind:1,team:'연습 상대',date:'2026-12-20',time:'10:00',place:'구장',info:''}})
 const x=state.data.games[0],p=[9,0,0,0,0,0,0,0]
 Object.assign(x,{line:[[2,0],[1,1]],slots:[[2,0],[1,1]],pub:true,bench:[-1],guests:{'-1':'이태경'},plays:{2:{1:'좌안'}},records:{'-1':{b:null,p,ok:true}},decisions:{'-1':1},pitchOrder:[-1,2],mom:-1,pending:{2:{b:{1:'홈런'}},'-1':{p}},score:[3,0]})
 const snap=await call(0),link={op:'linkGuest',slot:2,rev:snap.players[2].rev,separate:false,data:[{id:1,rev:0,guest:-1}]}
 assert.equal(snap.links[0].blocked,false)
 x.line.push([-1,2]);await call(0,link,400);x.line.pop()
 await call(0,link)
 const g=(await call(0)).games[0]
 assert.equal(g.records[2].b[1],1);assert.deepEqual(g.records[2].p,p)
 assert.deepEqual(g.pitchOrder,[2]);assert.deepEqual(g.bench,[]);assert.equal(g.mom,2)
 assert.deepEqual(g.pending[2].p,p);assert.equal(g.pending[2].b[1],'홈런')
 const del={op:'deleteRecord',id:1,rev:1,slot:2,data:'p'}
 await call(2,del,403);await call(1,del);await call(0,del,409)
 const r=(await call(0)).games[0]
 assert.equal(r.records[2].p,null);assert.equal(r.decisions[2],undefined)
 assert.equal(r.records[2].b[1],1);assert.equal(r.pending[2].p,undefined)
 await call(0,{...del,data:'b',rev:2})
 const last=(await call(0)).games[0]
 assert.equal(last.records[2],undefined);assert.equal(last.pending[2],undefined)
 assert.deepEqual(last.score,[3,0]);assert.deepEqual(last.line,[[2,0],[1,1]])
})
