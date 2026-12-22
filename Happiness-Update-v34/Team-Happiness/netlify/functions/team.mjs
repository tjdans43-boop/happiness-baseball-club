import {manualReminder,deviceAction,dispatch,notice,forgetDeviceOwner} from '../../lib/push.mjs'
import {getStore} from '@netlify/blobs'
import {initializeApp,getApps} from 'firebase-admin/app'
import {getAuth} from 'firebase-admin/auth'
import {ZodError} from 'zod'
import {serve} from '../../lib/club.mjs'
export const config={path:'/api/team'}
const reply=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
export default async function team(req){
 const url=new URL(req.url)
 const projectId=process.env.CLUB_PROJECT_ID?.trim(),apiKey=process.env.CLUB_API_KEY?.trim(),owner=process.env.CLUB_OWNER_UID?.trim()
 if(!projectId||!apiKey)return reply({error:'Netlify에서 CLUB_PROJECT_ID와 CLUB_API_KEY를 설정하고 다시 배포해 주세요.'},503)
 if(req.method==='GET'&&url.searchParams.has('config'))return Response.json({projectId,apiKey,authDomain:projectId+'.firebaseapp.com'},{headers:{'Cache-Control':'private, max-age=300'}})
 if(!['GET','POST'].includes(req.method))return reply({error:'지원하지 않는 요청입니다.'},405)
 let user
 try{
   const app=getApps()[0]||initializeApp({projectId})
   user=await getAuth(app).verifyIdToken((req.headers.get('authorization')||'').replace(/^Bearer /,''))
 }catch{return reply({error:'로그인 유효 시간이 지났습니다. 새로고침해 주세요.'},401)}
 if(user.firebase.sign_in_provider!=='google.com'||!user.email_verified)return reply({error:'인증된 Google 계정만 사용할 수 있어요.'},403)
 if(!owner)return reply({setup:user.uid})
 if(req.method==='POST'&&(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('x-club')!=='happiness'))return reply({error:'요청을 확인해 주세요.'},400)
 try{
   const store=getStore({name:'team-happiness',consistency:'strong'})
   const body=req.method==='POST'?await req.json():undefined
   if(body!==undefined&&(!body||typeof body.op!=='string'))return reply({error:'잘못된 요청입니다.'},400)
   if(['reminderPreview','reminderSend'].includes(body?.op))return await manualReminder(store,user.uid,owner,body)
   if(body?.op.startsWith('push'))return await deviceAction(store,user.uid,body)
   return await serve(store,user.uid,owner,body,url.searchParams.get('photo'),(type,x)=>
    type==='forget'?forgetDeviceOwner(store,x):dispatch(store,owner,notice(type,x)))
 }catch(e){
   if(e instanceof ZodError||e instanceof SyntaxError)return reply({error:'입력값과 숫자 범위를 확인해 주세요.'},400)
   console.error('team service',e.name)
   return reply({error:'팀 저장소에 연결할 수 없어요. 다시 시도해 주세요.'},500)
 }
}
