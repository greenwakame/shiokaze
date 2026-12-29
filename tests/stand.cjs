// Synthetic boundaries are deliberately separate from the earned-save playthrough.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.clock.setFixedTime(new Date('2026-12-27T10:00:00+09:00'))
 await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
 await p.evaluate(()=>{
   el('skip').click()
   s.mine=Array(12).fill(null);s.built=[0,1,2,3,6];s.market=true;s.harvests=300
   s.basket.fill(0);s.basket[16]=18;s.basket[9]=3;s.questDone=true
   s.fair.quality[16]=[0,1,1,1,1]
   delete s.customersToday
   save()
 })
 await p.reload()
 await p.click('#standOpen')
 await p.selectOption('#standItem','16');await p.selectOption('#standQty','3')
 await p.click('#standFeature')
 await p.reload()
 await p.evaluate(()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const tap=id=>el(id).click()
   check(s.customersToday.featured===3&&s.basket[16]===15,'reload')
   tap('standOpen')
   const change=(name,v)=>{el(name).value=v;el(name).dispatchEvent(new Event('change'))}
   change('standItem',9);change('standQty',1)
   const pay=s.coins,btn=el('standFeature');btn.click();btn.click()
   check(s.coins===pay+90&&s.customersToday.featured===4,'fourth, repeated click')
   const n=stand.quote(16,15)
   check(n.num===6&&n.pay===7*38+Math.floor((4*38+57+76)*.6)+190+380,'price tiers '+JSON.stringify(n))
   const old=s.coins
   tap('standOpen');change('standItem',16);change('standQty',8);tap('standPlain')
   tap('standOpen');change('standItem',16);change('standQty',1);tap('standPlain')
   tap('sell')
   check(s.coins===old+n.pay+120,'shared rounding')
   check(s.customersToday.sold[16]===18,'sale count')
   s.orders=[[[16,1]],[[16,1]],[[0,3]]];s.selected=[0,1];s.basket[16]=6
   show('port')
   dock.check();document.querySelector('.saleToggle').click()
   const expect=76+stand.quote(16,4).pay
   check(document.querySelector('.withSale').textContent.includes('＋'+expect+'枚'),'port quote')
   const cash=s.coins
   document.querySelector('.withSale').click()
   check(s.coins===cash+expect&&stand.quote(16,0).pay===0&&s.customersToday.featured===0&&!s.customersToday.sold[16],'settle first')
   s.basket[14]=15;s.orders[0]=[[14,2]];s.selected=[0];s.evening.hold=[[14,3]];s.freight.box={id:1,need:[[14,1]]}
   s.cart={k:14,q:8,job:'supply',z:0}
   check(stock(s)[14]===1&&stock(s,true)[14]===4&&stock(s,false,1)[14]===2,'reservations')
   s.selected=[];s.evening.hold=[];s.freight.box=null
   const h=book.hill
   h.stages=[2,2,2];h.done[2]=true
   show('cart')
   tap('sell');check(s.basket[14]===8,'cart protection')
   tap('gardenCart')
   const deliver=document.querySelector('.deliverCart')
   deliver.click();deliver.click()
   check(!s.cart&&s.basket[14]===0&&works.bill(0).due===675,'deliver once')
   closeMenu()
   h.work[0].finish=s.day;h.work[0].friend=s.day;h.credit=1350
   check(works.bill(0).helper===0&&works.bill(0).used===450,'no stranded credit')
   h.credit=300;s.coins=1
   show('free')
   hill.area(0);document.querySelector('.buildHill').click()
   check(s.coins===1&&h.credit===0&&h.stages[0]===3,'free below floor')
   closeMenu()
   s.basket[15]=4;s.cart={z:2,k:15,q:4,job:'supply'}
   h.work[1].supply=s.day;h.credit=120
   stand.reply(0);stand.reply(0);stand.reply(1)
   check(s.customersToday.friends.length===2,'unique replies')
   show('overnight')
 })
 await p.clock.setFixedTime(new Date('2026-12-28T10:00:00+09:00'))
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[!!s.cart,s.basket[15],s.customersToday.friends.length,s.customersToday.featured,book.hill.credit,!!book.hill.work[1].supply,!!book.hill.work[0].photo]),[false,0,0,0,120,true,true])
 assert.deepEqual(errors,[])
 console.log('PASS prices, demand cycles, mixed reservations, gift caps, free completion, midnight')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
