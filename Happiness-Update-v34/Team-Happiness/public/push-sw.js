// This worker handles push only. No team data or requests are cached.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',event=>{
 let data={}
 try{data=event.data.json()}catch{}
 const {type,id,title,body}=data
 const url=new URL('/',self.location.origin)
 if(Number.isSafeInteger(id)&&type!=='cancel')url.searchParams.set('event',id)
 if(['line','join','score','mom','cancel','approval'].includes(type))url.searchParams.set('view',type)
 event.waitUntil(self.registration.showNotification(title||'해피니스 야구단',{
  body:body||'새 소식이 있습니다.',icon:'/happiness-192.png',lang:'ko',
  tag:'club-'+type+'-'+(id||0)+(type==='approval'?'-'+data.slot+'-'+data.category:''),data:{url:url.href}
 }))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 const url=new URL(event.notification.data.url)
 if(url.origin===self.location.origin)event.waitUntil(self.clients.openWindow(url.href))
})
