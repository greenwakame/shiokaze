'use strict';
let tour;
const hats=['郵便かばん','麦わら帽子','水兵帽','王冠','花飾り'];
const collars=['青緑','珊瑚','金色'];
const dishes=['赤かぶのポタージュ','トマトのスープ','いちごタルト','コーン焼き','島野菜のカレー'];
const stamps=['新芽','朝つゆ','風車','夕市','星の浜'];
function stampAlbum(){
  return collection(stamps.map((name,i)=>['<i class="icon postage stamp'+i+'"></i>',name,book.bag.stamps.includes(i)]));
}
function prepareVoyage(){
  book.pet??={name:'ポチ',xp:0,hat:0,collar:0,hats:[0]};
  book.bag??={seeds:0,eggs:0,chests:0,feed:0,soil:0,dishes:[],stamps:[],shore:[]};
  book.stages??={};book.catches??={};book.gear??=[0,0,0];
  if(book.rewardDay!==s.day){
    book.rewardDay=s.day;book.claims=s.claimed??[];
  }
  s.claimed=book.claims;
  s.care??={pets:0,meal:0,find:0};
  tour=book.intro?null:(s.lesson??={step:0,slot:0});
}
function endLesson(){
  tour=null;delete s.lesson;book.intro=true;coach();save();
}
function coach(){
  document.querySelectorAll('main .focus-crop').forEach(b=>b.classList.remove('focus-crop'));
  const panel=el('coach');
  panel.hidden=!tour;
  if(!tour)return;
  const t=tour,plots=s.mine;
  let msg,target;
  if(t.step===4){
    const [message,where]=firstBoat();msg=message;
    target=typeof where==='number'?el('land').children[where]:el(where);
  }else if(s.host>=0){
    msg='「自分の畑」に戻って、続きをやろう。';target=el('home');
  }else{
    if(t.step===0&&!ripe(plots[t.slot])){
      t.step=1;
      if(!plots[t.slot])t.report??='収穫できたね！ ';
    }
    if(t.step===1&&plots[t.slot]){
      const blank=plots.indexOf(null);
      if(t.waiting||blank===-1)t.step=2;
      else t.slot=blank;
    }
    const p=plots[t.slot];
    if(t.step===1&&s.coins<4)t.step=4;
    if(t.step===2&&(!p||p.water||ripe(p)))t.step=3;
    if(t.step===3&&!p)t.step=4;
    target=el('land').children[t.slot];
    if(t.step===0)msg='ぼくは'+book.pet.name+'。光る'+items[p.kind].name+'をタップして、収穫しよう！';
    if(t.step===1){
      t.waiting=true;
      msg=(t.report||'')+'空いた畑を押して、赤かぶをまこう。';
    }
    if(t.step===2)msg='芽をタップして水やり！ 実が1個増えるよ。';
    if(t.step===3){
      if(ripe(p))msg='実ったよ！ もう一度タップして収穫しよう。';
      else{msg='「次へ進む」で時間を進めよう。育つまで何回でも押せるよ。';target=el('next')}
    }
    if(t.step===4)return coach();
  }
  el('skip').textContent=tour.step===4&&s.boat?'完了':'スキップ';
  el('speech').toggleAttribute('data-opening',tour.step!==4);
  el('speech').innerHTML=icon('puppy',tour.step===4?6:1)+escapeText(msg);
  target.classList.add('focus-crop');
}
el('skip').onclick=endLesson;
el('lesson').onclick=()=>{
  s.host=-1;
  let slot=s.mine.findIndex(ripe);
  if(slot<0)slot=s.mine.indexOf(null);
  tour=s.lesson={slot:Math.max(0,slot),step:slot<0?2:ripe(s.mine[slot])?0:1};
  book.intro=false;show('案内中も自由に遊べます。');el('coach').scrollIntoView({block:'center'});
};
const petLevel=()=>1+[3,8,16,30].filter(n=>book.pet.xp>=n).length;
const petPose=()=>[0,3,4,5,3][book.pet.hat];
function petXP(n){
  const prev=petLevel();
  book.pet.xp+=n;
  if(prev!==petLevel()){
    letter(book.pet.name+'が なかよし Lv.'+petLevel()+' に！');
    if(petLevel()>=2&&!book.pet.hats.includes(1))book.pet.hats.push(1);
    if(petLevel()===5)badge('パグの大親友');
    island.fanfare();
  }
}
function petFind(){
  const c=s.care;
  if(c.find===s.harvests)return;
  const digs=Math.floor(s.harvests/3)-Math.floor(c.find/3);c.find=s.harvests;
  if(petLevel()>=3&&digs>0){
    book.bag.chests+=digs;petReaction(8);letter(book.pet.name+'が宝箱を掘り出したよ。おみやげを見てね。');
  }
  if(petLevel()>=4){
    const p=s.mine.find(p=>p&&!ripe(p)&&!p.water);
    if(p){p.water=true;petReaction(7);motion.water(s.mine.indexOf(p));letter(book.pet.name+'が水やりを手伝いました。')}
  }
}
let reactionTimer;
function petReaction(pose){
  clearTimeout(reactionTimer);
  el('pet').dataset.reaction=pose;
  reactionTimer=setTimeout(()=>{delete el('pet').dataset.reaction;renderPortrait()},4000);
}
function renderPortrait(){
  const pet=book.pet;
  const pose=Number(el('pet').dataset.reaction||petPose());
  el('pet').toggleAttribute('data-opening',pose===0||pose===1);
  el('pet').innerHTML=icon('puppy',pose)+escapeText(pet.name)+'<small>'+(pose===7?'水やりしたよ！':pose===8?'宝箱を発見！':'なかよし Lv.'+petLevel())+'</small>';
}
function renderBuddy(){
  const pet=book.pet;
  document.documentElement.dataset.hat=pet.hat;
  document.documentElement.dataset.collar=pet.collar;
  renderPortrait();
  if(s.host<0&&book.bag.shore.length){
    el('town').hidden=false;
    el('town').insertAdjacentHTML('beforeend',book.bag.shore.map(id=>id===0?beach(2):beach(1)).join(''));
  }
}
function petRoom(note='',pose=petPose()){
  const p=book.pet,c=s.care,lv=petLevel();
  const act=(text,pose,n=0)=>{petXP(n);show(text);petRoom(text,pose)};
  const canPet=c.pets<s.harvests+1;
  const canFeed=c.meal<=s.harvests;
  menu(p.name+'のおうち','<div class="portrait pose'+pose+'">'+icon('puppy',pose)+'</div><div class="notice">'+escapeText(note||'今日は何をして遊ぶ？')+'</div>なかよし Lv.'+lv+'　♥ '+p.xp+(lv<5?' / '+[3,8,16,30][lv-1]:'　大親友')+'<br>Lv.2 お手・麦わら帽子 ／ 3 宝探し ／ 4 収穫時の水やり ／ 5 ごろん',[
    [line('なでる',canPet?'♥ ＋1':'もう一度収穫すると ♥ が増えるよ'),()=>{if(canPet)c.pets=s.harvests+1;act('しっぽを振って喜んでいる！',6,+canPet)}],
    [line('ごはんをあげる','無料のドッグフード。♥ ＋2　次は2区画収穫後'),()=>{c.meal=s.harvests+2;act('ぺろりと食べたよ！',2,2)},!canFeed],
    ['お手！',()=>act('はい、どうぞ！',1),lv<2],
    ...(lv>=5?[[ 'ごろん！',()=>act('くるっと大成功！',6)]]:[]),
    [line('着替える',hats[p.hat]+'・'+collars[p.collar]+'の首輪'),closet],
    ['名前をつける',()=>{
      menu('相棒の名前','<label>8文字まで <input id="dogName" maxlength="8"></label>',[['この名前にする',()=>{
        const name=el('dogName').value.trim();if(name)p.name=name.slice(0,8);act(p.name+'、よろしくね！',1)
      }]]);
      el('dogName').value=p.name;
    }]
  ]);
}
function closet(){
  const p=book.pet;
  const change=()=>{show('相棒が着替えました。');closet()};
  menu('帽子と首輪','<div class="portrait pose'+petPose()+'">'+icon('puppy',petPose())+'</div>帽子はおすわり中にも見えるよ。',[
    ...hats.map((h,i)=>[icon('puppy',[0,3,4,5,3][i])+line(h,p.hats.includes(i)?'':['','なかよし Lv.2','大冒険の1面','大冒険の5面','手帳を7段階達成'][i]),()=>{p.hat=i;change()},!p.hats.includes(i),i===p.hat?'selected':'']),
    ...collars.map((h,i)=>[h+'の首輪',()=>{p.collar=i;change()},false,i===p.collar?'selected':'']),
    ['おうちに戻る',()=>petRoom()]
  ]);
}
function souvenirs(){
  const b=book.bag;
  const apply=(key,fn)=>()=>{
    menu('使う畑を選ぼう','育っている苗を選んでね。',s.mine.map((p,i)=>[(i+1)+'番 '+(p?hill.name(p):'空き'),()=>{
      b[key]--;fn(p);finish('畑に使いました。');
    },!p||p.hill!=null||p.second||ripe(p)||key==='soil'&&p.rich]));
  };
  menu('おみやげの棚','翌日も残ります。贈り物の種 ×'+b.seeds+' は空いた畑で使えます。<br>浜の飾り　'+(b.shore.map(i=>['真珠の貝','財宝'][i]).join('・')||'まだありません')+'<h3>島の切手　'+b.stamps.length+'/5</h3>'+stampAlbum(),[
    ['宝箱 ×'+b.chests+' を開ける',()=>{b.chests--;b.seeds++;s.coins+=20;finish('宝箱から贈り物の種と20枚！')},!b.chests],
    ['金色の卵 ×'+b.eggs+' を1個売る（50枚）',()=>{b.eggs--;s.coins+=50;s.sales+=50;finish('金色の卵を50枚で売りました。')},!b.eggs],
    ['特別な肥料 ×'+b.feed+'　すぐ実る',apply('feed',p=>{p.fertilized=true;p.ready=s.now}),!b.feed],
    ['ふかふかの土 ×'+b.soil+'　収穫＋1',apply('soil',p=>p.rich=true),!b.soil],
    ['島の食堂で料理する',kitchen],
    ['遊び場で集める',playground]
  ]);
}
el('pet').onclick=()=>petRoom();
el('bag').onclick=souvenirs;
el('courier').onclick=()=>petRoom();

// Resolve the next action from actual inventory, even if the visitor went off script.
function firstBoat(){
  const needed=shortfall(s);
  if(s.boat)return ['初出航、おめでとう！ 次は施設を建ててみよう。','build'];
  if(s.selected.length<2)return ['「島の注文」で2件選ぼう。最初はミナとナギがおすすめ。','port'];
  if(canSail(s))return ['荷物が揃ったよ。「島の注文」から出航しよう！','port'];
  const ready=s.mine.findIndex(p=>ripe(p)&&p.hill==null&&needed[p.kind]);
  if(ready>=0)return ['自分の畑の'+items[s.mine[ready].kind].name+'を収穫しよう。',s.host<0?'all':'home'];
  const find=i=>s.farms[i].findIndex(p=>ripe(p)&&!p.taken&&needed[p.kind]);
  const who=s.host>=0&&find(s.host)>=0?s.host:s.farms.findIndex((_,i)=>find(i)>=0);
  if(who>=0){
    const pos=find(who),item=items[s.farms[who][pos].kind];
    return [residents[who]+'の'+(pos+1)+'番で'+item.name+'を1個もらおう！',s.host===who?pos:'visit',who];
  }
  if(s.host>=0)return ['自分の畑で足りない分を育てよう。','home'];
  if(s.mine.some(p=>p&&p.hill==null&&needed[p.kind]))return ['「次へ進む」で収穫まで早送りしよう！','next'];
  const slot=s.mine.indexOf(null),k=needed.findIndex(q=>q>0);
  if(slot>=0&&s.coins>=items[k].price)return ['ここに'+items[k].name+'をまこう。',slot,null,k];
  return ['収穫や余りの売却で、種をまく準備をしよう。',s.mine.some(ripe)?'all':!el('next').disabled?'next':'port'];
}
function guideDialog(title){
  if(!tour||tour.step!==4||s.boat)return;
  let index=-1,tip='';
  if(title.startsWith('島の注文')){
    if(s.selected.length<2){
      index=[0,2,1].find(i=>!s.selected.includes(i));tip=residents[index]+'の注文を押してみよう。';
    }else if(canSail(s)){index=3;tip='出航ボタンを押して、初めての船出だ！'}
    else{
      const [message,where]=firstBoat();tip=message;
      if(where==='visit')index=4;
      else{tip='「閉じる」で戻ろう。'+tip;el('sheet').querySelector('form button').classList.add('focus-crop')}
    }
  }else if(title==='ご近所の畑'){
    const [message,,who]=firstBoat();if(who!=null){index=who;tip=message}
  }else if(title==='何をまきますか？'){
    const [,where,,k]=firstBoat();
    if(typeof where==='number'&&k!=null){index=k;tip=items[k].name+'を選ぼう。'}
  }
  if(tip)el('options').querySelector('.intro').insertAdjacentHTML('afterbegin','<p class="notice">'+tip+'</p>');
  if(index>=0)el('options').querySelectorAll(':scope>button')[index]?.classList.add('focus-crop');
}
