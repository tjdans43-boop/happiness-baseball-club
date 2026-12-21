import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {serve} from '../lib/club.mjs'
test('홈 데이터 우선 표시와 동일한 사진 요청 공유',async()=>{
 const source=readFileSync(new URL('../login.js',import.meta.url),'utf8')
 const calls=[],window={}
 let Avatar
 const db={players:[{photoId:'a'},{photoId:'b'}]}
 const ctx={window,photos:new Map(),auth:{currentUser:{}},ready:Promise.resolve(),
  api:async path=>{calls.push(path);return path?{img:null}:db},
  HTMLElement:class{},customElements:{define:(name,cls)=>{Avatar=cls}}}
 vm.runInNewContext(source.slice(source.indexOf('window.clubRequest=')),ctx)
 assert.equal(await window.clubRequest(),db)
 assert.deepEqual(calls,[''])
 for(let i=0;i<2;i++)Object.assign(new Avatar(),{isConnected:true,dataset:{id:'a'}}).connectedCallback()
 assert.deepEqual(calls,['','?photo=a'])
})
test('사진 조회 권한과 응답 캐시 제한',async()=>{
 const store={getWithMetadata:async()=>({data:{members:[{uid:'u',slot:0,status:'active',photo:'a'}],games:[]}}),get:async()=> 'img'}
 const read=(uid,key)=>serve(store,uid,'owner',undefined,key)
 assert.equal((await read('other','a')).status,403)
 assert.equal((await read('u','b')).status,403)
 const r=await read('u','a')
 assert.match(r.headers.get('cache-control'),/no-store/)
 assert.equal((await r.json()).img,'img')
})
