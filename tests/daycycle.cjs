// A/B test one radish harvest and simulate returns to the same browser throughout a day.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const time=async iso=>{await p.clock.setFixedTime(new Date(iso+'+09:00'));await p.reload()}
 await p.clock.setFixedTime(new Date('2026-12-27T08:00:00+09:00'))
 await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
 const info=async label=>console.log(label,await p.evaluate(()=>({day:s.day,now:s.now,ripe:s.mine.filter(ripe).length,coins:s.coins,harvested:s.harvests,level:petLevel(),gift:s.claimed.length,dishes:book.bag.dishes,goal:s.questDone})))
 const tap=id=>p.tap('#'+id)
 const opt=n=>tap('options>button:nth-of-type('+n+')')
 const close=()=>p.tap('dialog form button')
 // One actual stall win, with the recipe and its ingredients earned via the UI.
 await tap('skip');await tap('play');await opt(3);await opt(1)
 for(let round=1;round<=2;round++){
  const order=await p.locator('.queue .icon').evaluateAll(list=>list.map(i=>i.outerHTML))
  await opt(1)
  const list=await p.locator('#board .icon').evaluateAll(list=>list.map(i=>i.outerHTML))
  for(const image of order)await tap('board button:nth-child('+(1+list.indexOf(image))+')')
 }
 await close();await tap('all');await tap('next');await tap('all');await tap('sell')
 await tap('pet');await opt(1);await opt(2);await close()
 await info('08:00')
 await tap('land button:first-child');await opt(6);await opt(1)
 for(let i=1;i<=6;i++)await tap('land button:nth-child('+i+')')
 await tap('next');await tap('all')
 const control=await p.evaluate(()=>[s.coins,s.basket[0],localStorage.getItem(key)])
 assert.equal(control[1],24)
 await tap('sell')
 const standard=await p.evaluate(()=>s.coins)
 // Restore the same earned checkpoint only for the second sales strategy.
 await p.evaluate(v=>localStorage.setItem(key,v),control[2]);await p.reload()
 await tap('kitchen');await opt(2);await opt(3)
 const recipes=await p.evaluate(()=>s.coins)
 console.log({normal:standard-control[0],kitchen:recipes-control[0]})
 assert.ok(standard-control[0]>=72);assert.equal(recipes-control[0],90)
 // No fast-forward after this point. Simulate a lunch visit, evening, late night and next morning.
 await tap('land button:first-child');await opt(6);await opt(4)
 await info('08:00 after sowing')
 for(const h of ['12:00','18:00','23:50']){
   await time('2026-12-27T'+h+':00');await info(h)
   if(h==='18:00'){await tap('all');await tap('land button:first-child');await opt(6);await opt(5)}
 }
 await tap('all');await tap('sell');await tap('land button:first-child');await opt(6);await opt(4)
 await info('23:50 after sowing')
 await time('2026-12-28T00:05:00');await info('00:05')
 assert.deepEqual(await p.evaluate(()=>[s.coins,s.harvests,s.claimed.length,book.bag.dishes.length,petLevel()]),[36,0,0,1,2])
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
