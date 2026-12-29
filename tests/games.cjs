const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:375,height:812}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 p.setDefaultTimeout(10000)
 await p.clock.install({time:new Date('2026-12-26T03:00:00Z')})
 await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
 const click=id=>p.click('#'+id)
 const opt=n=>click('options > button:nth-of-type('+n+')')
 const cell=n=>click('board button:nth-child('+n+')')
 const close=()=>p.click('dialog form button')
 const game=async(n,mode=1)=>{await click('play');await opt(n);await opt(mode)}
 await click('all');await click('land button:first-child');await opt(6);await opt(1)
 assert.equal(await p.evaluate(()=>s.mine.filter(Boolean).length),6)
 await p.clock.fastForward(16*60000)
 await p.reload()
 assert.equal(await p.locator('#land .ripe').count(),6)
 await click('all')
 assert.equal(await p.evaluate(()=>s.total),31)
 await click('skip')
 await game(4)
 for(let i=1;i<=9&&await p.locator('#board').count();i++)await cell(i)
 assert.match(await p.innerText('#question'),/小屋/)
 await close()
 await game(5)
 const known={}
 for(let i=1;i<=6&&await p.locator('#board').count();i++){
  await cell(i)
  if(!await p.locator('#board').count())break
  const img=await p.locator('#board button:nth-child('+i+') i').evaluate(i=>i.outerHTML)
  ;(known[img]??=[]).push(i)
 }
 for(const ids of Object.values(known)){
   if(!await p.locator('#board').count())break
   if(await p.locator('#board button:nth-child('+ids[0]+')').isEnabled()){
     await cell(ids[0]);await cell(ids[1])
   }
 }
 assert.match(await p.innerText('#question'),/全部/)
 await close()
 await game(7)
 await p.waitForSelector('.track',{state:'detached',timeout:15000})
 assert.match(await p.innerText('#question'),/浜辺/)
 await close()
 await game(8)
 for(let i=1;i<=9&&await p.locator('#board').count();i++)await cell(i)
 assert.match(await p.innerText('#question'),/発見/)
 await close()
 await game(9)
 for(let i=0;i<6;i++)await opt((await p.locator('.sample').innerText()).trim()==='いちご'||(await p.locator('.sample').innerText()).trim()==='みかん'||(await p.locator('.sample').innerText()).trim()==='真珠いちご'?2:1)
 assert.match(await p.innerText('#question'),/仕分け完了/)
 await close()
 await game(10)
 for(let i=0;i<6;i++)await p.click('[aria-label="モグラ"]')
 assert.match(await p.innerText('#question'),/畑を守った/)
 await close()
 assert.deepEqual(await p.evaluate(()=>[book.bag.eggs,book.bag.stamps.length,book.bag.chests,book.bag.feed,book.bag.soil]),[1,1,1,1,1])
 assert.deepEqual(errors,[])
 console.log('6 games, rewards, bulk planting, elapsed time and automatic rain watering OK')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
