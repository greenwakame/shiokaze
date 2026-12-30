'use strict';
const extraGoods=[
  {name:'浜の花',minutes:40,price:10,value:7},
  {name:'パイン',minutes:180,price:30,value:20},
  {name:'星の実',minutes:360,price:60,value:38},
  {name:'羊毛',value:30}
];
const ranks=[[1,'島の畑'],[3,'種屋と浜の花'],[5,'動物のお世話'],[8,'料理と加工品の特別注文'],[10,'丘の畑を開拓'],[15,'温室のパイン'],[20,'アルパカ'],[25,'果樹園の拡張'],[30,'幻の星の実'],[40,'島の品評会'],[50,'本日の牧場王']];
const quality=['普通','上質','極上','黄金','幻'];
const multiplier=[1,1.5,2,5,10];
const landmark=['小さな牧場','動物の村','港の商店街','新しい住人','海辺の食堂','観光の島','花火大会'];
const addUnique=(list,item)=>{if(!list.includes(item))list.push(item)};
const fairIcon=k=>k===17?icon('keepsakes',7):icon('meadow',k-8);
const bay=i=>'<div class="bay bg'+i+'"></div>';
function prepareFair(){
  while(s.basket.length<items.length)s.basket.push(0);
  book.island??={total:0,boats:0,trophies:[],memories:[],animals:[],giants:{},album:[],outfit:false};
  if(!book.island.version){
    // Daily delivery previously used slot 21. Its earned stars belong on the new daily board.
    book.claims=book.claims.map(k=>k==='0-21'?'0-61':k);
    s.claimed=book.claims;book.island.version=1;
    book.island.total=s.total;book.island.boats=s.boat;
  }
  book.island.rareAnimals??=[];book.island.decor??=[];
  s.fair??={cooked:0,help:0,mutations:[],made:[],tasks:0,served:0,stories:[0,0,0],animals:[],quality:{},best:0,
    orchard:false,hill:false,contest:false,earned:0};
  if(book.cookDay!==s.day){book.cookDay=s.day;book.cookOrders={}}
  if(book.medalDay!==s.day){book.medalDay=s.day;book.medalStock=0}
}
function trophy(name){
  if(book.island.trophies.includes(name))return;
  book.island.trophies.push(name);badge(name);
}
function photo(title,picture){
  const a=book.island.album;
  if(a.some(x=>x.day===s.day&&x.title===title))return;
  a.unshift({day:s.day,title,picture,boat:s.boat,lv:level(s),total:s.total});
  a.length=Math.min(72,a.length);
}
function rollQuality(p){
  const care=(p.water?1:0)+(p.rich?2:0)+(p.fly?1:0)+(p.found?1:0)+(p.helpedBy?1:0)+(p.fertilized?1:0)
    +(dayId(s.day)%4===1?1:0);
  const u=p.luck??(p.luck=Math.random());
  return u<.005+care*.002?4:u<.03+care*.012?3:u<.12+care*.025?2:u<.35+care*.045?1:0;
}
function cropArt(k){
  return k>=14?fairIcon(k):icon('harvests',k===4?4+items[k].index:k);
}
function noteHarvest(p,q){
  const g=rollQuality(p),k=p.kind,f=s.fair,name=items[k].name;
  if(g){
    const counts=f.quality[k]??=Array(5).fill(0);
    counts[g]+=q;
  }
  const weight=Math.round((140+40*k+(p.massRoll??Math.random())*100)*multiplier[g]);
  p.weight=weight;
  f.best=Math.max(f.best,weight);
  if(g>=2){
    const giants=book.island.giants;
    giants[name]=Math.max(giants[name]||0,weight);
    if(g>=3)trophy('黄金の畑');
    if(g===4)trophy('幻の収穫');
  }
  return g?quality[g]+'の'+name+(g>=2?' '+weight+'g':''):'';
}
// Reserved quantities stay in the basket. All removals use the lowest quality tier first (ordinary first).
function lotPrice(k,q,remove=false,state=s,deliver=false){
  if(!q)return 0;
  const counts=state.fair.quality[k]||[0,0,0,0,0];
  let v=q*items[k].value;
  let graded=Math.max(0,q-(state.basket[k]-counts.reduce((a,b)=>a+b,0)));
  if(remove&&state.freight)dock.consume(k,0,q-graded,deliver);
  for(let g=1;g<=4&&graded;g++){
    const n=Math.min(graded,counts[g]);
    v+=n*(Math.round(items[k].value*multiplier[g])-items[k].value);
    if(remove){
      counts[g]-=n;
      if(state.freight)dock.consume(k,g,n,deliver);
    }
    graded-=n;
  }
  return v;
}
const salesValue=qs=>qs.reduce((sum,q,k)=>sum+lotPrice(k,q),0);
function qualityText(k){
  const counts=s.fair.quality[k];
  return counts?counts.map((n,g)=>n?' '+quality[g]+'×'+n:'').join(''):'';
}
function todaySteps(){
  const f=s.fair;
  return [
    ['朝のお仕事',s.total,15,'15個収穫','20枚',()=>s.coins+=20,()=>travel(-1)],
    ['ご近所交流',f.help,3,'苗の手伝いを3回','白い蝶 ×2',()=>s.flies+=2,visit],
    ['お昼の出荷',s.boat,3,'船を3便出す','資材 ×1',()=>s.boards++,port],
    ['育種家への道',f.mutations.length,2,'改良品種を2種類収穫','限定の種 ×2',()=>book.bag.seeds+=2,breed],
    ['牧場経営',f.made.length,3,'卵・ジャム・牛乳など3種類を生産','港の旗',()=>{f.flag=true;trophy('港の旗手')},buildShop],
    ['島のお祭り',f.served,1,'夕市の特別注文を届ける','宝箱 ×1',()=>book.bag.chests++,specialOrder],
    ['本日の名人',Number(f.best>=600)+Number(f.stories.some(v=>v===3)),2,'600g以上の作物を収穫し、住人1人の物語を完結','花飾りの衣装',()=>{
      book.island.outfit=true;addUnique(book.pet.hats,4);trophy('本日の名人');photo('名人の花火',3)
    },stories]
  ];
}
function islandPhase(){
  const f=s.fair;
  return f.tasks>=7||f.contest?6:f.served>=3?5:f.served?4:f.stories.some(x=>x>=2)&&s.market?3:s.market?2:s.built.length||f.animals.length?1:0;
}
function updateFair(){
  const f=s.fair,lv=level(s);
  const steps=todaySteps();
  while(f.tasks<7&&steps[f.tasks][1]>=steps[f.tasks][2]){
    const [title,,,,prize,reward]=steps[f.tasks++];
    reward();letter(title+' 達成！ '+prize);island.fanfare();
    if(f.tasks===7){
      letter('ミナ「桟橋を花で飾りたいな。島の手帳の夕市編で待ってるよ！」');
      el('note').textContent+='　牧場編達成！ 島の手帳から夕市編へ。';
    }
  }
  if(lv>=50){trophy('本日の牧場王');photo('本日の牧場王',3)}
  const stage=islandPhase(),next=ranks.find(([n])=>n>lv);
  const current=steps[f.tasks];
  const goal=current?current[0]+'　'+Math.min(current[1],current[2])+' / '+current[2]:'本日の名人 達成';
  el('fair').innerHTML='<span>島の手帳　'+f.tasks+' / 7</span><b>'+goal+'</b>';
  const view=[0,0,1,2,2,2,3][stage];
  el('community').style.backgroundPosition='center,'+(view%2*100)+'% '+(view>1?100:0)+'%';
  el('community').innerHTML='<span>'+landmark[stage]+'</span><b>'+ (next?'Lv.'+next[0]+' '+next[1]:'本日の牧場王')+'</b>';
  const first=f.animals[0];
  el('pasture').toggleAttribute('data-opening',!first||(first.kind===0&&!(first.growth>=3)));
  el('pasture').innerHTML=animalIcon(f.animals[0]||{kind:0})+'動物のお世話<small>'+(lv<5?'Lv.5で解放':f.animals.length+'匹 ・ '+f.animals.filter(a=>a.at<=s.now).length+'匹がお世話待ち')+'</small>';
  el('kitchen').innerHTML=icon('keepsakes',0)+'島の食堂<small>'+(f.served?'特別注文 '+f.served+'件':lv<8?'Lv.8で特別注文':'レシピと特別注文')+'</small>';
  el('task').textContent='おまけ目標　'+quest.title.replace('今日の野菜',items[4].name);
  if(s.host<0){
    const a=f.animals.map(animalIcon).join('')+f.stories.map((part,i)=>part===3?[icon('meadow',6),icon('villagers',1),icon('villagers',2)][i]:'').join('');
    const deco=book.island.decor.map(i=>icon('meadow',i+3)).join('')+(book.island.trophies.includes('港の旗手')?icon('keepsakes',4):'')+
      (book.medalStock||book.island.trophies.includes('星の収集家')?icon('keepsakes',3):'');
    const village=[[],[icon('meadow',5)],[icon('shops',6)],[icon('villagers',3),icon('shops',6)],
      [icon('villagers',2),icon('shops',6)],[icon('villagers',3),icon('villagers',4),icon('shops',6)],
      [icon('villagers',8),icon('keepsakes',5)]][stage].join('');
    if(deco||village||a){
      el('town').hidden=false;el('town').insertAdjacentHTML('beforeend',a+village+deco);
    }
    if(s.market&&!s.selected.length)el('guide').textContent=lv<8?'次は Lv.8 の特別注文。お世話や出荷でレベルアップ！':'特別注文 '+f.served+'件 ・ '+(stage<6?'島の手帳を進めて花火を見よう。':'花火大会を開催中！');
  }
  if(s.host>=0&&s.fair.stories[s.host]===3){
    el('town').hidden=false;
    el('town').innerHTML=icon('villagers',s.host)+[icon('meadow',6).repeat(4),icon('friends',4)+icon('legends',8),icon('keepsakes',1)+icon('shops',6)][s.host];
  }
  updateDusk();
}
function diary(){
  if(s.fair.tasks===7)return evening.open();
  farmDiary();
}
function farmDiary(){
  const f=s.fair;
  menu('島の手帳　'+f.tasks+' / 7','牧場編は順不同。報酬は上から順に届きます。7項目のあとに夕市編の9つの依頼と花火の工房が待っています。<p class="notice">最大 '+f.best+'g ／ 物語完結 '+f.stories.filter(v=>v===3).length+'人</p>',[
    ...todaySteps().map(([title,v,n,how,prize,,go],i)=>[
      line((f.tasks>i?'✓ ':i+1+'　')+title+'　'+Math.min(v,n)+' / '+n,how+' ・ '+prize),go,false,i===f.tasks?'selected':'']),
    [f.tasks>=7?'花火の記念写真を見る':'島の発展と記念写真',f.tasks>=7?historyBook:community],
    ['夕市編　屋台と花火の工房',evening.open]
  ]);
}
function updateDusk(){
  const left=Math.ceil((86400000-(Date.now()+9*3600000)%86400000)/60000);
  el('dusk').hidden=left>60;el('dusk').textContent='あと'+left+'分で畑が更新されます。実る前に「次へ進む」で収穫しよう。';
  return left;
}
function community(){
  const f=s.fair,lv=level(s),stage=islandPhase();
  menu(landmark[stage]+'　Lv.'+lv,bay([0,0,1,2,2,2,3][stage])+
    '<p class="notice">'+['最初の船で施設を建てよう','3便出して夕市を開こう','住人の物語を第2章まで進めよう','特別注文で食堂を開こう','特別注文を3件届けよう','手帳を完成するか品評会に出品しよう','島の花火を記念写真に残したよ'][stage]+'</p>'+
    '<details><summary>レベルで増えること</summary>'+ranks.map(([n,title])=>'<div>'+(lv>=n?'✓ ':'')+'Lv.'+n+'　'+title+'</div>').join('')+'</details>',[
    [line('住人の物語','ミナ・ソラ・ナギへのお届け'),stories],
    [line('種屋と温室','浜の花、パイン、星の実。空き区画に直接まけます'),()=>seedShop(),lv<3],
    [line('丘の畑',f.hill?'開拓済み':'Lv.10 ・ 開拓済みの畑を12区画に。資材2・160枚'),()=>{
      s.boards-=2;s.coins-=160;f.hill=true;s.mine.push(null,null,null);finish('丘まで畑が広がりました。')
    },lv<10||!s.built.includes(2)||f.hill||s.boards<2||s.coins<164],
    [line('果樹園の拡張',f.orchard?'拡張済み':'Lv.25 ・ 果樹園の収穫を倍に。資材2・180枚'),()=>{
      f.orchard=true;s.boards-=2;s.coins-=180;finish('果樹園を広げました。')
    },lv<25||!s.built.includes(5)||f.orchard||s.boards<2||s.coins<184],
    [line('島の品評会',f.contest?'出品済み':'Lv.40 ・ 最大の作物を出品（現在 '+f.best+'g）'),()=>{
      f.contest=true;trophy('品評会 '+(f.best>=1200?'金賞':f.best>=600?'銀賞':'銅賞'));photo('島の品評会',3);show('花火大会が始まりました！');historyBook()
    },lv<40||f.contest||!f.best],
    ...['ガラスの温室','みかんの小径','種屋の看板'].map((name,i)=>{
      const fee=[430,600,880][i];
      return [icon('meadow',i+3)+line(name+'　'+fee+'枚','翌日も残る島の飾り'),()=>{
        book.island.decor.push(i);s.coins-=fee;finish('島に'+name+'を飾りました。')
      },book.island.decor.includes(i)||s.coins<fee+4];
    }),
    ['記念写真と歴代記録',historyBook],['島の手帳',diary]
  ],true);
}
function seedShop(){
  const i=s.mine.indexOf(null);
  menu('種屋と温室',i<0?'先に畑をひとつ空けてね。':'空いている'+(i+1)+'番にまきます。',extraGoods.slice(0,3).map((c,j)=>{
    const lv=[3,15,30][j],cost=seedCost(14+j);
    return [mark(j+14)+line(c.name+'　'+cost+'枚','Lv.'+lv+' ・ '+c.minutes+'分 ／ 1個 '+c.value+'枚'),()=>sowExtra(i,j+14),i<0||s.coins<cost||level(s)<lv];
  }));
}
function seedCost(k){return k===14&&book.island.memories.includes(0)?0:items[k].price}
function sowExtra(i,k){
  s.coins-=seedCost(k);s.mine[i]=plot(k,s.now+items[k].minutes);finish(items[k].name+'の芽が出ました。');
}
function historyBook(){
  const a=book.island;
  menu('島の思い出',(a.album.some(x=>x.picture===3)?'<div class="skyShow"><img class="finale" src="fireworks.webp" alt="花火の夜"></div>':'')+'累計収穫 '+a.total+'個 ・ 星の記念章 '+(a.medals||0)+'個 ・ 出航 '+a.boats+'便<br>トロフィー '+a.trophies.length+'個　'+escapeText(a.trophies.join('・'))+
    '<h3>住人と思い出</h3>'+collection(residents.map((n,i)=>[icon('villagers',i),n,a.memories.includes(i)]))+
    '<h3>動物図鑑</h3>'+collection(livestock.map((v,i)=>[animalIcon({kind:i,growth:3}),v.name+(a.rareAnimals.includes(i)?'・銀色':''),a.animals.includes(i)]))+
    '<h3>巨大作物の記録</h3>'+Object.entries(a.giants).map(([k,v])=>escapeText(k)+' '+v+'g').join(' ／ ')+
    '<h3>歴代の牧場</h3>'+a.album.map(x=>'<figure>'+(x.picture===3?'<img class="finale" src="fireworks.webp" alt="島の花火">':bay(x.picture))+'<figcaption>'+escapeText(x.day+'　'+x.title)+'　Lv.'+x.lv+' ／ '+x.boat+'便 ／ '+x.total+'個</figcaption></figure>').join(''),[['島の発展へ',community]],true);
}
el('community').onclick=community;
el('fair').onclick=diary;
