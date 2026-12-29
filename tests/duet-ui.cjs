// Continue the earned garden save. No injected crops, clock, funds or story flags.
module.exports=async(p,shot)=>{
  await p.evaluate(()=>{
    const {a,pair,boat}=fete,{btn,check}=walk,{tap,close}=route
    check(party.story.score()===12,'first 12')
    close()
    fete.startExtra=s.coins
    pair(3,0,3)
    btn('.pauseCrop');const before=s.now;tap('untilAll')
    check(s.now-before===15,'stop before corn')
  })
  await shot('duet-stop')
  await p.evaluate(()=>{
    const {a,pair,boat}=fete,{q,btn,grow,check,sell,water}=walk,{tap,close,seq,word}=route
    const pick=()=>{btn('.pauseCrop');tap('untilAll');btn('.pickFirst')}
    const done=i=>{
      grow();tap('all');check(a.fields.includes(i),'field '+i+' '+JSON.stringify(s.duet)+' '+el('note').textContent);sell()
    }
    btn('.pickFirst');btn('.rabbitCare');tap(2);close();done(3)
    pair(0,0,14);pick();btn('.plantAfter');word('浜の花');water();done(0)
    pair(1,14,2);btn('.berryCare');word('真珠いちご');done(1)
    pair(2,0,4);btn('.pigCare')
    if(q('#options>button').disabled){tap(2);check(!q('#options>button').disabled,'brush available')}
    tap(1);close();done(2)
    pair(4,1,15);pick();btn('.growSecond')
    while(!s.mine.some(p=>p?.second&&ripe(p)))tap('next')
    btn('.pickSecond');done(4)
    pair(5,2,16);pick();btn('.makeJam')
    if(s.jobs[1]!=null)tap(2)
    tap(2);close();done(5)
    check(party.story.score()===18,'6 care')
    console.log('CARE '+JSON.stringify({start:fete.startExtra,end:s.coins,score:party.story.score(),tickets:a.tickets}))
    tap('partyGate');btn('.relay')
  })
  await shot('duet-relay')
  await p.evaluate(()=>{
    const {a,pair,boat}=fete,{btn,check,grow,sell}=walk,{tap,close}=route
    const crops=[[0,14],[14,2],[0,4],[0,3],[1,15],[2,16]]
    for(const i of [0,2,4,1,5,3]){
      if(i!==0){tap('partyGate');btn('.relay')}
      tap(document.querySelectorAll('.sendGift')[i])
      check(s.host===Math.floor(i/2),'recipient')
      let n=0
      while(!here().some(p=>!ripe(p)&&!p.helped)&&n++<4){
        here().forEach((p,j)=>{if(ripe(p)&&!p.taken)tap(el('land').children[j])});tap('mail')
      }
      tap(el('land').children[here().findIndex(p=>!ripe(p)&&!p.helped)])
      tap(i%2+1);tap('home')
      check(!a.readyGifts.includes(i),'no early mail')
      tap('mail');check(a.readyGifts.includes(i),'parcel '+i)
      pair(i,...crops[i]);grow();tap('all');sell()
      check(!a.readyGifts.includes(i)&&a.gifts.includes(i),'gift '+i)
    }
    check(s.boat===boat&&party.story.score()===24&&book.badges.includes('丘の語り部'),'24 without ships')
    console.log('COMPLETE '+JSON.stringify({boat,end:s.coins,score:party.story.score(),fields:a.fields,gifts:a.gifts,invites:a.invites,tickets:a.tickets}))
    tap('partyGate');btn('.pairBook');tap(document.querySelectorAll('.duetInfo')[3])
  })
  await shot('duet-spread')
  await p.setViewportSize({width:320,height:780})
  await shot('duet-small')
  await p.evaluate(()=>{
    const {tap,close}=route,{btn,check}=walk
    tap(document.querySelectorAll('.leaf')[3]);btn('.choosePose');check(book.hill.party.pose==='gifts','saved pose')
    close();tap('partyGate');btn('.pairBook')
  })
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>walk.btn('.storyPrize'))
  await shot('duet-prize')
  await p.evaluate(()=>{
    const {check,btn}=walk,{tap,close}=route
    check(document.querySelector('.storyDone').naturalWidth>0,'prize art')
    close();tap('partyGate');btn('.planParty')
    const sel=document.querySelectorAll('.partyControls select')[4]
    sel.selectedIndex=1;sel.dispatchEvent(new Event('change'))
    check(!!document.querySelector('.celebration1'),'theme')
  })
  await shot('duet-festival')
  await p.evaluate(()=>{route.close();route.tap('partyGate');walk.btn('.pairBook')})
}
