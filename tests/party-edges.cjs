// Synthetic inventory, midnight and reservation boundaries. Not used for earnings.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.setFixedTime(new Date('2026-12-27T10:00:00+09:00'))
  await page.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
  await page.evaluate(()=>{
    el('skip').click()
    s.mine=Array(12).fill(null);s.market=true;s.harvests=300;show('old save')
    book.hill.stages.fill(3);save()
  })
  await page.reload()
  await page.evaluate(()=>{
    const a=book.hill.party,q=x=>document.querySelector(x)
    const check=(v,m)=>{if(!v)throw Error(m)}
    check(a&&!a.tickets,'migration')
    s.basket.fill(0);s.basket[16]=7;s.fair.quality[16]=[0,1,1,1,1]
    s.orders=[[[16,1]],[[0,1]],[[1,2]]];s.selected=[0,1];s.evening.hold=[[16,1]]
    show('protect')
    el('partyGate').click();q('.partyFruit').click()
    check([...document.querySelectorAll('.exhibitFruit')].every(b=>!/(幻|黄金)の/.test(b.textContent)),'held rare grades')
    q('.exhibitFruit').click();q('.placeFruit').click();closeMenu()
    check(s.fair.quality[16].join()==='0,1,0,1,1'&&s.basket[16]===6,'exact tier')
    const prior=s.coins,pay=stand.quote(16,4).pay
    el('sell').click()
    check(s.coins===prior+pay&&s.basket[16]===2&&s.fair.quality[16].join()==='0,0,0,1,1','sale after exhibit')
    s.evening.hold=[];s.selected=[];show('free')
    el('partyGate').click();q('.partyFruit').click();q('.exhibitFruit').click();q('.placeFruit').click();closeMenu()
    check(a.fruit.g===4&&s.basket[16]===1&&s.fair.quality[16][3]===1,'phantom')
    a.tickets=2;a.round=[1];s.coins=1699;show('budget')
    el('partyGate').click();q('.planParty').click()
    const choose=(index,value)=>{
      const sel=document.querySelectorAll('.partyControls select')[index]
      sel.selectedIndex=value;sel.dispatchEvent(new Event('change'))
    }
    choose(0,1);check(q('.hostParty').disabled,'low')
    closeMenu();s.coins=1700;show('budget')
    el('partyGate').click();q('.planParty').click()
    choose(0,1);choose(3,1)
    const host=q('.hostParty')
    host.click();host.click()
    check(a.shows.length===1&&a.shows[0].fruit.g===2&&a.tickets===1&&s.coins===200,'double pay')
    check(!q('.partyFrame').getAnimations({subtree:true}).length,'static')
    q('.partySnap').click();closeMenu()
    s.mine[0]={...plot(0,s.now+15),water:true,duet:0}
    s.mine[1]={...plot(14,s.now+40),water:true,duet:0}
    s.duet={i:0,done:0};show('split');el('mail').click();el('all').click()
    check(s.duet.done===1,'half')
  })
  await page.reload()
  assert.equal(await page.evaluate(()=>s.duet.done),1)
  for(const day of [28,29]){
    await page.clock.setFixedTime(new Date('2026-12-'+day+'T00:02:00+09:00'))
    await page.reload()
    const data=await page.evaluate(()=>{
      const a=book.hill.party
      el('partyGate').click();document.querySelector('.partyHistory').click()
      document.querySelector('.replayParty').click()
      return [s.coins,s.mine.length,!!s.duet,a.tickets,a.round,a.fruit.g,a.photos.length,a.shows.length,!!document.querySelector('.partyFrame'),items[4].name]
    })
    assert.deepEqual(data,[36,6,false,1,[1],4,1,1,true,day===28?'島なす':'潮かぼちゃ'])
  }
  assert.deepEqual(errors,[])
  console.log('PASS party migration, protected and exact grades, double pay, reduced motion, reload and two date changes')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
