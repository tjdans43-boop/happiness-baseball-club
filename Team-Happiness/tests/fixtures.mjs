import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
function setup(){
 const moves=[]
 const ctx=vm.createContext({document:{getElementById:id=>({focus(){},scrollIntoView(){moves.push(id)}})}})
 const run=s=>vm.runInContext(s,ctx)
 run(src.slice(0,src.indexOf("if(!$('main').firstElementChild)")))
 run(`page=1;M=0;D={};P=[{n:'선수',num:5}];calDate='2027-03-07'
 G=['원어비 용병','정기 훈련','두 번째 팀','다음 팀','이전 팀'].map((team,i)=>({
 id:i+1,team,date:i===4?'2026-11-01':'2027-03-07',time:['09:00','11:30','14:30','17:00','08:00'][i],
 place:'천안구장',info:'',kind:[0,2,0,1,1][i],score:[[3,13],null,[0,0],null,[12,3]][i],
 scheduled:i===3,notes:{},votes:{0:0},line:[],subs:[],plays:{},records:{}}))
 gi=0;g=G[0];render=()=>{g=G[gi]}`)
 return {run,moves}
}
test('같은 날 리그 두 경기와 훈련, 연습경기가 별도 버튼으로 시간순 표시된다',()=>{
 const {run,moves}=setup()
 const html=run('calendarCard()')
 assert.deepEqual([...html.matchAll(/<time>(.*?)<\/time>/g)].map(m=>m[1]),['09:00','11:30','14:30','17:00'])
 assert.match(html,/VS 원어비 용병/)
 assert.doesNotMatch(html,/VS 정기 훈련/)
 for(let i=0;i<4;i++)assert.ok(html.includes('onclick="selectFixture('+i+')"'))
 const training=run('selectFixture(1);eventDetails()')
 for(const text of ['정기 훈련','천안구장','11:30','훈련 참석 투표','선수'])assert.ok(training.includes(text))
 assert.doesNotMatch(training,/박스스코어/)
 const end=run('selectFixture(2);eventDetails()')
 for(const text of ['두 번째 팀','0 : 0','경기 투표 내역','박스스코어 보기','go(5)'])assert.ok(end.includes(text))
 assert.match(run('selectFixture(3);eventDetails()'),/투표 전/)
 assert.deepEqual(moves,['fixtureInfo','fixtureInfo','fixtureInfo'])
})
test('결과는 종료 경기만 연도와 최신순으로 표시하고 원래 경기 인덱스에 연결한다',()=>{
 const {run}=setup()
 const html=run('resultHistory()')
 assert.deepEqual([...html.matchAll(/onclick="go\(5,(\d+)\)"/g)].map(m=>m[1]),['2','0','4'])
 assert.match(html,/2027년.*03.07.*해피니스.*3 : 13.*원어비 용병.*2026년.*이전 팀/)
 assert.doesNotMatch(html,/정기 훈련|다음 팀/)
 assert.match(run('games()'),/시즌 일정.*id="gameHistory"/)
 assert.match(run('G=[];resultHistory()'),/종료된 경기가 아직 없어요/)
})
test('박스스코어 상단에 팀 합계만 표시하고 선택한 경기의 달력으로 복귀한다',()=>{
 const {run}=setup()
 const html=run('gi=4;g=G[4];boxScore()')
 const summary=html.split('</section>')[0]
 assert.equal((summary.match(/<table>/g)||[]).length,1)
 assert.match(summary,/득점.*안타.*실책.*사사구/)
 assert.match(html,/이닝별 경기 기록/)
 assert.match(summary,/onclick="go\(1,gi\)">‹ 달력으로/)
 assert.match(run('scoreLink()'),/>박스스코어<\/button>/)
 assert.equal(run("D.state='active';window={scrollTo(){}};closePop=()=>{};go(1,gi);calDate+','+gi"),'2026-11-01,4')
})
test('달력 연습경기 명칭과 가운데 점수 배치',()=>{
 const {run}=setup()
 assert.match(run('calendarCard()'),/class="calKind">연습경기<\/span><time>17:00/)
 assert.match(run('resultHistory()'),/class="resultHome".*해피니스<\/span><\/span><b>3 : 13<\/b><span class="resultAway">/)
})
