import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
const program=src.slice(src.indexOf('const ratio='),src.indexOf('function pendingPanel('))
function setup(){
 const el={scrollLeft:256,querySelector:()=>null}
 const ctx=vm.createContext({P:[0,1,2].map(i=>({n:'Player'+i,num:11+i})),esc:String,G:[],sub:0,type:0,year:'',join:a=>a.join(''),$:()=>el,who:i=>'Player'+i,
  btn:(name,action)=>'<button onclick="'+action+'">'+name+'</button>',box:x=>x,heading:()=>'',tabs:()=>'',icon:()=>'',recent:()=>'',render(){el.scrollLeft=0}})
 vm.runInContext(program,ctx)
 ctx.pendingPanel=()=>''
 return {ctx,el}
}
test('타자 기록 항목 15개를 숫자로 정렬하고 공동 순위와 왕관을 갱신한다',()=>{
 const {ctx,el}=setup()
 for(let i=1;i<=15;i++){
  ctx.sortRecords(i)
  assert.equal(el.scrollLeft,256)
  const rows=[2,10,10,0,'–'].map((v,id)=>{const row=Array(16).fill(0);row[0]=id;row[i]=v;return row})
  const ranked=ctx.rankRows(rows,0,i)
  assert.deepEqual(ranked.map(r=>r[1]),[1,2,0,3,4])
  assert.deepEqual(ranked.map(r=>r[0].match(/\d+위/)?.[0]||'–'),['1위','1위','3위','4위','–'])
  const table=ctx.rankTable(ranked,0)
  assert.equal((table.match(/class="crown"/g)||[]).length,3)
  assert.equal((table.match(/aria-sort="descending"/g)||[]).length,1)
  assert.ok(table.includes('aria-sort="descending"><button onclick="sortRecords('+i+')"'))
 }
 const pitchers=ctx.rankRows([['A',1,'4.00'],['B',1,'1.50']],1)
 assert.equal(pitchers[0][1],'B')
})
test('타율 기본순, 2루타 및 홈런 선택과 연도·경기 필터',()=>{
 const {ctx}=setup()
 const rec=(s,d,h)=>({b:[20,s,d,0,h,0,0,0,0,0,0,0],auto:true})
 ctx.G=[{kind:0,date:'2026-04-01',votes:{},records:{0:rec(10,0,0),1:rec(0,3,0),2:rec(0,0,2)}},
  {kind:1,date:'2025-05-10',votes:{},records:{0:rec(0,0,0),1:rec(0,0,3),2:rec(0,0,0)}}]
 const first=()=>ctx.records().match(/Player\d/)[0]
 assert.equal(first(),'Player0')
 ctx.sortRecords(5);assert.equal(first(),'Player1')
 assert.match(ctx.records(),/2루타 순위/)
 ctx.sortRecords(7);assert.equal(first(),'Player1')
 assert.match(ctx.records(),/홈런 순위/)
 ctx.year='2026';assert.equal(first(),'Player2')
 ctx.year='';ctx.type=1;assert.equal(first(),'Player2')
 ctx.type=2;assert.equal(first(),'Player1')
})
test('투수 15개 항목 정렬 방향, 왕관 및 동률',()=>{
 const {ctx,el}=setup()
 ctx.sub=1
 for(let i=1;i<=15;i++){
  ctx.sortRecords(i)
  const low=i===2||i===15
  const rows=[2,10,10,0].map((v,id)=>{const row=Array(16).fill(0);row[0]=id;row[i]=v;return row})
  const ranked=ctx.rankRows(rows,1,i)
  assert.deepEqual(ranked.map(r=>r[1]),low?[3,0,1,2]:[1,2,0,3])
  assert.deepEqual(ranked.map(r=>r[0].match(/\d+위/)[0]),low?['1위','2위','3위','3위']:['1위','1위','3위','4위'])
  const html=ctx.rankTable(ranked,1)
  assert.ok(html.includes('aria-sort="'+(low?'ascending':'descending')+'"><button onclick="sortRecords('+i+')"'))
  assert.equal(el.scrollLeft,256)
 }
})
test('투수 분수 이닝, 미산출 비율, 필터와 타자 선택 독립',()=>{
 const {ctx}=setup()
 const p=(outs,k,er,h)=>({ok:true,p:[outs,h,0,k,er,er,0,0]})
 ctx.G=[{kind:0,date:'2026-05-01',votes:{},records:{0:p(7,5,1,0),1:p(8,3,0,2),2:p(0,0,0,0)}},
 {kind:1,date:'2025-05-01',votes:{},records:{1:p(30,10,1,2)}}]
 ctx.sortRecords(7)
 ctx.sub=1;ctx.year='2026'
 const order=()=>ctx.records().match(/Player\d/g).join()
 assert.equal(order(),'Player1,Player0,Player2')
 ctx.sortRecords(15);assert.equal(order(),'Player0,Player1,Player2')
 assert.equal((ctx.records().match(/class="crown"/g)||[]).length,2)
 ctx.sortRecords(3);assert.equal(order(),'Player1,Player0,Player2')
 assert.match(ctx.records(),/2⅔.*2⅓/)
 ctx.sortRecords(8);assert.equal(order(),'Player0,Player1,Player2')
 ctx.year='';assert.equal(order(),'Player1,Player0,Player2')
 ctx.type=1;assert.equal(order(),'Player0,Player1,Player2')
 assert.match(ctx.rankTable([],0),/홈런 순위/)
 assert.match(ctx.rankTable([],1),/탈삼진 순위/)
})
test('타자와 투수의 각 행에서 현재 정렬 항목 한 칸만 강조한다',()=>{
 const {ctx}=setup()
 for(const mode of [0,1]){
  ctx.sub=mode
  for(const column of [7,2,8,15,1,3,4,5,6,9,10,11,12,13,14]){
   ctx.sortRecords(column)
   const rows=[1,2,3].map(i=>Array(17).fill(i))
   const html=ctx.rankTable(rows,mode)
   const body=html.split('<tbody>')[1].split('</tbody>')[0]
   assert.equal((body.match(/class="rankValue"/g)||[]).length,rows.length)
   for(const row of body.matchAll(/<tr>(.*?)<\/tr>/g)){
    const cells=[...row[1].matchAll(/<td([^>]*)>/g)]
    assert.deepEqual(cells.flatMap((c,j)=>c[1].includes('rankValue')?[j]:[]),[column+1])
   }
  }
 }
})
test('타자와 투수 순위표는 배번 없이 이름만 한 줄로 표시하고 프로필 연결을 유지한다',()=>{
 const {ctx}=setup()
 ctx.P=[{num:11,n:'이승훈'}]
 ctx.who=()=>'11 이승훈'
 ctx.G=[{kind:0,date:'2026-12-20',votes:{},records:{0:{ok:true,p:[3,1,0,1,0,0,0,0],b:[2,1,0,0,0,0,0,0,0,0,0,0]}}}]
 for(const mode of [0,1]){
  ctx.sub=mode
  const html=ctx.records()
  assert.match(html,/<button onclick="profile\(0\)">이승훈<\/button>/)
  assert.ok(!html.includes('11 이승훈'))
 }
 const css=readFileSync(new URL('../public/club.css',import.meta.url),'utf8')
 for(const selector of ['#statRanks tr>:nth-child(2){','#statRanks tbody tr>:nth-child(2) button{']){
  const rule=css.split(selector).slice(1).map(s=>s.split('}')[0]).join(';')
  assert.ok(rule.includes('white-space:nowrap'))
 }
})
