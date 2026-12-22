import {test} from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFileSync} from 'node:fs'
test('종료 후 수정 창과 야수선택 입력 버튼',()=>{
 const src=readFileSync(new URL('../public/app.js',import.meta.url),'utf8')
 const elements={sum0:{dataset:{}},a0_0:{value:'10'},a0_1:{value:''}}
 const keys={},input={},node={classList:{add(){},remove(){}},querySelector:s=>s==='input'?input:{setAttribute(){}}}
 const rows={children:[],append(el){this.children.push(el)},querySelectorAll(){return [input]}}
 const ctx=vm.createContext({
  g:{team:'상대',score:[10,13],allowedRuns:13,board:[['10'],['99']],records:{},plays:{}},
  staff:true,director:true,P:[{}],who:()=>'',inns:()=>2,arr:n=>Array.from({length:n},(_,i)=>i),
  metrics:[],join:a=>a.join(''),esc:String,choice:()=>'',inp:(l,k)=>'name="'+k+'"',
  btn:k=>k,form:s=>s,modal:(t,s)=>ctx.html=s,bind:fn=>ctx.save=fn,send:a=>ctx.req=a,
  document:{createElement:()=>node},$:s=>({'#pop form':{elements},'#paRows':rows,'#pop .playKeys':keys}[s]||{})
 })
 for(const [start,end] of [['function opponentRuns','function boxScore'],['function playForm','function subForm'],['function score(live','const leagueName']]){
  vm.runInContext(src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start))),ctx)
 }
 ctx.score()
 assert.match(ctx.html,/13점/)
 assert.doesNotMatch(ctx.html,/sum1|a1_|99점/)
 elements.a0_1.value='3';elements.a0_1.oninput()
 assert.equal(elements.sum0.value,13)
 ctx.save({sum0:'13',away:'0'})
 assert.equal(ctx.req.data.score.join(','),'13,13')
 ctx.playForm(0,1)
 assert.match(ctx.html,/야수선택/)
 for(const textContent of ['유땅','야수선택'])keys.onclick({target:{closest:()=>({textContent})}})
 ctx.save()
 assert.equal(ctx.req.data,'유땅(야선)')
})
