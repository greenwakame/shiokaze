'use strict';
const livestock=[
 ['ニワトリ',0,3,3,8,40],['牛',1,4,0,10,75],['羊',2,5,0,17,65],
 ['豚',6,7,3,13,55],['ウサギ',9,8,0,14,35],['アルパカ',11,10,14,17,125]
].map(([name,young,adult,food,output,price])=>({name,young,adult,food,output,price}));
function animalIcon(a){
  const def=livestock[a.kind],i=a.growth>=3?def.adult:def.young;
  return icon(i>=9?'meadow':'pasture',i%9).replace('class="icon ','class="icon coat'+(a.coat||0)+' ');
}
function pasture(){
  const list=s.fair.animals;
  menu('丘の放牧場','ごはん3回で大人に。1回ごとに牧場の時計で60分待ちます。ブラシで仲良くなると生産品が上質に。'+
    '<div class="notice">牧場 Lv.'+level(s)+'　所持金 '+s.coins+'枚</div>',[
    ...list.map(a=>[animalIcon(a)+line(escapeText(a.name)+'　♥ '+a.love,(a.growth>=3?'大人':'成長 '+a.growth+'/3')+' ・ '+(a.at>s.now?'あと'+(a.at-s.now)+'分':'お世話できます')),()=>animalRoom(a)]),
    ...livestock.map((v,k)=>{
      const cost=list.length?v.price:0,lv=k===5?20:5;
      return [animalIcon({kind:k})+line(v.name+'を迎える　'+cost+'枚','Lv.'+lv+' ・ '+items[v.food].name+' → '+items[v.output].name),
        ()=>{
          const a={name:v.name,kind:k,at:0,growth:0,love:0,coat:Math.random()<.15?1:0,brush:true};
          s.coins-=cost;list.push(a);addUnique(book.island.animals,k);
          if(a.coat){trophy('珍しい毛色');addUnique(book.island.rareAnimals,k)}
          show('新しい仲間を迎えました。');animalRoom(a);
        },level(s)<lv||list.some(a=>a.kind===k)||s.coins<cost+4];
    }),['畑に戻る',()=>travel(-1)]
  ]);
}
function animalRoom(a){
  const def=livestock[a.kind],adult=a.growth>=3,food=def.food;
  menu(a.name,'<div class="ranchPortrait">'+animalIcon(a)+'</div>'+def.name+'　'+(a.coat?'珍しい銀色':'自然色')+' ・ ♥ '+a.love+'　'+(adult?'大人':'成長 '+a.growth+'/3')+
    '<p class="notice">'+(a.at>s.now?'次のごはんまであと'+(a.at-s.now)+'分':adult?'ごはんで'+items[def.output].name+'を受け取れるよ。':'たくさん食べて大きくなろう。')+'</p>',[
    [line('ブラッシング　♥ ＋2','次のごはんでまた使えます'),()=>{if(a.kind===3&&s.duet?.i===2)s.duet.tended=true;works.brush(a);if(adult)a.hillBrushed=true;a.brush=false;a.love+=2;show('うれしそう！');animalRoom(a)},!a.brush],
    [line('ごはんをあげる',items[food].name+' ×1　使える数 '+stock(s)[food]),()=>{
      if(!spend(s,[[food,1]]))return;
      if(a.kind===4&&s.duet?.i===3&&s.duet.first===0)s.duet.tended=true;
      a.love++;a.growth++;a.at=s.now+60;a.brush=true;
      let msg='おなかいっぱい！';
      if(a.growth===3){msg='大人になったよ！';trophy('初めての成長')}
      if(adult){
        if(a.hillBrushed)hill.markStep(4);works.feed(a);
        const k=def.output,q=a.love>=10?2:1;
        gain(k,q);evening.produce(k);addUnique(s.fair.made,k);
        if(a.love>=10){
          const counts=s.fair.quality[k]??=Array(5).fill(0);
          counts[a.coat?2:1]+=q;
        }
        dock.mark(k,q,1,a.love>=10?(a.coat?2:1):0);
        msg=(q===2?'高品質の':'')+items[k].name+' ×'+q+'！';
      }
      letter(a.name+'　'+msg);show(msg);animalRoom(a);
      el('options').querySelector('.notice').prepend(msg+'　');
    },!stock(s)[food]||a.at>s.now],
    ['次のごはんまで進む',()=>{show(advance(a.at-s.now));animalRoom(a)},a.at<=s.now],
    ['名前を変える',()=>{
      menu('動物の名前','<input id="petName" aria-label="名前" maxlength="8">',[['決定',()=>{
        a.name=el('petName').value.trim().slice(0,8)||def.name;show('名前をつけました。');animalRoom(a)
      }]]);el('petName').value=a.name;
    }],['放牧場へ',pasture]
  ]);
}
const tales=[
  ['花いっぱいの庭','花の種が無料',[
    ['花壇のそばに赤かぶを植えたいの。',[[0,3]]],['次は甘い香りのいちごを。',[[2,3]]],['浜の花で、庭をいっぱいにしよう！',[[14,4]]]
  ]],
  ['島一番の釣り人','潮読みの竿',[
    ['釣りの餌にコーンがいるんだ。',[[3,2]]],['釣り仲間に配るトマトを頼むよ。',[[1,4]]],['夜釣りの前に、島の特産品を味わいたいな。',[[4,4]]]
  ]],
  ['港のレストラン','フルコースのレシピ',[
    ['前菜用のトマトを育ててくれないか。',[[1,3]]],['デザートには新鮮な卵がほしい。',[[8,2]]],['最後は手作りのジャムでお祝いだ！',[[9,1]]]
  ]]
];
function stories(){
  menu('島の人たち','お手伝いや出航で交流を深め、3章のお願いをかなえよう。贈り物と思い出は明日も残ります。',tales.map(([title,prize,chapters],i)=>{
    const part=s.fair.stories[i],bond=s.bond[i],chapter=chapters[part];
    return [icon('villagers',i)+line(residents[i]+' ・ '+title,chapter?'第'+(part+1)+'章　交流 '+bond+' / '+(part+1):'完成！ '+prize),()=>{
      if(!chapter)return historyBook();
      const [message,need]=chapter;
      menu(title+'　'+(part+1)+'/3','<div class="ranchPortrait">'+icon('villagers',i)+'</div>'+residents[i]+'「'+message+'」<p class="notice">必要　'+amounts(need)+' ／ 手元 '+stock(s)[need[0][0]]+'<br>交流 '+bond+' / '+(part+1)+' ・ 最終報酬　'+prize+'</p>',[
        ['届ける',()=>{
          if(!spend(s,need))return;
          s.fair.stories[i]++;s.fair.earned+=4;
          if(part===2){
            addUnique(book.island.memories,i);trophy(title);photo(title,2);
            if(i===2)addUnique(book.bag.dishes,4);
          }
          const note=residents[i]+'「ありがとう！」 '+(part===2?prize+'を獲得！':'次の章が始まったよ。');
          letter(note);show(note);stories()
        },bond<=part||stock(s)[need[0][0]]<need[0][1]],['手伝いに行く',()=>travel(i)],['物語に戻る',stories]
      ]);
    }];
  }));
}
const meals=[
 ['赤かぶのポタージュ',[[0,2]],12,0],['トマトのスープ',[[1,2]],28,0],
 ['いちごタルト',[[2,2],[8,1]],75,1],['特製オムレツ',[[8,2],[10,1]],100,2],
 ['島のフルコース',[[5,1],[11,1],[9,1]],250,1]
];
function kitchen(){
  menu('島の食堂','屋台番でレシピを入手。各料理の最初の3皿は注文価格、4皿目からは素材の通常価格。取り置き分は使いません。',[
    [line('夕市の特別注文','Lv.8・夕市開催から。料理や生産品を届けよう'),specialOrder],
    ...meals.map(([name,need,price,pic],i)=>[icon('keepsakes',pic)+line(name+'　'+price+'枚',amounts(need)+(book.bag.dishes.includes(i)?' ／ 注文残り '+quota(i):' ／ 屋台番 '+(i+1)+'面で解放')),()=>cook(i),!book.bag.dishes.includes(i)]),
    ['屋台番へ',()=>guideGame(2)],['住人の物語',stories]
  ]);
}
const quota=i=>Math.max(0,3-(book.cookOrders[i]||0));
const portions=need=>Math.min(...need.map(([k,q])=>Math.floor(stock(s)[k]/q)));
function cook(i){
  const [name,need,price]=meals[i],qty=portions(need);
  const base=need.reduce((sum,[k,q])=>sum+items[k].value*q,0);
  const sizes=[...new Set([1,Math.min(qty,quota(i)),qty])].filter(Boolean);
  menu(name,amounts(need)+' ／ '+qty+'皿分あります。<br>残り'+quota(i)+'皿は各'+price+'枚、その後は各'+base+'枚。上質な品は直接売る方がお得なことも。',[
    ...sizes.map(n=>{
      const sum=Math.min(n,quota(i))*price+Math.max(0,n-quota(i))*base;
      const direct=need.reduce((v,[k,q])=>v+lotPrice(k,q*n),0);
      return [line(n+'皿まとめて料理　＋'+sum+'枚',n<=qty?'同じ素材をそのまま売ると '+direct+'枚'+(direct>sum?' ・ 直接販売がお得':''):''),()=>{
        if(!spend(s,need.map(([k,q])=>[k,q*n])))return;
        book.cookOrders[i]=(book.cookOrders[i]||0)+n;
        s.coins+=sum;s.sales+=sum;s.fair.cooked+=n;
        finish(name+'を'+n+'皿、'+sum+'枚で販売しました。');
      },n>qty];
    }),['食堂へ戻る',kitchen]
  ]);
}
function specialOffer(){
  const f=s.fair,i=f.served%6;
  const [title,need]=[['朝採れ卵のセット',[[8,2],[1,3]]],['ジャムの贈り物',[[9,1],[2,3]]],['港のミルク便',[[10,2],[3,3]]],meals[2],meals[3],meals[4]][i];
  const value=need.reduce((n,[k,q])=>n+items[k].value*q,0);
  const price=Math.ceil(value*1.35)+12;
  return {title,need,price,i};
}
function specialOrder(){
  const f=s.fair,{title,need,price,i}=specialOffer();
  menu('本日の特別注文','夕市開催と Lv.8 で受付。現在 Lv.'+level(s)+'。'+(level(s)<8?'先に住人の物語や出荷を進めよう。':'')+'特別注文の料理はナギが仕上げます。<div class="notice">'+title+'<br>'+need.map(([k,q])=>items[k].name+' '+stock(s)[k]+'/'+q).join(' ・ ')+'</div>これまでに '+f.served+'件届けました。',[
    [line('届ける　＋'+price+'枚','資材1と交流＋1'),()=>{
      if(!spend(s,need,false,null,true))return;
      f.served++;evening.guest();s.bond[i%3]++;f.earned+=5;s.boards++;s.sales+=price;s.coins+=price;
      if(f.served===1)photo('海辺の食堂',2);
      if(f.served===3)photo('観光船が来た日',2);
      show(title+'を届けました。');specialOrder();
    },!s.market||level(s)<8||!portions(need)],['島の食堂に戻る',kitchen],['夕市へ',festival],['住人の物語',stories],['放牧場で動物のお世話',pasture],['施設で加工・生産',buildShop]
  ]);
}
el('pasture').onclick=pasture;
el('kitchen').onclick=kitchen;
