// Explicit fixture for migration and interrupted progress. Never included in the economy study.
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage({viewport:{width:320,height:780},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.clock.setFixedTime(new Date('2026-12-27T23:58:00+09:00'))
  await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
  await p.evaluate(()=>{
    el('skip').click();s.mine=Array(12).fill(null);s.market=true;s.harvests=300;show('fixture')
    book.hill.stages.fill(3)
    book.hill.party={seen:[0,1,2,3,4,5],thanks:[0,1,2,3,4,5],round:[],tickets:2,tools:[1,1,1],spots:[0,1,2],fruits:[],shows:[],photos:[]}
    save()
  })
  await p.reload()
  await p.evaluate(()=>{
    const a=book.hill.party,q=s=>document.querySelector(s)
    const ck=(ok,msg)=>{if(!ok)throw Error(msg)}
    ck(party.story.score()===12&&party.story.common()===2,'legacy album')
    el('partyGate').click();q('.planParty').click()
    const sel=document.querySelectorAll('.partyControls select')[4]
    sel.selectedIndex=3;sel.dispatchEvent(new Event('change'));q('.hostParty').click()
    ck(a.shows[0].theme===3&&a.tickets===1&&a.played[0]===3,'common ticket')
    closeMenu()
    a.readyGifts.push(1)
    for(let n=0;n<2;n++){
      const d=s.duet={i:1,done:0}
      s.mine[0]={...plot(14,s.now),duet:1,water:true}
      s.mine[1]={...plot(2,s.now),duet:1,water:true,fly:n===0}
      show('again');el('all').click()
      ck(party.story.score()===13+n&&a.gifts.includes(1)&&a.savedCare.length===1-n,'gift carryover')
    }
    ck(a.fields.includes(1),'saved care')
    s.mine[0]={...plot(0,s.now+15),duet:3,water:true}
    s.mine[1]={...plot(3,s.now+480),duet:3,water:true}
    s.duet={i:3,done:0};show('pause');q('.pauseCrop').click()
    q('.pauseCrop').click();ck(!s.duet.stop,'cancel stop')
    q('.pauseCrop').click();ck(party.story.stopAt(s.now+480)===s.now+15,'reserve')
    s.parcel=3;const parcel=party.story.send(1)
    ck(parcel===3,'parcel sent')
    s.mail.push({who:1,at:s.now+15,parcel});save()
  })
  await p.reload()
  assert.equal(await p.evaluate(()=>s.duet.stop),true)
  await p.clock.setFixedTime(new Date('2026-12-28T00:02:00+09:00'))
  await p.reload()
  assert.deepEqual(await p.evaluate(()=>{
    const a=book.hill.party
    el('mail').click()
    return [s.coins,!!s.duet,a.readyGifts,a.inTransit,a.tickets,a.played,party.story.score(),s.customersToday.friends]
  }),[36,false,[3],[],1,[3],14,[]])
  assert.deepEqual(errors,[])
  console.log('PASS 12 scenes, legacy tickets, simultaneous care and gifts, stop, midnight and parcel')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
