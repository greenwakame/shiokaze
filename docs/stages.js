'use strict';
const games=[
  ['パグの配達びより','緑のマスを押して家へ。上下左右に1マスずつ歩こう。','住人の贈り物・限定の種','島の郵便屋',delivery,61],
  ['しおかぜ釣り日記','竿を振る → 浮きが沈んだら引く → 魚の動きを見て巻こう。','魚図鑑・真珠の貝','浜の釣り名人',fishing,4],
  ['夕市の屋台番','注文を左から覚えて、同じ順に詰めよう。見直しもできるよ。','島の料理レシピ','夕市の看板店',counter,5],
  ['逃げたニワトリ','草をタップ。数字は鶏まで上下左右に歩くマス数。1ならすぐ隣！','金色の卵','鶏の見守り役',hideHen,5],
  ['野菜の神経衰弱','2枚ずつめくって、同じ絵の組を全部見つけよう。','図鑑の切手','記憶の達人',memory,5],
  ['満載チャレンジ','＋で種まき。1区画で4個育つよ。同時に育てて時間を節約！','建築資材','港の支配人',challenge,5],
  ['パグの大冒険','丸太が緑の帯に入ったらジャンプ！ ボタンかスペースキーで飛ぼう。','パグの衣装・おやつ','浜辺の俊足',runner,5],
  ['海辺の宝探し','貝を掘ろう。数字は周り8マスにある宝箱の数。0の隣は避けよう。','宝箱・財宝の飾り','浜辺の探検家',treasure,5],
  ['野菜の仕分け','品物に合う箱へ。トマトと今日の野菜は野菜の箱だよ。','特別な肥料','仕分け名人',sortProduce,5],
  ['モグラ退治','畑に顔を出すモグラをタップ。ニワトリはそっとしておこう。','ふかふかの土','畑の番人',moles,5]
];
const artFor=id=>[icon('puppy',0),icon('friends',4),icon('shops',6),icon('actors',1),icon('goods',0),icon('goods',2),beach(3),beach(1),icon('goods',7),beach(0)][id];
const district=n=>n===61?'日替わりの島':['海辺の村','灯台の島','氷の岬','手紙の島','ふたりの港','遠征列島'][Math.floor((n-1)/10)];
const stageKey=(id,n)=>id+'-'+n;
const stageInfo=(id,n)=>n===61?s.dailyRoute:book.stages[stageKey(id,n)];
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
function unlocked(id){
  let n=1;
  while(n<games[id][5]&&stageInfo(id,n))n++;
  return n;
}
function playground(){
  const scores=games.map((g,id)=>Array.from({length:g[5]},(_,j)=>stageInfo(id,j+1)?.stars||0));
  const count=scores.flat().reduce((a,b)=>a+b,0);
  const cleared=scores.flat().filter(Boolean).length;
  const suggestion=!scores[0][0]?'まずはパグとミナの家に届けよう。':
    !scores[1][0]?'次は港で初めての1匹を釣ってみよう。':
    !scores[0][4]?'配達の5面で潮の道に挑戦しよう。':
    book.fish.length<33?'魚図鑑を完成させよう。あと'+(33-book.fish.length)+'種！':'星3つを目指して遊ぼう。';
  menu('浜辺の遊び場','<div class="passport"><b>★ '+count+' / 315</b>　クリア '+cleared+' / 105面<progress max="315" value="'+count+'"></progress>'+suggestion+'</div>練習は時間無制限。畑の持ち物は使いません。おみやげは各面1日1回。星を更新すると★★で貝、★★★で記念章！',
    games.map(([name,,prize,,,max],id)=>{
      const info=id===5&&s.boat<3?'本番は3便出航で解放':scores[id].filter(Boolean).length+' / '+max+'面　★ '+scores[id].reduce((a,b)=>a+b,0);
      return [artFor(id)+line(name,info+'<br>'+prize),()=>guideGame(id),false,'gameChoice'];
    }),true);
}
function objective(id,n){
  return [
    '最短で★★★ ／ 最短＋3手以内で★★。'+(n===1?'まずはミナの家へ。':n===2?'今度は2軒へ。':n===3?'岩をよけよう。':n===4?'橋で川を渡ろう。':n===5?'潮は2手ごとに変わるよ。':n===61?'毎日変わる難しい島。':n>=41&&n<=50?'白い犬に交代してソラに届けよう。':n>=31?'指定の順番を守ろう。':n>=26?'↑は下から入ろう。':n>=21?'氷に乗ると直進するよ。':n>10?'灯台の島で遠回りに注意。':'島ごとに変わる道と仕掛け。'),
    '糸を切らずに釣れば★。素早く引き、無駄なく巻くと★★★。',
    (n+1)+'件を完了。見直し・やり直しなしで★★★、1回で★★。',
    '鶏を発見。'+(n+2)+'手以内で★★★、あと2手まで★★。',
    (n+2)+'組を完成。'+(2*n+4)+'手以内で★★★、あと3手まで★★。',
    '注文を満載。最短で★★★、あと90分まで★★。',
    (2+n*2)+'本を越えよう。無傷で★★★、ミス1回で★★、3回で終了。',
    Math.ceil(n/2)+'箱発見。'+(3*n+2)+'手以内で★★★、あと4手まで★★。',
    '全'+(4+2*n)+'問。全問正解で★★★、ミス1回で★★、3回で終了。',
    (4+2*n)+'回出現。全問正解で★★★、8割で★★、半分で★。'
  ][id];
}
function guideGame(id,n=unlocked(id)){
  const [name,how,prize,,,max]=games[id],record=stageInfo(id,n),locked=id===5&&s.boat<3;
  const stage=id===1?spots[n-1]:n===61?'日替わり難問':(id===0?district(n)+' ':'')+n+'面';
  menu(name,'<div class="lesson">'+artFor(id)+'<b>'+stage+' ・ '+(n===1?'入門':n<=max/2?'ふつう':'上級')+'</b><br>'+how+'</div><div class="notice">'+objective(id,n)+'</div>おみやげ　'+prize+'<br>'+(record?stars(record.stars)+'　自己記録 '+record.best+record.unit:'まだ記録はありません')+(id===1?gearPanel(n):''),[
    [locked?'本番は3便出航で解放':(id===1?stage+'で釣る':stage+'を始める'),()=>launch(id,n,false),locked,'primary'],
    [line('練習する','失敗なし・記録とおみやげは本番のみ'),()=>launch(id,n,true)],
    ...(id===1?[['魚図鑑を見る　'+book.fish.length+'/33',fishAlbum]]:[]),
    ['遊び場に戻る',playground]
  ]);
  const panel=document.createElement('div');panel.className='stageList'+(id===1?' spots':'');
  for(let k=1;k<=max;k++){
    const b=document.createElement('button');b.disabled=id!==1&&k>unlocked(id)&&!(k===61&&unlocked(0)>=21);
    b.className=k===n?'selected':'';
    b.innerHTML=(id===1?spots[k-1]:k===61?'日替り':k)+'<small>'+(b.disabled?'未開放':stars(stageInfo(id,k)?.stars||0))+'</small>';
    b.onclick=()=>guideGame(id,k);panel.append(b);
  }
  el('options').insertBefore(panel,el('options').children[3]);
  if(id===1)bindGear();
}
function launch(id,n,practice=false){
  if(id===5&&s.boat<3&&!practice)return guideGame(5);
  games[id][4]({id,n,practice,title:games[id][0]+' ・ '+(practice?'練習':n+'面')});
}
function award(id,n){
  const key=stageKey(id,n),b=book.bag;
  if(s.claimed.includes(key))return '今日のこの面のおみやげは受取済み';
  s.claimed.push(key);
  const add=(list,k)=>{if(!list.includes(k))list.push(k)};
  switch(id){
    case 0:b.seeds++;s.bond[(n-1)%3]++;return residents[(n-1)%3]+'から贈り物の種 ×1';
    case 1:add(b.shore,0);s.shells++;return '真珠の貝を飾ったよ。品種改良の貝 ＋1';
    case 2:add(b.dishes,n-1);return dishes[n-1]+'のレシピ';
    case 3:b.eggs++;return '金色の卵 ×1';
    case 4:add(b.stamps,n-1);return '「'+stamps[n-1]+'」の切手';
    case 5:s.boards++;return '建築資材 ＋1';
    case 6:
      if(n===1||n===5)add(book.pet.hats,n===1?2:3);
      petXP(2);return (n===1?'水兵帽と':n===5?'王冠と':'')+'おやつで ♥ ＋2';
    case 7:add(b.shore,1);b.chests++;return '財宝を飾ったよ。宝箱 ×1';
    case 8:b.feed++;return '特別な肥料 ×1';
    case 9:b.soil++;return 'ふかふかの土 ×1';
  }
}
const grade=(score,goal,margin)=>score<=goal?3:score<=goal+margin?2:1;
function result(run,title,body,rating=0,score=0,unit='手',higher=false){
  const {id,n,practice}=run;
  const win=rating>0;
  let note='',next=[];
  if(practice){
    title='練習できたよ！';note='本番で星とおみやげを集めよう。';
    if(id!==5||s.boat>=3)next.push(['本番へ',()=>guideGame(id,n)]);
  }else if(win){
    const old=stageInfo(id,n),better=!old||(higher?score>old.best:score<old.best);
    const rec={best:better?score:old.best,unit,stars:Math.max(rating,old?.stars||0)};
    if(n===61)s.dailyRoute=rec;else book.stages[stageKey(id,n)]=rec;
    badge(games[id][3]);
    if(rec.stars===3&&n===games[id][5])badge(games[id][0]+'の達人');
    if(games.every((g,i)=>stageInfo(i,1)))badge('遊び場の常連');
    if(games.every((g,i)=>Array.from({length:g[5]},(_,k)=>stageInfo(i,k+1)).every(Boolean)))badge('全島制覇');
    let gift=award(id,n);
    const prior=old?.stars||0;
    if(rating>=2&&prior<2){s.shells++;gift+=' ・ 貝がら＋1'}
    if(rating===3&&prior<3){
      book.island.medals=(book.island.medals||0)+1;
      book.medalStock++;trophy('星の収集家');gift+=' ・ 星の記念章 '+book.island.medals+'個目';
    }
    letter(games[id][0]+' '+n+'面　'+gift);
    note='<div class="stars">'+stars(rating)+'</div>'+(better?(old?'自己新記録！':'初クリア！'):'')+(id===1?' '+spots[n-1]+'の最長 ':' 自己記録 ')+rec.best+unit+'<div class="notice">'+gift+'</div>';
    show(title+' '+gift);
    if(better||rating===3||run.special)island.fanfare();else island.pick();
    if(n<games[id][5])next.push(['次へ　'+(id===1?spots[n]:n+1+'面'),()=>guideGame(id,n+1)]);
  }else note='畑の持ち物は減りません。';
  if(!win&&!practice)run.image=icon('puppy',6);
  menu(title,'<div class="outcome '+(win?'won':'')+'">'+(run.image||icon('puppy',win?1:0))+'<div>'+body+'</div>'+note+'</div>',[
    ...next,['もう一度',()=>launch(id,n,practice),false,next.length?'':'primary'],
    [practice?'遊び方を見る':'遊び方・練習へ',()=>guideGame(id,n)],
    ...(win&&!practice?[[id===1?'魚図鑑へ':id===6?'着替える':'おみやげを見る',id===1?fishAlbum:id===6?closet:souvenirs]]:[]),
    ['遊び場に戻る',playground]
  ]);
}
