import {initializeApp} from 'firebase/app'
import {getAuth, GoogleAuthProvider, signInWithPopup, signOut, browserLocalPersistence, setPersistence} from 'firebase/auth'
let auth, initial
const photos=new Map()
async function init(){
 const res=await fetch('/api/team?config=1',{cache:'no-store'})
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
 if(body?.op==='profile'&&body.data.img&&[...photos.values()].includes(body.data.img))delete body.data.img
 const d=await api('',body)
 if(d.players){
 const queue=d.players.filter(p=>p.photoId)
 await Promise.all(Array.from({length:4},async()=>{
 while(queue.length){
 const p=queue.shift(),k=p.photoId
 if(!photos.has(k))photos.set(k,(await api('?photo='+encodeURIComponent(k))).img)
 p.img=photos.get(k)
 }
 }))
 }
 return d
}
