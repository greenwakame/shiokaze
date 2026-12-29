// Cover the 3 crop x 4 weather x 5 daily mission combinations. No save edits or time skips except the game's own Next button.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage()
 const url=process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href
 const rows=[]
 for(let day=0;day<60;day++){
   await p.clock.setFixedTime(new Date(Date.UTC(2026,11,27+day,2)))
   await p.goto(url)
   rows.push(await p.evaluate(()=>{
     let actions=0
     const tap=b=>{if(!b||b.disabled)throw Error('Unexpected action '+actions);b.click();actions++}
     const opt=n=>tap(document.querySelectorAll('#options>button')[n-1])
     if(!el('coach').hidden)el('skip').click()
     tap(el('all'));tap(el('next'));tap(el('all'));tap(el('sell'))
     tap(el('land').children[0]);opt(6)
     opt(quest.type==='special'?5:quest.type==='sales'?4:1)
     const extra=quest.type==='all'?Math.max(0,quest.target-s.total-18):0
     for(let i=0;i<extra;i++)tap(el('land').children[i])
     tap(el('next'));tap(el('all'))
     if(!s.questDone)tap(el('sell'))
     return {type:quest.type+quest.target,done:s.questDone,actions,boat:s.boat,date:s.day}
   }))
 }
 assert.equal(new Set(rows.map(r=>r.date)).size,60)
 assert.ok(rows.every(r=>r.done&&r.boat===0))
 for(const t of new Set(rows.map(r=>r.type))){
   const taps=rows.filter(r=>r.type===t).map(r=>r.actions)
   console.log(t,taps.length,Math.min(...taps),Math.max(...taps))
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
