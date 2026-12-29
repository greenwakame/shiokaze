const assert=require('node:assert/strict')
module.exports=async(p,shot)=>{
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{
    const {seq,tap,close,word,sail,crop,status}=route
    const q=sel=>document.querySelector(sel)
    const h=book.hill,start=s.boat,initial=s.coins
    const check=(v,t)=>{if(!v)throw Error('garden '+t)}
    const grow=()=>{while(s.mine.some(p=>p&&!ripe(p)))tap('next')}
    const sky=v=>{el('sky').value=v;el('sky').dispatchEvent(new Event('change'))}
    const sow=j=>{seq('hillGate 1');tap(q('.h'+j))}
    const next=()=>{if(s.freight.extra===s.boat)sail()}
    let paid=0,used=0
    const build=z=>{
      for(let n=0;n<20;n++){
        seq('hillGate '+(2+z))
        const b=q('.buildHill')
        if(!b)throw Error('missing stage')
        if(b.disabled){
          check(h.done[z*3+h.stages[z]],'condition '+JSON.stringify(h.done))
          close();sail();continue
        }
        const coins=s.coins,c=h.credit,stage=h.stages[z],discount=works.bill(z).labor+works.bill(z).helper
        tap(b);b.click();close()
        paid+=coins-s.coins;used+=c-h.credit
        check(s.coins>=200&&h.stages[z]===stage+1&&coins-s.coins+c-h.credit+discount===(stage+1)*300,'stage fee')
        status('zone '+z+' level '+(stage+1))
        return
      }
      throw Error('unaffordable')
    }
    route.usePlan('safe');close();sky('day')
    check(h&&!el('hillGate').hidden,'unlock')
    window.walk={start,initial,h,q,check,sky,grow,sow,next,build,get paid(){return paid},get used(){return used}}
    tap('hillGate')
  })
  await shot('hill-start')
  await p.locator('#options>button').first().tap()
  await shot('hill-nursery')
  await p.locator('.h6').tap()
  await p.evaluate(()=>{
    const {seq,tap,word,close,sail,crop}=route,{h,check,q,grow,next,build,sow}=walk
    const before=()=>JSON.stringify([s.coins,s.total,s.harvests,s.basket,s.fair.best,s.fair.mutations,s.flies,s.shells])
    const b=before()
    seq('hillGate 1');check(!q('.hillChoice:enabled'),'ticket');close()
    grow()
    const i=s.mine.findIndex(p=>p?.hill===6)
    tap(el('land').children[i])
    check(b===before()&&h.credit===40&&h.returned[0]===1,'dry return')
    seq('hillGate 2 2');check(s.host===0&&el('hillGate').textContent.includes('1株'),'visit');tap('home')
    build(0)
    next();sow(7);tap(q('#cans button:enabled'));grow();tap(q('#hampers button:enabled'))
    check(h.credit===75,'row')
    next();sow(8);grow();tap('all');check(h.credit===205,'all')
    next()
    seq('p1');word('浜の花');seq('p1 p1')
    check(q('.h0')&&!q('.h0').disabled,'convert')
    const flies=s.flies
    tap(q('.h0'));grow();tap('all')
    check(s.flies===flies-1&&h.seeds[0]===0,'seed')
    for(let j=1;j<6;j++){next();sow(j);grow();tap('all')}
    check(h.seeds.length===6,'all colors')
    crop(16,0,2);seq('build 2 x');while(s.jobs[1]>s.now)tap('next')
    seq('build 2 x')
    for(let i=0;i<4;i++){
      if(!stock(s)[0])crop(0)
      seq('pasture 2')
      if(s.fair.animals[1].at>s.now)tap(3)
      seq('1 2 x')
    }
    seq('hillGate 5')
    for(const name of ['青い浜の花','水晶いちご','夕焼けパイン','星の実を飾る','牛を招く','アルパカを招く'])word(name)
    close()
    for(const z of [1,2,0,1,2])build(z)
  })
  const local=process.env.STAND==='garden'
  if(local)await require('./joint.cjs')(p,shot)
  await p.evaluate(local=>{
    const {seq,tap,word,close}=route,{h,check,build}=walk
    for(const z of [0,1,2])build(z)
    if(local){
      check(walk.mid===s.boat&&h.work.every(w=>w.supply&&w.finish&&w.friend&&w.photo),'no boats')
      console.log('SHARED '+JSON.stringify({from:walk.mid,cash:walk.bank,to:s.boat,end:s.coins,spend:walk.newFees}))
      seq('hillGate 4');tap(document.querySelector('.workPhoto'));close()
    }
    check(h.stages.join()==='3,3,3'&&walk.used+walk.paid+(walk.newFees||0)===(local?3600:5400),'all stages')
    check(!h.album[3]&&!h.album[4],'day')
    walk.sky('night')
    check(Object.keys(h.album).length===6,'visitors')
    const bank=s.coins
    seq('hillGate 7 1 2 3 x hillGate 5')
    word('柵');word('灯り');word('木の苗')
    for(let i=1;i<=3;i++){
      word('記念撮影');tap(i);word('模様替えへ');word('灯り')
    }
    check(h.decor.stand.length===3&&h.favorites.length===3&&bank===s.coins,'free photos')
    console.log('HILL '+JSON.stringify({from:walk.start,to:s.boat,initial:walk.initial,end:s.coins,paid:walk.paid+(walk.newFees||0),used:walk.used,guests:h.guests,records:Object.keys(h.records),seeds:h.seeds,photos:Object.keys(h.album)}))
    close();tap('hillGate')
  },local)
  if(process.env.PARTY)return require('./party.cjs')(p,shot)
  await shot('hill-finished')
  await p.evaluate(()=>route.seq('3'))
  await shot('hill-pasture')
  await p.evaluate(()=>route.seq('x hillGate 6 5'))
  await shot('hill-night')
  await p.setViewportSize({width:320,height:780})
  await shot('hill-night-small')
  await p.evaluate(()=>route.seq('x hillGate 7'))
  await shot('hill-prizes')
  await p.evaluate(()=>{route.close();route.tap('hillGate')})
  await p.setViewportSize({width:1240,height:900})
  await shot('hill-wide')
  const before=await p.evaluate(()=>JSON.stringify(book.hill))
  await p.reload()
  assert.equal(await p.evaluate(()=>JSON.stringify(book.hill)),before)
}
