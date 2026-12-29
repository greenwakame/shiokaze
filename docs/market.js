'use strict';
const legacyFish=['小サバ','桜鯛','黄金スズメダイ','本マグロ','トビウオ','星夜魚'];
const who=i=>icon('friends',i)+residents[i];
function travel(i){
  s.host=i;
  finish(i<0?'おかえりなさい。':residents[i]+'の畑です。苗を手伝ったり、収穫物を分けてもらえます。');
}
function visit(){
  const descriptions=['水やりのお返しと赤かぶ','いたずら好き。白い蝶をくれる','船の料理人。不足した野菜を届ける'];
  menu('ご近所の畑','おすそ分けを頂くと、時計を進めたときに新しい苗が植わります。',[
    ...residents.map((name,i)=>[line(who(i)+'　交流 '+s.bond[i]+'回',descriptions[i]+' ／ '+(s.farms[i].filter(p=>ripe(p)&&!p.taken).map(p=>items[p.kind].name).join('・')||'成長中')),()=>travel(i)]),
    ['交換の相談',trade],['自分の畑へ',()=>travel(-1)],['住人の物語',stories]
  ]);
}
function interact(i){
  const h=s.host,p=s.farms[h][i];
  if(ripe(p)){
    if(p.taken)return show('分けてもらった区画です。時計を進めると新しい苗になります。');
    p.picked=s.now;p.taken=true;
    gain(p.kind,1);dock.mark(p.kind,1,0);motion.collect(i,p.kind,items[p.kind].index);island.pick();
    const msg=residents[h]+'から'+items[p.kind].name+'を1個頂きました。';
    letter(msg);show(msg);return;
  }
  if(p.helped)return show('この苗はお世話済み。'+clock(p.ready)+'に実ります。');
  function help(trick){
    if(!trick)hill.markStep(1);
    p.helped=true;p.water=!trick;s.bond[h]++;s.fair.help++;
    if(!trick)motion.water(i);
    s.mail.push({who:h,trick,at:s.now+15,garden:works.canHelp(h),duet:party.help(h,s.guestRequest),parcel:party.story.send(h)});
    letter(residents[h]+'の'+items[p.kind].name+'に'+(trick?'貝がらを隠しました。':'水をあげました。'));
    if(s.bond.every(v=>v>0))badge('島の顔なじみ');
    finish('15分後にパグが返事を届けてくれます。');
  }
  menu(residents[h]+'の'+items[p.kind].name,'この苗のお世話は1回まで。',[
    [line('水をあげる',['お返しに水と赤かぶ','白い蝶を1匹お迎え','注文に足りない野菜を1個'][h]),()=>help(false)],
    [line('貝がらを隠す','自分の畑にも貝が届きます。見つけると1個増収'),()=>help(true)]
  ]);
}
function trade(){
  const choices=[
    [2,1,'卵 1個',()=>gain(8,1)],
    [0,2,'白い蝶 1匹と貝がら 1個',()=>{s.flies++;s.shells++}],
    [3,1,'好きな基本野菜 2個',null]
  ];
  menu('ご近所と交換','1人につき船1便の間に1回。取り置きした分は使いません。',[
    ...choices.map(([k,q,gift,run],h)=>{
      const used=s.trades[h]===s.boat;
      function exchange(action){
        if(!spend(s,[[k,q]]))return;
        action();s.trades[h]=s.boat;s.bond[h]++;
        const msg=residents[h]+'から'+gift+'を受け取りました。';
        letter(msg);finish(msg);
      }
      return [line(who(h)+'　'+(used?'交換済み':items[k].name+' × '+q),gift+'と交換'),
        ()=>run?exchange(run):menu('ナギの野菜','どれを2個受け取りますか？',basics.slice(0,3).map((c,k)=>[mark(k)+c.name,()=>exchange(()=>gain(k,2))])),
        used||stock(s)[k]<q];
    }),
    ...(dayId(s.day)%4===2&&!s.weatherGift?[[line('曇りの日のきのこ交換','赤かぶ1個で島きのこ2個'),()=>{
      if(spend(s,[[0,1]])){gain(13,2);s.weatherGift=true;finish('島きのこを手に入れました。')}
    },!stock(s)[0]]]:[])
  ]);
}
function breed(){
  const actions=[];
  s.mine.forEach((p,i)=>{
    if(!p||p.hill!=null||p.second||ripe(p))return;
    const recipe=recipes.find(r=>r.base===p.kind);if(!recipe)return;
    const fly=recipe.butterfly&&!p.fly, shell=recipe.shell&&!p.found&&!p.shell;
    if(!fly&&!shell)return;
    actions.push([line((i+1)+'番　'+items[p.kind].name+' → '+recipe.name,
      (fly?'白い蝶1匹 ':'')+(shell?'貝がら1個 ':'')+(p.water?'':'＋ 水やりも忘れずに')),
      ()=>{
        if(fly){s.flies--;p.fly=true}
        if(shell){s.shells--;p.found=true}
        finish('改良の準備ができました。'+(p.water?'実るまで待ちましょう。':'この苗に水をあげましょう。'));
      },(fly&&!s.flies)||(shell&&!s.shells)]);
  });
  menu('品種改良','白い蝶 '+s.flies+'匹 ／ 貝がら '+s.shells+'個。収穫前の苗を選び、水やりも済ませると特別な実が1個増えます。<div class="collection">'+recipes.map((r,i)=>'<div>'+mark(5+i)+r.name+'<small>'+r.tip+'</small></div>').join('')+'</div>',[
    ...actions,[line('ソラと交換する','育ちかけの苗が必要です。白い蝶はソラへの水やりでも届きます。'),trade],['畑へ戻る',()=>travel(-1)]
  ],true);
}
function needsText(){
  const missing=shortfall(s).map((v,k)=>v?items[k].name+'×'+v:'').filter(Boolean);
  return missing.length?'あと '+missing.join('、'):s.selected.length===2?'荷物が揃いました！':'もう1件選びましょう。';
}
function port(){
  const ok=canSail(s);
  const next=cargo({...s,boat:s.boat+1});
  menu('島の注文　 第'+(s.boat+1)+'便','3件のうち2件を選ぶと、必要な分を取り置きます。もう一度押すと解除。<p class="notice">'+(s.selected.length?needsText():'初めの設備は資材1つで建てられます。')+'</p>',[
    ...s.orders.map((list,i)=>{
      const selected=s.selected.includes(i);
      const detail=list.map(([k,q])=>items[k].name+' '+s.basket[k]+'/'+q).join(' ・ ');
      return [line(who(i)+(selected?'　✓ 取り置き中':'　'+list.reduce((a,[k,q])=>a+q*items[k].value,0)+'枚'),detail),()=>{
        if(selected)s.selected=s.selected.filter(h=>h!==i);
        else s.selected.push(i);
        show('注文を更新しました。');port();
      },!selected&&s.selected.length===2,selected?'selected':''];
    }),
    ['出航する　＋'+salesValue(reserve(s))+'枚 ・ 資材1',()=>depart(),!ok,'primary'],
    ...(s.market&&ok&&!tour?[[line('余りも一緒に売る','売る品と金額を確認する'),dock.check]]:[]),
    [line('ご近所で探す','次の便の候補　'+amounts(next[s.boat%3])),visit]
  ]);
}
function depart(sale=[]){
  if(!canSail(s)||today()!==s.day)return;
  const free=stock(s);
  if(sale.some((q,k)=>!Number.isInteger(q)||q<0||q>free[k]))return;
  const pay=ship(s,items);
  let extra=0;
  sale.forEach((q,k)=>{extra+=stand.remove(k,q)});
  stand.reset();
  s.coins+=extra;s.sales+=extra;
  evening.guest();book.island.boats++;if(tour&&tour.step===4)s.host=-1;
  const msg='第'+s.boat+'便が出航！ '+pay+'枚と資材1つを受け取りました。'+(extra?' 余りの売上 ＋'+extra+'枚。':'');
  letter(msg);motion.deliver();island.pick();
  if(s.boat===1)badge('初めての船出');
  finish(msg+(s.boat===3?' 夕市を開けます！':s.market?'':' 「牧場づくり」で設備を選べます。'));
}
function buildShop(){
  menu('牧場づくり','資材 '+s.boards+' ／ 所持金 '+s.coins+'枚。1施設につき資材1。最初の設備は無料。種代4枚を残します。<br>生産には取り置き以外を使います。',buildings.map((b,i)=>{
    const free=stock(s,false,i);
    const owned=s.built.includes(i)||book.decor.includes(i);
    const fee=cost(s,i),job=s.jobs[i];
    const needs=b.needs?.length?amounts(b.needs):'自動で実る';
    const time=b.time/(dayId(s.day)%4===3&&[1,4].includes(i)?2:1);
    const tip=b.info||needs+' → '+amounts([i===5&&s.fair.orchard?[12,8]:b.gives])+'（'+time+'分）';
    const blocked=i===4&&(!s.built.includes(0)||!s.built.includes(3));
    const label=msg=>line(icon('shops',i)+b.name+'　'+msg,tip);
    if(!owned)return [label(blocked?'鶏小屋と牛舎が必要':'建てる・'+fee+'枚'),()=>{
      if(build(s,book,i)){letter(b.name+'が完成しました。');show(b.name+'が完成しました。');buildShop()}
    },blocked||!s.boards||s.coins<fee+4];
    if(i===6)return [label('商品を選ぶ'),stall,false,'selected'];
    if(!b.gives)return [label('完成'),null,true];
    const waiting=job>s.now;
    return [label(waiting?'あと'+(job-s.now)+'分':job!=null?'受け取る':'生産する'),()=>{
      if(runFacility(s,book,items,i)){
        if(job!=null){dock.facility(i);island.pick();evening.produce(b.gives[0])}
        show(job!=null?amounts([b.gives])+'をかごに入れました。':'生産が始まりました。');buildShop();
      }
    },waiting||(job==null&&b.needs.some(([k,q])=>free[k]<q)),'selected'];
  }),true);
}
function stall(){stand.shop()}
function renderTown(){
  const opened=s.market,owned=s.built.concat(book.decor);
  const ready=Object.values(s.jobs).filter(t=>t<=s.now).length;
  el('town').innerHTML=s.host<0?owned.map(i=>icon('shops',i)).join(''):'';
  el('town').hidden=!owned.length||s.host>=0;
  el('play').title='配達・釣り・屋台番など10種類';
  el('breed').title='白い蝶 '+s.flies+'匹 ／ 貝がら '+s.shells+'個';
  document.querySelector('.field').classList.toggle('festive',opened&&s.host<0);
  el('lv').textContent='牧場 Lv.'+level(s);
  el('boards').textContent='出航 '+s.boat+'便　資材 '+s.boards;
  el('guide').textContent=s.selected.length?needsText():s.boat>=3?(opened?'夕市開催中。屋台番に挑戦できます。':'島のみんなが集まりました！'):'島民の注文を2件ずつ届けて、3便目で夕市を開こう。';
  const [title,action]=s.boat>=3&&!opened?['夕市を開く',festival]:canSail(s)?['船を出す',port]:ready?['生産品を受け取る',buildShop]:s.boards&&s.built.length===0?['最初の施設を選ぶ',buildShop]:['第'+(s.boat+1)+'便の注文を見る',port];
  el('lv').title='収穫・交流・出航で成長。白い蝶と貝がらが届きます。';
  el('action').textContent=title;el('action').onclick=action;
  el('event').textContent='島のできごと'+(s.happenings.length?' '+s.happenings.length:'');
  el('event').classList.toggle('pending',!!s.happenings.length);
  el('build').textContent='牧場づくり'+(ready?' ●':'');
  el('feast').textContent=opened?'夕市開催中':'夕市 '+Math.min(3,s.boat)+'/3';
}
function happenings(){
  menu('島のできごと','次の知らせまであと'+(s.nextEvent-s.harvests)+'区画の収穫。閉じても後で開けます。',s.happenings.map(id=>{
    const [title,desc]=events[id];
    return [line(title,id===3?'赤かぶ1個と限定野菜2個を交換。':desc),()=>{
      s.happenings=s.happenings.filter(i=>i!==id);
      if(id===0||id===1){show(title);return guideGame(id===0?0:3)}
      if(id===2)s.flies+=2;
      if(id===3){spend(s,[[0,1]]);gain(4,2)}
      if(id===4){s.boards++;gain(13,1)}
      if(id===5){s.flies++;s.shells++}
      const msg=['','','白い蝶を2匹迎えました。','限定野菜を2個受け取りました。','箱の中は資材1と島きのこ！','白い蝶と貝がらを受け取りました。'][id];
      letter(msg);finish(msg);
    },id===3&&!stock(s)[0]];
  }));
}
function collection(list){
  return '<div class="collection">'+list.map(([image,name,known])=>'<div class="'+(known?'':'unseen')+'">'+image+escapeText(name)+'</div>').join('')+'</div>';
}
function album(){
  const all=items.concat(island.seasons.filter(c=>c.name!==items[4].name));
  const goods=all.map((item,k)=>[k<items.length?mark(k):'<i class="icon produce p4" style="--special-pos:'+island.seasons.findIndex(c=>c.name===item.name)*50+'%"></i>',item.name,book.seen.includes(item.name)]);

  const records=Object.entries(book.best).map(([k,v])=>escapeText(k)+' '+escapeText(v)).join(' ／ ');
  const discoveries=[0,1,2,3,4,5,6,7,8,9].filter(i=>s.finds.includes(items[i].name)).length;
  menu('島の図鑑','今日の10品 '+discoveries+'/10　基本4種、限定1種、改良3種、卵とジャム。<h3>収集した品　'+goods.filter(g=>g[2]).length+'/20</h3>'+collection(goods)+'<button id="insects">畑の生き物図鑑</button><button id="prints">夕市図鑑・島の写真・花火の再生</button><button id="history">歴代記録・動物・巨大作物・記念写真</button><h3>島の切手　'+book.bag.stamps.length+'/5</h3>'+stampAlbum()+'<h3>浜の魚　'+book.fish.length+'/33</h3><button id="openFish">魚の記録・釣れる場所を見る</button><h3>称号と自己記録</h3>'+escapeText(book.badges.join(' ・ ')||'島の注文を届けてみよう')+'<p>'+records+'</p><h3>夕市の絵はがき</h3>直近30日分の開催記録。図鑑と記録は日付が変わっても残ります。',book.photos.map(p=>[escapeText(p.day)+'　'+p.boat+'便 · '+p.total+'個',()=>postcard(p)]),true);
  el('insects').onclick=tending.album;el('prints').onclick=evening.album;el('openFish').onclick=fishAlbum;el('history').onclick=historyBook;
  dock.albumLink();
}
function festival(){
  if(s.boat<3)return menu('島の夕市','フェリーをあと'+(3-s.boat)+'便送りましょう。夕市は好きな時刻に開けます。',[
    ['島の注文',port],['屋台番を練習する',()=>launch(2,1,true)]
  ]);
  if(!s.market){
    s.market=true;photo('初めての夕市',1);badge('夕市の仕掛け人');letter('港の灯りがつきました。島の夕市、開幕です！');
    const p={day:s.day,total:s.total,boat:s.boat,built:s.built.slice(),customers:s.customers.slice(),finds:s.finds.slice()};
    book.photos=[p,...book.photos.filter(o=>o.day!==s.day)].slice(0,30);
    island.pick();show('夕市が始まりました！　まだまだ畑で遊べます。');
  }
  postcard(book.photos.find(p=>p.day===s.day),true);
}
function postcard(p,live=false){
  menu('しおかぜの夕市','<div class="card"><img src="festival.webp" alt="花火と海を背景に、パグと鶏が迎える島の夕市"><strong>'+escapeText(p.day)+'　'+p.boat+'便出航　収穫 '+p.total+'個</strong></div>'+
    '<div class="guests">'+p.customers.map((n,i)=>n?who(i)+' × '+n:'').join('')+'</div>'+
    p.built.map(i=>icon('shops',i)).join('')+'<p>'+escapeText(p.finds.join('・'))+'</p>',
    live?[['屋台番でお客さんを迎える',()=>guideGame(2)],['満載の最短記録に挑戦',()=>guideGame(5)],['畑に戻る',()=>travel(-1)],['夕市の特別注文',specialOrder],['住人の物語',stories],['島の手帳・夕市編',evening.open]]:[['図鑑に戻る',album]],true);
}
