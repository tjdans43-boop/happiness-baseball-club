import {parseCell,derive,projectBatting} from './batting.mjs'
import {z} from "zod"
const json=(x,status=200)=>Response.json(x,{status,headers:{"Cache-Control":"private, no-store"}})
const fail=(error,status=400)=>json({error},status)
const nat=z.number().int().min(0),small=nat.max(999),text=z.string().trim().max(150),name=text.min(1)
const profile=z.object({n:name.max(16),num:nat.max(99),p:nat.max(9),q:nat.max(9),e:nat.max(2),hand:nat.max(5),born:z.string().regex(/^(\d{4}-\d\d-\d\d)?$/),school:text.max(32),role:nat.max(3)})
const event=z.object({kind:nat.max(2),team:name,date:z.string().regex(/^\d{4}-\d\d-\d\d$/),time:z.string().regex(/^\d\d:\d\d$/),place:name,info:text})
// Keep official records untouched until a director accepts the proposed replacement.
function upgradeRecords(x){
 for(const [id,r] of Object.entries(x.records||{})){
  if(r.ok!==false)continue
  if(r.p)((x.pending??={})[id]??={}).p=r.p
  if(r.b&&!r.manualOK)(x.oldTotals??={})[id]=r.b
  if(r.b&&r.manualOK)x.records[id]={b:r.b,p:null,ok:true}
  else delete x.records[id]
 }
}
// Pending edits never replace an approved pitching line until review.
function allowedRuns(x){
 const pitchers=Object.values(x.records||{}).filter(r=>r.p&&r.ok!==false)
 return pitchers.length?pitchers.reduce((s,r)=>s+r.p[4],0):null
}
function syncRuns(x,removedLast=false){
 const totals=x.score||x.liveScore
 if(!totals)return
 const runs=allowedRuns(x)??(removedLast?0:null)
 if(runs===null||totals[1]===runs)return
 if(x.score&&Math.sign(totals[0]-totals[1])!==Math.sign(totals[0]-runs)){
  // Preserve the old assignments for recovery, but never count incompatible decisions.
  x.previousResult={score:[...totals],decisions:x.decisions,win:x.win,loss:x.loss}
  delete x.decisions
  x.win=x.loss=''
 }
 totals[1]=runs
}
function clearProposal(x,id,kind){
 const row=x.pending?.[id]
 if(!row)return
 delete row[kind]
 if(!Object.keys(row).length)delete x.pending[id]
}
function accept(x,id,kind,value){
 if(kind==='p'){
  x.records[id]={...x.records[id],b:x.records[id]?.b??null,p:value,ok:true}
 }else{
  // Never invent plate appearances from a V16 total or resurrect it after clearing.
  const old=x.records[id]
  if(old?.b){
   (x.oldTotals??={})[id]=old.b
   if(old.p)old.b=null
   else delete x.records[id]
  }
  if(Object.keys(value).length)x.plays[id]=value
  else delete x.plays[id]
 }
 clearProposal(x,id,kind)
}
const count=z.union([small,z.string().regex(/^(–|\d{1,3})$/)])
const conflict=()=>fail( '다른 팀원이 먼저 저장했습니다. 새로고침 후 다시 시도하세요.',409)
const deny=()=>fail('이 작업에 대한 권한이 없습니다.',403)
// Historic games refer to immutable roster slots. Never reuse a former player's index.
const playing=m=>m?.status==='active'
// Guest IDs are local to one game. A name match is only a suggestion.
const sameName=(a,b)=>a.normalize('NFC').replace(/\s/g,'')===b.normalize('NFC').replace(/\s/g,'')
function involved(x,id){
 return [x.line,x.slots].some(rows=>rows?.some(r=>r[0]===id))||
  x.subs.some(s=>s.id===id||s.out===id)||x.mom===id||
  !!(x.pending?.[id]||x.oldTotals?.[id]||x.records[id]||x.plays[id]||x.decisions?.[id])
}
function onField(x,id){
 return [x.line,x.slots].some(rows=>rows?.some(r=>r[0]===id))||x.subs.some(s=>s.id===id||s.out===id)
}
function hasRecord(x,id,k){
 if(x.pending?.[id]?.[k]||x.records[id]?.[k])return true
 return k==='b'?!!(Object.keys(x.plays[id]||{}).length||x.oldTotals?.[id]):!!x.decisions?.[id]
}
function linkProblem(x,guest,slot){
 if(onField(x,guest)&&onField(x,slot))return '두 선수 모두 선발 또는 교체 명단에 있습니다. 먼저 명단을 확인하세요.'
 const overlap=['b','p'].filter(k=>hasRecord(x,guest,k)&&hasRecord(x,slot,k))
 return overlap.length?'양쪽에 '+overlap.map(k=>k==='b'?'타격':'투구').join('·')+' 기록이 있습니다. 박스스코어에서 중복 여부를 확인하세요.':''
}
function suggestions(games,roster){
 const rows=[]
 for(const x of games){
  if(x.kind===2)continue
  for(const [key,n] of Object.entries(x.guests||{})){
   const guest=Number(key)
   if(!involved(x,guest)&&!x.bench?.includes(guest))continue
   for(const m of roster){
    if(!playing(m)||!sameName(n,m.profile.n))continue
    const slot=m.slot
    const reason=linkProblem(x,guest,slot)
    rows.push({id:x.id,guest,n,slot,blocked:!!reason,reason,
     separate:x.separateGuests?.[guest]?.[slot]===n})
   }
  }
 }
 return rows
}
function moundIds(x,includeLine){
 const ids=new Set(Object.keys(x.records).filter(id=>x.records[id]?.p).map(Number))
 if(includeLine){
  for(const [id,k] of x.line)if(k===0)ids.add(id)
  for(const sub of x.subs)if(sub.k===0)ids.add(sub.id)
 }
 return ids
}
function transferGuest(x,guest,slot){
 // Replace immutable player references, never the substitution's batting-order index.
 const swap=id=>id===guest?slot:id
 for(const rows of [x.line,x.slots])for(const r of rows||[])r[0]=swap(r[0])
 for(const sub of x.subs){sub.id=swap(sub.id);sub.out=swap(sub.out)}
 if(x.bench)x.bench=[...new Set(x.bench.map(swap).filter(id=>id!==slot||!onField(x,slot)))]
 // Combine complementary categories only. Never add two sets of stats together.
 const src=x.records[guest],dst=x.records[slot]
 if(src){
  x.records[slot]={...src,...dst,b:dst?.b??src.b??null,p:dst?.p??src.p??null}
  delete x.records[guest]
 }
 if(x.pending?.[guest]){
  x.pending[slot]={...x.pending[slot],...x.pending[guest]}
  delete x.pending[guest]
 }
 for(const map of [x.plays,x.decisions,x.oldTotals]){
  if(map&&Object.hasOwn(map,guest)){map[slot]=map[guest];delete map[guest]}
 }
 if(x.pitchOrder){
  const prefer=x.pitchOrder.includes(guest)&&src?.p?guest:slot
  x.pitchOrder=[...new Set(x.pitchOrder.filter(id=>!x.pitchOrder.includes(prefer)||swap(id)!==slot||id===prefer).map(swap))]
 }
 if(x.mom===guest)x.mom=slot
 delete x.guests[guest]
 if(x.separateGuests)delete x.separateGuests[guest]
}
function removeMembership(games,m,purge){
 const i=m.slot,today=new Date(Date.now()+32400000).toISOString().slice(0,10)
 for(const x of games){
  const historic=x.score||(x.att&&x.date<=today)||x.date<today||x.subs.length||Object.keys(x.records).length||Object.keys(x.plays).length
  if(purge||!historic){
   if(x.att&&i<x.att.length)x.att[i]=null
   delete x.votes[i];delete x.notes[i];delete x.ownerAttendance?.[i]
   if(x.bench)x.bench=x.bench.filter(id=>id!==i)
  }
  if(purge){
   delete x.records[i];delete x.plays[i];delete x.pending?.[i];delete x.oldTotals?.[i]
   if(x.decisions)delete x.decisions[i]
   if(x.mom===i)delete x.mom
   for(const key of ['win','loss'])if(x[key]?.trim()===m.profile.n)x[key]=''
  }
  if(!historic&&x.line.some(([id])=>id===i)){
   x.slots=(x.slots||x.line).map(([id,k])=>[id===i?null:id,k])
   x.line=x.slots.filter(([id])=>id!=null)
   x.pub=false
  }
  x.rev++
 }
}
// A legacy attendance sheet closed training only. Game voting closes on a final score.
export function voteClosed(x){
 return !!(x.scheduled||x.score||(x.kind===2&&x.att))
}
function addEvent(db,data,scheduled){
 const id=db.lastEventId=db.games.reduce((max,x)=>Math.max(max,x.id),db.lastEventId||0)+1
 const x={...event.parse(data),id,rev:0,votes:{},notes:{},records:{},line:[],subs:[],plays:{}}
 if(scheduled)x.scheduled=true
 db.games.push(x)
 return x
}
export async function serve(store,uid,ownerUID,a,photoId,notify){
 for(let attempt=0;attempt<5;attempt++){
 const previous=await store.getWithMetadata('club',{type:'json'})
 const db=previous?.data??{members:[],games:[],bank:null}
 const {members,games}=db
 if(photoId){
  if(!members.some(m=>m.uid===uid&&playing(m))||!members.some(m=>playing(m)&&m.photo===photoId))return deny()
  return json({img:await store.get('photos/'+photoId)})
 }
 for(const game of games)if(game.kind!==2){upgradeRecords(game);syncRuns(game)}
 const me=members.find(m=>m.uid===uid)
 const roster=members.filter(m=>Number.isInteger(m.slot)).sort((a,b)=>a.slot-b.slot)
 const size=roster.length,owner=uid===ownerUID,active=me?.status==='active'
 const director=active&&me.role===1
 const manager=owner||director,coach=manager||active&&me.role===2,staff=coach||active&&me.role===3
 const common={owner,manager,state:me?.status||'new'}
 if(a===undefined){
   if(me?.status==='retired')return json(common)
   if(!active)return json({...common,requested:me?{...me.profile,img:me.photo?await store.get('photos/'+me.photo):''}:null})
   const waiting=manager?members.filter(m=>m.status==='pending').map(({id,rev,profile:{n,num,role}})=>({id,rev,n,num,role})):[]
   const players=roster.map(m=>{
    if(m.status==='deleted')return {deleted:true,inactive:true,n:'삭제 선수',num:'–',role:0}
    if(m.status==='retired')return {inactive:true,n:m.profile.n,num:m.profile.num,role:m.role,rev:m.rev}
    const p={...m.profile,protected:m.uid===ownerUID,role:m.role,rev:m.rev,photoId:m.photo}
    if(!owner&&me!==m)delete p.born
    return p
   })
   if(manager)common.links=suggestions(games,roster)
   for(const x of games){
    delete x.separateGuests
    delete x.previousResult
    if(x.kind!==2)x.allowedRuns=allowedRuns(x)
    if(!staff&&x.oldTotals)x.oldTotals=x.oldTotals[me.slot]?{[me.slot]:x.oldTotals[me.slot]}:{}
    if(!staff&&x.pending)x.pending=x.pending[me.slot]?{[me.slot]:x.pending[me.slot]}:{}
    for(const r of Object.values(x.pending||{}))if(r.b)r.summary=derive(r.b).b
    if(!director&&!x.pub){x.line=[];x.dh=false;delete x.slots;delete x.bench;x.guests=Object.fromEntries(Object.entries(x.guests||{}).filter(([id])=>x.pending?.[id]||x.oldTotals?.[id]||x.records[id]||x.plays[id]||+id===x.mom))}
    if(x.pitchOrder&&!director&&!x.pub){
     const visible=moundIds(x,false)
     x.pitchOrder=x.pitchOrder.filter(id=>visible.has(id))
    }
    if(x.kind!==2)projectBatting(x)
    if(!staff)x.notes={[me.slot]:x.notes[me.slot]||''}
   }
   return json({...common,players,waiting,games,me:me.slot,bank:db.bank})
 }
 let result={ok:true},upload,old,signal
 if(me?.status==='retired')return deny()
 if(['retire','restore','purge'].includes(a.op)){
   const m=roster[nat.parse(a.slot)]
   if(!active||!manager||!m||m===me||m.uid===ownerUID||(!owner&&m.role===1))return deny()
   if(m.rev!==a.rev||m.status==='deleted')return conflict()
   if(a.op==='restore'){
    if(m.status!=='retired')return conflict()
    const num=nat.max(99).parse(a.num)
    if(roster.some(r=>playing(r)&&r.profile.num===num))return fail('사용 중인 배번입니다. 다른 배번을 입력하세요.')
    m.profile.num=num;m.status='active';m.rev++
   }else{
    const purge=a.op==='purge'
    if(!purge&&!playing(m))return conflict()
    if(purge&&a.confirm!==m.profile.n)return fail('선수 이름을 정확히 입력하세요.')
    signal=['forget',m.slot]
    removeMembership(games,m,purge)
    if(purge){
     old=m.photo
     members[members.indexOf(m)]={id:m.id,slot:m.slot,status:'deleted',rev:m.rev+1}
    }else{m.status='retired';m.rev++}
   }
 }else if(a.op==='profile'){
   const p=profile.parse(a.data)
   const current=a.slot==null?me:roster[nat.parse(a.slot)]
   if(a.slot!=null&&!current)return deny()
   if(current&&current!==me){
    if(!active||!manager||current.status!=='active')return deny()
    if((current.uid===ownerUID||(!owner&&current.role===1))&&p.role!==current.role)return deny()
    if(!owner)p.born=current.profile.born
   }
   if(current?.status==='active'&&current.rev!==a.rev)return conflict()
   const approved=owner||current?.status==='active'
   if(approved&&roster.some(m=>playing(m)&&m!==current&&m.profile.num===p.num))return fail('이미 사용 중인 배번입니다.')
   const m=current||{id:members.length+1,uid,role:0,rev:0,photo:null}
   if(!current)members.push(m)
   if(a.data.img!=null){
    old=m.photo
    if(a.data.img==='')m.photo=null
    else{
     const img=z.string().max(550000).regex(/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/=]+$/).parse(a.data.img)
     m.photo=crypto.randomUUID();upload={key:m.photo,img}
    }
   }
   if(manager)m.role=p.role
   if(approved)m.slot??=size
   if(!approved&&m.status!=='pending')signal=['join']
   m.status=approved?'active':'pending';m.profile=p;m.rev++
 }else if(!active)return deny()
 else if(a.op==='linkGuest'){
   if(!manager)return deny()
   const slot=nat.parse(a.slot),target=roster[slot]
   if(!playing(target)||a.rev!==target.rev)return conflict()
   const separate=z.boolean().parse(a.separate)
   const selection=z.array(z.object({id:nat,rev:nat,guest:z.number().int().negative()})).min(1).parse(a.data)
   const checked=[],seen=new Set()
   for(const {id,rev,guest} of selection){
    const x=games.find(g=>g.id===id)
    if(!x||x.rev!==rev||x.kind===2)return conflict()
    const n=x.guests?.[guest]
    if(!n||!sameName(n,target.profile.n)||!involved(x,guest)&&!x.bench?.includes(guest))return conflict()
    if(!separate){
     if(seen.has(id))return fail('같은 경기는 한 명만 선택하세요.')
     const reason=linkProblem(x,guest,slot)
     if(reason)return fail(reason)
    }
    checked.push({x,guest,n});seen.add(id)
   }
   for(const {x,guest,n} of checked){
    if(separate)((x.separateGuests??={})[guest]??={})[slot]=n
    else transferGuest(x,guest,slot)
    x.rev++
   }
 }else if(a.op==='approve'&&manager){
   const m=members.find(m=>m.id===a.id&&m.status==='pending')
   if(!m||a.rev!==m.rev)return conflict()
   if(a.reject)m.status='returned'
   else{
    if(roster.some(r=>playing(r)&&r.profile.num===m.profile.num))return fail('배번이 중복돼요. 수정 요청을 보내주세요.')
    m.status='active';m.role=nat.max(3).parse(a.role);m.slot=size
   }
   m.rev++
 }else if(a.op==='bank'&&(manager||me.role===3)){
   db.bank=z.object({bank:name,owner:name,no:z.string().regex(/^[0-9][0-9 -]{2,35}$/)}).nullable().parse(a.data)
 }else if(a.op==='deleteEvent'&&manager){
   const index=games.findIndex(x=>x.id===a.id)
   if(index<0||games[index].rev!==a.rev)return conflict()
   db.lastEventId=games.reduce((max,x)=>Math.max(max,x.id),db.lastEventId||0)
   if(!games[index].scheduled&&!games[index].score&&!games[index].att)signal=['cancel',games[index]]
   games.splice(index,1)
 }else if(a.op==='leagueSchedule'&&staff){
   const rows=z.array(event).min(1).max(100).parse(a.data)
   const key=x=>JSON.stringify([x.date,x.time,x.team])
   const seen=new Set(games.filter(x=>x.kind===0).map(key))
   for(const row of rows){
    if(row.kind!==0||!z.iso.date().safeParse(row.date).success||!/^([01]\d|2[0-3]):[0-5]\d$/.test(row.time))return fail('리그 날짜와 시간을 확인해 주세요.')
    if(seen.has(key(row)))return fail(row.date+' '+row.time+' · '+row.team+' 일정이 중복됩니다.')
    seen.add(key(row))
   }
   result.id=rows.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).map(row=>addEvent(db,row,true))[0].id
 }else if(a.op==='create'&&staff){
   const created=addEvent(db,a.data,z.boolean().optional().parse(a.data?.scheduled))
   result.id=created.id
   if(!created.scheduled)signal=[created.kind===2?'practice':'game',created]
 }else{
   const x=games.find(r=>r.id===a.id),v=a.data
   if(!x)return deny()
 const hadPitching=allowedRuns(x)!==null
 const participant=z.number().int().refine(i=>i>=0?playing(roster[i])||x.line.some(r=>r[0]===i)||x.subs.some(r=>r.id===i):Object.hasOwn(x.guests||{},String(i)))
 if(a.op==='vote'){
 if(x.scheduled)return fail('아직 투표를 시작하지 않았습니다.')
 if(voteClosed(x))return fail('투표가 마감됐습니다.')
 const priorVote=x.votes[me.slot]
 if(v.vote===0||v.vote===1)delete x.ownerAttendance?.[me.slot]
 x.votes[me.slot]=nat.max(2).parse(v.vote);x.notes[me.slot]=text.parse(v.note)
 // A fresh vote supersedes only that player's old manual entry.
 if(priorVote!==v.vote&&x.att&&me.slot<x.att.length)x.att[me.slot]=null
 
 }else{
 if(a.rev!==x.rev)return conflict()
 if(a.op==='openVote'&&staff){
  if(!x.scheduled||x.score||x.att)return conflict()
  delete x.scheduled
  signal=[x.kind===2?'practice':'game',x]
 }else if(a.op==='setAttendance'){
  if(!owner)return deny()
  if(x.scheduled)return fail('투표를 먼저 시작해 주세요.')
  const changes=z.array(z.object({slot:nat,value:z.boolean().nullable()})).min(1).parse(v)
  for(const {slot,value} of changes){
   if(!playing(roster[slot])||[0,1].includes(x.votes[slot]))return conflict()
   if(value===null)delete x.ownerAttendance?.[slot]
   else (x.ownerAttendance??={})[slot]=value
  }
 }else if(a.op==='editEvent'&&staff){
  if(x.score||x.att)return fail('종료된 일정입니다.')
  const changed=event.parse({...v,kind:x.kind})
  if(!x.scheduled&&Object.keys(changed).some(k=>x[k]!==changed[k]))signal=['change',x]
  Object.assign(x,changed)
 }
 else if(x.kind===2)return deny()
 else if(a.op==='deleteRecord'){
  if(!manager)return deny()
  const id=z.number().int().parse(a.slot),kind=z.enum(['b','p']).parse(v)
  if(!hasRecord(x,id,kind))return conflict()
  const r=x.records[id]
  clearProposal(x,id,kind)
  if(kind==='b'){
   delete x.plays[id]
   delete x.oldTotals?.[id]
   if(r){r.b=null;delete r.manualOK}
  }else{
   delete x.decisions?.[id]
   if(r)r.p=null
  }
  if(r&&!r.b&&!r.p)delete x.records[id]
 }
 else if(a.op==='mom'){
  if(!director)return deny()
  if(!x.score)return fail('경기를 종료한 뒤 선정해 주세요.')
  if(v===null)delete x.mom
  else{
   if(!Number.isInteger(v))return deny()
   const candidate=v>=0?playing(roster[v]):Object.hasOwn(x.guests||{},String(v))&&
    (x.records[v]||x.plays[v]||(x.pub&&(x.line.some(([id])=>id===v)||x.subs.some(r=>r.id===v))))
   if(!candidate)return fail('선수를 다시 선택하세요.')
   if(x.mom!==v)signal=['mom',x]
   x.mom=v
  }
 }
 else if(a.op==='reviewRecord'){
  if(!director)return deny()
  const id=participant.parse(a.slot)
  const {kind,approve}=z.object({kind:z.enum(['b','p']),approve:z.boolean()}).parse(v)
  const proposal=x.pending?.[id]?.[kind]
  if(!proposal)return conflict()
  if(approve){
   if(kind==='b'&&derive(proposal).missed.length)return fail('인식할 수 없는 타석을 먼저 수정하세요.')
   accept(x,id,kind,proposal)
  }else clearProposal(x,id,kind)
 }
 else if(a.op==='record'||a.op==='playCell'){
  const id=participant.parse(a.slot),kind=a.op==='record'?'p':'b'
  if(id>=0&&!playing(roster[id]))return deny()
  if(id!==me.slot&&!(kind==='b'?staff:coach))return deny()
  const prior=x.pending?.[id]?.[kind]
  let next
  if(kind==='p'){
   if(v?.b!=null)return fail('타자 기록은 이닝별 경기 기록에서만 입력하세요.')
   next=z.array(small).min(7).max(8).parse(v?.p)
   if(next[5]>next[4]||(next[7]||0)>next[1])return fail('피안타와 피홈런, 실점과 자책점을 확인하세요.')
  }else{
   const inning=nat.min(1).max(20).parse(a.inning)
   const value=text.parse(v)
   const {unknown}=parseCell(value)
   if(unknown.length)return fail('인식하지 못한 표기입니다. '+unknown.join(', '))
   next={...(prior??x.plays[id])}
   if(value)next[inning]=value
   else delete next[inning]
  }
  const original=kind==='b'?x.plays[id]||{}:x.records[id]?.p
  if(JSON.stringify(original)===JSON.stringify(next))clearProposal(x,id,kind)
  else if(director&&!prior)accept(x,id,kind,next)
  else {
   ((x.pending??={})[id]??={})[kind]=next
   // One alert per open request, even if the batter enters several innings.
   if(!prior&&!director)signal=['approval',{id:x.id,date:x.date,time:x.time,team:x.team,slot:id,category:kind}]
  }
 }else if(a.op==='line'&&director&&!x.subs.length){
 const minimum=v.dh?10:9
 const guests=z.record(z.string().regex(/^-[1-9]\d{0,7}$/),name.max(24)).parse(v.guests||{})
 const ref=z.number().int().refine(i=>i>=0?playing(roster[i])||x.line.some(r=>r[0]===i):Object.hasOwn(guests,String(i)))
 const slots=z.array(z.tuple([ref.nullable(),nat.max(9)])).min(minimum).parse(v.slots)
 const limit=slots.length
 if(x.kind!==1&&limit!==minimum)return fail('연습경기에서만 타순을 늘릴 수 있습니다.')
 const defense=slots.filter(([,k])=>k!==9)
 if(defense.length!==9||new Set(defense.map(r=>r[1])).size!==9)return fail('수비 포지션은 각각 한 명씩 배치해 주세요.')
 const line=slots.filter(r=>r[0]!=null)
 const bench=z.array(ref).max(200).parse(v.bench||[])
 const ids=[...line.map(r=>r[0]),...bench]
 if(v.pub&&line.length!==limit||new Set(ids).size!==ids.length||v.dh&&slots[limit-1][1]!==0)return fail('중복 또는 빈 자리가 있습니다.')
 for(const [key,value] of Object.entries(x.guests||{}))if(x.pending?.[key]||x.oldTotals?.[key]||x.records[key]||x.plays[key]||+key===x.mom)guests[key]=String(value)
 for(const key of Object.keys(x.separateGuests||{}))if(guests[key]!==x.guests?.[key])delete x.separateGuests[key]
 if(!x.scheduled&&v.pub&&!x.pub)signal=['line',x]
 Object.assign(x,{line,slots,guests,bench,dh:!!v.dh,pub:!!v.pub})
 }else if(a.op==='subs'&&coach&&x.pub){
 x.subs=z.array(z.object({slot:nat.max(x.line.length-1),out:participant,id:participant,inning:nat.min(1).max(20),half:nat.max(1),kind:nat.max(3),k:nat.max(9)})).max(100).parse(v)
 if(x.dh&&x.subs.some(r=>r.slot===x.line.length-1&&r.k!==0))return fail('타순 밖의 선발 투수는 투수로 교체해 주세요.')
 }else if(a.op==='pitchOrder'&&staff){
  const allowed=moundIds(x,director||x.pub)
  if(!Array.isArray(v)||v.length<2||v.length!==allowed.size||new Set(v).size!==v.length||v.some(id=>!allowed.has(id)))return fail('해당 경기의 투수 명단을 확인하세요.')
  x.pitchOrder=v
 }else if(a.op==='decision'&&staff){
  const id=participant.parse(a.slot),d=nat.max(4).parse(v)
  if(!x.score||!x.records[id]?.p)return fail('경기 종료 후 투수 기록을 먼저 입력하세요.')
  const [us,them]=x.score
  if(d&&(d===2?us>=them:us<=them))return fail('경기 결과와 맞지 않는 투수 결정입니다.')
  x.decisions??={}
  if(d&&d!==3&&Object.entries(x.decisions).some(([k,val])=>+k!==id&&val===d))return fail('기존 투수의 결정을 먼저 해제하세요.')
  if(d)x.decisions[id]=d
  else delete x.decisions[id]
 }else if(a.op==='shrinkBoard'&&staff){
  const n=Math.max(x.board?.[0]?.length||7,...x.subs.map(r=>r.inning),...Object.values(x.plays).flatMap(row=>Object.keys(row).map(Number)))
  if(n!==v||n<=1)return fail('삭제할 마지막 이닝을 확인하세요.')
  if(Object.values(x.pending||{}).some(r=>Object.keys(r.b||{}).some(k=>+k>=n))||x.subs.some(r=>r.inning>=n)||Object.values(x.plays).some(row=>row[n])||Number(x.board?.[0]?.[n-1])>0)return fail('마지막 이닝의 득점, 교체 또는 타석 기록을 먼저 수정하세요.')
  x.board=[Array.from({length:n-1},(_,j)=>x.board?.[0]?.[j]??'–'),[]]
 }else if(a.op==='extendBoard'&&staff){
 x.board??=[[],[]]
 const n=nat.min(1).max(20).parse(v)
 while(x.board[0].length<n)x.board[0].push('–')
 }else if((a.op==='score'||a.op==='liveScore')&&staff){
 const live=a.op==='liveScore'
 if(live&&x.score)return fail('종료된 경기입니다.')
 const totals=[small.parse(v.score?.[0]),allowedRuns(x)??x.score?.[1]??x.liveScore?.[1]??0]
 if(!live&&x.score&&Math.sign(x.score[0]-x.score[1])!==Math.sign(totals[0]-totals[1])&&Object.keys(x.decisions||{}).length)return fail('승패 변경 전 투수 결정을 해제하세요.')
 if(live)x.liveScore=totals
 else {if(!x.score)signal=['score',x];delete x.scheduled;x.score=totals;delete x.liveScore}
 x.board=[z.array(count).max(20).parse(v.board?.[0]),[]]
 Object.assign(x,z.object({away:nat.max(1),err:count,other:z.array(count).length(6),win:text,loss:text}).parse(v))
 }else return deny()
 }
   if(x.kind!==2)syncRuns(x,hadPitching)
   if(x.pitchOrder){
    const eligible=moundIds(x,true)
    x.pitchOrder=x.pitchOrder.filter(id=>eligible.has(id))
   }
   x.rev++
 }
 if(upload)await store.set('photos/'+upload.key,upload.img)
 const write=await store.setJSON('club',db,previous?{onlyIfMatch:previous.etag}:{onlyIfNew:true})
 if(write.modified){
   if(signal&&notify){
    try{if((await notify(...signal))?.failed)result.pushWarning=true}
    catch{result.pushWarning=true}
   }
   if(old)try{await store.delete('photos/'+old)}catch{result.photoWarning=true}
   return json(result)
 }
 if(upload)await store.delete('photos/'+upload.key).catch(()=>{})
 }
 return conflict()
}
