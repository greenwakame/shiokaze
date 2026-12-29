'use strict';
// All clock values in the economy are farm minutes. No production depends on animation callbacks.
const residents=['ミナ','ソラ','ナギ'];
const basics=[
  {name:'赤かぶ',minutes:15,price:4,value:3,tile:3},
  {name:'トマト',minutes:90,price:10,value:8,tile:0},
  {name:'いちご',minutes:240,price:16,value:14,tile:5},
  {name:'とうもろこし',minutes:480,price:24,value:22,tile:2}
];
const products=['真珠いちご','星降りコーン','虹かぼちゃ','卵','ジャム','牛乳','焼きたてパン','みかん','島きのこ']
  .map((name,i)=>({name,value:[48,64,88,18,60,26,78,15,14][i]}));
const buildings=[
  {name:'鶏小屋',cost:60,needs:[[3,1]],gives:[8,2],time:60},
  {name:'加工所',cost:60,needs:[[2,3]],gives:[9,1],time:90},
  {name:'開拓',cost:90,info:'畑を6区画から9区画に広げます。'},
  {name:'牛舎',cost:90,needs:[[0,2]],gives:[10,2],time:120},
  {name:'パン工房',cost:110,needs:[[8,1],[10,1]],gives:[11,2],time:120},
  {name:'果樹園',cost:100,needs:[],gives:[12,4],time:180},
  {name:'直売所',cost:100,info:'今日の野菜と加工品を選んで、おすすめの4個を1.5倍で販売。'},
  {name:'花の柵',cost:60,info:'翌日も残る花の柵。牧場を飾ります。',decor:true},
  {name:'風車',cost:120,info:'翌日も残る風車。牧場を飾ります。',decor:true}
];
const recipes=[
  {name:'真珠いちご',base:2,tip:'いちごに水と白い蝶',butterfly:true},
  {name:'星降りコーン',base:3,tip:'とうもろこしに水と貝がら',shell:true},
  {name:'虹かぼちゃ',base:4,tip:'限定の苗に水、白い蝶、貝がら',shell:true,butterfly:true}
];
const events=[
  ['パグが地図を拾ってきた','潮の道を通って、3軒に手紙を届けよう。'],
  ['小屋からニワトリが脱走！','島の草むらを探して連れ戻そう。'],
  ['白い蝶が２匹飛んできた','苗に呼んで珍しい品種を育てよう。'],
  ['行商人が桟橋に到着','限定野菜と珍しい素材を交換しよう。'],
  ['浜辺に漂流箱','箱を開けると、建築に使える板が見つかるかも。'],
  ['虹の向こうの貝がら','貝がらと白い蝶を受け取ろう。']
];
const plot=(kind,ready=0)=>({kind,ready});
const dayId=date=>Math.floor(Date.parse(date+'T00:00:00Z')/86400000);
const freshBook=()=>({seen:[],fish:[],badges:[],best:{},photos:[],decor:[]});
function opening(day){
  const serial=dayId(day);
  const mine=[plot(1),plot(0,15),plot(3),plot(0),null,plot(2)];
  if(serial%4===1) mine[1].water=true;
  return {
    day,mine,farms:[
      [plot(2),plot(1,90),plot(0),plot(3,480),plot(0,15),plot(1)],
      [plot(3,480),plot(4),plot(2,240),plot(1,90),plot(0),plot(3)],
      [plot(0),plot(2,240),plot(1),plot(4,120),plot(3,480),plot(2)]
    ],
    host:-1,now:0,coins:36,basket:Array(14).fill(0),sales:0,total:0,specials:0,
    letters:[{time:'07時50分',message:'ミナ「最初の船にトマトがひとつ足りなければ、うちに寄ってね」'}],
    mail:[],bond:[0,0,0],turns:[0,0,0],trades:[-1,-1,-1],
    boat:0,orders:[],selected:[],boards:0,built:[],jobs:{},customers:[0,0,0],
    market:false,shells:0,flies:serial%4===0?1:0,harvests:0,finds:[],happenings:[],
    last:Date.now(),nextEvent:2,weatherGift:false,questDone:false
  };
}
function cargo(s){
  const n=s.boat;
  if(n===0)return [[[2,3]],[[4,3]],[[1,4],[0,3]]];
  const k=(n+dayId(s.day))%5;
  const extra=Math.min(5,Math.floor(n/3));
  const list=[
    [[k,4+extra],[(k+1)%5,2]],
    [[(k+2)%5,3+extra],[(k+3)%5,3]],
    [[(k+4)%5,5+extra]]
  ];
  if(n>=15){
    // Rotate the extra requirement independently of the five crop types.
    const cycle=Math.floor(n/5);
    const bonus=(n+cycle)%3;
    list[bonus][0][1]+=1+cycle%3;
    if(level(s)>=15&&cycle%2===0)list[2]=[[15,3],[14,3]];
  }
  const machines=s.built.filter(i=>buildings[i].gives);
  if(machines.length){
    const id=machines[n%machines.length];
    list[(n+1)%3]=[[buildings[id].gives[0],1],[k,3+extra]];
  }
  return list;
}
function reserve(s){
  const quantities=Array(s.basket.length).fill(0);
  for(const id of s.selected) for(const [k,q] of s.orders[id]) quantities[k]+=q;
  return quantities;
}
function stock(s,includeHeld=false,facility=null){
  const keep=reserve(s);
  if(!includeHeld)for(const [k,q] of s.evening?.hold||[])keep[k]+=q;
  const box=s.freight?.box;
  if(box&&box.id!==facility)for(const [k,q] of box.need)keep[k]+=q;
  if(s.cart){
    const {k,q}=s.cart;
    // The ship, evening reservations and processing box have first claim.
    const other=reserve(s)[k]+[...(s.evening?.hold||[]),...(box?.need||[])].reduce((n,[j,m])=>n+(j===k?m:0),0);
    keep[k]+=Math.min(q,Math.max(0,s.basket[k]-other));
  }
  return s.basket.map((n,i)=>Math.max(0,n-keep[i]));
}
function shortfall(s){
  return reserve(s).map((v,i)=>Math.max(0,v-s.basket[i]));
}
function spend(s,items,includeHeld=false,facility=null,deliver=includeHeld){
  const free=stock(s,includeHeld,facility);
  if(!items.every(([k,q])=>free[k]>=q)) return false;
  for(const [k,q] of items){lotPrice(k,q,true,s,deliver);s.basket[k]-=q}
  if(s.freight?.box?.id===facility)s.freight.box=null;
  return true;
}
function take(s,book,items,k,q){
  s.basket[k]+=q;
  const name=items[k].name;
  if(!book.seen.includes(name)) book.seen.push(name);
  if(!s.finds.includes(name)) s.finds.push(name);
}
function canSail(s){
  return s.selected.length===2&&!shortfall(s).some(Boolean);
}
function ship(s,items){
  if(!canSail(s))return 0;
  let gain=0;
  reserve(s).forEach((v,k)=>{gain+=lotPrice(k,v,true,s,true);s.basket[k]-=v});
  s.coins+=gain;s.sales+=gain;
  for(const i of s.selected){s.customers[i]++;s.bond[i]++}
  s.boat++;s.boards++;
  s.selected=[];s.orders=cargo(s);
  return gain;
}
function level(s){return 1+Math.floor((s.harvests+(s.fair?.earned||0)+s.boat*3+s.bond.reduce((a,b)=>a+b,0))/6)}
function cost(s,id){return s.built.length===0&&!buildings[id].decor?0:buildings[id].cost}
function build(s,book,id){
  const b=buildings[id],fee=cost(s,id);
  if(!s.boards||s.built.includes(id)||book.decor.includes(id)||s.coins<fee+4)return false;
  if(id===4&&(!s.built.includes(0)||!s.built.includes(3)))return false;
  s.boards--;s.coins-=fee;
  if(b.decor)book.decor.push(id);
  else s.built.push(id);
  if(id===2)s.mine.push(null,null,null);
  if(id===5)s.jobs[id]=s.now+b.time;
  return true;
}
function runFacility(s,book,items,id){
  const b=buildings[id];
  if(!s.built.includes(id)||!b.gives)return false;
  if(s.jobs[id]!=null){
    if(s.jobs[id]>s.now)return false;
    take(s,book,items,b.gives[0],b.gives[1]*(id===5&&s.fair.orchard?2:1));
    addUnique(s.fair.made,b.gives[0]);
    delete s.jobs[id];
    if(id===5)s.jobs[id]=s.now+b.time;
  }else{
    if(!spend(s,b.needs,false,id))return false;
    if(id===1&&s.duet?.i===5&&s.duet.first===2)s.duet.tended=true;
    s.jobs[id]=s.now+b.time/(dayId(s.day)%4===3&&[1,4].includes(id)?2:1);
  }
  return true;
}
function tick(s,items,book,minutes,send){
  s.now+=minutes;
  const need=shortfall(s).findIndex((v,i)=>v>0&&i<5);
  s.farms.forEach((farm,h)=>{
    farm.forEach((p,i)=>{
      // Leave each ripe harvest available until the visitor claims a share.
      if(p.taken){
        const k=need>=0?need:(i+h+(++s.turns[h]))%5;
        farm[i]=plot(k,Math.max(p.picked??s.now-minutes,s.now-minutes)+items[k].minutes);
      }
    });
  });
  const arrived=s.mail.filter(m=>m.at<=s.now);
  s.mail=s.mail.filter(m=>m.at>s.now);
  for(const m of arrived){
    let msg;
    if(m.parcelOnly)continue;
    if(m.pot){send(residents[m.who]+'「鉢のお世話ありがとう！」',m.at);continue}
    if(m.trick){
      const target=s.mine.find(p=>p&&p.hill==null&&!p.second&&!p.shell&&!p.found);
      if(target){target.shell=true;target.visitor=m.who}
      else s.shells++;
      msg=target?'貝がらをひとつ隠してきたよ！':'貝がらを送ったよ。品種改良に使ってね';
    }else if(m.who===0){
      const dry=s.mine.find(p=>p&&!p.water&&p.ready>=m.at);
      if(dry){dry.water=true;dry.helpedBy=true;dry.visitor=m.who}
      take(s,book,items,0,1);
      msg=(dry?'畑に水をあげたよ。':'')+'赤かぶもどうぞ';
    }else if(m.who===1){
      s.flies++;msg='白い蝶を連れてきたよ。苗に呼んでね';
    }else{
      const k=need>=0?need:3;take(s,book,items,k,1);msg=items[k].name+'を1個お届け！';
    }
    if(s.garden)s.garden.trail=m.who;
    send(residents[m.who]+'「'+msg+'」',m.at);
  }
  return arrived.length;
}
