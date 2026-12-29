// Chrome button route, no inventory, money, timer or progression injection.
const { chromium }=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',err=>{errors.push(err.message);console.error(err.message)})
 p.on('console',m=>{if(m.type()==='log')console.log(m.text())})
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+09:00'))
 const url=process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href
 if(process.env.PARTY)await p.addInitScript(()=>{
   let seed=721
   Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 })
 await p.goto(url)
 const shot=async name=>{
   await p.waitForTimeout(300)
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})
   assert(await p.evaluate(()=>el('sheet').scrollWidth<=el('sheet').clientWidth+2 && document.body.scrollWidth<=innerWidth))
 }
 await p.evaluate(()=>{
   let count=0
   const opts=()=>[...document.querySelectorAll('#options>button')]
   function tap(arg){
     const b=typeof arg==='string'?el(arg):typeof arg==='number'?opts()[arg-1]:arg
     if(!b||b.disabled)throw Error([arg,b?.innerText,count,s.coins,s.boat,el('question').innerText,el('options').innerText.slice(0,320),s.basket].join('/'))
     b.click();count++
   }
   const word=t=>tap(opts().find(b=>b.textContent.includes(t))||('missing '+t))
   const close=()=>tap(document.querySelector('dialog form button'))
   const plot=i=>tap(el('land').children[i])
   const seq=txt=>{
     for(const x of txt.split(' ')){
       if(x==='x')close()
       else if(x==='lit')tap(document.querySelector('main .focus-crop'))
       else if(x==='guide')tap(document.querySelector('#sheet .focus-crop'))
       else if(/^p[0-9]/.test(x))plot(+x.slice(1)-1)
       else tap(/^\d+$/.test(x)?+x:x)
     }
   }
   function status(label){console.log(JSON.stringify([label,count,s.boat,level(s),s.coins,s.evening.done.length,s.evening.tickets,s.evening.shows]))}
   function harvestAll(){
     let n=0
     while(s.mine.some(Boolean)){
       if(++n>20)throw Error('stuck')
       const jumping=inPort&&timing==='jump'
       if(el('all').disabled||inPort&&timing==='wait'&&s.mine.some(p=>p&&!ripe(p))){
         if(inPort&&totals)totals.forward++
         tap(jumping?(el('untilShip').disabled?'untilAll':'untilShip'):'next')
       }else{
         if(inPort&&totals)totals.collect++
         tap('all')
       }
     }
   }
   function plant(k,breed=false){
     if(!s.mine.includes(null))harvestAll()
     const i=s.mine.indexOf(null)
     plot(i)
     if(k<5)tap(k+1)
     else word(items[k].name)
     plot(i)
     if(breed){tap('breed');word((i+1)+'番');if(el('sheet').open)close()}
   }
   function crop(...ks){ks.forEach(k=>plant(k));harvestAll()}
   let packets=false,totals=null,diverse=false,timing='',inPort=false,quick=''
   function sail(){
     const start=count;inPort=true
     const smart=quick==='mixed'||quick==='trade',q=sel=>document.querySelector(sel)
     const useMachine=smart&&s.orders.some(o=>o.some(([k])=>!items[k].price&&
       (s.basket[k]||Object.keys(s.jobs).some(i=>buildings[i].gives[0]===k))))
     const ids=s.orders.map((o,i)=>o.every(([k])=>items[k].price)?i+1:0).filter(Boolean)
     if(quick){
       tap(q(useMachine?'.goodsPair':'.vegPair'))
       if(totals){totals.port++;if(useMachine)totals.goods++}
     }else{tap('port');tap(ids[0]);tap(ids[1]);close()}
     if(packets){
       if(diverse){
         const tip=[...document.querySelectorAll('.helpTip')].find(b=>b.innerText.includes('1区画あく'))
         if(tip){tap(tip);tap(document.querySelector('.shareSpot'));tap('home');totals.visits++}
         const again=[...document.querySelectorAll('.regrow')].find(b=>[1,2].some(k=>b.innerText.includes(items[k].name)&&shortfall(s)[k]%4===2))
         if(again){tap(again);totals.second++}
       }
       for(let cycle=0;!canSail(s);cycle++){
         if(cycle>3)throw Error('missing seed or harvest')
         let b
         while((b=document.querySelector('.seedPack:enabled'))){tap(b);if(totals)totals.sow++}
         while((b=document.querySelector('#cans button:enabled'))){tap(b);if(totals)totals.water++}
         if(diverse&&(b=document.querySelector('.capture'))){tap(b);totals.creatures++}
         if(['foster','fosterCare'].includes(quick)&&q('.fosterSeed')){
           tap(q('.fosterSeed'));totals.sides++
           while((b=q('#cans button:enabled'))){tap(b);totals.water++}
         }
         if(['patch','choice','party','guests','life'].includes(quick)&&q('#mixSeeds:not([hidden])')){
           const n=s.mine.filter(x=>!x).length
           tap('mixSeeds')
           let choice
           if(['choice','party','life'].includes(quick)){
             const target=quick==='life'?[0,1,2,4,3,5,2,5,1,0,3,4]:[0,1,2,4,3,5,2,5,0,2,3,4]
             if(quick==='choice'){
               tap(q('.mixProgress'))
               const score=b=>(b.innerText.includes('記入済')?100:0)+(b.innerText.includes(' ・ 初')?0:10)+(b.innerText.includes('→')?1:0)
               choice=[...document.querySelectorAll('.duetPick,.plantMix[class*="duet"]')].sort((a,b)=>score(a)-score(b))[0]
             }else{
               const sel='.duet'+target[totals.portIndex]
               if(!q(sel))tap(q('.morePairs'))
               choice=q(sel)
               if(!choice)throw Error('missing pair '+sel)
             }
           }else if(quick==='guests')choice=q('.duetPick')
           totals.options=document.querySelectorAll('.duetPick').length
           totals.pick=choice?[...document.querySelectorAll('.duetPick')].indexOf(choice)+1:0
           totals.swap=!!choice&&choice.innerText.includes('→')
           tap(choice||q('.plantMix'))
           totals.pair=s.duet?.i??null
           totals.sides+=n-s.mine.filter(x=>!x).length
           while((b=q('#cans button:enabled'))){tap(b);totals.water++}
         }
         if(['manual','stall','best'].includes(quick)&&q('.sideSeed')){
           const k=+q('.sideSeed').dataset.crop
           while(s.mine.includes(null)&&s.coins>=seedCost(k)){plant(k);totals.sides++;totals.water++}
         }
         if((smart||quick==='extra'||quick==='both')&&q('.sideSeed')){
           tap(q('.sideSeed'));totals.sides++
           while((b=q('#cans button:enabled'))){tap(b);totals.water++}
         }
         if(['care','both','fosterCare'].includes(quick)){
           for(const k of [4,3,2]){
             const i=s.mine.findIndex(p=>p&&p.hill==null&&p.kind===k&&!p.second&&p.water&&!ripe(p))
             if(i<0)continue
             tap('breed');word((i+1)+'番');totals.bred++;break
           }
         }
         if(quick==='life'&&s.duet?.again){
           const d=s.duet,t=x=>tap(q(x))
           if(d.i===1){
             t('.berryCare');word((s.mine.findIndex(p=>p?.duet===1&&p.kind===2)+1)+'番')
           }else if(d.i===2){
             t('.pigCare');tap(1);close()
           }else{
             t('.pauseCrop');tap('untilShip');t('.pickFirst')
             if(d.i===0){t('.plantAfter');word('浜の花');while(q('#cans button:enabled'))t('#cans button:enabled')}
             if(d.i===3){t('.rabbitCare');tap(2);close()}
             if(d.i===4){
               t('.growSecond');let n=0
               while(!q('.pickSecond')&&n++<10)tap('next')
               t('.pickSecond')
             }
             if(d.i===5){t('.makeJam');if(s.jobs[1]!=null)tap(2);tap(2);close()}
           }
         }
         harvestAll()
         if(quick==='life'&&s.jobs[1]<=s.now)seq('build 2 x')
         if(['patch','choice','party','guests','life','best'].includes(quick)&&stock(s).slice(4).some(Boolean)){
           tap('standOpen')
           if(q('#standFeature:enabled'))tap('standFeature');else close()
         }
         if(quick==='stall'){
           for(let k=4;k<items.length;k++)if(stock(s)[k]&&[4,14,15,16].includes(k))seq('build 7 '+(k-3))
         }
         if(useMachine)for(const i of Object.keys(s.jobs))if(shortfall(s)[buildings[i].gives[0]]){
           while(s.now<s.jobs[i])tap('next')
           tap(q('.collectGoods'))
         }
       }
     }else shortfall(s).forEach((q,k)=>{for(;q>0;q-=4){plant(k);if(totals){totals.sow+=2;totals.water++}}})
     harvestAll()
     if(quick){
       const save=smart&&q('#dockTip .saveFeed:not(.saved)')
       if(save)tap(save)
       tap(q('#loadBoat:not([hidden])')&&!el('picking').hidden?el('loadBoat'):q('#packets .primary'))
       if(['full','extra','trade','normal','foster','fosterCare','care','both','manual','stall','patch','choice','party','guests','life','best'].includes(quick)&&q('.saleToggle')){
         tap(q('.saleToggle'));totals.port++
       }
       tap(q('.withSale').disabled?q('.boatOnly'):q('.withSale'))
       if(totals)totals.port+=2
       if(save){tap(q('.startGoods'));totals.saved++}
     }else{
       const at=count;seq('port 4')
       if(!el('sell').disabled)tap('sell')
       if(totals)totals.port+=4+count-at
     }
     if(totals)totals.clicks+=count-start
     inPort=false
   }
   function make(id){
     seq('build '+(id+1)+' x')
     while(s.jobs[id]>s.now)tap('next')
     seq('build '+(id+1)+' x')
   }
   function pick(i){
     tap('fair')
     const text=['桟橋の花壇','船のお弁当','ジャムの試食台','白い花飾り','星の船灯','プリン屋台','南国の庭','虹の遊覧船','海辺の朝食会'][i]
     word(text)
     if(s.evening.active!==i)word('この依頼')
     close()
   }
   function complete(i){
     pick(i)
     while(s.evening.visits[i]<=Math.floor(i/3))sail()
     if(i===0)crop(14)
     if(i===1)crop(3,1)
     if(i===2){crop(2);make(1)}
     if(i===3||i===4){plant(i-1,true);harvestAll()}
     if(i===5){crop(3,0);make(0);make(3)}
     if(i===6)crop(15,14)
     if(i===7){plant(4,true);plant(1);harvestAll()}
     if(i===8){seq('build 5 x');crop(3,0,2);make(0);make(3);make(4);make(1)}
     while(s.coins<200+[100,360,700][Math.floor(i/3)])sail()
     seq('fair 1')
     const before=s.coins
     word('納めて完成')
     if(s.coins!==before-[100,360,700][Math.floor(i/3)]||s.evening.done.length!==i+1)throw Error('payment')
     status('project '+i)
     close()
   }
   function material(k){
     if(k<=4||k>=14)crop(k)
     else if(k<8){plant(k-3,true);harvestAll()}
     else{crop([3,2,0][k-8]);make([0,1,3][k-8])}
   }
   function display(n,extra=false){
     if(!extra)while(s.evening.tickets<1)sail()
     tap('fair')
     if(n===1)word('のお題で作る')
     else{word(n+'幕で自由');word('この幕をお題')}
     if(n>1){
       word('この幕を後ろへ')
       const color=document.querySelector('[data-slot="0"]')
       color.value='2';color.dispatchEvent(new Event('change'))
       word('この幕をお題')
     }
     close()
     for(const [k,q] of s.evening.hold){
       if(s.basket[k]<q)material(k)
     }
     tap('fair');word('制作の続き')
     const before=s.coins,wins=book.quay.posters.length
     word('無料で試写');word('戻る')
     if(s.coins!==before)throw Error('preview')
     word(extra?'臨時公演を確認':'公演内容');word('打ち上げる')
     if(s.coins!==before-n*300-(extra?900:0)||book.quay.posters.length!==Math.min(wins+1,4))throw Error('show payment')
     status('show '+n)
   }
   function compare(speed=false){
     // Fork the real 21st sailing checkpoint. Replay the same harvest quality rolls.
     const state=localStorage.getItem(key),old=count,roll=rollQuality
     const restore=()=>{localStorage.setItem(key,state);loadDay();show('A/B')}
     const runs=[]
     try{
       const paths=speed==='mix'?[0,17,632,1800].flatMap(seed=>['normal','patch','best'].map(mode=>[12,true,false,'jump',mode,seed])):
         speed==='stand'?[0,17,632,1800].flatMap(seed=>['normal','extra','manual','stall'].map(mode=>[12,true,false,'jump',mode,seed])):
         speed==='hill'?[0,17,632,1800].flatMap(seed=>['normal','extra','care','both','foster','fosterCare','manual','stall'].map(mode=>[12,true,false,'jump',mode,seed])):
         speed==='profit'?[0,17,632,1800].flatMap(seed=>['','extra','trade'].map(mode=>[9,true,mode==='trade','jump',mode,seed])):
         speed==='budget'?[0,17,632,1800].flatMap(seed=>['','safe','mixed'].map(mode=>[9,true,mode==='mixed','jump',mode,seed])):
         speed==='dock'?[6,9,12].flatMap(n=>['','full','safe','mixed'].map(mode=>[n,true,mode==='mixed','jump',mode])):
         speed?[[false,true,false,'step'],[false,true,false,'jump'],[true,true,false,'step'],[true,true,false,'wait'],[true,true,false,'jump'],[true,true,true,'jump']]:
         [[false,false,false],[false,true,false],[true,false,false],[true,true,false],[true,true,true]]
       for(const [expand,use,mixed,method,mode,seed=912] of paths){
         quick=mode||''
         timing=method||''
         restore();let rng=seed,size=721
         rollQuality=p=>{
           if(seed===0)p.luck=.99
           if(p.luck==null)p.luck=(rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296
           if(p.massRoll==null)p.massRoll=(size=(Math.imul(1664525,size)+1013904223)>>>0)/4294967296
           return roll(p)
         }
         packets=use
         if(expand&&expand!==6)seq('build 3 x')
         if(expand===12)seq('community 3')
         diverse=mixed
         if(['stall','patch','best'].includes(mode))seq('build 7 x')
         totals={bred:0,timing,quick,port:0,goods:0,saved:0,sides:0,forward:0,collect:0,clicks:0,sow:0,water:0,visits:0,creatures:0,second:0}
         for(const n of [1,3,5,1]){display(n);close()}
         const output=[s.boat,s.coins,s.sales,s.total,s.harvests,level(s),s.boards,s.basket.slice(),s.evening.tickets,s.evening.shows,book.quay.posters,s.now,s.flies,s.shells,book.bag.chests,s.fair.best]
         const report={plots:s.mine.length,packets,...totals,seed,inventory:salesValue(s.basket),thanks:Object.keys(book.thanks),output}
         if(speed==='hill'){
           const h=book.hill
           report.credit=h.credit;report.returned=h.returned.slice()
           if(!h.done[0])crop(14)
           if(!h.done[3]){seq('hillGate 1 2');harvestAll()}
           let paid=0,used=0
           for(const z of [0,1,2,0]){
             seq('hillGate '+(2+z))
             const build=document.querySelector('.buildHill')
             if(build&&!build.disabled){
               const prev=s.coins,c=h.credit;tap(build);paid+=prev-s.coins;used+=c-h.credit
               if(s.coins<200)throw Error('budget')
             }
             close()
           }
           Object.assign(report,{paid,used,after:s.coins,stages:h.stages,left:h.credit})
         }
         console.log('A/B '+JSON.stringify(report))
         if((mode!=null?quick==='full':use&&!mixed&&timing!=='step')&&JSON.stringify(output)!==JSON.stringify(runs.at(-1).output))throw Error('unequal outcome')
         runs.push(report)
       }
     }finally{
       quick='';totals=null;packets=false;diverse=false;timing='';count=old;rollQuality=roll;restore()
     }
   }
   function postGarden(){
     const state=localStorage.getItem(key),roll=rollQuality,orig=noteHarvest
     console.log('START '+JSON.stringify({coins:s.coins,boat:s.boat,stages:book.hill.stages}))
     for(const seed of [0,17,632,1800,-1])for(const mode of ['normal','patch','guests','choice','party','life']){
       localStorage.setItem(key,state);loadDay();show('study')
       packets=true;timing='jump';quick=mode
       let rng=seed,size=721,grades=[0,0,0,0,0]
       rollQuality=p=>{
         if(p.luck==null)p.luck=seed===0?.99:seed===-1?.10:(rng=(Math.imul(1664525,rng)+1013904223)>>>0)/4294967296
         if(p.massRoll==null)p.massRoll=(size=(Math.imul(1664525,size)+1013904223)>>>0)/4294967296
         return roll(p)
       }
       noteHarvest=(p,n)=>{grades[rollQuality(p)]++;return orig(p,n)}
       totals={port:0,clicks:0,sow:0,water:0,sides:0}
       for(let i=0;i<12;i++){
         const cash=s.coins,start=s.now,steps=count,prev=s.sales
         totals.portIndex=i;totals.pair=null;totals.pick=0;totals.swap=false;totals.options=0
         grades.fill(0)
         sail()
         const after=s.coins,ops=count-steps,a=book.hill.party
         let skip=false
         if(['guests','party','life'].includes(mode)&&a.tickets){
           const q=sel=>document.querySelector(sel)
           tap('partyGate');tap(q('.planParty'))
           const sel=q('.partyControls select')
           sel.selectedIndex=seed===0?1:seed<0?3:2;sel.dispatchEvent(new Event('change'));count++
           if(q('.hostParty').disabled)skip=true
           else tap(q('.hostParty'))
           close()
         }
         if(s.coins<0||s.basket.some(n=>n<0))throw Error('underflow')
         if(i===11){
           if(mode==='life'&&(a.fields.length!==6||a.shows.length!==4))throw Error('missing care scenes')
           if(mode==='party'&&(a.played.length!==4||a.shows.length!==4))throw Error('theme coverage')
           if(mode!=='life'&&party.story.score()>6)throw Error('automatic unlock')
         }
         console.log('ROW '+JSON.stringify({seed,mode,boat:s.boat,coins:s.coins,net:s.coins-cash,sold:s.sales-prev,ops,clicks:count-steps,elapsed:s.now-start,pair:totals.pair,pick:totals.pick,swap:totals.swap,options:totals.options,seen:a.seen.length,tickets:a.tickets,score:party.story.score(),fields:a.fields.length,themes:a.played.length,theme:s.coins===after?null:a.shows[0]?.theme,fee:after-s.coins,skip,grades:[...grades]}))
       }
     }
     quick='';totals=null;packets=false;timing='';noteHarvest=orig;rollQuality=roll
     localStorage.setItem(key,state);loadDay();show('finish')
   }
   window.route={postGarden,usePlan(mode=''){packets=true;timing='jump';quick=mode},compare,seq,crop,tap,close,word,pick,sail,complete,display,status}
   seq('lit lit guide lit lit lit lit guide guide guide lit lit guide lit lit guide')
   status('sail')
   seq('skip visit 1 p2 1 home visit 2 p1 1 home visit 3 p2 1 home build 1 1 x next next build 1 x port 1 3 x')
   crop(1,4,4);seq('port 4 port 1 2 x');crop(1,3);seq('port 4 feast x')
   seq('trade 2 p1 3 p1 p2 4 p2 breed 1 breed 1 next all next all build 2 2 4 4 1 x next next next build 1 2 4 x')
   crop(0,1,2,4,0,1);seq('community 2 1 p1 next all')
   for(let j=0;j<3;j++)seq('community 1 1 1 x')
   seq('kitchen 1 1 x')
   status('diary')
   if(s.fair.tasks!==7)throw Error('incomplete')
   tap('fair')
 })
 await shot('pier-first')
 // Same real save in an isolated browser context. Check competing uses of jam.
 const alt=await browser.newPage({viewport:{width:320,height:740}})
 alt.on('pageerror',err=>errors.push(err.message))
 await alt.clock.setFixedTime(new Date('2026-12-27T19:30:00+09:00'))
 await alt.goto(url)
 await alt.evaluate(file=>localStorage.setItem(key,file),await p.evaluate(()=>localStorage.getItem(key)))
 await alt.reload()
 await alt.click('#fair')
 const choose=t=>alt.locator('#options>button').filter({hasText:t}).first().click({timeout:3000})
 await choose('ジャムの試食台');await choose('この依頼')
 assert.equal(await alt.evaluate(()=>stock(s)[9]),0)
 await choose('取り置きを外す')
 assert.equal(await alt.evaluate(()=>stock(s)[9]),1)
 await choose('畑に戻る')
 await alt.evaluate(()=>{
   // Grow the missing strawberry if the first story used it up.
   const click=i=>document.querySelectorAll('#options>button')[i].click()
   el('land').children[0].click();click(2);el('land').children[0].click()
   while(s.mine.some(Boolean)){if(el('all').disabled)el('next').click();else el('all').click()}
   el('kitchen').click();click(0);click(0)
 })
 assert.deepEqual(await alt.evaluate(()=>[s.fair.served,s.evening.visits[2],s.evening.fresh.length]),[2,1,0])
 await alt.reload()
 assert.deepEqual(await alt.evaluate(()=>[s.evening.active,s.evening.visits[2],s.evening.protect,document.documentElement.dataset.sky]),[2,1,false,'night'])
 await alt.close()
 await p.evaluate(()=>{
   const {close,complete,pick,tap,seq}=route
   close();pick(0);seq('mail mail')
   if(s.evening.visits[0]||s.evening.fresh.length)throw Error('time skip')
   pick(1);pick(0)
   for(let i=0;i<9;i++)complete(i)
   tap('fair')
 })
 await shot('pier-workshop')
 if(process.env.STAND==='mix')await p.evaluate(()=>{route.close();route.compare('mix');route.tap('fair')})
 if(process.env.STAND==='compare')await p.evaluate(()=>{route.close();route.compare('stand');route.tap('fair')})
 if(process.env.HILL==='compare')await p.evaluate(()=>{route.close();route.compare('hill');route.tap('fair')})
 if(process.env.DOCK){
   const mode=process.env.DOCK
   if(!['compare','budget','profit'].includes(mode))await require('./dock.cjs')(browser,p,url,errors)
   if(mode!=='touch')await p.evaluate(test=>{route.close();route.compare(test);route.tap('fair')},['budget','profit'].includes(mode)?mode:'dock')
 }
 if(process.env.PICKING==='play')await p.evaluate(()=>route.usePlan())
 else if(process.env.PICKING){
   if(process.env.PICKING!=='compare')await require('./harvest.cjs')(browser,p,url,errors)
   await p.evaluate(()=>{route.close();route.compare(true);route.tap('fair')})
 }
 if(process.env.TENDING){
   await require('./tending.cjs')(browser,p,url,errors)
   await p.evaluate(()=>{route.close();route.compare();route.tap('fair')})
 }
 if(process.env.DOCK)await p.evaluate(()=>route.usePlan('safe'))
 await p.evaluate(()=>{route.close();route.display(1);route.word('お気に入り')})
 await p.waitForTimeout(1050)
 await shot('pier-show')
 await p.evaluate(()=>{
   route.close()
   for(const n of [3,5,1]){route.display(n);route.close()}
   route.status('finish')
   for(const light of ['morning','day','evening','night']){
     el('sky').value=light;el('sky').dispatchEvent(new Event('change'))
     route.tap('fair')
     if(!document.querySelector('#sheet .quayScene.'+light))throw Error(light)
     route.close()
   }
   route.seq('album prints')
 })
 await shot('pier-collection')
 for(const width of [320,1240]){
   await p.setViewportSize({width,height:844})
   await shot('pier-collection-'+width)
 }
 await p.evaluate(()=>{
   const {seq,close,display,status,tap,sail}=route
   close()
   display(1,true);close()
   status('encore')
   while(s.coins<3275)sail()
   const before=s.coins
   for(const id of [3,6,7,8,9])seq('build '+id+' x')
   for(const id of [3,4,5,6,7,8]){seq('community '+id);if(el('sheet').open)close()}
   for(let n=1;n<=6;n++)seq('pasture '+(2*n-1)+' x')
   if(before-s.coins!==3075||s.mine.length!==12||!s.fair.contest||s.fair.animals.length!==6)throw Error('other purchases '+(before-s.coins))
   status('fully developed')
   tap('fair')
 })
 if(process.env.HILL==='play'){
   await require('./hill.cjs')(p,shot)
   await require('./hill-boundaries.cjs')(browser,p,url,errors)
 }
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[s.evening.done.length,book.quay.posters.length,book.quay.favorites.length,s.evening.shows]),[9,4,1,5])
 await p.clock.setFixedTime(new Date('2026-12-28T00:02:00+09:00'))
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[s.evening.done.length,book.quay.designs.length,book.quay.photos.length,book.quay.posters.length,book.quay.favorites.length,s.evening.tickets,s.coins]),[0,9,1,4,1,0,36])
 if(process.env.HILL==='play'){
   assert.deepEqual(await p.evaluate(()=>[s.mine.length,s.fair.animals.length,s.mine.some(x=>x?.hill!=null),book.hill.stages,book.hill.seeds.length,book.hill.favorites.length,book.hill.decor.stand.length,el('hillGate').hidden]),[6,0,false,[3,3,3],6,3,3,false])
 }
 await p.click('#motion');await p.click('#album');await p.click('#prints')
 await p.locator('#options>button').filter({hasText:'★'}).first().click()
 await p.waitForSelector('#sparks')
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
