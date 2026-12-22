const $=s=>document.querySelector(s),join=a=>a.join(''),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),paths=['M3 10L12 3l9 7v11h-7v-7h-4v7H3z','M3 5h18v16H3zM3 10h18M7 3v4m10-4v4','M12 2L2 12l10 10 10-10zM12 8l-4 4 4 4 4-4z','M4 20v-7h3v7zM11 20V5h3v15zM18 20V9h3v11z','M15 20v-2a6 6 0 0 0-12 0v2M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M16 4q6 3 0 7m1 3q5 1 5 6','M12 22Q4 14 4 10a8 8 0 1 1 16 0q0 4-8 12M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0','M4 12l5 5L20 6','M5 5l14 14M5 19L19 5','M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2','M4 12h16M12 4v16']
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>',btn=(t,a,c='btn')=>'<button type="button" class="'+c+'" onclick="'+a+'">'+t+'</button>',tabs=(arr,i,fn)=>'<div class="tabs">'+join(arr.map((t,j)=>btn(t,fn+'('+j+')',i===j?'sel':'')))+'</div>',opts=(a,v)=>join(a.map((x,i)=>'<option value="'+i+'" '+(i==v?'selected':'')+'>'+esc(x)+'</option>')),select=(a,v,fn)=>'<select onchange="'+fn+'(Number(this.value))">'+opts(a,v)+'</select>',heading=(t,b='')=>'<div class="row"><h2>'+t+'</h2>'+b+'</div>',box=s=>'<section class="box">'+s+'</section>',stats=a=>'<div class="stats">'+join(a.map(([l,v])=>'<div><div class="num">'+v+'</div><small>'+l+'</small></div>'))+'</div>',pos='투수 포수 1루수 2루수 3루수 유격수 좌익수 중견수 우익수'.split(' '),code='P C 1B 2B 3B SS LF CF RF'.split(' '),exp=['비출','중출','고출'],types=['리그경기','연습경기','팀 훈련'],menu=['홈','경기·훈련','라인업','기록실','선수단'],answers=['참석','불참','미정','미투표'],colors=['#eb3977','#534452','#f7b35d','#e7e0e5']
let db,D,P,G,M,page=0,gi=0,g,sub=0,type=0,filter=0,year='',timer,draft,photo
function say(t){clearTimeout(timer);$('#toast').textContent=t;$('#toast').hidden=false;timer=setTimeout(()=>$('#toast').hidden=true,2700)}
function modal(title,body){$('#pop').innerHTML=heading(title,btn(icon(7)+'<span style="font-size:14px">닫기</span>','closePop()',''))+body;$('#pop').showModal();$('#pop').scrollTop=0}
function closePop(){$('#pop').close()}
function go(i,j){if(page===2&&draft&&dirty&&!confirm('저장하지 않은 라인업을 닫을까요?')){render();return}if(!D||D.state!=='active')return;page=i;if(j!=null)gi=j;if(i===1){calDate=G[j]?.date||monthFocus(koreaToday().slice(0,7));gi=j??-1}sub=filter=type=0;year='';draft=null;closePop();render();window.scrollTo(0,0)}
const avatar=(p,cl='')=>p.img?'<img alt="" class="av '+cl+'" src="'+p.img+'">':p.photoId?'<club-photo class="av '+cl+'" data-id="'+esc(p.photoId)+'">'+p.num+'</club-photo>':'<span class="av '+cl+'">'+p.num+'</span>',who=i=>i<0?esc(P[i].n):P[i].num+' '+esc(P[i].n),day=x=>x.date.slice(5).replace('-','.')+' ('+'일월화수목금토'[new Date(x.date+'T12:00').getDay()]+')',match=x=>day(x)+' '+x.time+' · '+esc(x.team),list=()=>G.map((x,i)=>[x,i]).sort((a,b)=>(a[0].date+a[0].time).localeCompare(b[0].date+b[0].time)),next=()=>nextGameIndex()
function render(){
if(page===1&&G[gi]?.date!==calDate)gi=list().find(([x])=>x.date===calDate)?.[1]??-1
if(page===0||(!G[gi]&&[2,5].includes(page))||([2,5].includes(page)&&G[gi]?.kind===2))gi=next();g=G[gi];registerGuests(g?.guests);$('nav').innerHTML=join(menu.map((n,i)=>btn(icon(i)+n,'go('+i+')',(page===5?1:page)===i?'on':'')));$('#who').innerHTML=avatar(P[M])+esc(P[M].n)+' <small>⌄</small>'
let none=!G.some(x=>x.kind!==2)
$('main').innerHTML=guestBanner()+(D.manager&&D.waiting.length?box(heading('가입 신청 '+D.waiting.length+'건',btn('검토하기','review()','btn primary')))+'<br>':'')+((none&&[0,2,5].includes(page))?welcome():[home,games,lineup,records,roster,boxScore][page]())+'<footer>HAPPINESS BASEBALL CLUB　·　배방야구연합회<br>'+btn('최신 정보 불러오기','syncTeam()','pink')+'</footer>'
hideActions()
}
function home(){let a=G.filter(x=>x.score),w=a.filter(x=>x.score[0]>x.score[1]).length,l=a.filter(x=>x.score[0]<x.score[1]).length
return '<div class="grid"><div class="stack"><section class="hero"><div class="flex"><span class="chip dark">'+(g.score?'경기 종료':'다음 경기')+'</span><span class="tag">'+eventKind(g)+'</span></div><h1>Happiness<span><small>vs</small> '+esc(g.team)+'</span></h1><p>'+icon(1)+g.date.slice(0,4)+'.'+day(g)+' '+g.time+'</p><p>'+icon(5)+esc(g.place)+'</p></section>'+voteBox()+trainingCard()+recent()+box(heading('경기 일정',btn('전체 보기','go(1)','pink'))+join(list().filter(([x,i])=>i!==gi&&x.kind!==2&&!x.score).slice(0,3).map(gameRow))||'')+'</div><div class="stack">'+box(heading('선발 라인업',btn(director?'라인업 관리':'라인업 보기','go(2)','pink'))+(g.pub?diagram(g.line,g.bench||[],false):'<p class="mt muted">아직 발표 전입니다.</p>')+(g.pub&&g.line.some(r=>r[0]===M)?'<div class="mt chip wide">내 포지션　'+(outsidePitcher(g.line.findIndex(r=>r[0]===M))?'선발':(g.line.findIndex(r=>r[0]===M)+1)+'번 타자')+' · '+positions[g.line.find(r=>r[0]===M)[1]]+'</div>':''))+box(heading('팀 전적',btn('기록실','go(3)','pink'))+'<div class="mt">'+stats([['경기',a.length],['승',w],['무',a.length-w-l],['패',l],['승률',ratio(w,w+l)]])+'</div>')+box(heading('나의 기록',btn('기록 입력','recordPick()','pink'))+'<div class="mt">'+myStats(M)+'</div>')+bankCard()+'</div></div>'}
function pollResult(x,i){
 const actual=attendance(x,i)
 return actual==null?(x.votes[i]??3):actual?0:1
}
function inPoll(p,i){
 return !p.deleted&&(!p.inactive||g.votes[i]!=null||attendance(g,i)!=null)
}
function voteBox(inCalendar=false){
 const t=g.kind===2,closed=g.score||t&&g.att
 if(g.scheduled)return box(heading('일정 등록 완료','<span class="chip">투표 전</span>')+
 '<p class="mt muted">아직 참석 투표를 시작하지 않았습니다.</p>'+(staff?btn('참석 투표 시작','openVote()','btn wide primary mt'):''))
 const result=g.score&&!inCalendar?box(heading('경기 종료 · '+g.score.join(' : '),btn('내 기록 수정','record('+gi+')'))+momCard(g,true)+scoreLink()):''
 const counts=answers.map((a,i)=>P.filter((p,j)=>inPoll(p,j)&&pollResult(g,j)===i).length)
 const total=counts.reduce((s,n)=>s+n,0)
 const mine=g.ownerAttendance?.[M]
 const controls=closed?'':(mine!=null?'<p class="mt muted">관리자 입력 · '+answers[mine?0:1]+' (본인이 참석·불참을 선택하면 변경됩니다.)</p>':'')+
 '<div class="mt split">'+join(answers.slice(0,3).map((a,i)=>btn(icon([6,7,8][i])+a,'vote('+i+')','vote '+(g.votes[M]===i?'sel':''))))+'</div>'
 const edit=D.owner&&activeIds().some(i=>![0,1].includes(g.votes[i]))?btn('미투표·미정 출석 처리','attendanceEditor()','btn wide mt pink'):''
 return result+box(heading((t?'훈련':'경기')+(closed?' 투표 내역':' 참석 투표'),'<small>총 '+total+'명</small>')+controls+
 '<div class="bar">'+join(counts.map((n,i)=>'<div style="background:'+colors[i]+';width:'+100*n/(total||1)+'%"></div>'))+'</div><div class="legend">'+join(counts.map((n,i)=>btn('<i class="dot" style="background:'+colors[i]+'"></i>'+answers[i]+' <b>'+n+'</b>','voters('+i+')','')))+'</div>'+namesByVote()+edit+
 (closed?(staff?btn('참석 메모','notes()','btn wide mt'):''):remindButton(activeIds().filter(i=>g.votes[i]==null&&g.ownerAttendance?.[i]==null).length)+memoUI()))
}
function openVote(){
 if(staff&&g.scheduled&&confirm(g.date+' '+g.time+' · '+g.team+' 참석 투표를 시작하고 알림을 보낼까요?'))update('openVote',null,'참석 투표를 시작했습니다')
}
function voteSource(i){
 const raw=g.votes[i]??3
 return pollResult(g,i)===raw?'':' · '+(g.ownerAttendance?.[i]!=null?'관리자':'기존 확정')+' (원래 '+answers[raw]+')'
}
function attendanceEditor(){
 if(!D.owner||g.scheduled)return
 const ids=activeIds().filter(i=>![0,1].includes(g.votes[i]))
 const option=i=>g.ownerAttendance?.[i]==null?0:g.ownerAttendance[i]?1:2
 modal('미투표·미정 출석 처리','<p class="muted mt">'+esc(g.date)+' · '+esc(g.team)+'<br>원래 투표는 보존됩니다. 원래대로 선택하면 관리자 입력이 취소됩니다.</p>'+form(join(ids.map(i=>'<label class="full attendanceEdit"><span>'+who(i)+' · '+answers[g.votes[i]??3]+'</span><select name="a'+i+'">'+opts(['원래대로','참석','불참'],option(i))+'</select></label>'))+'<p id="error" class="pink full"></p>','출석 저장'))
 bind(data=>{
  const changes=ids.filter(i=>+data['a'+i]!==option(i)).map(slot=>({slot,value:[null,true,false][+data['a'+slot]]}))
  if(!changes.length)return closePop()
  update('setAttendance',changes,'출석 처리를 저장했습니다')
 })
}
function remindButton(n){
 if(!staff)return ''
 return n?btn(icon(8)+'미투표자 알림 보내기 · '+n+'명','previewReminder()','btn wide mt pink'):'<p class="muted mt">미투표 알림 대상이 없어요.</p>'
}
async function previewReminder(){
 if(!staff||!g||g.scheduled||busy)return
 const x=g,params={id:x.id,schedule:[x.date,x.time,x.team,x.kind]}
 modal('미투표자 알림 보내기','<p class="mt"><b>'+esc(x.team)+'</b> · '+esc(x.date)+' '+esc(x.time)+'</p><div id="reminderInfo" class="mt" role="status">발송 대상을 확인하고 있어요.</div>')
 const info=$('#reminderInfo')
 try{
  const r=await request({...params,op:'reminderPreview'})
  if(!info.isConnected||!$('#pop').open)return
  if(r.signin)throw Error('다시 로그인해 주세요.')
  info.innerHTML='<p>미투표 <b>'+r.missing+'명</b> 중 알림 수신 설정 <b class="pink">'+r.eligible+'명</b></p>'+
   '<p class="muted mt">참석·불참·미정을 선택한 팀원에게는 보내지 않아요. 발송 직전에 투표 여부를 다시 확인합니다.</p>'+
   (r.eligible?'<div class="split mt">'+btn('취소','closePop()')+'<button class="btn primary" id="manualSend">지금 보내기</button></div>':'<p class="pink mt">'+(r.missing?'미투표 알림을 켠 팀원이 없어요.':'미투표 알림 대상이 없어요.')+'</p>')
  if(!r.eligible)return
  $('#manualSend').onclick=async()=>{
   info.textContent='알림을 보내고 있어요.'
   try{
    const res=await request({...params,op:'reminderSend'})
    if(res.signin)throw Error('다시 로그인해 주세요.')
    const text=res.eligible?'미투표자 '+res.sent+'명에게 알림 발송 요청 완료'+(res.sent<res.eligible?' · '+(res.eligible-res.sent)+'명 전송 실패':''):'현재 알림을 보낼 미투표자가 없어요.'
    if(!info.isConnected||!$('#pop').open)return say(text)
    info.innerHTML='<b>'+esc(text)+'</b><p class="muted mt">기기 상태에 따라 도착이 늦어질 수 있어요. 자동 알림 일정은 그대로 유지됩니다.</p>'+btn('확인','closePop()','btn wide primary mt')
   }catch(e){if(!info.isConnected||!$('#pop').open)say(e.message);else info.textContent=e.message}
  }
 }catch(e){info.textContent=e.message}
}
function vote(i){g.notes[M]=$('#memo').value.trim();g.votes[M]=i;if(!g.subs.length&&i!==0&&g.line.some(r=>r[0]===M))g.pub=false;update('vote',{vote:i,note:g.notes[M]},answers[i]+' 선택 완료')}
function voters(i){modal(answers[i]+' 명단',join(P.map((p,j)=>inPoll(p,j)&&pollResult(g,j)===i?'<div class="list">'+who(j)+' · '+positions[p.p]+voteSource(j)+'<p class="muted">'+esc(g.notes[j])+'</p></div>':''))||'선수가 없습니다.')}
function field(line,edit){ 
 const hitters=line.flatMap(([id,k],j)=>k===9?[{id,j}]:[])
 const multi=hitters.length>1
 const show=!multi&&(edit||hitters.length===1)
 const strip=multi?'<div class="dhList" aria-label="지명타자"><b>DH</b><div>'+join(hitters.map(({id,j})=>
  btn((id==null?'선택':esc(P[id].n)),edit?'picker('+j+')':'go(2)','dhName'+(id===M?' mine':''))))+'</div></div>':''
 return (multi?'<div class="fieldGroup">':'')+'<div class="field"><svg viewBox="0 0 360 340" preserveAspectRatio="none"><path d="M180 310L6 130Q180-72 354 130Z" fill="#fbb8ce" stroke="#fff" stroke-width="3"/><path d="M180 310L67 193Q180 63 293 193Z" fill="#e78daa"/><path d="M180 303L92 213 180 126 268 213Z" fill="#ffcfde" stroke="#fff" stroke-width="3"/><circle cx="180" cy="215" r="19" fill="#ed9db5"/><path fill="#fff" d="M170 126l10-10 10 10-10 10zM82 213l10-10 10 10-10 10zM258 213l10-10 10 10-10 10z"/></svg>'+join([[50,62],[50,87],[80,65],[65,44],[20,65],[35,44],[16,28],[50,15],[84,28],...[...(show?[[81,87]]:[])]].map(([x,y],i)=>{let id=line.find(r=>r[1]===i)?.[0];return '<button class="spot '+(id===M?'mine':'')+'" style="left:'+x+'%;top:'+y+'%" onclick="'+(edit?'place('+i+')':'go(2)')+'"><b>'+codes[i]+'</b><span>'+ (id!=null?esc(P[id].n):(edit?'+ ':'')+positions[i])+'</span></button>'}))+'</div>'+(multi?strip+'</div>':'')
}
function changeGame(i){go(page,i)}
const inp=(l,k,v='',ty='text',extra='required')=>'<label>'+l+'<input name="'+k+'" type="'+ty+'" value="'+esc(v)+'" '+extra+'></label>',choice=(l,k,a,v)=>'<label>'+l+'<select name="'+k+'">'+opts(a,v)+'</select></label>',form=(s,t='저장')=>'<form class="form">'+s+'<button class="btn primary full">'+t+'</button></form>',bind=f=>$('#pop form').onsubmit=e=>{e.preventDefault();f(Object.fromEntries(new FormData(e.target)))}
function sortPlayers(i){filter=i;render()}
const activeIds=()=>P.flatMap((p,i)=>p.inactive?[]:[i])
const canRemove=i=>D.manager&&i!==M&&!P[i].protected&&!P[i].deleted&&(D.owner||P[i].role!==1)
function formerPlayers(){
 const rows=P.flatMap((p,i)=>p.inactive&&!p.deleted?['<div class="list"><b>'+who(i)+'</b> · '+roles[p.role]+(canRemove(i)?memberButtons(i):'<p>최고 관리자만 관리할 수 있습니다.</p>')+'</div>']:[])
 modal('탈퇴 선수 관리',join(rows)||'<p class="mt">탈퇴한 선수가 없습니다.</p>')
}
function memberButtons(i){
 if(!canRemove(i))return ''
 const primary=P[i].inactive?'복귀 처리':'탈퇴 처리'
 return '<div class="split mt">'+btn(primary,'membership('+i+',false)')+btn('완전 삭제','membership('+i+',true)','btn pink')+'</div>'
}
function membership(i,purge){
 if(!canRemove(i))return
 const p=P[i],restore=!purge&&p.inactive,op=purge?'purge':restore?'restore':'retire'
 const title=purge?'완전 삭제':restore?'복귀 처리':'탈퇴 처리'
 const hint=purge?'팀 프로필, 사진, 투표, 출석과 개인 기록이 지워집니다. 경기 점수와 다른 선수 기록은 남습니다. 구글 계정과 로그인 인증 정보는 삭제되지 않습니다. 되돌릴 수 없습니다.':restore?'같은 계정과 기존 직책으로 복귀합니다. 배번이 겹치면 새 번호를 입력하세요.':'지금부터 팀 접근과 투표를 막고 현역 명단에서 제외합니다. 프로필과 과거 기록은 남으며 복귀할 수 있습니다.'
 const extra=!p.inactive&&!restore?'<p class="full muted">예정 경기 선발에 포함돼 있으면 자리가 비고 감독이 라인업을 다시 확정해야 합니다.</p>':''
 const field=purge?'<div class="full">'+inp('확인을 위해 선수 이름 입력','confirm','','text','required autocomplete="off"')+'</div>':restore?'<div class="full">'+inp('복귀 배번','num',p.num,'number','required min=0 max=99')+'</div>':''
 modal(title,form('<h3 class="full">'+who(i)+' · '+roles[p.role]+'</h3><p class="full">'+hint+'</p>'+extra+field+'<p class="pink full" id="error"></p>',purge?'영구 삭제':title+' 확인'))
 bind(x=>{
  if(purge&&x.confirm.trim()!==p.n)return $('#error').textContent='이름이 일치하지 않습니다.'
  send({op,slot:i,rev:p.rev,...(purge?{confirm:x.confirm.trim()}:restore?{num:+x.num}:{})},title+' 완료')
 })
}
function profile(i){let p=P[i];if(p.deleted)return say('삭제된 선수입니다.');if(p.inactive)return modal(who(i),'<p class="mt">탈퇴 선수</p>'+myStats(i)+memberButtons(i));modal(who(i),'<center>'+avatar(p,'photo')+badge(p)+'<p>'+playerPositions(p)+'</p><p>'+esc(p.school||'고교 미등록')+' · '+exp[p.e]+' · '+hands[p.hand]+'</p></center><div class="mt">'+myStats(i)+'</div>'+(D.manager||i===M?btn('선수 정보 수정','edit('+i+')','btn wide mt'):'')+memberButtons(i))}
const hands=['우투우타','우투좌타','좌투좌타','좌투우타','우투양타','좌투양타']
function edit(i){let p=P[i]||D.requested||{n:'',num:'',q:9};photo=undefined;modal(i==null?'선수 등록':'선수 정보 수정',form('<center class="full"><div id="preview">'+((p.img||p.photoId)?avatar(p,'photo'):'<span class="av photo">H</span>')+'</div><label class="btn mt" style="display:inline-block;cursor:pointer">사진 선택<input type="file" accept="image/*" style="display:none" onchange="readPhoto(this)"></label> '+btn('사진 삭제',"photo='';$('#preview').innerHTML='사진 없음'",'btn')+'</center>'+inp('이름','n',p.n,'text','required maxlength=16')+inp('배번','num',p.num,'number','required min=0 max=99')+(i!=null&&i!==M&&!D.owner?'<input type=hidden name=born value=""><span class=muted>생년월일 비공개</span>':inp('생년월일','born',p.born,'date',''))+inp('출신 고교','school',p.school,'text','maxlength=32 placeholder="○○고등학교"')+'<div class="full"><label>선출 여부</label><div class="split mt">'+join(exp.map((a,k)=>'<label class="vote flex" style="justify-content:center"><input type="radio" style="width:18px;height:18px;margin:0;accent-color:#db2165" name="e" value="'+k+'" '+((p.e||0)===k?'checked':'')+'>'+a+'</label>'))+'</div></div>'+(i==null||D.manager&&(D.owner||!p.protected&&(p.role!==1||i===M))?choice(D.manager?'직책':'희망 직책','role',roles,p.role||0):'<input type="hidden" name="role" value="'+p.role+'">')+choice('주 포지션','p',positions,p.p)+choice('부 포지션','q',pos.concat('없음'),p.q)+choice('투타','hand',hands,p.hand)+'<p class="muted">생년월일은 본인과 최고 관리자만 확인합니다.</p><p class="muted full">희망 직책은 승인 후 적용됩니다. 감독만 라인업을 작성하고 확정할 수 있습니다.</p><div class="full pink" id="error"></div>',i==null?(D.owner?'등록하고 시작하기':'가입 신청'):'수정 완료'));bind(x=>{if(!x.n.trim()||P.some((r,j)=>!r.inactive&&j!==i&&r.num===+x.num))return $('#error').textContent='이름과 배번 중복 여부를 확인해주세요.';for(let k of ['num','p','q','e','hand','role'])x[k]=+x[k];if(i!=null&&x.role!==p.role&&x.role===1&&!confirm('감독은 라인업 작성, 가입 승인, 직책 변경, 팀 계좌와 모든 경기 기록을 관리할 수 있습니다. 감독으로 지정할까요?'))return;if(photo!==undefined)x.img=photo;send({op:'profile',slot:i,rev:p.rev,data:x},'선수 정보 저장 완료')})}
async function readPhoto(el){let file=el.files[0];if(!file)return;let submit=el.form.querySelector("button:not([type])");submit.disabled=true;try{let im=new Image();im.src=URL.createObjectURL(file);await im.decode();URL.revokeObjectURL(im.src);if(!el.isConnected)return;let c=document.createElement('canvas'),s=Math.min(im.width,im.height);c.width=c.height=400;c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,400,400);photo=c.toDataURL('image/jpeg',.85);$('#preview').innerHTML=avatar({img:photo},'photo')}catch(e){if($('#error'))$('#error').textContent='사진을 읽지 못했습니다. JPG 또는 PNG를 선택해주세요.'}finally{submit.disabled=false}}
const ratio=(a,b)=>b?(a/b).toFixed(3).replace(/^0\./,'.'):'–',table=(h,rows)=>'<div class="scroll mt"><table><thead><tr>'+join(h.map(x=>'<th>'+x+'</th>'))+'</tr></thead><tbody>'+join(rows.map(r=>'<tr>'+join(r.map(x=>'<td>'+x+'</td>'))+'</tr>'))+'</tbody></table></div>',bat=['타수','1루타','2루타','3루타','홈런','타점','볼넷','사구','삼진','도루','희생플라이','득점'],pit=['아웃 수','피안타','볼넷','탈삼진','실점','자책점','사구','피홈런']
// A legacy, explicitly recorded attendance takes precedence over the old RSVP.
function attendance(x,i){
 const vote=x.votes[i]
 if(x.scheduled)return null
 return x.ownerAttendance?.[i]??x.att?.[i]??(vote===0?true:vote===1?false:null)
}
function aggregate(i,games=G){let b=bat.map(()=>0),p=pit.map(()=>0),dec=[0,0,0,0],ab=0,ap=0,att=0,total=0
for(let x of games){const present=attendance(x,i);if(present!=null){total++;if(present)att++}let r=x.records[i];if(!r)continue;if(r.b&&(r.auto||(r.manualOK??r.ok))){ab++;b=b.map((v,k)=>v+r.b[k])}if(r.p&&r.ok){ap++;if(x.score&&x.decisions?.[i])dec[x.decisions[i]-1]++;p=p.map((v,k)=>v+(r.p[k]||0))}}
let [a,s,d,t,h,r,w,hp,k,sb,sf]=b,H=s+d+t+h,ob=ratio(H+w+hp,a+w+hp+sf),sl=ratio(H+d+2*t+3*h,a)
return {b,p,dec,ab,ap,att,total,H,a,h,r,avg:ratio(H,a),ob,sl,ops:a?( (H+w+hp)/(a+w+hp+sf)+(H+d+2*t+3*h)/a).toFixed(3):'–',sb,inn:Math.floor(p[0]/3)+['','⅓','⅔'][p[0]%3],era:p[0]?(p[5]*27/p[0]).toFixed(2):'–',whip:p[0]?((p[1]+p[2])*3/p[0]).toFixed(2):'–',ks:p[3]}}
function myStats(i){let a=aggregate(i);return '<b>타자</b>'+stats([['출석',a.att+'회'],['타율',a.avg],['안타',a.H],['홈런',a.h],['타점',a.r]])+'<div class="mt"><b>투수</b></div>'+stats([['등판',a.ap],['ERA',a.era],['이닝',a.inn],['탈삼진',a.ks],['WHIP',a.whip]])+'<p class="muted mt">'+a.dec.map((v,j)=>v+['승','패','홀드','세이브'][j]).join(' · ')+'</p>'}
function crown(rank){
 if(rank>3)return ''
 const [fill,edge]=[['#ffc936','#a96800'],['#c9d6e4','#697991'],['#e89b63','#924c27']][rank-1]
 return '<svg aria-hidden="true" class="crown" viewBox="0 0 28 24" fill="'+fill+'" stroke="'+edge+'" stroke-width="1.35" stroke-linejoin="round"><path d="M2 7l7 5 5-9 5 9 7-5-3 12H5Z"/><rect x="5" y="19" width="18" height="3" rx="1.3"/><circle cx="2.5" cy="6" r="1.7"/><circle cx="14" cy="3" r="1.7"/><circle cx="25.5" cy="6" r="1.7"/><path d="M14 11l2 3-2 2-2-2z" fill="white" stroke="none"/></svg>'
}
const battingHeads=['순위','선수','경기','타율','타수','안타','2루타','3루타','홈런','타점','볼넷','사구','삼진','도루','출루율','장타율','OPS']
const rankHeads=[battingHeads,['순위','선수','등판','ERA','이닝','승','패','홀드','세이브','탈삼진','피안타','피홈런','볼넷','사구','실점','자책점','WHIP'],['순위','선수','전체 출석률','경기 출석률','훈련 출석률','경기 출석','훈련 출석']]
// Column indices refer to the data before the rank cell is added.
const rankColumns=[2,2,1]
function lowFirst(mode,column){
 return mode===1&&(column===2||column===15)
}
function sortRecords(column){
 const mode=type===3?2:sub
 if(!Number.isInteger(column)||column<1||column>=rankHeads[mode].length-1)return
 const left=$('#statRanks').scrollLeft
 rankColumns[mode]=column
 render()
 const panel=$('#statRanks')
 if(!panel)return
 panel.scrollLeft=left
 panel.querySelector('[aria-sort] button')?.focus({preventScroll:true})
}
function rankTable(rows,mode){
 const heads=rankHeads[mode],active=rankColumns[mode]+1
 const low=lowFirst(mode,active-1),direction=low?'ascending':'descending'
 const head=heads.map((label,j)=>{
  if(j<2)return '<th scope="col">'+label+'</th>'
  return '<th scope="col"'+(j===active?' aria-sort="'+direction+'"':'')+'>'+
   btn(label,'sortRecords('+(j-1)+')','statSort')+'</th>'
 })
 const body=rows.map(row=>'<tr>'+join(row.map((v,j)=>{
  // Keep the exact out count until after sorting, then display partial innings.
  const display=mode===2&&j>=2&&j<=4&&v!=='–'?Number((v*100).toFixed(2))+'%':mode===2&&j>=5?v+'회':mode===1&&j===4?Math.floor(v/3)+['','⅓','⅔'][v%3]:v
  return '<td'+(j===active?' class="rankValue"':'')+'>'+display+'</td>'
 }))+'</tr>')
 return '<p class="mt muted" aria-live="polite"><b class="pink">'+heads[active]+' 순위</b> · '+(low?'낮은':'높은')+' 순</p>'+
  '<div id="statRanks" class="scroll mt"><table><thead><tr>'+join(head)+'</tr></thead><tbody>'+join(body)+'</tbody></table></div>'
}
function rankRows(rows,mode,column=2){
 const direction=lowFirst(mode,column)?1:-1
 const score=r=>r[column]==='–'?Infinity:Number(r[column])*direction
 rows.sort((a,b)=>score(a)-score(b))
 let place=0,prev=null
 return rows.map((row,i)=>{
  const v=score(row)
  if(v!==prev)place=i+1
  prev=v
  return [Number.isFinite(v)?'<span class="place">'+crown(place)+place+'위</span>':'–',...row]
 })
}
function attendanceSummary(events,i,raw=false){
 let games=0,practice=0,gYes=0,pYes=0
 for(const x of events){
  const present=attendance(x,i)
  if(present==null)continue
  if(x.kind===2){practice++;if(present)pYes++}
  else{games++;if(present)gYes++}
 }
 const rate=(yes,n)=>n?(raw?yes/n:Math.round(100*yes/n)+'%'):'–'
 return {gYes,pYes,answered:games+practice,overall:rate(gYes+pYes,games+practice),gameRate:rate(gYes,games),practiceRate:rate(pYes,practice)}
}
function attendanceView(){
 const events=G.filter(x=>!x.scheduled&&(!year||x.date.startsWith(year)))
 const practice=events.filter(x=>x.kind===2).length,games=events.length-practice
 const rows=[]
 P.forEach((p,i)=>{
  if(p.deleted)return
  const a=attendanceSummary(events,i,true)
  if(p.inactive&&!a.answered)return
  rows.push([btn(esc(p.n),'profile('+i+')',''),a.overall,a.gameRate,a.practiceRate,a.gYes,a.pYes])
 })
 const totals='<div class="attTotals"><b>경기 '+games+'회</b><b>훈련 '+practice+'회</b></div>'
 return '<section class="mt"><h3>경기·훈련 출석부</h3>'+totals+
 (rows.length?rankTable(rankRows(rows,2,rankColumns[2]),2):'')+
 '<p class="muted mt">항목을 눌러 순위를 바꿀 수 있어요. 경기에는 리그와 연습경기가 포함됩니다. 출석률은 참석 ÷ (참석 + 불참)으로 계산합니다. 투표 전 일정과 미정·미투표는 제외하며 관리자 처리 내역은 반영됩니다.</p></section>'
}
function records(){let years=[...new Set(G.map(x=>x.date.slice(0,4)))],games=G.filter(x=>(!type||x.kind===type-1)&&(!year||x.date.startsWith(year))),rows=[]
if(type!==3)P.forEach((p,i)=>{if(p.deleted)return;let a=aggregate(i,games),n=btn(esc(p.n),'profile('+i+')','');if(sub===0&&a.ab)rows.push([n,a.ab,a.avg,a.a,a.H,a.b[2],a.b[3],a.h,a.r,a.b[6],a.b[7],a.b[8],a.sb,a.ob,a.sl,a.ops]);if(sub===1&&a.ap)rows.push([n,a.ap,a.era,a.p[0],...a.dec,a.ks,a.p[1],a.p[7],a.p[2],a.p[6],a.p[4],a.p[5],a.whip])})
rows=rankRows(rows,sub,rankColumns[sub])
return '<div class="stack">'+heading('기록실',type===3?'':btn(icon(9)+'내 기록 입력','recordPick()','btn primary'))+(type===3?'':pendingPanel(games))+box('<div class="row wrap">'+tabs(['전체','리그경기','연습경기','출석부'],type,'setType')+'<div><select onchange="year=this.value;render()"><option value="">통산</option>'+join(years.map(y=>'<option '+(year===y?'selected':'')+'>'+y+'</option>'))+'</select></div></div><div class="mt">'+(type===3?'':tabs(['타자','투수'],sub,'setSub'))+'</div>'+(type===3?attendanceView():(rows.length?rankTable(rows,sub):'<p class="mt">해당 기록이 없습니다.</p>')+'<p class="mt muted">'+(sub===0?'항목을 누르면 높은 순으로 정렬됩니다. 동률은 공동 순위입니다.':'항목을 누르면 순위가 바뀝니다. ERA는 9이닝 기준이며 동률은 공동 순위입니다.')+'</p>'))+(type===3?practiceList():recent(true))+'</div>'}
function setType(i){type=i;render()}function setSub(i){if(type===3||![0,1].includes(i))return;sub=i;render()}
function pendingPanel(games){
 const items=[]
 for(const x of games){
  for(const [id,row] of Object.entries(x.pending||{})){
   if(!staff&&+id!==M)continue
   const name=id<0?esc(x.guests?.[id]):who(+id)
   for(const kind of ['b','p'])if(row[kind]){
    const title=(kind==='b'?'타격':'투구')+' · '+name
    items.push(btn('<span>'+title+'<small>'+esc(x.date)+' · '+esc(x.team)+'</small></span><strong>'+(director?'검토':'보기')+'</strong>','checkRecord('+G.indexOf(x)+','+id+','+(kind==='p'?1:0)+')','pendingItem'))
   }
  }
 }
 if(!items.length)return ''
 return box(heading('감독 승인 대기 중','<span class="pink">'+items.length+'건</span>')+'<p class="muted mt">승인 전까지 기존 성적이 유지됩니다.</p>'+join(items))
}
function checkRecord(j,id,pitch){
 const x=G[j],kind=pitch?'p':'b',row=x.pending[id]
 const name=id<0?esc(x.guests[id]):who(id)
 const labels=pitch?pit:bat
 const values=a=>a?labels.map((l,i)=>l+' '+(a[i]??0)).join(' · '):'없음'
 const lines=a=>join(Object.entries(a||{}).map(([n,v])=>'<p><b>'+n+'회</b>　'+esc(v).replaceAll('\n',' / ')+'</p>'))
 const old=x.records[id]?.[kind]
 modal((pitch?'투구':'타격')+' · '+name,'<p class="muted mt">'+match(x)+'</p><div class="autoBat mt"><b>감독 승인 대기 중</b>'+
 (pitch?'':lines(row.b))+'<p>'+values(pitch?row.p:row.summary)+'</p></div>'+
 (old?'<p class="mt"><b>현재 반영된 기록</b></p>'+(pitch?'':lines(x.plays[id]))+'<p class="muted">'+values(old)+'</p>':'')+
 '<p id="error" class="pink"></p>'+
 (director?'<div class="split mt">'+btn('반려','decideRecord(false)')+btn('승인','decideRecord(true)','btn primary')+'</div>':'')+
 btn('박스스코어 보기','go(5,'+j+')','btn wide mt'))
 window.decideRecord=approve=>{
  if(!approve&&!confirm('제출본을 반려하면 대기 중인 내용이 삭제됩니다. 기존 승인 기록은 유지됩니다.'))return
  send({op:'reviewRecord',slot:id,id:x.id,rev:x.rev,data:{kind,approve}},approve?'기록을 승인했습니다':'반려했습니다')
 }
}
function recordPick(){
 modal('기록할 경기 선택',join(list().filter(([x])=>x.kind!==2).reverse().map(([x,i])=>btn(x.date.slice(0,4)+'.'+match(x)+(x.pending?.[M]?' · 감독 승인 대기 중':''),'record('+i+')','btn wide mt')))||'등록된 경기가 없습니다.')
}
function myInnings(j,id){
 go(5,j)
 const old=g.records[id],totals=old?.b&&!old.auto?old.b:g.oldTotals?.[id]
 modal(who(id)+' · 이닝별 경기 기록','<p class="muted mt">'+match(g)+'</p>'+
 (totals?'<p class="autoBat mt">기존 수기 합계 · '+bat.map((l,i)=>l+' '+totals[i]).join(' · ')+'</p>':'')+
 join(arr(inns()).map(n=>btn(n+1+'회　'+esc((g.pending?.[id]?.b??g.plays[id])?.[n+1]||'＋'),'playForm('+id+','+(n+1)+')','btn wide mt'))))
 recordDeleteAction(g,id,'b')
}
function pickPitcher(){
 if(!coach)return record(gi,M,true,1)
 const ids=[...new Set([M,...appearances().map(r=>r.id),...activeIds(),...Object.keys(g.guests||{}).map(Number)])].filter(i=>P[i]&&!P[i].inactive)
 modal('투수 기록 입력','<p class="muted mt">'+match(g)+'</p>'+join(ids.map(i=>btn(who(i)+(i===M?' (나)':'')+(g.records[i]?.p?' · 수정':' · 입력'),'record('+gi+','+i+',true,1)','btn wide mt'))))
}
function record(j,i=M,back=page===5,mode){
 if(P[i]?.inactive)return say('현재 활동 중인 선수만 기록을 입력할 수 있어요.')
 if(!(mode===0?staff:coach)&&i<0)return say('이 경기에서 직접 입력한 선수입니다')
 if(!(mode===0?staff:coach)&&i!==M)return profile(i)
 const x=G[j],r=x.records[i]||{},intro='<p class="muted mt">'+match(x)+'</p>'
 if(mode==null){
  modal(who(i)+' · 기록 선택',intro+btn('이닝별 경기 기록','record('+j+','+i+','+back+',0)','btn wide mt')+btn('투수 기록','record('+j+','+i+','+back+',1)','btn wide mt'))
  return
 }
 const pitch=mode===1,key=pitch?'p':'b',labels=pitch?pit:bat,title=who(i)+(pitch?' · 투수 기록':' · 타자 기록')
 if(!pitch){
  if(!staff&&i!==M)return profile(i)
  return myInnings(j,i)
 }
 const pending=x.pending?.[i]?.p
 const values=pending||r.p||[]
 const fields=join(pit.map((l,k)=>inp(l,'p'+k,values[k]??0,'number','min=0 max=999 required')))
 modal(title,intro+'<p class="mt">1이닝은 아웃 3개입니다. 2⅓이닝은 7을 입력하세요.</p><p class="muted mt">승인된 실점 합계가 상대 점수입니다. 승패가 바뀌면 투수 결정을 다시 지정하세요.</p>'+
 (pending?'<p class="pink mt">감독 승인 대기 중 · 제출한 기록을 수정합니다.</p>':'')+
 form(fields+'<div id="error" class="full pink"></div>',director&&!pending?'저장 및 승인':director?'대기 기록 수정':'감독 승인 요청'))
 recordDeleteAction(x,i,'p')
 bind(v=>{
  const p=pit.map((_,k)=>+v['p'+k])
  if(p[7]>p[1]||p[5]>p[4])return $('#error').textContent='피안타와 피홈런, 실점과 자책점을 확인하세요.'
  send({op:'record',slot:i,id:x.id,rev:x.rev,data:{p}},director&&!pending?'기록을 승인했습니다':'제출 내용을 저장했습니다',()=>{page=back?5:3;gi=j})
 })
}
const roles=['팀원','감독','주장','총무'],positions=pos.concat('지명타자'),codes=code.concat('DH'),groups=['전체','투수','포수','내야수','외야수','지명타자']
const badge=p=>p.role?'<span class="badge role'+p.role+'">'+['','★','C','₩'][p.role]+' '+roles[p.role]+'</span>':''
function playerPositions(p){
 return '<span class="posPair"><span><b>주</b> '+positions[p.p]+'</span><span><b>부</b> '+(pos[p.q]||'없음')+'</span></span>'
}
function guestBanner(){
 if(!D.manager||![0,4].includes(page))return ''
 const count=(D.links||[]).filter(r=>!r.separate&&!r.blocked).length
 if(!count&&page!==4)return ''
 return box(heading('임시 선수 기록',btn('기록 연결','guestList()','btn primary'))+
 '<p class="muted mt">'+(count?'이름이 같은 선수의 기록이 있어요. 경기와 배번을 확인하세요.':'가입 승인 후 이름이 같은 임시 선수 기록을 확인할 수 있어요.')+'</p>')+'<br>'
}
function guestList(){
 if(!D.manager)return
 const ids=[...new Set((D.links||[]).map(r=>r.slot))]
 modal('임시 선수 기록 연결','<p class="muted mt">기록을 받을 정식 선수를 배번으로 확인하세요. 동명이인은 각각 표시됩니다.</p>'+
 (join(ids.map(i=>{
  const rows=D.links.filter(r=>r.slot===i)
  return btn(who(i)+' · '+new Set(rows.map(r=>r.id)).size+'경기 확인','guestReview('+i+')','btn wide mt')
 }))||'<p class="mt">이름이 일치하는 기록이 없습니다.</p>'))
}
function guestReview(slot){
 if(!D.manager)return
 const target=P[slot]
 const rows=D.links.filter(r=>r.slot===slot).map(r=>({...r,x:G.find(x=>x.id===r.id)})).sort((a,b)=>b.x.date.localeCompare(a.x.date))
 const cards=rows.map(({guest,n,x,blocked,reason,separate},j)=>{
  const r=x.records[guest],b=r?.b,p=r?.p
  const details=[b&&b[0]+'타수 '+(b[1]+b[2]+b[3]+b[4])+'안타 '+b[5]+'타점',
   p&&Math.floor(p[0]/3)+['','⅓','⅔'][p[0]%3]+'이닝 '+p[3]+'탈삼진',
   x.decisions?.[guest]&&decisions[x.decisions[guest]],x.mom===guest&&'MOM',
   x.subs.some(s=>s.id===guest||s.out===guest)&&'선수 교체',x.unparsed?.[guest]&&'이닝 표기 확인',x.pending?.[guest]&&'승인 대기'].filter(Boolean)
  return '<label class="linkGame"><input type="checkbox" value="'+j+'" '+(blocked?'disabled':'')+'><span><b>'+esc(x.date)+' · '+esc(x.team)+'</b><small>'+esc(n)+' · '+(details.join(' · ')||'명단 기록')+'</small>'+
  (blocked?'<small class="pink">'+esc(reason||'같은 경기의 중복 기록을 확인하세요.')+'</small>':separate?'<small>별도 선수로 유지 중</small>':'')+'</span></label>'
 })
 modal('기록 연결 · '+who(slot),'<p class="muted mt">본인이 맞는 경기만 선택하세요. 이미 정식 선수가 라인업에 있으면 해당 자리는 유지하고 임시 기록을 연결합니다. 연결 후에는 직접 되돌릴 수 없습니다.</p>'+join(cards)+
 '<p class="pink" id="error"></p>'+btn('선택한 기록 연결','applyGuest(false)','btn wide primary mt')+btn('별도 선수로 유지','applyGuest(true)','btn wide mt')+btn('선수 다시 선택','guestList()','btn wide mt'))
 window.applyGuest=separate=>{
  const selected=Array.from(document.querySelectorAll('#pop input:checked'),el=>rows[+el.value])
  if(!selected.length)return $('#error').textContent='경기를 선택하세요.'
  if(!separate&&new Set(selected.map(r=>r.id)).size!==selected.length)return $('#error').textContent='같은 경기는 한 명만 선택하세요.'
  if(!confirm(target.num+'번 '+target.n+' 선수와 '+selected.length+'건의 기록을 '+(separate?'별도로 유지할까요?':'연결할까요? 연결 후에는 직접 되돌릴 수 없습니다.')))return
  send({op:'linkGuest',slot,rev:target.rev,separate,data:selected.map(({x,guest})=>({id:x.id,rev:x.rev,guest}))},separate?'별도 선수로 유지합니다':'선수 기록을 연결했습니다',()=>page=4)
 }
}
function roster(){
 return '<div class="stack">'+heading('선수단 <span class="pink">'+activeIds().length+'</span>',btn('내 정보 수정','edit(M)','btn primary'))+(D.manager?btn('탈퇴 선수 관리','formerPlayers()','btn wide'):'')+tabs(groups,filter,'sortPlayers')+join(groups.map((title,j)=>{
 if(!j||filter&&filter!==j)return ''
 let ids=activeIds().filter(i=>[1,2,3,3,3,3,4,4,4,5][P[i].p]===j).sort((a,b)=>P[a].p-P[b].p||P[a].num-P[b].num)
 if(!ids.length&&!filter)return ''
 return '<section>'+heading(title+' <small>'+ids.length+'명</small>')+'<div class="cards mt">'+(join(ids.map(i=>{let p=P[i];return btn(avatar(p)+'<h3>'+who(i)+'</h3>'+badge(p)+playerPositions(p)+'<small>'+exp[p.e]+' · '+esc(p.school||'출신 고교 미등록')+'</small>','profile('+i+')','box')}))||'등록된 선수가 없습니다.')+'</div></section>'})) +bankCard()+'</div>'
}
function memoUI(){return '<div class="mt"><label>참석 메모 <small>(선택)</small><input id="memo" maxlength="120" value="'+esc(g.notes[M])+'" placeholder="예) 10시 도착 예정, 가족 일정으로 불참"></label><div class="row mt">'+btn('전체 메모 보기','notes()','pink')+btn('메모 저장','keepMemo()')+'</div></div>'}
function keepMemo(){if(g.votes[M]==null||g.votes[M]===3)return say('참석·불참·미정을 먼저 선택하세요');vote(g.votes[M])}
function notes(){modal('참석 메모',join(P.map((p,i)=>g.notes[i]?'<div class="list"><b>'+who(i)+' · '+answers[g.votes[i]]+'</b><p>'+esc(g.notes[i])+'</p></div>':''))||'등록된 메모가 없습니다.')}
function bankCard(){let b=D.bank;return box(heading('팀 계좌',btn(b?'수정':'계좌 등록','bankForm()','pink'))+(b?'<p class="mt">'+esc(b.bank)+' · '+esc(b.owner)+'</p><div class="row"><b>'+esc(b.no)+'</b>'+btn('복사','copyBank()')+'</div>':'<p class="muted mt">회비를 보낼 계좌를 등록해 주세요.</p>'))}
async function copyBank(){try{await navigator.clipboard.writeText(D.bank.no);say('계좌번호를 복사했습니다')}catch{modal('길게 눌러 복사',esc(D.bank.no))}}
function bankForm(){let b=D.bank||{};modal('팀 계좌 등록',form(inp('은행명','bank',b.bank)+inp('예금주','owner',b.owner)+'<div class="full">'+inp('계좌번호','no',b.no,'tel','required pattern="[0-9][0-9 \\-]{2,35}"')+'</div><small class="full">승인된 팀원이 계좌 정보를 볼 수 있습니다.</small>')+(D.bank?btn('계좌 삭제','deleteBank()','btn wide mt'):''));bind(x=>{D.bank=x;closePop();send({op:'bank',data:x},'팀 계좌 저장 완료')})}
function deleteBank(){if(confirm('등록된 팀 계좌를 삭제할까요?')){delete D.bank;closePop();send({op:'bank',data:null},'삭제했습니다')}}
function recent(all=false){let done=list().filter(([x])=>x.score&&(!all||(!type||x.kind===type-1)&&(!year||x.date.startsWith(year)))).reverse()
 return done.length?box(heading(all?'경기별 박스스코어':'최근 경기')+join(done.slice(0,all?done.length:1).map(([x,i])=>btn('<span style="text-align:left"><small>'+day(x)+' · '+eventKind(x)+'</small><br>vs '+esc(x.team)+'</span><b class="num">'+x.score.join(' : ')+'</b><span class="chip">박스스코어</span>','go(5,'+i+')','row list wide')+(!all&&g?.id===x.id?'':momCard(x,false))))):''}
function scoreLink(){return btn(g.score?'박스스코어 · 타자·투수 기록 수정':'박스스코어 · 선수 교체','go(5)','btn wide mt')}
let dh=false
let reserves=[],guests={},dirty=false
function registerGuests(set){
 for(let key of Object.keys(P))if(+key<0)delete P[key]
 for(let [key,n] of Object.entries(set||{}))P[key]={n,num:'–',p:0}
}
function namesByVote(){
 return '<div class="responses">'+join(answers.map((label,k)=>{
 let names=P.map((p,i)=>inPoll(p,i)&&pollResult(g,i)===k?'<span><small>'+p.num+'</small> '+esc(p.n)+voteSource(i)+'</span>':'').filter(Boolean)
 return '<div><b><i class="dot" style="background:'+colors[k]+'"></i>'+label+' '+names.length+'</b><div>'+(names.join(' ')||'<small>없음</small>')+'</div></div>'
 }))+'</div>'
}
function completeSlots(a,useDH){
 const slots=a.map(r=>r.slice())
 const ks=useDH?[7,5,1,2,4,6,8,3,9,0]:[7,5,1,2,4,6,8,3,0]
 for(let k of ks)if(!slots.some(r=>r[1]===k))slots.push([null,k])
 if(useDH)slots.sort((a,b)=>(a[1]===0)-(b[1]===0))
 return slots
}
function waiting(line,manual){
 return [...new Set([...manual,...activeIds().filter(i=>attendance(g,i))])].filter(i=>P[i]&&!line.some(r=>r[0]===i)&&!g.subs.some(r=>r.id===i))
}
// dh means the pitcher is outside the order. Extra practice hitters also use position 9.
function outsidePitcher(j){return !!g.dh&&j===g.line.length-1}
function batCount(){return draft.length-Number(dh)}
function separatePitcher(j){return dh&&j===draft.length-1}
function diagram(line,bench,edit){
 const list=waiting(line,bench)
 return '<div class="diagram">'+field(line,edit)+'<aside><h3>타자 라인업</h3><div class="batrow bathead"><span title="타순">순</span><span>배번</span><span>이름</span><span>수비</span></div>'+join(line.filter(([,k])=>!((line===draft?dh:g.dh)&&k===0)).map(([id,k],j)=>'<div class="batrow '+(id===M?'pink':'')+'"><b>'+(j+1)+'</b><span class="jersey">'+(id!=null&&id>=0?P[id].num:'')+'</span><span class="batname">'+esc(P[id]?.n||'–')+'</span><em>'+codes[k]+'</em></div>'))+'<h3 class="benchTitle">대기 선수 '+list.length+'</h3><div class="benchnames">'+(list.map(i=>'<span>'+who(i)+'</span>').join(' ')||'없음')+'</div></aside></div>'
}
function lineup(){
 if(!draft){
 dh=g.dh??g.line.some(r=>r[1]===9);draft=completeSlots(g.slots||g.line,dh)
 reserves=[...(g.bench||[])];guests={...g.guests};dirty=false
 }
 registerGuests(guests)
 const edit=director&&!g.subs.length
 let title=heading('수비 배치', '<span class="chip">'+(dirty?'저장 전':g.pub?'확정':'작성 중')+'</span>')+eventSelect('changeGame',true)
 if(!director&&!g.pub)return box(title+'<p class="mt">감독이 라인업을 확정하면 이곳에 표시됩니다.</p>')
 let picture=box(title+'<div id="snapshot">'+diagram(draft,reserves,edit)+'</div>'+(staff?btn('참석 메모 확인','notes()','btn mt wide'):''))
 let extras=btn('오더지 보기 · 인쇄 / PDF','sheet()','btn wide mt')+scoreLink()
 if(!edit)return '<div class="stack">'+picture+box((g.subs.length?'교체가 등록된 경기의 선발 명단입니다.':'')+extras)+'</div>'
 return '<div class="editor"><div>'+picture+'</div>'+box(heading('타순 작성',btn('참석자 불러오기','autoLine()','pink'))+
 '<label class="flex mt"><input type="checkbox" style="width:22px;height:22px;accent-color:#da2166" onchange="toggleDH(this.checked)" '+(dh?'checked':'')+'>'+(g.kind===1?'투수는 타순에서 제외':'지명타자(DH) 사용')+'</label>'+(g.kind===1?'<p class="muted mt">추가 타자는 DH로 시작합니다. 투수도 치려면 위 항목을 해제하고 원하는 타순에서 P를 선택하세요.</p>':'')+'<p class="muted mt">이름을 직접 쓰거나 명단에서 고르세요. 등록되지 않은 이름은 이 경기에만 저장됩니다.</p>'+
 join(draft.map(([id,k],j)=>'<div class="entry"><b>'+(separatePitcher(j)?'P':j+1)+'</b><input aria-label="'+(separatePitcher(j)?'선발 투수':j+1+'번 타자')+'" placeholder="'+(separatePitcher(j)?'선발 투수':'이름 입력')+'" value="'+esc(P[id]?.n)+'" autocomplete="off" maxlength="24" id="bat'+j+'" onchange="typed('+j+',this)">'+btn('명단','picker('+j+')','pick')+(separatePitcher(j)?'<b>투수</b>':'<select aria-label="'+(j+1)+'번 포지션" onchange="changePos('+j+',+this.value)">'+join(codes.map((name,m)=>(dh?m!==0:m!==9||batCount()>9)?'<option value="'+m+'" '+(m===k?'selected':'')+'>'+name+'</option>':''))+'</select>')+'</div>'))+
 (g.kind===1?'<div class="split mt">'+btn('+ 타순 추가','addBatter()','btn primary')+(batCount()>9?btn('− 타순 줄이기','removeBatter()'):'')+'</div>':'')+
 '<div class="row mt"><b>대기 선수</b>'+btn('+ 대기 선수 추가','picker(-1)','pink')+'</div><div id="reserves">'+reserveUI()+'</div><div class="split mt">'+btn('임시저장','publish(false)')+btn('라인업 확정','publish(true)','btn primary')+'</div>'+extras+btn('배치 초기화','resetLine()','btn wide mt'))+'</div>'
}
function reserveUI(){return join(waiting(draft,reserves).map(i=>btn(who(i)+(reserves.includes(i)?' ×':''),'reserveClick('+i+')','btn mt')))||'<p class="muted mt">선발 외 참석자가 여기에 표시됩니다.</p>'}
function reserveClick(i){if(reserves.includes(i)){reserves=reserves.filter(v=>v!==i);dirty=true;render()}else say('참석 명단에 있는 선수입니다')}
function resolveName(v){
 const ids=activeIds().filter(i=>P[i].n===v)
 if(ids.length>1){say('동명이인이 있어 명단에서 배번을 선택해 주세요');return null}
 if(ids.length)return ids[0]
 let found=Object.keys(guests).find(i=>guests[i]===v)
 if(found)return +found
 let id=Math.min(0,...Object.keys(guests).map(Number))-1
 guests[id]=v;P[id]={n:v,num:'–',p:0};return id
}
function typed(j,el){
 const v=el.value.trim(),id=v?resolveName(v):null
 if(v&&(id===null||draft.some((r,k)=>k!==j&&r[0]===id))){if(id!=null)say('이미 선발 명단에 있는 선수입니다');el.value=P[draft[j][0]]?.n||'';return}
 draft[j][0]=id;dirty=true;el.value=v
 $('#snapshot').innerHTML=diagram(draft,reserves,true);$('#reserves').innerHTML=reserveUI()
 $('.editor .chip').textContent='저장 전'
}
function picker(j){
 let options=[...activeIds(),...Object.keys(guests).map(Number)].filter(i=>j!==-1||!draft.some(r=>r[0]===i))
 modal(j===-1?'대기 선수 추가':separatePitcher(j)?'선발 투수 선택':(j+1)+'번 타자 선택',
 (j===-1?form('<div class="full">'+inp('이름 직접 입력','n','','text','required maxlength=24')+'</div>','추가'):btn('선택 해제','setPlayer('+j+',null)','btn wide'))+join(options.map(i=>btn(who(i)+' · '+(i<0?'직접 입력':answers[g.votes[i]??3]),'setPlayer('+j+','+i+')','btn wide mt'))))
 if(j===-1)bind(x=>{if(x.n.trim())setPlayer(-1,resolveName(x.n.trim()))})
}
function setPlayer(j,id){
 closePop()
 let old=id===null?-1:draft.findIndex(r=>r[0]===id)
 if(j===-1){if(old!==-1||id==null)return say('다른 선수를 선택하세요');if(!reserves.includes(id))reserves.push(id)}
 else{if(old!==-1)draft[old][0]=draft[j][0];draft[j][0]=id}
 dirty=true;render()
}
function addBatter(){
 if(!director||g.kind!==1)return
 const j=batCount()
 draft.splice(j,0,[null,9]);dirty=true;render()
 $('#bat'+j).scrollIntoView({block:'center'})
}
function removeBatter(){
 if(!director||g.kind!==1||batCount()<=9)return
 const j=draft.findLastIndex(r=>r[1]===9),id=draft[j][0]
 if(id!=null&&!confirm((j+1)+'번 DH '+P[id].n+' 선수를 대기로 옮기고 타순을 줄일까요?'))return
 if(id!=null&&!reserves.includes(id))reserves.push(id)
 draft.splice(j,1);dirty=true;render()
}
function place(k){
 if(k===9&&!draft.some(r=>r[1]===9)){
  if(g.kind===1)addBatter()
  else toggleDH(true)
 }
 const rows=draft.flatMap((r,j)=>r[1]===k?[j]:[])
 if(rows.length>1)return modal('지명타자 선택',join(rows.map(j=>btn((j+1)+'번 · '+(draft[j][0]==null?'이름 입력':who(draft[j][0])),'closePop();picker('+j+')','btn wide mt'))))
 picker(rows[0])
}
function changePos(j,k){if(draft[j][1]===k)return;const other=draft.find(r=>r[1]===k);other[1]=draft[j][1];draft[j][1]=k;dirty=true;render()}
function toggleDH(on){
 let h=on?draft.findIndex(r=>r[1]===0):draft.findIndex(r=>r[1]===9&&r[0]==null)
 if(h<0)h=draft.findLastIndex(r=>r[1]===9)
 if(!on&&g.kind===1&&draft[h][0]!=null&&!confirm((h+1)+'번 DH '+P[draft[h][0]].n+' 선수를 대기로 옮기고 선발 투수를 타순에 넣을까요?')){render();return}
 if(on){draft.push(draft[h]);draft[h]=[null,9]}
 else{let id=draft[h][0];if(id!=null&&!reserves.includes(id))reserves.push(id);draft[h]=draft.pop()}
 dh=on;dirty=true;render()
}
function autoLine(){
 const ids=activeIds().filter(i=>attendance(g,i))
 if(!ids.length)return say('아직 참석자가 없습니다. 이름을 직접 입력할 수 있어요.')
 if(draft.some(r=>r[0]!=null)&&!confirm('현재 타순을 참석자 기준으로 다시 배치할까요?'))return
 draft=draft.map(([,k])=>[null,k])
 for(let r of draft){let i=ids.findIndex(id=>P[id].p===r[1]);if(i>=0)r[0]=ids.splice(i,1)[0]}
 for(let r of draft)if(r[0]==null&&ids.length)r[0]=ids.shift()
 dirty=true;render()
}
function resetLine(){if(confirm('선발 배치와 직접 추가한 대기 명단을 비울까요?')){draft=draft.map(([,k])=>[null,k]);reserves=[];dirty=true;render()}}
function publish(pub){
 if(!director)return say('감독만 라인업을 저장할 수 있습니다.')
 if(pub&&draft.some(r=>r[0]==null))return say('빈 타순과 투수 자리를 채워주세요.')
 if(pub&&draft.some(([i])=>attendance(g,i)===false)&&!confirm('불참 투표한 선수가 있습니다. 그대로 확정할까요?'))return
 let bench=reserves.filter(i=>!draft.some(r=>r[0]===i))
 const used=new Set([...draft.map(r=>r[0]),...bench,...Object.keys(g.records).map(Number),...Object.keys(g.plays).map(Number),...Object.keys(g.pending||{}).map(Number)])
 let selected=Object.fromEntries(Object.entries(guests).filter(([k])=>used.has(+k)))
 update('line',{dh,pub,slots:draft,bench,guests:selected},pub?'라인업 확정 완료':'임시저장 완료')
}
function sheet(){
 let s='<img src="logo.webp" width="86"><h2>Happiness 선발 오더지</h2><p>'+g.date+' '+g.time+' · '+esc(g.place)+'</p><p>상대 팀　'+esc(g.team)+'　선공 / 후공</p>'+table(['타순','배번','성명','수비','교체'],draft.map(([i,k],j)=>[dh&&k===0?'–':j+1,P[i]?.num??'–',esc(P[i]?.n||'–'),k===9?'DH':code[k]+' ('+(k+1)+')',g.subs.filter(r=>r.slot===j).map(r=>r.inning+'회 '+who(r.id)).join('<br>')]))+'<p class="mt">후보　'+waiting(draft,reserves).map(who).join(', ')+'</p><p class="mt">감독 서명 __________________</p>';$('.print').innerHTML=s;modal('오더지 미리보기',s+btn('인쇄 / PDF 저장','closePop();window.print()','btn primary wide mt'))}
const kinds=['대타','대주자','수비 교체','투수 교체'],metrics=['안타','홈런','도루','삼진','실책','사사구'],arr=n=>Array.from({length:n},(_,i)=>i),when=r=>r.inning+'회'+(r.half?'말':'초'),slotName=j=>outsidePitcher(j)?'투수':j+1+'번',inns=()=>Math.max(g.board?.[0]?.length||7,...g.subs.map(r=>r.inning),...Object.values(g.pending||{}).flatMap(r=>Object.keys(r.b||{}).map(Number)),...Object.values(g.plays).flatMap(a=>Object.keys(a).map(Number)))
function appearances(){
 let rows=g.line.flatMap(([id,k],slot)=>[{id,k,slot},...g.subs.filter(r=>r.slot===slot)])
 for(let id of new Set([...Object.keys(g.records),...Object.keys(g.pending||{}),...Object.keys(g.oldTotals||{})].map(Number)))if(!rows.some(r=>r.id===id))rows.push({id,k:P[id].p,slot:-1})
 return rows
}
function momStats(x,id){
 const r=x.records[id],lines=[]
 if(r?.b&&(r.auto||(r.manualOK??r.ok))){
  const b=r.b
  lines.push('타격　'+b[0]+'타수 '+(b[1]+b[2]+b[3]+b[4])+'안타 '+(b[4]?b[4]+'홈런 ':'')+b[5]+'타점 '+b[11]+'득점'+(b[9]?' '+b[9]+'도루':''))
 }
 if(r?.p&&r.ok){
  const p=r.p
  lines.push('투구　'+Math.floor(p[0]/3)+['','⅓','⅔'][p[0]%3]+'이닝 '+p[3]+'탈삼진 '+p[4]+'실점 '+p[5]+'자책')
 }
 if(!lines.length)lines.push('이 경기의 확정 기록이 등록되면 여기에 표시됩니다.')
 return join(lines.map(t=>'<p>'+t+'</p>'))
}
function momCard(x,controls){
 if(!x.score)return ''
 const id=x.mom,edit=director&&controls
 if(id==null)return edit?btn(crown(1)+'MOM 선정','chooseMom()','btn wide mt momPick'):''
 const p=id<0?{n:x.guests?.[id],num:'–'}:P[id]
 if(!p||p.deleted)return ''
 return '<section class="mom"><div class="row"><strong>'+crown(1)+' 오늘의 MOM</strong>'+(edit?btn('변경','chooseMom()','pink'):'')+'</div><div class="flex">'+avatar(p)+'<b>'+(id>=0&&(p.img||p.photoId)?p.num+' ':'')+esc(p.n)+'</b></div>'+momStats(x,id)+'</section>'
}
function chooseMom(){
 if(!director||!g.score)return
 const x=g, ids=[...new Set([...x.line.map(r=>r[0]),...x.subs.map(r=>r.id),...Object.keys(x.records).map(Number),...activeIds()])].filter(i=>P[i]&&!P[i].inactive)
 modal('오늘의 MOM 선정','<p class="muted mt">'+match(x)+'</p>'+form('<label class="full">선수 선택<select name="winner" required><option value="">선수를 선택하세요</option>'+join(ids.map(i=>'<option value="'+i+'" '+(i===x.mom?'selected':'')+'>'+who(i)+'</option>'))+'</select></label><div class="full" id="momPreview"></div><div class="full pink" id="error"></div>','선정하고 공개')+(x.mom!=null?btn('선정 취소','clearMom()','btn wide mt'):''))
 const sel=$('#pop select')
 sel.onchange=()=>$('#momPreview').innerHTML=sel.value===''?'':momStats(x,+sel.value)
 sel.onchange()
 bind(v=>send({op:'mom',id:x.id,rev:x.rev,data:+v.winner},'MOM을 선정했습니다'))
}
function clearMom(){if(director&&confirm('이 경기의 MOM 선정을 취소할까요?'))update('mom',null,'MOM 선정 취소 완료')}
const decisions=['미지정','승리','패배','홀드','세이브']
function setDecision(id){
 if(!staff||!g.score)return
 modal(who(id)+' · 투수 결정',form(choice('경기 결과','result',decisions,g.decisions?.[id]||0)+'<p class="full muted">승패와 세이브는 각각 한 명만 지정할 수 있습니다.</p><p class="full pink" id="error"></p>'))
 bind(x=>send({op:'decision',slot:id,id:g.id,rev:g.rev,data:+x.result},'투수 결정을 저장했습니다'))
}
function removeInning(){
 const n=inns()
 if(n<=1)return say('1회는 남겨 두세요.')
 if(g.subs.some(r=>r.inning>=n)||Object.values(g.plays).some(row=>row[n])||Number(g.board?.[0]?.[n-1])>0)return say(n+'회 득점, 교체 또는 타석 기록을 먼저 수정하세요.')
 if(confirm('마지막 '+n+'회를 삭제할까요?'))update('shrinkBoard',n,'마지막 이닝을 삭제했습니다')
}
function pitcherRows(){
 const unique=new Map()
 for(const r of appearances()){
  if((r.k===0&&r.slot>=0)||g.records[r.id]?.p)unique.set(r.id,r)
 }
 const rank=new Map((g.pitchOrder||[]).map((id,i)=>[id,i]))
 return [...unique.values()].sort((a,b)=>(rank.get(a.id)??Infinity)-(rank.get(b.id)??Infinity))
}
const moundRole=(i,n)=>i===0?'선발':i===n-1?'마무리':'구원'
function editPitchOrder(){
 if(!staff)return
 const game=g,order=pitcherRows().map(r=>r.id)
 if(order.length<2)return say('투수가 두 명 이상일 때 변경할 수 있어요.')
 modal('등판 순서 변경','<p class="muted mt">화살표로 실제 등판 순서에 맞춰 주세요. 투구 기록과 승패는 그대로 유지됩니다.</p><div id="pitchList" aria-live="polite"></div><p id="error" class="pink"></p>'+btn('순서 저장','', 'btn primary wide mt saveOrder'))
 const list=$('#pitchList')
 function paint(){
  list.innerHTML=join(order.map((id,i)=>'<div class="pitchItem"><span class="pitchRole">'+moundRole(i,order.length)+'</span><b>'+who(id)+'</b>'+
   [-1,1].map(d=>'<button type="button" class="btn" aria-label="'+esc(P[id].n)+(d<0?' 위로':' 아래로')+'" data-index="'+i+'" data-step="'+d+'" '+(order[i+d]===undefined?'disabled':'')+'>'+(d<0?'↑':'↓')+'</button>').join('')+'</div>'))
 }
 list.onclick=e=>{
  const button=e.target.closest('button')
  if(!button||button.disabled)return
  const i=+button.dataset.index,j=i+Number(button.dataset.step)
  ;[order[i],order[j]]=[order[j],order[i]]
  paint()
  list.children[j].scrollIntoView({block:'nearest'})
 }
 paint()
 $('#pop .saveOrder').onclick=()=>send({op:'pitchOrder',id:game.id,rev:game.rev,data:order},'등판 순서를 저장했습니다')
}
function recordDeleteAction(x,id,kind){
 const pitch=kind==='p'
 if(!D.manager||!(x.records[id]?.[kind]||x.pending?.[id]?.[kind]||
   (pitch?x.decisions?.[id]:x.oldTotals?.[id]||Object.keys(x.plays[id]||{}).length)))return
 const header=$('#pop > .row')
 const action=document.createElement('button')
 action.className='removeRecord'
 action.type='button'
 action.textContent='기록 삭제'
 header.classList.add('recordHeader')
 header.lastElementChild.setAttribute('aria-label','닫기')
 header.insertBefore(action,header.lastElementChild)
 const name=id<0?'임시 선수 · '+x.guests[id]:P[id].num+'번 '+P[id].n
 const label=pitch?'투수':'타격'
 action.onclick=()=>{
  const scope=pitch?'이 경기의 투구 기록과 승·패·홀드·세이브 결정을 삭제합니다. 타격 기록은 유지됩니다.':'이 경기의 모든 이닝별 타석과 수기 타격 기록을 삭제합니다. 투수 기록은 유지됩니다.'
  const pending=x.pending?.[id]?.[kind]?'\n승인 대기 중인 '+label+' 기록도 삭제됩니다.':''
  if(busy||!confirm(x.date+' · '+x.team+'\n'+name+' · '+label+' 기록 삭제\n\n'+scope+pending+'\n\n삭제 후 복구할 수 없습니다. 삭제할까요?'))return
  send({op:'deleteRecord',id:x.id,rev:x.rev,slot:id,data:kind},label+' 기록을 삭제했습니다')
 }
}
function opponentRuns(){
 return g.allowedRuns??g.score?.[1]??g.liveScore?.[1]??0
}
function runNote(){
 const pending=Object.values(g.pending||{}).some(r=>r.p)
 return (g.allowedRuns!=null?'승인된 우리 팀 투수 실점 합계 '+g.allowedRuns+'점':g.score||g.liveScore?'승인된 투수 기록이 없어 저장된 상대 점수를 표시합니다.':'투수 기록 승인 전에는 상대 점수가 0점으로 저장됩니다.')+(pending?' · 승인 대기 중인 변경은 제외됩니다.':'')
}
function boxScore(){
 const totals=g.score||g.liveScore
 const editScore=g.score?'score()':'score(true)'

 const rows=appearances(),n=inns(),nums=arr(n).map(i=>i+1),data=rows.map(({id})=>g.records[id]?.b).filter(Boolean),total=(...keys)=>data.reduce((s,b)=>s+keys.reduce((v,k)=>v+b[k],0),0),our=[total(1,2,3,4),total(4),total(9),total(8),g.err??'–',total(6,7)],other=g.other||metrics.map(()=>'–')
 const teams=['해피니스',esc(g.team)]
 const lines=teams.map((team,i)=>[team,'<b class="pink">'+(i?(g.allowedRuns??totals?.[1]??'–'):(totals?.[0]??'–'))+'</b>',...[0,4,5].map(k=>(i?other:our)[k])])
 const innings=table(['팀',...nums],[[teams[0],...arr(n).map(k=>staff?btn(g.board?.[0]?.[k]??'＋','score('+(!g.score)+',0,'+k+')','pink'):g.board?.[0]?.[k]??'–')]])
 if(g.away)lines.reverse()
 let overview=box(heading('박스스코어',(staff&&!g.score?btn('점수 입력',editScore,'pink'):'')+btn(g.score?'점수 수정':'경기 종료','score()'))+eventSelect('pickBox',true)+'<div class="match mt"><div>'+eventKind(g)+'　·　'+day(g)+'　'+g.time+'</div><div class="versus"><b>Happiness</b><strong>'+(totals?totals.join(' : '):'VS')+'</strong><b>'+esc(g.team)+'</b></div>'+esc(g.place)+' · '+(g.score?'경기 종료':g.liveScore?'진행 중':'결과 입력 전')+'</div>'+table(['팀','득점','안타','실책','사사구'],lines)+'<p class="muted mt">상대 득점 · '+runNote()+'</p>'+innings+momCard(g,true))
 const decidedName=d=>P[Object.keys(g.decisions||{}).find(id=>g.decisions[id]===d)]?.n
 const winner=decidedName(1)||g.win,loser=decidedName(2)||g.loss
 let summary=box(heading('경기 요약',btn('상세 입력',editScore,'pink'))+'<div class="row mt"><b class="pink">해피니스</b><b>'+teams[1]+'</b></div>'+join(metrics.map((m,i)=>{let a=our[i],b=other[i],max=Math.max(+a||0,+b||0,1);return '<div class="compare"><i><em style="width:'+((+a||0)*100/max)+'%"></em></i><b>'+a+'</b>'+m+'<b>'+b+'</b><i><em style="width:'+((+b||0)*100/max)+'%"></em></i></div>'}))+
 (winner||loser?'<p class="mt">승리투수　<b>'+esc(winner||'–')+'</b>　패전투수　<b>'+esc(loser||'–')+'</b></p>':'')+join(rows.map(({id})=>{let b=g.records[id]?.b;return b?.[4]?'<div class="list flex">'+avatar(P[id])+'<div><b>홈런 타자 · '+who(id)+'</b><p>'+b[0]+'타수 '+(b[1]+b[2]+b[3]+b[4])+'안타 '+b[4]+'홈런 '+b[5]+'타점</p></div></div>':''})))
 let swaps=box(heading('선수 교체',btn('교체 등록','subForm()','btn primary'))+(join(g.subs.map((r,j)=>'<div class="list"><div class="row"><span class="chip">'+when(r)+' · '+slotName(r.slot)+' · '+kinds[r.kind]+'</span>'+btn('취소','undoSub('+j+')','muted')+'</div><p class="mt">'+who(r.out)+' 대신 <b>'+who(r.id)+'</b> 투입 · '+codes[r.k]+'</p></div>'))||'<p class="mt muted">선발 명단을 확정한 뒤 교체를 등록하세요.</p>')+btn('선발 라인업 보기','go(2)','btn mt wide'))
 const player=(r,pitch=false)=>P[r.id]?.deleted?'삭제 선수':btn(esc(P[r.id].n)+'('+P[r.id].num+')','record('+gi+','+r.id+',true,'+(pitch?1:0)+')','')+(r.inning?'<small class="sub">'+when(r)+' '+kinds[r.kind]+'<br>'+esc(P[r.out].n)+' 대신</small>':'')+(pitch?(coach||r.id===M?'<small class="sub">'+btn(g.records[r.id]?.p||g.pending?.[r.id]?.p?'수정':'입력','record('+gi+','+r.id+',true,1)','pink')+'</small>':''):g.unparsed?.[r.id]?'<small class="sub">'+g.unparsed[r.id].join('·')+'회 표기 확인 · 자동 집계 보류</small>':g.records[r.id]?.auto?'<small class="sub">자동 집계</small>':g.records[r.id]?.b?'<small class="sub">기존 수기</small>':g.oldTotals?.[r.id]?'<small class="sub">수기 보관</small>':'')+(g.pending?.[r.id]?.[pitch?'p':'b']?'<small class="sub">감독 승인 대기 중</small>':'')
 const label=r=>[r.slot<0?'–':slotName(r.slot),player(r),codes[r.k]]
 let pitchers=pitcherRows()
 let pitching=box(heading('투수',btn(coach?'투수 기록 입력':'내 투수 기록 입력','pickPitcher()','pink'))+(staff&&pitchers.length>1?btn('등판 순서 변경','editPitchOrder()','btn wide mt'):'')+'<p class="muted mt">투수 이름을 눌러 투구 기록을 입력하거나 수정하세요.'+(g.score&&staff?' 투구 기록을 저장한 뒤 결정 칸에서 승리·패배·홀드·세이브를 지정하세요.':'')+'</p>'+table(['투수명',...(g.score?['결정']:[]),'이닝','피안타','피홈런','볼넷','사구','실점','자책점','탈삼진','ERA'],pitchers.map((r,i)=>{let p=g.records[r.id]?.p;const decision=decisions[g.decisions?.[r.id]||0];return ['<small class="pitchRole">'+moundRole(i,pitchers.length)+'</small><br>'+player(r,true),...(g.score?[p&&staff?btn(decision,'setDecision('+r.id+')','btn pink'):p?decision:'–']:[]),...p?[Math.floor(p[0]/3)+['','⅓','⅔'][p[0]%3],p[1],p[7]??0,p[2],p[6]??0,p[4],p[5],p[3],p[0]?(p[5]*27/p[0]).toFixed(2):'–']:Array(9).fill('–')]})))
 let batting=box(heading('타자')+'<p class="muted mt">선수 이름을 눌러 이닝별 기록을 수정하세요. 승인된 기록만 자동 집계됩니다.</p>'+table(['타순','선수명','포지션','타수','안타','타점','홈런','사사구','도루','득점','삼진','타율'],rows.map(r=>{let b=g.records[r.id]?.b,h=b&&b[1]+b[2]+b[3]+b[4];return [...label(r),...b?[b[0],h,b[5],b[4],b[6]+b[7],b[9],b[11],b[8],ratio(h,b[0])]:Array(9).fill('–')]})))
 let plays=box(heading('이닝별 경기 기록',staff?'<div class="flex">'+btn('이닝 추가','extraInning()','pink')+btn('이닝 삭제','removeInning()','muted')+'</div>':'')+'<p class="muted mt">같은 회에 다시 타석에 서면 해당 칸에서 ‘＋ 타석 추가’를 누르세요. 감독이 승인하면 개인 기록에 합산됩니다.</p>'+table(['타순','선수명','포지션',...nums.map(i=>i+'회')],rows.map(r=>[...label(r),...nums.map(i=>btn(((g.pending?.[r.id]?.b??g.plays[r.id])?.[i]||'＋').split(/\r?\n/).map(esc).join('<br>'),'playForm('+r.id+','+i+')','cell '+((g.pending?.[r.id]?.b??g.plays[r.id])?.[i]?'':'blank')))])))
 return '<div class="stack board">'+overview+pendingPanel([g])+'<div class="grid">'+summary+swaps+'</div>'+pitching+batting+plays+'</div>'
}
function pickBox(i){go(5,i)}
function extraInning(){let n=inns();if(n>=20)return say('최대 20회까지 지원합니다');update('extendBoard',n+1,'이닝 추가 완료')}
function playForm(id,i){
 if((!staff&&id!==M)||P[id]?.inactive)return
 const pending=g.pending?.[id]?.b,old=(pending??g.plays[id])?.[i]||'',r=g.records[id]
 const choices=['좌안','중안','우안','2루타','3루타','홈런','그라운드 홈런','4구','사구','삼진','투땅','포땅','1땅','2땅','3땅','유땅','투플','포플','1플','2플','3플','유플','좌플','중플','우플','희플','희생번트','실책','야수선택','도루','득점','1타점','2타점','3타점','4타점']
 modal(i+'회 · '+who(id),form(
  '<div class="full"><div id="paRows"></div>'+btn('＋ 타석 추가','','btn wide mt pink paAdd')+'</div>'+
  '<div class="full playKeys">'+join(choices.map(a=>btn(a,'','btn')))+btn('내용 지우기','','btn pink')+'</div>'+
  '<p class="full muted">선택한 타석에 기록을 넣습니다. 홈런은 타석마다 기본 1타점·1득점으로 계산합니다. 빈 줄은 저장하지 않습니다.</p>'+
  (r?.manual||r?.b&&!r.auto?'<p class="full pink">이닝별 기록이 승인되면 기존 수기 합계를 대체합니다. 모든 타석을 확인하세요.</p>':'')+
  '<p class="pink full" id="error"></p>',director&&!pending?'저장 및 승인':director?'대기 기록 수정':'감독 승인 요청'))
 const game=g,container=$('#paRows')
 let current
 function selectRow(row){
  current?.classList.remove('selected')
  current=row
  row.classList.add('selected')
 }
 function renumber(){
  Array.from(container.children).forEach((row,j)=>{
   row.querySelector('span').textContent=(j+1)+'타석'
   row.querySelector('button').setAttribute('aria-label',(j+1)+'타석 삭제')
  })
 }
 function appendRow(value){
  const row=document.createElement('div')
  row.className='paRow'
  row.innerHTML='<label><span></span><input type="text" maxlength="150" placeholder="예) 2루타(2타점)"></label>'+btn('삭제','','muted')
  container.append(row)
  const input=row.querySelector('input')
  input.value=value
  input.onfocus=input.onclick=()=>selectRow(row)
  row.querySelector('button').onclick=()=>{
   if(input.value.trim()&&!confirm(row.querySelector('span').textContent+' 기록을 지울까요?'))return
   const next=row.nextElementSibling||row.previousElementSibling
   if(next){row.remove();renumber();selectRow(next)}
   else{input.value='';selectRow(row)}
  }
  renumber()
  selectRow(row)
 }
 old.split(/\r?\n/).forEach(appendRow)
 $('#pop .paAdd').onclick=()=>{
  if(current.querySelector('input').value.trim())appendRow('')
  else $('#error').textContent='선택한 타석에 먼저 기록을 넣어 주세요.'
  current.scrollIntoView({block:'nearest'})
 }
 $('#pop .playKeys').onclick=e=>{
  const key=e.target.closest('button')?.textContent
  if(!key)return
  $('#error').textContent=''
  const field=current.querySelector('input')
  const before=field.value.trim()
  if(key==='내용 지우기')field.value=''
  else if(key==='야수선택'&&/^(?:[1-9유투포일이삼좌중우내외]?(?:땅|땅볼|플|직|파플|플라이|직선타)|내야땅볼|외야플라이)$/.test(before))field.value=before+'(야선)'
  else if(key.endsWith('타점')&&before){
   field.value=/\(\d+타점\)/.test(before)?before.replace(/\(\d+타점\)/,'('+key+')'):before+'('+key+')'
  }else field.value=before?before+', '+key:key
 }
 bind(()=>{
  const data=Array.from(container.querySelectorAll('input'),el=>el.value.trim()).filter(Boolean).join('\n')
  if(data.length>150)return $('#error').textContent='한 이닝의 기록은 합쳐서 150자까지 저장할 수 있습니다.'
  if(!data&&old&&!confirm(i+'회 기록을 모두 지울까요?'))return
  send({op:'playCell',id:game.id,rev:game.rev,slot:id,inning:i,data},director&&!pending?'이닝 기록 승인 완료':'제출 내용을 저장했습니다')
 })
}
function subForm(){
 if(!g.pub||!g.line.length)return modal('선발 명단이 필요합니다',btn(director?'라인업 작성하기':'라인업 보기','go(2)','btn wide primary'))
 let rows=appearances(),active=g.line.map((r,i)=>rows.filter(a=>a.slot===i).at(-1)),ids=[...new Set([...waiting(g.line,g.bench||[]),...activeIds()])].filter(i=>!rows.some(r=>r.id===i&&r.slot>=0)).sort((a,b)=>Number(!!attendance(g,b))-Number(!!attendance(g,a)))
 if(!ids.length)return say('교체 가능한 선수가 없습니다')
 let last=g.subs.at(-1)
 modal('선수 교체 등록',form(inp('이닝','inning',last?.inning||1,'number','required min=1 max=20')+choice('공격 순서','half',['초','말'],last?.half||0)+'<div class="full">'+choice('나가는 선수','slot',active.map(r=>slotName(r.slot)+' · '+who(r.id)+' ('+codes[r.k]+')'),0)+'</div><div class="full">'+choice('들어오는 선수','id',ids.map(i=>who(i)+(attendance(g,i)?' · 참석':'')),0)+'</div>'+choice('교체 유형','kind',kinds,0)+choice('포지션','k',positions,active[0].k)+'<p class="full muted">타순을 이어받습니다. 교체 순서대로 등록해 주세요.</p><p id="err" class="pink full"></p>','교체 등록'))
 let f=$('#pop form').elements;f.slot.onchange=()=>{f.k.value=active[f.slot.value].k;f.kind.value=+f.k.value===0?3:0}
 bind(x=>{let slot=+x.slot,r={slot,out:active[slot].id,id:ids[+x.id],inning:+x.inning,half:+x.half,kind:+x.kind,k:+x.k}
 if(last&&last.inning*2+last.half>r.inning*2+r.half)return $('#err').textContent='마지막 교체 시점인 '+when(last)+' 이후로 선택하세요.'
 if(r.kind===3)r.k=0
 if(outsidePitcher(r.slot)&&r.k!==0)return $('#err').textContent='타순 밖의 선발 투수는 투수로 교체해 주세요.';g.subs.push(r);closePop();update('subs',g.subs,'교체 내역을 저장했습니다')})
}
function undoSub(j){if(g.subs.slice(j+1).some(r=>r.slot===g.subs[j].slot))return say('같은 타순의 마지막 교체부터 취소하세요');if(confirm('교체 내역을 취소할까요? 입력한 개인 기록은 유지됩니다.')){g.subs.splice(j,1);update('subs',g.subs,'교체 취소 완료')}}
function score(live=false,row,col){
 if(!staff)return
 live=live&&!g.score

 const n=inns(),a=g.board?.[0]||[]
 modal(live?'점수 입력':g.score?'경기 결과 수정':'경기 종료',form(
 '<p class="full muted">'+(live?'경기는 계속 진행됩니다.':'종료 후에도 점수와 타자·투수 기록을 수정할 수 있습니다.')+'</p>'+
 choice('해피니스 공격 순서','away',['선공','후공'],g.away||0)+'<div></div>'+
 inp('해피니스 득점','sum0',(g.score||g.liveScore)?.[0]??'','number','min=0 max=999 required')+
 '<div><b>'+esc(g.team)+' 득점</b><h2 class="pink">'+opponentRuns()+'점</h2></div><p class="full muted">'+runNote()+'</p>'+
 '<div class="full"><b>해피니스 이닝별 득점</b><p class="muted">이닝별 점수를 입력하면 우리 팀 득점이 자동 계산됩니다.</p><div class="scroll"><table><tr>'+join(arr(n).map(i=>'<th>'+(i+1)+'회</th>'))+'</tr><tr>'+join(arr(n).map(j=>'<td><input type="number" min="0" max="99" aria-label="우리'+(j+1)+'회" style="width:57px" name="a0_'+j+'" value="'+(a[j]==='–'?'':a[j]??'')+'"></td>'))+'</tr></table></div></div>'+inp('우리 팀 실책','err',g.err,'number','min=0')+'<div></div>'+join(metrics.map((m,i)=>inp('상대 '+m,'o'+i,g.other?.[i]??'','number','min=0')))+'<p class="full muted">아래 이름은 경기 요약용입니다. 우리 팀 개인 성적은 종료 후 투수 표에서 결정을 지정하세요.</p>'+inp('승리투수','win',g.win,'text','maxlength=24')+inp('패전투수','loss',g.loss,'text','maxlength=24')+'<p id="err" class="pink full"></p>',live?'점수 저장':g.score?'수정 내용 저장':'결과 저장 및 경기 종료'))
 let formEl=$('#pop form')
 function values(i){return arr(n).map(j=>formEl.elements['a'+i+'_'+j].value)}
 function calc(i){let a=values(i),sum=formEl.elements['sum'+i];sum.readOnly=a.some(Boolean);if(sum.readOnly)sum.value=a.reduce((s,v)=>s+Number(v),0);else if(sum.dataset.auto)sum.value='';if(sum.readOnly)sum.dataset.auto='1';else delete sum.dataset.auto}
 calc(0);values(0).forEach((v,j)=>formEl.elements['a0_'+j].oninput=()=>calc(0))
 if(row!=null)formEl.elements['a'+row+'_'+col].focus()
 bind(x=>{
  if(!live&&!g.score&&(g.allowedRuns==null||Object.values(g.pending||{}).some(r=>r.p))&&!confirm(runNote()+' 현재 상대 '+opponentRuns()+'점으로 종료할까요?'))return
  const data={board:[values(0).map(v=>v||'–'),[]],score:[+x.sum0,opponentRuns()],away:+x.away,err:x.err||'–',other:metrics.map((m,i)=>x['o'+i]||'–'),win:x.win,loss:x.loss}
  send({op:live?'liveScore':'score',id:g.id,rev:g.rev,data},live?'점수를 저장했습니다':'경기 결과를 저장했습니다',()=>page=5)
 })
}
const leagueName='배방야구연합회'
function eventKind(x){return x.kind===0?leagueName+' 리그':types[x.kind]}
function eventSelect(fn,onlyGames=false){
 return '<select aria-label="일정 선택" onchange="'+fn+'(Number(this.value))">'+join(list().filter(([x])=>!onlyGames||x.kind!==2).map(([x,i])=>'<option value="'+i+'" '+(i===gi?'selected':'')+'>'+x.date+' · '+(x.kind===2?'[훈련] ':'')+esc(x.team)+'</option>'))+'</select>'
}
function nextGameIndex(){
 const rows=list().filter(([x])=>x.kind!==2&&!x.score)
 const today=koreaToday()
 return (rows.find(([x])=>!x.scheduled&&x.date>=today)||rows.find(([x])=>x.date>=today)||rows.at(-1)||list().filter(([x])=>x.kind!==2).at(-1))?.[1]??-1
}
function trainingCard(){
 const item=list().find(([x])=>x.kind===2&&!x.att&&!x.scheduled&&x.date>=koreaToday())
 if(!item)return !staff?'':box(heading('팀 훈련',btn('훈련 등록','newGame(2)','pink')))
 const [x,i]=item
 return '<section class="box practice">'+heading('팀 훈련','<span class="chip">'+answers[pollResult(x,M)]+'</span>')+'<h3 class="mt">'+esc(x.team)+'</h3><p>'+day(x)+' '+x.time+' · '+esc(x.place)+'</p><p class="muted">'+esc(x.info)+'</p>'+btn('훈련 참석 투표 · 메모','go(1,'+i+')','btn wide mt primary')+'</section>'
}
function practiceStats(){go(3);setType(3)}
function practiceList(){return box(heading('훈련별 출석 현황')+join(list().filter(([x])=>x.kind===2&&(!year||x.date.startsWith(year))).reverse().map(gameRow)))}
let seasonYear='',scheduleKind=-1
function gameRow([x,i]){
 const state=x.score?x.score.join(' : '):x.att&&x.kind===2?'마감':x.scheduled?'투표 전':'투표 중'
 const count=x.kind===2&&!x.scheduled?' · 참석 '+P.filter((p,j)=>!p.deleted&&attendance(x,j)).length+'명':''
 return btn('<span class="scheduleText"><small>'+x.date.slice(0,4)+'.'+day(x)+' · '+x.time+'</small><br><b class="calMark c'+x.kind+'">'+['리그','연습','훈련'][x.kind]+'</b> '+esc(x.team)+'<small>'+esc(x.place)+count+'</small></span><span class="chip">'+state+'</span>',(page===1?'selectFixture(':'go(1,')+i+')','row wide list scheduleLink')
}
function seasonList(){
 const years=[...new Set(G.map(x=>x.date.slice(0,4)))].sort()
 const rows=list().filter(([x])=>(!seasonYear||x.date.startsWith(seasonYear))&&(scheduleKind<0||scheduleKind===x.kind))
 const dropdown='<select class="seasonYear" aria-label="일정 연도" onchange="seasonYear=this.value;render()"><option value="">모든 연도</option>'+join(years.map(y=>'<option '+(seasonYear===y?'selected':'')+'>'+y+'</option>'))+'</select>'
 return box(heading('시즌 일정 · '+rows.length+'건',dropdown)+'<div class="mt">'+tabs(['전체','리그','연습','훈련'],scheduleKind+1,'filterSchedule')+'</div>'+
 (join(rows.map(gameRow))||'<p class="muted mt">해당 일정이 없어요.</p>'))
}
function filterSchedule(i){scheduleKind=i-1;render()}
function parseLeague(text){
 const rows=text.trim().split(/\r?\n/).filter(line=>line.trim())
 if(!rows.length||rows.length>100)throw Error('1~100경기를 입력하세요.')
 return rows.map((line,i)=>{
  const fields=line.split(line.includes('\t')?'\t':',').map(s=>s.trim())
  const [day,hour,team,place,info='']=fields
  const d=day.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/),t=hour?.match(/^(\d{1,2}):([0-5]\d)$/)
  const bad=()=>Error((i+1)+'번째 줄의 날짜, 시간, 상대 팀, 경기장을 확인하세요.')
  if(!d||!t||+t[1]>23||!team||!place||fields.length>5||fields.some(s=>s.length>150))throw bad()
  const date=d[1]+'-'+d[2].padStart(2,'0')+'-'+d[3].padStart(2,'0')
  if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw bad()
  return {date,time:hour.padStart(5,'0'),team,place,info,kind:0}
 })
}
function leagueBatch(){
 if(!staff)return
 modal('리그 일정 일괄 등록',form('<p class="full muted">날짜, 시간, 상대 팀, 경기장 순으로 한 줄에 한 경기씩 입력하세요. 다섯 번째 칸에는 메모를 넣을 수 있어요. 엑셀에서 제목을 빼고 붙여넣어도 됩니다.</p><label class="full">경기 목록<textarea required name="rows" rows="7" placeholder="2027-03-07, 09:00, 블루팀, 1구장&#10;2027-11-21, 14:30, 레드팀, 2구장"></textarea></label><p class="full muted">달력과 시즌 일정에만 등록합니다. 투표와 알림은 각 경기에서 따로 시작하세요.</p><p id="error" class="full pink"></p>','일정 확인 후 등록'))
 bind(x=>{
  try{
   const data=parseLeague(x.rows)
   if(!confirm('리그 '+data.length+'경기를 투표 없이 등록할까요?'))return
   send({op:'leagueSchedule',data},'리그 일정 등록 완료',r=>{
    page=1;gi=G.findIndex(x=>x.id===r.id);calDate=G[gi].date;scheduleKind=0;seasonYear=''
   })
  }catch(e){$('#error').textContent=e.message}
 })
}
let calDate=''
const koreaToday=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
function monthFocus(month){
 const rows=list().filter(([x])=>x.date.startsWith(month)),today=koreaToday()
 return (rows.find(([x])=>x.date>=today)||rows.at(-1))?.[0].date||(today.startsWith(month)?today:month+'-01')
}
function calendarDay(date,index){
 calDate=date
 gi=index??-1
 render()
}
function turnMonth(step){
 const [y,m]=calDate.split('-').map(Number)
 calendarDay(step?monthFocus(new Date(Date.UTC(y,m-1+step,1)).toISOString().slice(0,7)):koreaToday())
}
function calendarCard(){
 const [y,m]=calDate.split('-').map(Number),month=calDate.slice(0,7),today=koreaToday()
 const first=new Date(Date.UTC(y,m-1,1)).getUTCDay(),end=new Date(Date.UTC(y,m,0)).getUTCDate()
 const rows=list().filter(([x])=>x.date.startsWith(month)),practice=rows.filter(([x])=>x.kind===2).length
 const arrow=(n,label)=>'<button aria-label="'+label+'" onclick="turnMonth('+n+')"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="'+(n<0?'M15 5l-7 7 7 7':'M9 5l7 7-7 7')+'"/></svg></button>'
 let html='<div class="row"><div class="calNav">'+arrow(-1,'이전 달')+'<h2>'+y+'년 '+m+'월</h2>'+arrow(1,'다음 달')+'</div>'+btn('오늘','turnMonth(0)','calToday')+'</div>'
 html+='<div class="calKey"><b>리그 '+rows.filter(([x])=>x.kind===0).length+'</b><b>연습 '+rows.filter(([x])=>x.kind===1).length+'</b><b>훈련 '+practice+'</b></div><div class="calGrid">'+join([... '일월화수목금토'].map(w=>'<strong>'+w+'</strong>'))
 for(let i=0;i<Math.ceil((first+end)/7)*7;i++){
  const d=i-first+1
  if(d<1||d>end){html+='<span></span>';continue}
  const date=month+'-'+String(d).padStart(2,'0'),events=rows.filter(([x])=>x.date===date)
  const labels=events.map(([x,index])=>{
   const training=x.kind===2,kind=['리그','연습','훈련'][x.kind]
   const title=kind+' '+x.time+' '+(training?'':'VS ')+x.team
   return '<button type="button" class="calMark calEvent c'+x.kind+'" aria-label="'+esc(date+' '+title)+'" title="'+esc(title)+'" onclick="selectFixture('+index+')"'+(index===gi?' aria-current="true"':'')+'>'+
    '<span class="calKind">'+kind+'</span><time>'+x.time+'</time><span class="calTeam">'+(training?'':'VS ')+esc(x.team)+'</span></button>'
  })
  const action=events.length?'selectFixture('+events[0][1]+')':"calendarDay('"+date+"')"
  html+='<div class="calDay'+(date===calDate?' picked':'')+'"><button class="dayNumber" aria-label="'+m+'월 '+d+'일" aria-pressed="'+(date===calDate)+'" '+(date===today?'aria-current="date"':'')+' onclick="'+action+'"><b>'+d+'</b></button>'+join(labels)+'</div>'

 }
 return '<section class="box calendar" id="fixtureCalendar" tabindex="-1">'+html+'</div>'+btn('경기 결과 바로 보기 ↓',"scrollFixture('gameHistory')",'btn wide mt')+(staff?'<div class="split mt">'+btn(icon(9)+'경기 등록','newGame()')+btn(icon(9)+'훈련 등록','newGame(2)','btn primary')+'</div>'+btn('리그 일정 일괄 등록','leagueBatch()','btn wide mt pink'):'')+'</section>'
}
function scrollFixture(id){
 const el=document.getElementById(id)
 if(!el)return
 el.focus({preventScroll:true})
 el.scrollIntoView({block:'start'})
}
function selectFixture(i){
 if(!G[i])return
 calendarDay(G[i].date,i)
 scrollFixture('fixtureInfo')
}
function resultHistory(){
 const done=list().filter(([x])=>x.kind!==2&&x.score).reverse()
 let year=''
 const rows=done.map(([x,i])=>{
  const y=x.date.slice(0,4),heading=y===year?'':'<h3>'+y+'년</h3>'
  year=y
  const [us,them]=x.score
  const result=us>them?'승':us<them?'패':'무'
  const label=x.date+' '+x.time+' '+types[x.kind]+' 해피니스 '+us+' 대 '+them+' '+x.team+' 박스스코어'
  return heading+'<button type="button" class="resultLine" onclick="go(5,'+i+')" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+
   '<time datetime="'+x.date+'">'+x.date.slice(5).replace('-','.')+'</time><span class="outcome '+(us>them?'won':us<them?'lost':'draw')+'">'+result+'</span>'+
   '<span>해피니스</span><b>'+us+' : '+them+'</b><span class="rival">'+esc(x.team)+'</span><span aria-hidden="true">›</span></button>'
 }).join('')
 return '<section id="gameHistory" class="box" tabindex="-1">'+heading('경기 결과 · '+done.length+'경기',btn('달력으로','scrollFixture(\'fixtureCalendar\')','pink'))+
 (rows||'<p class="muted mt">종료된 경기가 아직 없어요.</p>')+'</section>'
}
function games(){
 const same=list().filter(([x])=>x.date===calDate)
 const choose=same.length>1?'<div class="calPick">'+join(same.map(([x,i])=>btn(x.time+' · '+types[x.kind]+' · '+esc(x.team),'selectFixture('+i+')',i===gi?'selected':'')))+'</div>':''
 const detail=g?choose+eventDetails():box(heading(day({date:calDate}))+'<p class="muted mt">등록된 일정이 없어요.</p>')
 return '<div class="stack">'+calendarCard()+'<div class="grid"><div id="fixtureInfo" tabindex="-1" class="stack">'+detail+'</div>'+seasonList()+'</div>'+resultHistory()+'</div>'
}
function eventDetails(){
 const t=g.kind===2,final=g.score
 const title=t?esc(g.team):'해피니스 '+(final?'<strong class="pink">'+final.join(' : ')+'</strong>':'VS')+' '+esc(g.team)
 const actions=t?btn('훈련 출석부','practiceStats()','btn wide mt'):btn('박스스코어 보기','go(5)','btn primary wide mt')+
 '<div class="split mt">'+btn('라인업','go(2)')+btn(final?'점수 수정':'경기 종료','score()')+'</div>'
 const info=box('<div class="row"><span class="chip">'+eventKind(g)+'</span>'+btn('달력으로','scrollFixture(\'fixtureCalendar\')','pink')+'</div>'+
 '<h2 class="mt fixtureTitle">'+title+'</h2><p class="mt">'+g.date.slice(0,4)+'.'+day(g)+'　<b>'+g.time+'</b></p><p>'+esc(g.place)+'</p>'+
 (g.info?'<p class="muted mt">'+esc(g.info)+'</p>':'')+actions)
 const manage=(staff&&!final&&!g.att?btn('일정 수정','editSchedule()','btn wide'):'')+(D.manager?btn(t?'훈련 삭제':'경기 삭제','confirmDeleteEvent()','btn wide pink'):'')
 return info+voteBox(true)+(final?box(heading('경기 종료',btn('내 기록 수정','record('+gi+')'))+momCard(g,true)):'')+
 (manage?'<div class="flex">'+manage+'</div>':'')
}
function confirmDeleteEvent(){
 if(!D.manager||!g||busy)return
 const {id,rev}=g, training=g.kind===2, label=training?'훈련':'경기'
 const details=training?'참석 투표와 메모, 출석 기록':'참석 투표와 메모, 출석 기록, 라인업, 교체 내역, 점수와 개인 경기 기록'
 modal(label+' 삭제 확인','<p class="mt"><strong>'+esc(g.team)+'</strong><br>'+esc(g.date)+' · '+esc(g.time)+' · '+esc(g.place)+'</p><p class="mt">이 '+label+'의 '+details+'이 모두 삭제됩니다. 팀과 선수 통계에서도 제외됩니다.</p><p class="mt pink">삭제 후에는 복구할 수 없습니다.</p><div class="split mt">'+btn('취소','closePop()')+'<button type="button" class="btn primary" id="removeEvent">영구 삭제</button></div>')
 $('#removeEvent').onclick=()=>send({op:'deleteEvent',id,rev},label+' 삭제 완료',()=>{page=1;gi=0})
}
function newGame(kind=0){
 const t=kind===2
 const date=page===1?calDate:koreaToday()
 modal(t?'팀 훈련 등록':'경기 등록',form((t?'<div class="full">'+inp('훈련명','team','팀 정기 훈련')+'</div>':choice('경기 종류','kind',[leagueName+' 리그','연습경기'],0)+inp('상대 팀','team'))+inp('날짜','date',date,'date')+inp('시작 시간','time',t?'19:00':'09:00','time')+'<div class="full">'+inp(t?'훈련 장소':'경기장','place')+'</div><div class="full">'+inp(t?'훈련 내용 · 준비물 (선택)':'전달 사항 (선택)','info','','text','maxlength=140')+'</div><div class="full">'+choice('참석 투표','scheduleMode',['일정만 등록 · 투표는 나중에','등록과 동시에 투표 시작'],0)+'</div><p class="full muted">일정만 등록하면 팀원에게 일정이 보이고 알림은 발송되지 않습니다.</p>','등록하기'))
 bind(x=>{
  const scheduled=x.scheduleMode==='0'
  send({op:'create',data:{...x,scheduled,kind:t?2:+x.kind}},scheduled?'일정만 등록했습니다':'투표를 열었습니다',r=>{page=1;gi=G.findIndex(x=>x.id===r.id);calDate=x.date;seasonYear='';scheduleKind=-1})
 })
}
let director=false,coach=false,staff=false,busy=false,seq=0,last=''
function hideActions(){
 for(let el of document.querySelectorAll('main button')){
 let a=el.getAttribute('onclick')||''
 if(!staff&&/^(newGame|score|notes|place|autoLine|publish|extraInning|draft=)/.test(a)||!coach&&/^(subForm|undoSub)/.test(a)||!D.manager&&P[M]?.role!==3&&a.startsWith('bankForm'))el.style.display='none'
 
 if(!staff&&/^place/.test(a)||!staff&&/^playForm/.test(a)&&!a.startsWith('playForm('+M+','))el.disabled=true
 }
 
}
function welcome(){
 return '<div class="grid"><div class="stack"><section class="hero"><span class="tag">'+leagueName+'</span><h1>Team<br>Happiness</h1><p>천안 해피니스 야구단</p></section>'+box(heading('경기·훈련 일정')+(staff?'<div class="split mt">'+btn('+ 경기 등록','newGame()','btn primary')+btn('+ 훈련 등록','newGame(2)')+'</div>':'<p class="mt muted">등록된 경기가 없습니다.</p>')+join(list().map(gameRow)))+'</div><div class="stack">'+box(heading('선수단 '+activeIds().length+'명',btn('명단 보기','go(4)','pink'))+'<div class="mt flex">'+avatar(P[M])+who(M)+badge(P[M])+'</div>')+bankCard()+'</div></div>'
}
function gate(body){
 if(!$('#pop .guide'))closePop();draft=null;g=null;$('.print').innerHTML=''
 $('nav').innerHTML='';$('#who').innerHTML='';$('#who').disabled=true
 $('main').innerHTML='<div style="max-width:500px;margin:4vh auto" class="stack"><section class="hero"><span class="tag">배방야구연합회</span><h1>Team<br>Happiness</h1><p>천안 해피니스 야구단</p></section>'+box(body)+'</div>'
}
const pushNames={game:'경기 참석 투표',practice:'훈련 참석 투표',change:'일정 변경·취소',remind:'미투표 알림 · 임원진 요청 및 이틀 전·전날 오후 7시',line:'선발 라인업 확정',score:'경기 결과',mom:'MOM 선정',join:'신규 가입 신청',approval:'기록 승인 요청 · 감독 전용'}
function pushSupported(){
 return !!(window.isSecureContext&&'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window)
}
async function pushSettings(){
 if(!pushSupported())return modal('알림 설정','<p class="mt">아이폰은 Safari에서 공유 → 홈 화면에 추가 → 웹 앱으로 열기를 켠 뒤 홈 아이콘으로 실행하세요. 갤럭시는 Chrome에서 열어 주세요.</p>')
 modal('알림 설정','<p class="mt" id="checkingPush">이 기기의 설정을 확인하고 있어요.</p>')
 const marker=$('#checkingPush')
 try{
  await navigator.serviceWorker.register('/push-sw.js',{scope:'/'})
  const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('알림 준비가 지연되고 있어요. 웹앱을 닫았다가 다시 실행하세요.')),15000))])
  const sub=await reg.pushManager.getSubscription()
  const info=await request({op:'pushInfo',endpoint:sub?.endpoint})
  if(!marker.isConnected||!$('#pop').open)return
  const on=!!sub&&info.topics.length>0&&Notification.permission==='granted'
  const blocked=Notification.permission==='denied'
  const topics=info.topics.length?info.topics:['game','practice','change','remind','line','score','mom','join','approval']
  const items=Object.keys(pushNames).filter(k=>(k!=='join'||D.manager)&&(k!=='approval'||director))
  modal('알림 설정','<p class="mt '+(on?'pink':'muted')+'">'+(blocked?'알림이 차단됐어요. 기기 또는 브라우저 설정에서 해피니스 알림을 허용하세요.':on?'이 기기에서 알림을 받고 있어요.':'이 기기에서 받을 알림을 선택하세요.')+'</p>'+
   '<div class="pushChoices">'+join(items.map(k=>'<label><input type="checkbox" value="'+k+'" '+(topics.includes(k)?'checked':'')+'>'+pushNames[k]+'</label>'))+'</div>'+
   '<p id="pushStatus" class="pink" role="status"></p>'+
   (blocked?'':'<button class="btn wide primary mt" id="pushSave">'+(on?'알림 설정 저장':'알림 켜기')+'</button>')+
   (on?'<button class="btn wide mt" id="pushTest">테스트 알림 보내기</button>':'')+
   (sub?'<button class="btn wide mt" id="pushOff">이 기기 알림 끄기</button>':'')+
   '<p class="muted mt">일정명과 시간이 잠금 화면에 표시될 수 있어요. 알림 설정은 기기마다 따로 저장됩니다.</p>')
  const status=$('#pushStatus')
  function action(id,fn){
   const button=$(id)
   if(!button)return
   button.onclick=async()=>{
    button.disabled=true
    try{await fn()}catch(e){status.textContent=e.message||'알림 설정에 실패했습니다.'}
    finally{button.disabled=false}
   }
  }
  action('#pushSave',async()=>{
   const selected=Array.from(document.querySelectorAll('.pushChoices input:checked'),el=>el.value)
   if(!selected.length)throw Error('받을 알림을 하나 이상 선택하세요.')
   if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted')throw Error('기기에서 알림을 허용해 주세요.')
   const raw=info.publicKey.replace(/-/g,'+').replace(/_/g,'/')
   const key=Uint8Array.from(atob(raw),ch=>ch.charCodeAt(0))
   let device=await reg.pushManager.getSubscription()
   const old=device?.options?.applicationServerKey
   if(old&&new Uint8Array(old).join()!==key.join()){await device.unsubscribe();device=null}
   device??=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
   await request({op:'pushSave',subscription:device.toJSON(),publicKey:info.publicKey,topics:selected})
   await pushSettings()
   say('이 기기의 알림을 설정했습니다')
  })
  action('#pushTest',async()=>{
   await request({op:'pushTest',endpoint:sub.endpoint})
   status.textContent='테스트 알림을 전송했습니다. 알림 센터를 확인하세요.'
  })
  action('#pushOff',async()=>{
   await request({op:'pushOff',endpoint:sub.endpoint})
   await sub.unsubscribe()
   closePop();say('이 기기 알림을 껐습니다')
  })
 }catch(e){marker.textContent=e.message||'알림 설정을 불러오지 못했어요.'}
}
async function clubLogout(){
 if(pushSupported()){
  try{
   const reg=await navigator.serviceWorker.getRegistration('/')
   const sub=await reg?.pushManager.getSubscription()
   if(sub){
    try{await request({op:'pushOff',endpoint:sub.endpoint})}finally{await sub.unsubscribe()}
   }
  }catch{alert('이 기기의 알림 해제를 확인하지 못했어요. 공용 기기라면 브라우저 설정에서 알림을 차단하세요.')}
 }
 await googleLogout()
}
function openPushLink(){
 const url=new URL(location.href),view=url.searchParams.get('view'),event=url.searchParams.get('event')
 if(!event&&!view)return
 url.searchParams.delete('event');url.searchParams.delete('view')
 history.replaceState(null,'',url)
 if(view==='join'){if(D.manager)review();return}
 const index=G.findIndex(x=>x.id===Number(event))
 if(index<0){go(1);if(event)say('삭제된 일정입니다');return}
 go(view==='line'?2:['score','mom','approval'].includes(view)?5:1,index)
}
function editSchedule(){
 if(!staff||g.score||g.att)return
 modal('일정 수정',form(inp(g.kind===2?'훈련명':'상대 팀','team',g.team)+inp('날짜','date',g.date,'date')+inp('시작 시간','time',g.time,'time')+inp('장소','place',g.place)+inp('전달 사항','info',g.info,'text','maxlength=150')+'<p class="muted full">'+(g.scheduled?'투표 전에는 알림을 보내지 않습니다.':'수정 내용을 팀원에게 알립니다. 참석 투표는 유지됩니다.')+'</p>',g.scheduled?'일정 저장':'수정하고 알리기'))
 bind(data=>update('editEvent',data,'일정을 수정했습니다'))
}
function signout(){return btn('로그아웃','clubLogout()','btn wide mt')}
function account(){if(D?.state!=='active')return;modal('내 프로필',avatar(P[M])+'　'+who(M)+' · '+(D.owner?'최고 관리자':roles[P[M].role])+btn('내 정보 수정','edit(M)','btn wide mt')+btn('알림 설정','pushSettings()','btn wide mt')+btn('내 기록 입력','recordPick()','btn wide mt')+(D.manager?btn('가입 신청 관리 ('+D.waiting.length+')','review()','btn wide mt'):'')+btn('새로고침','closePop();syncTeam()','btn wide mt')+signout())}
function review(){modal('가입 신청 관리',join(D.waiting.map(p=>'<div class="list"><b>'+p.num+' '+esc(p.n)+'</b> · 희망 '+roles[p.role]+'<label>승인할 직책<select id="role'+p.id+'">'+opts(roles,0)+'</select></label><div class="split mt">'+btn('수정 요청','approve('+p.id+',true)')+btn('승인','approve('+p.id+',false)','btn primary')+'</div></div>'))||'대기 중인 가입 신청이 없습니다.')}
function approve(id,reject){let role=+$('#role'+id).value;if(!reject&&role&&!confirm(role===1?'감독은 라인업 작성, 가입 승인, 직책 변경, 팀 계좌와 모든 경기 기록을 관리할 수 있습니다. 승인할까요?':roles[role]+' 권한을 부여할까요?'))return;send({op:'approve',id,reject,role,rev:D.waiting.find(p=>p.id===id).rev},reject?'수정 요청 완료':'가입 승인 완료')}
function update(op,data,t){send({op,data,id:g.id,rev:g.rev},t)}
async function request(body){return window.clubRequest(body)}
function refreshable(){return !busy&&!$('#pop').open&&page!==2&&!document.activeElement?.matches('input,select')&&(!$('#memo')||$('#memo').value===g?.notes?.[M]||!$('#memo').value&&!g?.notes?.[M])}
async function syncTeam(auto=false,after){
 const n=++seq
 try{
 const d=await request()
 if(seq!==n||auto&&(!refreshable()||JSON.stringify(d)===last))return
 last=JSON.stringify(d);D=d;P=D.players||[];G=D.games||[];M=D.me
 if(D.signin){gate('<h2>해피니스 팀 로그인</h2><p class="mt">처음 오셨다면 구글 로그인 후 선수 정보를 등록해 주세요.</p>'+btn('Google로 로그인','googleLogin()','btn primary wide mt')+'<p role="alert" id="loginError" class="pink"></p><small>카카오톡에서 로그인이 안 되면 Safari 또는 Chrome으로 열어 주세요.</small>');return}
 if(D.setup){gate('<h2>구단 설정 대기 중</h2><p>홈페이지 운영자는 본인의 UID를 Netlify의 CLUB_OWNER_UID에 입력한 뒤 다시 배포해 주세요.</p><p>내 UID</p><code style="overflow-wrap:anywhere;user-select:all">'+esc(D.setup)+'</code>'+signout());return}
 if(D.state==='retired'){gate('<h2>탈퇴 처리된 선수입니다</h2><p class="mt">복귀하려면 감독이나 관리자에게 문의하세요.</p>'+signout());return}
 if(D.state!=='active'){
 let waiting=D.state==='pending'
 gate('<h2>'+(waiting?'가입 승인 대기 중':D.state==='returned'?'선수 정보 수정 요청':D.owner?'해피니스 운영 시작':'선수 등록')+'</h2><p class="mt">'+(waiting?'승인되면 이 화면에서 자동으로 팀에 연결됩니다.':D.owner?'첫 프로필을 등록하면 최고 관리자로 시작합니다. 선수단과 일정은 비어 있습니다.':'프로필을 등록한 뒤 관리자가 승인하면 참여할 수 있어요.')+'</p>'+btn(waiting?'신청 정보 수정':'선수 등록','edit()','btn primary wide mt')+signout());return
 }
 $('#who').disabled=false
 director=P[M].role===1
 coach=D.owner||[1,2].includes(P[M].role);staff=coach||P[M].role===3
 if(g&&[1,2,5].includes(page)){
  const selected=G.findIndex(x=>x.id===g.id)
  if(selected<0){calDate=g.date;draft=null;page=1;gi=-1}
  else {gi=selected;if(page===1)calDate=G[gi].date}
 }
 if(after)after()
 if(page!==1&&!G[gi])gi=0
 render()
 openPushLink()
 }catch(e){if(!auto){gate('<h2>연결을 확인해 주세요</h2><p>'+esc(e.message)+'</p>'+btn('다시 연결','location.reload()','btn wide mt'));return false}}
}
async function send(body,t,after){
 if(busy)return
 busy=true;seq++;document.body.classList.add('saving')
 try{let r=await request(body)
 if(r.signin){location.reload();return}
 closePop();draft=null
 if(await syncTeam(false,()=>after?.(r))!==false){if(r.photoWarning)modal('사진 삭제 확인 필요','변경은 반영됐지만 이전 사진 파일을 삭제하지 못했습니다.');else say(r.pushWarning?'저장 완료 · 일부 알림 전송 실패':t)}
 }catch(e){if($('#pop').open){let node=$('#error')||document.createElement('p');node.className='pink';node.textContent=e.message;$('#pop').append(node);node.scrollIntoView()}else{if(body.op!=='line'){draft=null;await syncTeam()}say(e.message)}}
 finally{busy=false;document.body.classList.remove('saving')}
}
if(!$('main').firstElementChild)$('main').textContent='팀 정보를 불러오는 중입니다.'
syncTeam()
setInterval(()=>{if(!document.hidden&&refreshable())syncTeam(true)},15000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&refreshable())syncTeam(true)})
