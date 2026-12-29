// Repeat the 27 Dec. mobile route and measure a guided, error-free run, not human retention.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
 // Fix the calendar, leaving normal timers and animation frames running.
 await p.clock.setFixedTime(new Date('2026-12-27T02:00:00Z'))
 await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
 const audit=await p.evaluate(async()=>{
   const $=sel=>document.querySelector(sel)
   let taps=0
   const tap=b=>{
     if(!b||b.disabled)throw Error('Missing/disabled control at '+taps+' '+el('question').innerText)
     taps++;b.click()
   }
   const opt=n=>tap(el('options').querySelectorAll(':scope>button')[n-1])
   const cell=i=>tap(el('board').children[i])
   function actions(text){
     for(const id of text.split(' ')){
       if(id==='x')tap($('dialog form button'))
       else if(id==='lit')tap($('main .focus-crop'))
       else if(/^\d+$/.test(id))opt(+id)
       else if(/^p\d+$/.test(id))tap(el('land').children[+id.slice(1)-1])
       else tap(el(id))
     }
   }
   const checkpoint=()=>[taps,s.boat,s.total,s.now,s.coins,s.boards,s.market]
   const route=[]
   actions('lit lit 1 lit lit lit');route.push(checkpoint())
   actions('skip port 1 3 5 1 p6 home all action 4');route.push(checkpoint())
   actions('action 1 1 x next action 1 x port 1 3 x p1 2 p1 p2 5 p2 p3 5 p3 next all next all port 4')
   route.push(checkpoint())
   actions('port 1 2 x p1 2 p2 4 p3 5 p3 next all');route.push(checkpoint())
   actions('next all next all port 4 action');route.push(checkpoint())
   console.log('farm '+JSON.stringify(route))
   actions('x')
   const events=[]
   const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   function deliver(n){
     const map=routeMap(n,s.day),seen=new Set(),q=[[map.initial,[]]]
     for(const [a,path] of q){
       if(map.complete(a)){
         for(const step of path)step<0?opt(step===-2?2:1):cell(step)
         return
       }
       const key=[a.pos,a.mask,a.t%4,a.pal,a.dog].join()
       if(seen.has(key))continue
       seen.add(key)
       for(const move of map.moves(a))q.push([move,[...path,move.i===a.pos?-1:move.i]])
     }
   }
   // Read face-up cards only. A mismatch remains visible until the next selection.
   function match(){
     const known=new Map()
     for(let k=0;k<60&&el('board');k++){
       const free=()=>[...el('board').children].flatMap((b,i)=>b.disabled?[]:[i])
       const a=free()
       const pair=a.find(i=>known.has(i)&&a.some(j=>i!==j&&known.get(j)===known.get(i)))
       const i=pair??a.find(i=>!known.has(i))
       cell(i)
       known.set(i,el('board').children[i].getAttribute('aria-label').replace(/^\d+番/,''))
       const j=free().find(j=>known.get(i)===known.get(j))??free().find(j=>!known.has(j))
       cell(j)
       if(el('board'))known.set(j,el('board').children[j].getAttribute('aria-label').replace(/^\d+番/,''))
     }
   }
   for(const id of [0,1,2,3,4,5,7,8,9,6]){
     const results=[]
     for(let n=1;n<=games[id][5];n++){
       const start=taps
       actions('play');opt(id+1);opt(1)
       if(id===0)deliver(n)
       if(id===1){
         opt(1)
         for(let j=0;j<100&&!$('.sea.hit');j++)await sleep(50)
         opt(1)
         for(let j=0;j<40&&el('meters');j++)tap($('#options>button.primary'))
       }
       if(id===2)while($('.queue')){
         const queue=[...document.querySelectorAll('.queue .icon')].map(i=>i.outerHTML)
         opt(1)
         for(const img of queue)tap([...el('board').children].find(b=>b.innerHTML===img))
       }
       if(id===3||id===7)while(el('board'))tap($('#board button:enabled'))
       if(id===4)match()
       if(id===5){
         const jobs=[[1,0],[2,1,1,0,0],[2,1,1,0,0,0],[2,1,1,1,0,0,0,0,0],[2,2,2,1,1,1,1,0,0,0,0,0,0]][n-1]
         for(const k of jobs){
           if(!$('#board button:enabled'))opt(1)
           tap($('#board button:enabled'));opt(k+1)
         }
         while(el('board'))opt(1)
       }
       if(id===8)while($('.sample')){
         const item=$('.sample').textContent.trim()
         opt(['みかん','いちご','真珠いちご'].includes(item)?2:['ジャム','焼きたてパン'].includes(item)?3:['卵','牛乳'].includes(item)?4:1)
       }
       if(id===9)while(el('board')){await sleep(350);tap($('[aria-label="モグラ"]'))}
       if(id===6){
         const track=$('.track'),log=$('.track .beach'),marker=parseFloat(track.style.getPropertyValue('--line-x'))
         let jumped=false
         for(let j=0;j<3000&&$('.track');j++){
           const x=parseFloat(log.style.left)
           if(x>marker)jumped=false
           if(!jumped&&x<=marker){opt(1);jumped=true}
           await frame()
         }
       }
       if(!$('.outcome.won'))throw Error([id,n,el('sheet').innerText].join('/'))
       actions('x')
       results.push([taps-start,stageInfo(id,n).stars])
     }
     const summary={name:games[id][0],stages:results.length,taps:results.reduce((a,b)=>a+b[0],0),stars:results.reduce((a,b)=>a+b[1],0)}
     events.push(summary);console.log(JSON.stringify(summary))
   }
   const total=checkpoint()
   const full={total,events,count:s.claimed.length,bag:book.bag,pet:book.pet,fish:book.fish.length,badges:book.badges}
   return full
 })
 console.log(JSON.stringify(audit))
 assert.equal(audit.count,105)
 assert.equal(audit.total[6],true)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
