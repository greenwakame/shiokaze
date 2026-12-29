const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
  await p.evaluate(()=>{
    const {tap,close,seq,word}=route,{q,btn,water,check,sell,grow}=walk
    const a=book.hill.party,boat=s.boat,start=s.coins
    const sow=k=>{
      const i=s.mine.indexOf(null)
      tap(el('land').children[i])
      if(k<5)tap(k+1);else word(items[k].name)
    }
    const pair=(i,k,v)=>{
      sow(k);sow(v);water()
      tap('partyGate');btn('.pairBook');tap(document.querySelectorAll('.duetInfo')[i]);btn('.tagDuet')
      check(s.duet?.i===i,'hand mark')
    }
    const visit=z=>{
      tap('partyGate');btn('.duetVisit');check(s.host===z,'visit')
      let i=here().findIndex(p=>!ripe(p)&&!p.helped)
      for(let n=0;i<0&&n<4;n++){
        here().forEach((p,j)=>{if(ripe(p)&&!p.taken)tap(el('land').children[j])})
        tap('mail')
        i=here().findIndex(p=>!ripe(p)&&!p.helped)
      }
      check(i>=0,'neighbor')
      tap(el('land').children[i]);tap(z===1?2:1);tap('home')
    }
    window.fete={a,boat,start,sow,pair,visit}
    tap('mixSeeds')
  })
  await shot('party-mix')
  await p.evaluate(()=>{
    const {tap,close,seq}=route,{q,btn,water,check,sell,grow}=walk,{a,pair,visit,boat}=fete
    btn('.swapOne');btn('.swapOption');btn('.swapSow');water();grow();tap('all');sell()
    check(!s.mine.some(Boolean),'manual swap')
    pair(3,0,3);tap('mail');tap('all')
    check(s.duet.done===1,'split first')
    sell();sowAnother()
    function sowAnother(){fete.sow(1);water()}
    visit(1);tap('mail');grow();tap('all')
    check(a.thanks.includes(3)&&a.seen.includes(3),'return')
    tap('partyGate');btn('.partyFruit');btn('.exhibitFruit')
    const n=s.basket.reduce((x,y)=>x+y,0),b=q('.placeFruit')
    tap(b);b.click()
    check(s.basket.reduce((x,y)=>x+y,0)===n-1,'exhibit')
    close();sell()
    for(const [i,k,v] of [[0,14,0],[1,14,2],[2,0,4],[4,1,15],[5,2,16]]){
      pair(i,k,v);grow();visit(Math.floor(i/2));tap('all');tap('mail');sell()
      check(a.thanks.includes(i),'late reply '+i)
    }
    check(a.seen.length===6&&a.thanks.length===6&&a.tickets>=2&&s.boat===boat,'6 pairs without sailing')
    console.log('NOBOAT '+JSON.stringify({boat,start:fete.start,end:s.coins,tickets:a.tickets,seen:a.seen,thanks:a.thanks}))
    tap('partyGate');btn('.pairBook')
  })
  await shot('party-book')
  if(process.env.DUET)await require('./duet-ui.cjs')(p,shot)
  await p.evaluate(()=>{
    const {tap,close}=route,{btn,q,water,grow,sell,check}=walk,{a}=fete
    close();tap('partyGate');btn('.planParty')
    const b=q('.hostParty'),before=s.coins
    tap(b);b.click()
    check(a.shows.length===1&&s.coins===before,'free and double')
    btn('.partySnap');btn('.replayParty');close()
    check(a.photos.length===1&&a.shows.length===1,'free replay')
    let n=0
    while(s.coins<8700&&n++<24){
      tap('mixSeeds');btn('.plantMix');water();grow();tap('all');sell()
    }
    const cash=s.coins
    for(let j=0;j<3;j++)for(let k=0;k<2;k++){
      tap('partyGate');btn('.partyTools');tap(document.querySelectorAll('.devicePick')[j])
      const b=q('.upgradeDevice')
      tap(b);b.click();close()
    }
    check(cash-s.coins===8100&&a.tools.join()==='3,3,3','tool price')
    console.log('TOOLS '+JSON.stringify({cash,paid:cash-s.coins,remaining:s.coins,rounds:n}))
    tap('partyGate');btn('.partyTools')
  })
  await shot('party-tools')
  await p.evaluate(()=>{
    const {tap,close}=route,{btn,q,check}=walk
    btn('.devicePick');tap(document.querySelectorAll('.moveDevice')[1])
    check(book.hill.party.spots.join()==='1,0,2','move')
    close();tap('partyGate');btn('.planParty')
    window.fete.select=(i,j)=>{
      const sel=document.querySelectorAll('.partyControls select')[i]
      sel.selectedIndex=j;sel.dispatchEvent(new Event('change'))
    }
    fete.select(0,3);fete.select(1,2);fete.select(2,1)
    check(q('.hostParty').disabled===(s.coins<3600+hill.budget()),'reserve')
  })
  await shot('party-night')
  await p.setViewportSize({width:320,height:780})
  await p.evaluate(()=>fete.select(0,2))
  await shot('party-dusk')
  await p.setViewportSize({width:1240,height:900})
  await p.evaluate(()=>fete.select(0,1))
  await shot('party-market')
  await p.evaluate(()=>{
    const {tap,close}=route,{btn,check}=walk
    close();tap('partyGate');btn('.partyHistory');btn('.replayParty')
  })
  await shot('party-tea')
  await p.evaluate(()=>route.close())
  const before=await p.evaluate(()=>JSON.stringify(book.hill.party))
  await p.reload()
  assert.equal(await p.evaluate(()=>JSON.stringify(book.hill.party)),before)
  console.log('PASS party UI')
}
