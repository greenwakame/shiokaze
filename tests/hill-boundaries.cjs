// Edge cases in an isolated copy. Economic playthrough uses only earned stock.
module.exports=async(browser,main,url,errors)=>{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 try{
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+09:00'))
 await p.goto(url)
 const old=await main.evaluate(()=>{
   const save=JSON.parse(localStorage.getItem(key));delete save.book.hill
   return JSON.stringify(save)
 })
 await p.evaluate(file=>localStorage.setItem(key,file),old)
 await p.reload()
 const verify=async fn=>p.evaluate(fn)
 await verify(()=>{
   const check=(v,k)=>{if(!v)throw Error('boundary '+k)}
   const h=book.hill
   check(h&&h.credit===0&&h.seeds.length===0,'old save')
   s.mine.fill(null);s.selected=[];s.basket.fill(0);s.mine[0]=plot(2,s.now+240)
   s.orders[0]=[[2,1]];s.selected=[0]
   check(!hill.spare(0),'ship')
   s.selected=[];s.evening.hold=[[2,2]]
   check(!hill.spare(0),'stall')
   s.evening.hold=[[5,1]]
   check(!hill.spare(0),'firework')
   s.evening.hold=[];s.freight.box={id:1,need:[[2,3]]}
   check(!hill.spare(0),'jam')
   s.freight.box=null;check(hill.spare(0),'extra')
   // Start this synthetic double-tap case with an unused side-planting slot.
   delete s.freight.extra;s.mine.fill(null);s.coins=349;h.credit=2690
   show('test')
   el('land').children[0].click()
   ;[...document.querySelectorAll('#options button')].find(x=>x.innerText.includes('ほかの育て方')).click()
   const btn=document.querySelector('.h6')
   check(btn.innerText.includes('10枚'),'credit cap')
   btn.click();btn.click()
   check(s.mine.filter(Boolean).length===1&&s.freight.extra===s.boat,'double sow')
   s.orders[0]=[[14,1]];s.orders[1]=[[2,1]];s.selected=[0,1];s.basket[2]=1
   show('test')
   check(reaping.schedule().ship==null&&reaping.schedule().missing[14]===1,'zero forecast')
   s.basket[14]=1;el('port').click();document.querySelector('#options>.primary').click()
   check(s.mine[0].hill===6&&s.freight.extra===s.boat-1,'ship before maturity')
   hill.nursery(1);check(!document.querySelector('.h6:enabled'),'one active')
   closeMenu()
   while(s.mine.some(x=>x?.hill!=null&&!ripe(x)))el('next').click();el('all').click()
   check(h.credit===2700&&h.returned[0]===1,'credit return')
   hill.nursery()
   check(!document.querySelector('.h6')&&document.querySelector('.h7:enabled'),'cap prerequisite')
   closeMenu()
   h.credit=800;s.coins=349;show('test')
   const garden=()=>{el('hillGate').click();document.querySelectorAll('#options>button')[1].click();return document.querySelector('.buildHill')}
   check(garden().disabled,'200 protected');closeMenu()
   s.coins=350;garden().click();closeMenu()
   check(s.coins===200&&h.credit===650,'exact floor')
   s.orders[0]=[[16,20]];s.selected=[0];s.coins=599
   check(garden().disabled,'300 seed budget');closeMenu();s.selected=[]
   s.mine.fill(null);hill.nursery();document.querySelector('.h7').click()
   check(s.mine[0].hill===7,'new sapling')
   // Night while away, with motion disabled.
   h.stages[1]=1;h.stages[2]=1;h.decor.animals=[5];h.decor.star=true
   show('test')
   check(!h.album[4],'day')
 })
 await p.reload()
 await verify(()=>{if(s.mine[0].hill!==7||book.hill.credit!==650)throw Error('resume')})
 await p.clock.setFixedTime(new Date('2026-12-28T10:00:00+09:00'))
 await p.reload()
 await verify(()=>{
   const h=book.hill
   if(!h.album[4]||!h.album[3]||h.credit!==650||s.mine.length!==6||s.mine.some(x=>x?.hill!=null)||!h.done[1]||h.done[3]||s.coins!==36||el('hillGate').hidden)throw Error('overnight')
   el('hillGate').click();document.querySelector('#options>button').click();document.querySelector('.h7').click()
   while(s.mine.some(x=>x?.hill!=null&&!ripe(x)))el('next').click();el('all').click()
   if(!h.done[3]||h.credit!==725)throw Error('day two return')
 })
 console.log('PASS garden boundaries')
 }finally{await p.close()}
}
