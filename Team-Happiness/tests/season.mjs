import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
import {serve} from '../lib/club.mjs'
import {manualReminder,reminders} from '../lib/push.mjs'
const event={date:'2027-03-07',time:'09:00',kind:0,team:'상대팀',place:'1구장',info:''}
function setup(){
 let db={games:[],members:[0,1,0,0].map((role,slot)=>({slot,role,status:'active',uid:String(slot),profile:{n:'선수'+slot,num:slot}}))}
 const signals=[],store={get:async k=>k==='club'?structuredClone(db):null,getWithMetadata:async k=>k==='club'?{data:structuredClone(db),etag:'1'}:null,
 setJSON:async(k,data)=>{assert.equal(k,'club');db=structuredClone(data);return {modified:true}}}
 async function call(op,data,slot=0,code=200,id=1,rev=db.games.find(x=>x.id===id)?.rev){
  const res=await serve(store,String(slot),'0',op?{op,data,id,rev}:undefined,null,async(type)=>{signals.push(type)})
  const r=await res.json();assert.equal(res.status,code,JSON.stringify(r));return r
 }
 return {call,signals,store,game:()=>db.games[0]}
}
test('시즌 일괄 등록은 중복을 차단하고 투표 시작 전 알림과 투표를 막는다',async()=>{
 const {call,signals,store,game}=setup()
 const rows=[{...event,date:'2027-12-19'},event]
 await call('leagueSchedule',rows,2,403)
 await call('leagueSchedule',rows)
 assert.equal(game().date,event.date)
 await call('leagueSchedule',[{...event,time:'10:00'},event],0,400)
 assert.equal((await call()).games.length,2)
 await call('vote',{vote:0,note:''},2,400)
 await call('openVote',null,2,403)
 await call('editEvent',{...event,time:'10:00'})
 await call('deleteEvent',null,0,200,2)
 await reminders(store,'0',Date.parse('2027-03-06T19:00:00+09:00'))
 assert.equal((await manualReminder(store,'0','0',{op:'reminderPreview',id:1})).status,409)
 assert.deepEqual(signals,[])
 await call('openVote',null,1)
 await call('openVote',null,1,409)
 assert.deepEqual(signals,['game'])
 await call('vote',{vote:0,note:''},2)
})
for(const kind of [0,1,2])test('최고 관리자만 미정·미투표 처리, 원본 유지 및 복구 '+kind,async()=>{
 const {call,signals,game,store}=setup()
 await call('create',{...event,kind,scheduled:true})
 const set=[{slot:2,value:true},{slot:3,value:false}]
 await call('setAttendance',set,0,400)
 await call('openVote')
 assert.deepEqual(signals,[kind===2?'practice':'game'])
 await call('vote',{vote:2,note:'미정 메모'},2)
 await call('vote',{vote:1,note:''},1)
 await call('setAttendance',set,1,403)
 await call('setAttendance',[...set,{slot:1,value:true}],0,409)
 assert.equal(game().ownerAttendance,undefined)
 await call('setAttendance',set)
 const preview=await manualReminder(store,'0','0',{op:'reminderPreview',id:1,schedule:[event.date,event.time,event.team,kind]})
 assert.equal((await preview.json()).missing,1)
 assert.equal(game().ownerAttendance[3],false)
 if(kind!==2)await call('score',{score:[3,0],board:[[],[]],away:0,err:0,other:Array(6).fill(0),win:'',loss:''})
 else game().att=[null,false,null,null]
 await call('vote',{vote:0,note:''},2,400)
 await call('setAttendance',[{slot:2,value:false},{slot:3,value:null}])
 const g=(await call()).games[0]
 assert.deepEqual(g.ownerAttendance,{2:false})
 assert.equal(g.notes[2],'미정 메모')
 assert.deepEqual(g.votes,{1:1,2:2})
})
test('달력 종류 표시, 시즌별 목록, 종료 후 명단, 출석률 순위 및 등록 양식',()=>{
 const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
 const el={showModal(){},scrollTo(){},querySelector(){return null}}
 const ctx=vm.createContext({event,document:{querySelector:()=>el},window:{}})
 const run=s=>vm.runInContext(s,ctx)
 run(src.slice(0,src.indexOf("if(!$('main').firstElementChild)")))
 run(`D={owner:true,manager:true};staff=true;M=0;P=['가','나','다'].map((n,i)=>({n,num:i}));calDate=event.date;gi=0
 G=[0,1,2].map(kind=>({...event,kind,team:'팀'+kind,votes:{0:0,1:1,2:2},notes:{},records:{},line:[],subs:[]}))
 g=G[0];g.score=[3,2];g.ownerAttendance={2:true};G[2].votes={0:1,1:0,2:0}`)
 const html=run('games()')
 for(const s of ['리그','연습','훈련','경기 투표 내역','관리자 (원래 미정)','미투표·미정 출석 처리'])assert.ok(html.includes(s),s)
 assert.doesNotMatch(run('voteBox()'),/onclick="vote\(/)
 assert.doesNotMatch(run('D.owner=false;voteBox()'),/attendanceEditor/)
 assert.doesNotMatch(run("scheduleKind=0;seasonYear='2027';seasonList()"),/팀1|팀2/)
 assert.equal(run("parseLeague('2027-3-7,9:00,A,1구장\\n2027-11-01\\t11:30\\tB\\t2구장').length"),2)
 assert.throws(()=>run("parseLeague('2027-2-29,09:00,A,1구장')"))
 assert.match(run('type=3;attendanceView()'),/전체 출석률 순위/)
 const h=run("render=()=>{};sortRecords(3);attendanceView()")
 assert.match(h,/훈련 출석률 순위/)
 assert.ok(h.indexOf('profile(1)')<h.indexOf('profile(0)'))
 assert.equal((h.match(/1위/g)||[]).length,2)
 run('newGame(2)')
 assert.match(el.innerHTML,/일정만 등록/)
})
test('본인 확정 응답 우선, 기존 일정 호환 및 투표 전 훈련 취소 무알림',async()=>{
 const {call,game,signals}=setup()
 await call('create',{...event,kind:2,scheduled:true})
 await call('editEvent',{...event,time:'11:30'})
 await call('deleteEvent')
 assert.deepEqual(signals,[])
 await call('create',{...event,kind:2})
 assert.deepEqual(signals,['practice'])
 const id=game().id
 await call('setAttendance',[{slot:2,value:false}],0,200,id)
 await call('vote',{vote:0,note:'참석'},2,200,id)
 assert.equal(game().ownerAttendance[2],undefined)
 assert.equal(game().votes[2],0)
 await call('setAttendance',[{slot:2,value:false}],0,409,id)
})
