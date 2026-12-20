import {z} from "zod"
const json=(x,status=200)=>Response.json(x,{status,headers:{"Cache-Control":"private, no-store"}})
const fail=(error,status=400)=>json({error},status)
const nat=z.number().int().min(0),small=nat.max(999),text=z.string().trim().max(150),name=text.min(1)
const profile=z.object({n:name.max(16),num:nat.max(99),p:nat.max(9),q:nat.max(9),e:nat.max(2),hand:nat.max(5),born:z.string().regex(/^(\d{4}-\d\d-\d\d)?$/),school:text.max(32),role:nat.max(3)})
const event=z.object({kind:nat.max(2),team:name,date:z.string().regex(/^\d{4}-\d\d-\d\d$/),time:z.string().regex(/^\d\d:\d\d$/),place:name,info:text})
const record=z.object({b:z.array(small).length(12).nullable(),p:z.array(small).length(7).nullable(),ok:z.boolean()})
const count=z.union([small,z.string().regex(/^(–|\d{1,3})$/)])
const conflict=()=>fail( '다른 팀원이 먼저 저장했습니다. 새로고침 후 다시 시도하세요.',409)
const deny=()=>fail('이 작업에 대한 권한이 없습니다.',403)
export async function serve(store,uid,ownerUID,a,photoId){
 for(let attempt=0;attempt<5;attempt++){
 const previous=await store.getWithMetadata('club',{type:'json'})
 const db=previous?.data??{members:[],games:[],bank:null}
 const {members,games}=db,me=members.find(m=>m.uid===uid)
 const roster=members.filter(m=>m.status==='active').sort((a,b)=>a.slot-b.slot)
 const size=roster.length,owner=uid===ownerUID,active=me?.status==='active'
 const director=active&&me.role===1
 const manager=owner||director,coach=manager||active&&me.role===2,staff=coach||active&&me.role===3
 const common={owner,manager,state:me?.status||'new'}
 if(photoId){
   if(!active||!roster.some(m=>m.photo===photoId))return deny()
   return json({img:await store.get('photos/'+photoId)})
 }
 if(a===undefined){
   if(!active)return json({...common,requested:me?{...me.profile,img:me.photo?await store.get('photos/'+me.photo):''}:null})
   const waiting=manager?members.filter(m=>m.status==='pending').map(({id,rev,profile:{n,num,role}})=>({id,rev,n,num,role})):[]
   const players=roster.map(m=>{
    const p={...m.profile,protected:m.uid===ownerUID,role:m.role,rev:m.rev,photoId:m.photo}
    if(!owner&&me!==m)delete p.born
    return p
   })
   for(const x of games){
    if(!director&&!x.pub){x.line=[];x.dh=false;delete x.slots;delete x.bench;x.guests=Object.fromEntries(Object.entries(x.guests||{}).filter(([id])=>x.records[id]||x.plays[id]))}
    if(!staff)x.notes={[me.slot]:x.notes[me.slot]||''}
   }
   return json({...common,players,waiting,games,me:me.slot,bank:db.bank})
 }
 let result={ok:true},upload,old
 if(a.op==='profile'){
   const p=profile.parse(a.data)
   const current=a.slot==null?me:roster[nat.parse(a.slot)]
   if(a.slot!=null&&!current)return deny()
   if(current&&current!==me){
    if(!active||!manager||current.status!=='active')return deny()
    if(current.uid===ownerUID&&p.role!==current.role)return deny()
    if(!owner)p.born=current.profile.born
   }
   if(current?.status==='active'&&current.rev!==a.rev)return conflict()
   const approved=owner||current?.status==='active'
   if(approved&&roster.some(m=>m!==current&&m.profile.num===p.num))return fail('이미 사용 중인 배번입니다.')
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
   m.status=approved?'active':'pending';m.profile=p;m.rev++
 }else if(!active)return deny()
 else if(a.op==='approve'&&manager){
   const m=members.find(m=>m.id===a.id&&m.status==='pending')
   if(!m||a.rev!==m.rev)return conflict()
   if(a.reject)m.status='returned'
   else{
    if(roster.some(r=>r.profile.num===m.profile.num))return fail('배번이 중복돼요. 수정 요청을 보내주세요.')
    m.status='active';m.role=nat.max(3).parse(a.role);m.slot=size
   }
   m.rev++
 }else if(a.op==='bank'&&(manager||me.role===3)){
   db.bank=z.object({bank:name,owner:name,no:z.string().regex(/^[0-9][0-9 -]{2,35}$/)}).nullable().parse(a.data)
 }else if(a.op==='deleteEvent'&&manager){
   const index=games.findIndex(x=>x.id===a.id)
   if(index<0||games[index].rev!==a.rev)return conflict()
   db.lastEventId=games.reduce((max,x)=>Math.max(max,x.id),db.lastEventId||0)
   games.splice(index,1)
 }else if(a.op==='create'&&staff){
   result.id=db.lastEventId=games.reduce((max,x)=>Math.max(max,x.id),db.lastEventId||0)+1
   games.push({...event.parse(a.data),id:result.id,rev:0,votes:{},notes:{},records:{},line:[],subs:[],plays:{}})
 }else{
   const x=games.find(r=>r.id===a.id),v=a.data
   if(!x)return deny()
 const participant=z.number().int().refine(i=>i>=0?i<size:Object.hasOwn(x.guests||{},String(i)))
 if(a.op==='vote'){
 if(x.score||x.kind===2&&x.att)return fail('투표가 마감됐습니다.')
 x.votes[me.slot]=nat.max(2).parse(v.vote);x.notes[me.slot]=text.parse(v.note)
 
 }else{
 if(a.rev!==x.rev)return conflict()
 if(a.op==='attend'&&staff)x.att=z.array(z.boolean()).length(size).parse(v)
 else if(x.kind===2)return deny()
 else if(a.op==='record'){
 const i=participant.parse(a.slot)
 if(!coach&&i!==me.slot)return deny()
 const rec=record.parse(v)
 if(!coach)rec.ok=false
 const b=rec.b,p=rec.p
 if(!b&&!p||b&&b[1]+b[2]+b[3]+b[4]+b[8]>b[0]||p&&p[5]>p[4])return fail('기록을 확인하세요.')
 x.records[i]=rec
 }else if(a.op==='line'&&director&&!x.subs.length){
 const minimum=v.dh?10:9
 const guests=z.record(z.string().regex(/^-[1-9]\d{0,7}$/),name.max(24)).parse(v.guests||{})
 const ref=z.number().int().refine(i=>i>=0?i<size:Object.hasOwn(guests,String(i)))
 const slots=z.array(z.tuple([ref.nullable(),nat.max(9)])).min(minimum).parse(v.slots)
 const limit=slots.length
 if(x.kind!==1&&limit!==minimum)return fail('연습경기에서만 타순을 늘릴 수 있습니다.')
 const defense=slots.filter(([,k])=>k!==9)
 if(defense.length!==9||new Set(defense.map(r=>r[1])).size!==9)return fail('수비 포지션은 각각 한 명씩 배치해 주세요.')
 const line=slots.filter(r=>r[0]!=null)
 const bench=z.array(ref).max(200).parse(v.bench||[])
 const ids=[...line.map(r=>r[0]),...bench]
 if(v.pub&&line.length!==limit||new Set(ids).size!==ids.length||v.dh&&slots[limit-1][1]!==0)return fail('중복 또는 빈 자리가 있습니다.')
 for(const [key,value] of Object.entries(x.guests||{}))if(x.records[key]||x.plays[key])guests[key]=String(value)
 Object.assign(x,{line,slots,guests,bench,dh:!!v.dh,pub:!!v.pub})
 }else if(a.op==='subs'&&coach&&x.pub){
 x.subs=z.array(z.object({slot:nat.max(x.line.length-1),out:participant,id:participant,inning:nat.min(1).max(20),half:nat.max(1),kind:nat.max(3),k:nat.max(9)})).max(100).parse(v)
 if(x.dh&&x.subs.some(r=>r.slot===x.line.length-1&&r.k!==0))return fail('타순 밖의 선발 투수는 투수로 교체해 주세요.')
 }else if(a.op==='plays'&&coach){
 x.plays=z.record(z.string().regex(/^-?\d+$/),z.record(z.string().regex(/^\d+$/),text)).parse(v.plays)
 if(v.board)x.board=z.array(z.array(count).max(20)).length(2).parse(v.board)
 }else if(a.op==='score'&&staff){
 Object.assign(x,z.object({score:z.array(small).length(2),board:z.array(z.array(count).max(20)).length(2),away:nat.max(1),err:count,other:z.array(count).length(6),win:text,loss:text}).parse(v))
 }else return deny()
 }
   x.rev++
 }
 if(upload)await store.set('photos/'+upload.key,upload.img)
 const write=await store.setJSON('club',db,previous?{onlyIfMatch:previous.etag}:{onlyIfNew:true})
 if(write.modified){
   if(old)await store.delete('photos/'+old).catch(()=>{})
   return json(result)
 }
 if(upload)await store.delete('photos/'+upload.key).catch(()=>{})
 }
 return conflict()
}
