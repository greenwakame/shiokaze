// Two finishes from one earned checkpoint. Keep the field and all earned items intact.
module.exports=async(p,shot)=>{
  await p.evaluate(()=>{
    const {tap,seq,close,sail}=route,{check}=walk
    const state=localStorage.getItem(key),mid=s.boat,bank=s.coins
    for(const z of [0,1,2]){
      for(let i=0;i<20;i++){
        seq('hillGate '+(2+z))
        if(!document.querySelector('.buildHill').disabled){tap(1);close();break}
        close();sail()
      }
    }
    check(book.hill.stages.join()==='3,3,3','cash')
    console.log('CASH '+JSON.stringify({from:mid,cash:bank,to:s.boat,end:s.coins}))
    localStorage.setItem(key,state);loadDay();show('garden replay')
    const h=book.hill
    Object.assign(walk,{h,mid,bank,firstPaid:walk.paid})
    walk.build=z=>{
      seq('hillGate '+(2+z))
      const before=s.coins
      tap(1);close();check(h.stages[z]===3&&before-s.coins===300&&s.coins>=200,'work price')
      walk.newFees+=before-s.coins
    }
    walk.newFees=0
    const btn=selector=>tap(document.querySelector(selector))
    const water=()=>{while(document.querySelector('#cans button:enabled'))btn('#cans button:enabled')}
    const area=z=>seq('hillGate '+(2+z))
    const sell=()=>{if(!el('sell').disabled)tap('sell')}
    Object.assign(walk,{btn,water,area,sell})
    check(s.mine.every(x=>!x),'empty')
    area(0)
  })
  await shot('stand-work')
  await p.evaluate(()=>{
    const {btn,check,water,grow}=walk,{tap,close}=route
    btn('.workSupply')
    if(document.querySelector('.cartSow:enabled')){btn('.cartSow');water();grow();tap('all');tap('gardenCart')}
    check(s.cart&&stock(s)[14]===Math.max(0,s.basket[14]-8),'reserved')
  })
  await shot('stand-cart')
  await p.evaluate(()=>{
    const {area,btn,check,h}=walk,{tap,seq,close,crop}=route
    btn('.deliverCart');btn('.workFinish');btn('.plantBed');btn('.waterBed');close()
    if(!stock(s)[0])crop(0)
    seq('pasture 2')
    if(s.fair.animals[1].at>s.now)tap(3)
    seq('1 2 x')
    area(1);btn('.workSupply');tap(1);btn('.deliverCart');btn('.workFinish');btn('.bringAnimal');close()
    if(stock(s)[15]<4)crop(15)
    area(2);btn('.workSupply');btn('.deliverCart');close()
    if(!stock(s)[9]){
      if(stock(s)[2]<3)crop(2)
      seq('build 2 x');while(s.jobs[1]>s.now)tap('next')
      seq('build 2 x')
    }
    area(2);btn('.workFinish');btn('.deliverCart');close()
    for(const z of [0,1,2]){
      area(z);btn('.workHelp');tap(z===1?2:1)
      if(el('sheet').open)close()
      if(s.host>=0)tap('home')
      tap('mail');check(h.work[z].friend,'friend '+z)
    }
    check(s.customersToday.friends.length===0,'refresh')
    area(0)
  })
  await shot('stand-help')
  await p.evaluate(()=>{
    const {btn,water,grow,check,sell}=walk,{tap,close}=route
    close();sell()
    tap('mixSeeds')
  })
  await shot('stand-mix')
  await p.evaluate(()=>{
    const {btn,water,grow,check}=walk,{tap}=route
    btn('.plantMix');water();grow();tap('all')
    tap('standOpen')
  })
  await shot('stand-shop')
  await p.setViewportSize({width:320,height:780})
  await shot('stand-small')
  await p.setViewportSize({width:390,height:844})
  await p.evaluate(()=>{
    const {btn,water,grow,check,sell}=walk,{tap,close}=route
    if(document.querySelector('#standFeature:enabled'))tap('standFeature')
    else close()
    sell()
    for(let i=0;s.coins<1100&&i<6;i++){
      tap('mixSeeds');btn('.plantMix');water();grow();tap('all');sell()
    }
    check(s.coins>=1100,'funds')
    console.log('WORK '+JSON.stringify({cash:s.coins,boat:s.boat}))
  })
}
