import {initializeApp} from 'firebase/app'
import {getAuth, GoogleAuthProvider, signInWithPopup, signOut, browserLocalPersistence, setPersistence} from 'firebase/auth'
let auth, initial
const photos=new Map()
async function init(){
 const res=await window.clubConfigRequest||await fetch('/api/team?config=1')
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('Netlify 서버 연결을 확인해 주세요.')
 const config=await res.json()
 if(config.error)throw Error(config.error)
 auth=getAuth(initializeApp(config))
 await auth.authStateReady()
 await setPersistence(auth,browserLocalPersistence)
 initial=auth.currentUser?.uid
 auth.onAuthStateChanged(user=>{if(initial&&user?.uid!==initial)location.reload()})
}
let ready
window.googleLogin=async function(){
 const provider=new GoogleAuthProvider()
 provider.setCustomParameters({prompt:'select_account'})
 try{await signInWithPopup(auth,provider);location.reload()}
 catch(e){
 const errors={'auth/unauthorized-domain':'Firebase 승인된 도메인에 현재 주소를 추가해 주세요.','auth/popup-closed-by-user':'로그인 창이 닫혔어요.','auth/operation-not-allowed':'Firebase에서 Google 로그인을 사용 설정해 주세요.','auth/popup-blocked':'Safari 또는 Chrome에서 팝업을 허용해 주세요.'}
 document.querySelector('#loginError').textContent=errors[e.code]||('Safari 또는 Chrome에서 다시 시도해 주세요. '+(e.code||''))
 }
}
window.googleLogout=async()=>{await signOut(auth);location.reload()}
async function api(path,body,retry=true){
 const token=await auth.currentUser.getIdToken(!retry)
 const res=await fetch('/api/team'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+token,'X-Club':'happiness','Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'})
 if(res.status===401&&retry)return api(path,body,false)
 if(!res.headers.get('content-type')?.includes('application/json'))throw Error('서버에 연결할 수 없습니다.')
 const d=await res.json()
 if(d.error)throw Error(d.error)
 return d
}
window.clubRequest=async body=>{
 await (ready??=init())
 if(!auth.currentUser)return {signin:true}
 const d=await api('',body)
 if(d.players){
  const active=new Set(d.players.map(p=>p.photoId).filter(Boolean))
  for(const key of photos.keys())if(!active.has(key))photos.delete(key)
 }else if(!body)photos.clear()
 return d
}

// A page-local cache only. Share a request when several views show the same player.
const waiting=new Set()
let inflight=0
function paintPhoto(el,img){
 if(!el.isConnected||!img?.startsWith('data:image/jpeg;base64,'))return
 const image=new Image()
 image.alt=''
 image.className=el.className
 image.onload=()=>{if(el.isConnected)el.replaceWith(image)}
 image.src=img
}
function pump(){
 while(inflight<4&&waiting.size){
  const el=waiting.values().next().value
  waiting.delete(el)
  if(!el.isConnected)continue
  const key=el.dataset.id
  let task=photos.get(key)
  if(!task){
   inflight++
   task=api('?photo='+encodeURIComponent(key)).then(d=>d.img).catch(()=>null).finally(()=>{inflight--;pump()})
   photos.set(key,task)
  }
  task.then(img=>{
   if(photos.get(key)!==task)return
   if(img)paintPhoto(el,img)
   else photos.delete(key)
  })
 }
}
function enqueue(el){
 observer?.unobserve(el)
 waiting.add(el)
 pump()
}
const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting)enqueue(e.target)
},{rootMargin:'140px'}):null
customElements.define('club-photo',class extends HTMLElement{
 connectedCallback(){
  if(observer&&!photos.has(this.dataset.id))observer.observe(this)
  else enqueue(this)
 }
 disconnectedCallback(){observer?.unobserve(this);waiting.delete(this)}
})
