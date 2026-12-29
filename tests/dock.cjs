// UI tour from the 21st shipment, followed by isolated inventory boundary cases.
const assert=require('node:assert/strict')
const path=require('node:path')
module.exports=async(browser,main,url,errors)=>{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(4500)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 // Old saves have neither delivery provenance nor postcards.
 const file=await main.evaluate(()=>{
   const old=JSON.parse(localStorage.getItem(key));delete old.s.freight;delete old.book.thanks
   return JSON.stringify(old)
 })
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+09:00'))
 await p.goto(url)
 await p.evaluate(x=>localStorage.setItem(key,x),file);await p.reload()
 const photo=async(name,scroll=true)=>{
   await p.waitForTimeout(700)
   if(scroll)await p.evaluate(()=>scrollTo(0,document.querySelector('nav').getBoundingClientRect().top+scrollY-6))
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(!el('sheet').open||el('sheet').scrollWidth<=el('sheet').clientWidth+1)))
   if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'dock-'+name+'.png')})
 }
 const tap=sel=>p.tap(sel)
 const close=()=>tap('dialog form button')
 const grow=async()=>{
   for(const sel of ['.seedPack:enabled','#cans button:enabled']){
     while(await p.locator(sel).count())await p.locator(sel).first().tap()
   }
 }
 console.log('21st stock',await p.evaluate(()=>[s.built,s.orders,s.basket]))
 // Sell the workshop remnants before comparing feed routes with an empty basket.
 await tap('#sell')
 await photo('orders')
 await tap('.slipTitle button')
 assert.equal(await p.locator('.orderSlip:visible').count(),3)
 await tap('.vegPair');await tap('.clearPair')
 assert.equal(await p.evaluate(()=>s.selected.length),0)
 await tap('.vegPair');await grow()
 await tap('#untilShip');await tap('#all')
 await tap('#loadBoat');await photo('ship',false)
 await tap('#feedOffer .saveFeed')
 assert.deepEqual(await p.evaluate(()=>s.freight.box.need),[[0,2]])
 await tap('#feedOffer .saved')
 assert.equal(await p.evaluate(()=>s.freight.box),null)
 await tap('#feedOffer .saveFeed')
 if(await p.locator('.saleToggle').count())await tap('.saleToggle')
 await tap('.withSale')
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[s.boat,s.basket[0],stock(s)[0],s.freight.box.id]),[22,2,0,3])
 const saved=await p.evaluate(()=>localStorage.getItem(key))
 await p.evaluate(()=>{
   document.querySelector('.vegPair').click()
   while(document.querySelector('.seedPack:enabled'))document.querySelector('.seedPack:enabled').click()
   while(document.querySelector('#cans button:enabled'))document.querySelector('#cans button:enabled').click()
   for(let round=0;!canSail(s);round++){
     if(round>4)throw Error('could not sail without the reserve')
     el('untilAll').click();el('all').click()
     while(document.querySelector('.seedPack:enabled'))document.querySelector('.seedPack:enabled').click()
   }
   el('loadBoat').click()
   document.querySelector('.boatOnly').click()
 })
 assert.deepEqual(await p.evaluate(()=>[s.boat,s.freight.box,s.basket[0],stock(s)[0]]),[23,null,2,2])
 await p.evaluate(x=>localStorage.setItem(key,x),saved);await p.reload()
 await photo('reserve')
 await tap('.startGoods')
 assert(await p.evaluate(()=>s.jobs[3]-s.now===120&&s.basket[0]===0&&!s.freight.box))
 await tap('.goodsPair')
 assert.deepEqual(await p.evaluate(()=>s.selected),[1,2])
 await grow()
 assert.equal(await p.evaluate(()=>s.mine.filter(Boolean).length),5)
 await photo('side')
 assert.equal(await p.getAttribute('.sideSeed','data-crop'),'16')
 await tap('.sideSeed');await grow()
 assert(await p.evaluate(()=>s.mine[5].kind===16&&s.mine[5].water))
 await tap('#untilAll');await tap('.collectGoods');await tap('#all')
 assert(await p.evaluate(()=>canSail(s)&&s.basket[16]===4))
 await tap('#loadBoat');await photo('star',false)
 assert.match(await p.innerText('#leftOver'),/星の実×4/)
 await tap('.boatOnly')
 console.log('22–23 touch',await p.evaluate(()=>[s.boat,s.coins,s.basket,s.now,book.thanks]))
 assert(await p.evaluate(()=>s.boat===23&&s.basket[10]===1&&s.basket[16]===4))
 for(const width of [320,1240,390]){
   await p.setViewportSize({width,height:844});await photo('width'+width)
 }
 // Fixed grade lots, deliberately mixing regular, fine and gold of the same crop.
 await p.evaluate(()=>{
   s.orders=[[[0,2]],[[0,1]],[[1,1]]];s.selected=[0,1];s.basket.fill(0)
   s.basket[0]=7;s.basket[1]=3;s.basket[4]=1
   s.fair.quality={0:[0,2,0,3,0]};s.evening.hold=[[1,1]]
   s.freight.lots={};s.freight.news=[];book.thanks={}
   dock.mark(0,1,0,1);dock.mark(0,2,2,3);dock.mark(1,1,3)
   show('mixed')
 })
 const state=()=>p.evaluate(()=>[s.boat,s.sales,s.coins,s.boards,s.basket,s.fair.quality,book.thanks,s.evening.crowd])
 const before=await state()
 await tap('#packets .primary')
 assert.match(await p.innerText('.shipRecap'),/11枚/)
 assert.equal(await p.innerText('#saleItems'),'トマト×2')
 await tap('#pickSale summary')
 await p.locator('.saleRow select').first().selectOption('2')
 assert.match(await p.innerText('#salePay'),/36枚/)
 await close()
 assert.deepEqual(await state(),before)
 await tap('#packets .primary')
 await p.evaluate(()=>{const b=document.querySelector('.withSale');b.click();b.click()})
 const after=await state()
 assert.deepEqual(after.slice(0,4),before.slice(0,4).map((n,i)=>n+[1,27,27,1][i]))
 assert.deepEqual(after[4].slice(0,5),[4,1,0,0,1])
 assert.deepEqual(after[5][0],[0,1,0,3,0])
 assert.deepEqual(Object.keys(after[6]),['0'])
 await p.reload();assert.deepEqual(await state(),after)
 await p.evaluate(()=>{
   s.orders=[[[0,3]],[[1,1]]];s.selected=[0,1];s.evening.hold=[]
   s.basket[2]=2;s.basket[5]=1;s.basket[8]=1;s.basket[9]=1
   dock.mark(2,1,3);dock.mark(5,1,4);dock.mark(8,1,1);dock.mark(9,1,5)
   if(!spend(s,[[2,1],[5,1],[8,1],[9,1]],true))throw Error('festival')
   show('cards')
 })
 await tap('#packets .primary');await tap('.boatOnly')
 assert.equal(await p.evaluate(()=>Object.keys(book.thanks).length),6)
 await tap('#postNews button');await photo('cards',false)
 await tap('#seaAlbum button:nth-child(2)');await photo('calf',false);await close()
 await p.clock.setFixedTime(new Date('2026-12-28T00:02:00+09:00'));await p.reload()
 assert.deepEqual(await p.evaluate(()=>[s.boat,Object.keys(book.thanks).length,s.freight.box,s.freight.news.length]),[0,6,null,0])
 await tap('#album');await tap('.openThanks')
 assert.equal(await p.locator('#seaAlbum button:enabled').count(),6)
 await p.close();console.log('DOCK PASS')
}
