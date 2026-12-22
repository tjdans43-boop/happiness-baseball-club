// Same column order as the manual batting form. A hit is also an at-bat.
const columns=[
 /^(?:[1-9유투포일이삼좌중우내외]?(?:땅|플|직|실|파플|야선|땅볼|플라이|직선타)|실책|야수선택|병살타?|아웃|범타|내야땅볼|외야플라이)$/,
 /^(?:[좌중우유투포일이삼1-9]?(?:안|안타|내안|내야안타)|단타|1루타|좌중안|우중안)$/,
 /^(?:[좌중우]{0,2}2(?:루타)?|2루타)$/, /^(?:[좌중우]{0,2}3(?:루타)?|3루타)$/,
 /^(?:[좌중우]?(?:홈|홈런)|그라운드홈런|HR)$/i, null, /^(?:4구|볼넷|고의4구|고의사구|BB)$/i,
 /^(?:사구|몸에맞는공|HBP)$/i,/^(?:삼진|삼진아웃|낫아웃|루킹삼진|헛스윙삼진|K)$/i,null,
 /^(?:[좌중우]?희플|희생플라이)$/,null
]
// Newlines separate plate appearances. Keep legacy comma-separated totals intact.
export function parseCell(value){
 const b=Array(12).fill(0),unknown=[]
 for(const line of value.split(/\r?\n/)){
  const part=parseAppearance(line)
  part.b.forEach((v,i)=>b[i]+=v)
  unknown.push(...part.unknown)
 }
 return {b,unknown}
}
function parseAppearance(value){
 const b=Array(12).fill(0),unknown=[]
 const parts=value.trim().replace(/그라운드\s+홈런/g,"그라운드홈런").replace(/(\d+)\s+(타점|득점|도루)/g,'$1$2')
  .replace(/(타점|득점|도루)\s*(\d+)(?=$|[,，)\s])/g,'$2$1')
  .replace(/([가-힣])(?=\d+(?:타점|득점|도루))/g,'$1 ')
  .split(/[\s,，、/;·+()（）]+/).filter(Boolean)
 let hr=0,rbi=false,runs=false,fielded=false
 for(const item of parts){
  const mark=item.match(/^(\d{0,2})(타점|도루|득점)$/)
  if(mark){
   const i={타점:5,도루:9,득점:11}[mark[2]]
   b[i]+=Number(mark[1]||1)
   if(i===5)rbi=true
   if(i===11)runs=true
   continue
  }
  // The keypad also inserts commas before modifiers. A new line always starts a new PA.
  if(fielded && /^(실책|야선|야수선택)$/.test(item))continue
  fielded=/^(?:[1-9유투포일이삼좌중우내외]?(?:땅|플|직|파플|땅볼|플라이|직선타)|내야땅볼|외야플라이)$/.test(item)
  if(/^(희타|희생번트|도루자|도실|폭투|포일|견제사|주루사|보크)$/.test(item))continue
  const i=columns.findIndex(re=>re?.test(item))
  if(i<0){unknown.push(item);continue}
  b[i]++
  if([1,2,3,4,8].includes(i))b[0]++
  if(i===4)hr++
 }
 if(!rbi)b[5]+=hr
 if(!runs)b[11]+=hr
 return {b,unknown}
}
export function derive(plays){
 const b=Array(12).fill(0),missed=[]
 let used=false
 for(const [inning,value] of Object.entries(plays||{})){
  if(!value.trim())continue
  const row=parseCell(value)
  if(row.unknown.length){missed.push(inning);continue}
  used=true
  row.b.forEach((n,j)=>b[j]+=n)
 }
 return {b:used&&!missed.length?b:null,missed}
}
// Apply to the read response only, keeping manual totals as a reversible fallback.
export function projectBatting(game){
 for(const [id,plays] of Object.entries(game.plays||{})){
  const {b,missed}=derive(plays)
  if(missed.length)(game.unparsed??={})[id]=missed
  if(!b)continue
  const manual=game.records[id]
  game.records[id]={b,auto:true,manual:!!manual?.b,p:manual?.p??null,ok:manual?.p?manual.ok:true}
 }
}
