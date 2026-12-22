import {test} from 'node:test'
import assert from 'node:assert/strict'
import {serve} from '../lib/club.mjs'
test('종료 후 투수 변경과 승인, 반려, 삭제 및 야수선택',async()=>{
 let state
 const store={async getWithMetadata(){return structuredClone(state)},async setJSON(k,data){state={data:structuredClone(data),etag:crypto.randomUUID()};return {modified:true}}}
 async function call(id,a,status=200){
  const r=await serve(store,String(id),'0',a),d=await r.json()
  assert.equal(r.status,status,JSON.stringify(d));return d
 }
 for(let i=0;i<3;i++){
  await call(i,{op:'profile',data:{n:'선수'+i,num:i,p:0,q:9,e:0,hand:0,born:'',school:'',role:0}})
  if(i)await call(0,{op:'approve',id:i+1,rev:1,role:i===1?1:0})
 }
 await call(0,{op:'create',data:{kind:1,team:'상대',date:'2026-12-20',time:'10:00',place:'구장',info:''}})
 const read=async()=> (await call(2)).games[0]
 const act=async(op,data,slot=2,user=1,status=200)=>{
  await call(user,{op,id:1,rev:(await read()).rev,data,slot,inning:2},status)
  return read()
 }
 const p=n=>({p:[6,3,1,0,n,0,0,0]})
 const data={score:[10,88],board:[['10'],['88']],away:0,err:0,other:Array(6).fill(0),win:'',loss:''}
 const game=state.data.games[0]
 game.liveScore=[10,7]
 assert.deepEqual((await read()).liveScore,[10,7])
 assert.deepEqual((await act('record',p(8),1)).liveScore,[10,8])
 await act('record',p(5))
 const end=await act('score',data)
 assert.deepEqual(end.score,[10,13])
 assert.deepEqual(end.board,[['10'],[]])
 await act('decision',2)
 await act('record',p(1),1,2,403)
 assert.deepEqual((await act('record',p(1),2,2)).score,[10,13])
 assert.deepEqual((await act('reviewRecord',{kind:'p',approve:false})).score,[10,13])
 await act('record',p(1),2,2)
 const result=await act('reviewRecord',{kind:'p',approve:true})
 assert.deepEqual(result.score,[10,9])
 assert.equal(result.decisions,undefined)
 assert.equal(result.liveScore,undefined)
 await act('playCell','야수선택')
 const edited=await act('playCell','유땅(야선)')
 assert.deepEqual(edited.records[2].b,[1,0,0,0,0,0,0,0,0,0,0,0])
 assert.deepEqual((await act('record',p(2))).score,[10,10])
 assert.deepEqual((await act('deleteRecord','p')).score,[10,8])
 assert.deepEqual((await act('deleteRecord','p',1)).score,[10,0])
})
