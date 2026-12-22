import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
test('달력 월 이동, 윤년, 한국 날짜, 같은 날 시간순, 빈 달',()=>{
 const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
 const ctx=vm.createContext({Date:class extends Date{static now(){return Date.parse('2027-12-31T15:00:00Z')}},G:[{date:'2028-01-02',time:'14:00'},{date:'2028-01-02',time:'09:00'}],staff:false,gi:0,render(){}})
 const run=s=>vm.runInContext(s,ctx)
 run(src.split('\n')[0]+'\n'+src.split('\n')[1]+'\n'+src.match(/const avatar=.*$/m)[0]+'\n'+src.slice(src.indexOf("let calDate="),src.indexOf('function games(){')))
 assert.equal(run('koreaToday()'),'2028-01-01')
 assert.equal(run("monthFocus('2028-01')"),'2028-01-02')
 assert.equal(run('list()[0][1]'),1)
 assert.equal(run("calendarDay('2027-12-09');turnMonth(1);calDate"),'2028-01-02')
 assert.equal(run("turnMonth(1);calDate"),'2028-02-01')
 assert.equal(run("calendarCard()").match(/aria-pressed/g).length,29)
})
test('경기와 팀 훈련은 참석·불참만 집계하고 기존 확정분을 보존',()=>{
 const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
 const ctx=vm.createContext({bat:Array(12).fill(0),pit:Array(8).fill(0),ratio:()=>0,G:[0,1,2].map(kind=>({kind,records:{},votes:{}}))})
 const run=s=>vm.runInContext(s,ctx)
 run(src.slice(src.indexOf('function attendance('),src.indexOf('function myStats(')))
 const check=(att,total)=>assert.equal(run('aggregate(0).att+","+aggregate(0).total'),att+','+total)
 check(0,0)
 run('G[0].votes[0]=0;G[1].votes[0]=1;G[2].votes[0]=0')
 check(2,3)
 run('G[2].votes[0]=2')
 check(1,2)
 run('G[0].att=[false]')
 check(0,2)
})
test('경기·훈련 출석 분리, 전체 출석률은 두 비율의 평균이 아닌 횟수 기준',()=>{
 const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
 const summary=vm.runInNewContext(src.slice(src.indexOf('function attendance('),src.indexOf('function aggregate('))+src.slice(src.indexOf('function attendanceSummary('),src.indexOf('function attendanceView('))+'attendanceSummary')
 const events=[0,1,2,2,1].map((kind,i)=>({kind,votes:{0:[0,1,0,2,null][i]}}))
 assert.deepEqual({...summary(events,0)},{gYes:1,pYes:1,answered:3,overall:'67%',gameRate:'50%',practiceRate:'100%'})
 assert.equal(summary(events,1).overall,'–')
 events[1].att=[true]
 assert.equal(summary(events,0).overall,'100%')
})
