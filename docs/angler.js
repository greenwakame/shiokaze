'use strict';
const spots=['港','砂浜','岩場','沖合'];
const phases=['朝','昼','夕焼け','夜'],climates=['晴れ','小雨','うす曇り','海風'];
const baits=['小エビ','練り餌','ルアー'];
const rarities=['ふつう','珍しい','希少','伝説'];
const gearChoices=[['竹竿','しなる竿','大物竿','潮読みの竿'],baits,['赤い浮き','夜光浮き','羽根浮き']];
const gearTips=[['巻く力と丈夫さのバランス型','糸が丈夫。巻く力は弱め','一気に巻ける。糸の張りに注意','ソラの特製竿。速くて丈夫'],['小魚・沿岸の魚向き','底にすむ魚や珍しい魚向き','大物や伝説の魚向き'],['引くまでの猶予が長い','夜の魚が寄りやすい','早く食いつくが、素早く引く必要あり']];
const fishNames=[...legacyFish,'マアジ','メバル','シロギス','サヨリ','カサゴ','ヒラメ','ベラ','ブリ','スズキ','イシダイ','イトヨリダイ','水玉フグ','クマノミ','ナンヨウハギ','赤ハタ','タチウオ','シイラ','カジキ','花びら魚','深海アンコウ','翡翠ブダイ','月の羽衣','青灯魚','不死鳥魚','黄金マダイ','虹の宝石魚','天の川魚'];
// Spot, typical length (cm), rarity, favorite bait, peak light, favorable weather.
const species=[
  [0,24,0,0,1,0],[1,45,1,1,2,2],[2,15,2,0,1,0],[3,180,2,2,1,3],[3,30,0,0,0,3],[3,54,2,1,3,2],
  [0,21,0,0,0,2],[0,22,1,1,3,1],[1,18,0,0,0,0],[0,29,0,1,2,3],[2,23,0,0,2,1],[1,60,1,1,0,3],
  [2,20,0,0,1,0],[3,95,1,2,0,3],[0,66,1,2,3,1],[2,44,1,1,1,2],[1,33,0,1,1,0],[0,20,1,1,2,2],
  [1,13,1,0,1,0],[2,25,1,0,0,0],[2,48,1,1,2,1],[0,94,2,2,2,3],[3,109,0,2,1,0],[3,260,2,2,0,3],
  [1,19,2,0,0,1],[3,78,2,1,3,1],[2,47,2,2,1,3],[1,68,3,2,3,0],[0,25,2,1,3,2],[2,35,3,2,2,3],
  [0,55,3,2,0,0],[1,31,3,1,2,1],[3,170,3,2,3,2]
];
const fishIcon=i=>i<6?icon('friends',i+3):icon(['shoal','reef','legends'][Math.floor((i-6)/9)],(i-6)%9);
const skyIndex=()=>['morning','day','evening','night'].indexOf(document.documentElement.dataset.sky);
const seaScene=n=>'<div class="sea cove" style="background-position:'+((n-1)%2*100)+'% '+(n>2?100:0)+'%"></div>';
function gearPanel(n){
  return seaScene(n)+'<div class="gear">'+gearChoices.map((list,i)=>'<label>'+['竿','餌','浮き'][i]+'<select>'+list.map((name,j)=>'<option '+(i===0&&j===3&&!book.island.memories.includes(1)?'disabled ':'')+(book.gear[i]===j?'selected':'')+'>'+name+'</option>').join('')+'</select></label>').join('')+'</div><small id="gearTip"></small>';
}
function bindGear(){
  function explain(){
    el('gearTip').textContent=book.gear.map((j,i)=>gearTips[i][j]).join(' ／ ');
  }
  document.querySelectorAll('.gear select').forEach((select,i)=>select.onchange=()=>{
    book.gear[i]=select.selectedIndex;save();explain();
  });
  explain();
}
function fishAlbum(){showFish(-1)}
function showFish(place){
  const rows=species.map(([spot,,rare,bait,phase,weather],i)=>{
    if(place!==-1&&place!==spot)return '';
    const seen=book.fish.includes(i),c=book.catches[i];
    return '<div class="specimen '+(seen?'':'unseen')+'">'+fishIcon(i)+'<div><b>'+fishNames[i]+'</b> ・ '+rarities[rare]+'<br>'+spots[spot]+' ／ '+baits[bait]+' ／ '+phases[phase]+' ／ '+climates[weather]+'<small>'+(c?'最長 '+c.cm+' cm ・ 最重 '+c.kg+' kg ・ '+c.count+'匹':seen?'発見済み。もう一度釣って測ろう':'未発見')+'</small><button type="button" data-fish="'+i+'">この魚に合わせて釣る</button></div></div>';
  }).join('');
  menu('魚図鑑　'+book.fish.length+' / 33','餌・風景の時間帯・天気が合うと釣れやすくなるよ。今は'+phases[skyIndex()]+'、'+climates[dayId(s.day)%4]+'。<div class="filters"></div>'+rows,[
    ['釣りに行く',()=>guideGame(1,place<0?1:place+1)],['島の図鑑に戻る',album]
  ],true);
  document.querySelectorAll('[data-fish]').forEach(b=>b.onclick=()=>{
    const [spot,,,bait,phase]=species[+b.dataset.fish];
    book.gear=[book.island.memories.includes(1)?3:0,bait,phase===3?1:0];
    el('sky').value=['morning','day','evening','night'][phase];el('sky').onchange();
    save();guideGame(1,spot+1);
    el('gearTip').textContent=fishNames[+b.dataset.fish]+'向けに風景を'+phases[phase]+'、餌を'+baits[bait]+'に変更。風景は牧場で自動に戻せます。';
  });
  ['全部',...spots].forEach((name,i)=>{
    const b=document.createElement('button');b.textContent=name;b.onclick=()=>showFish(i-1);b.classList.toggle('selected',place===i-1);
    document.querySelector('.filters').append(b);
  });
}
function chooseFish(place){
  const weights=species.map(([spot,,rare,bait,light,weather],i)=>{
    if(spot!==place)return 0;
    return [10,6,2,1][rare]*(book.gear[1]===bait?4:1)*(skyIndex()===light?3:1)*
      (dayId(s.day)%4===weather?2:1)*(book.gear[2]===1&&light===3?2:1)*(book.fish.includes(i)?1:3);
  });
  let x=Math.random()*weights.reduce((a,b)=>a+b);
  return weights.findIndex(w=>(x-=w)<0);
}
function fishing(r){
  const {n,practice}=r,[rod,,float]=book.gear;
  const id=practice?[0,8,10,4][n-1]:chooseFish(n-1);
  const [,size,rare]=species[id];
  const pattern=[[0,0,1],[0,1,0,1],[1,0,1,0,0],[1,1,0,0,1,0]][(rare+id)%4];
  const goal=5+n+rare*2,limit=[7,10,6,11][rod],windowMs=[3300,2700,2000][float]-220*(n-1);
  let state='ready',timer,bite,fast,turn=0,tension=0,progress=0,waste=0;
  menu(r.title+' ・ '+spots[n-1],seaScene(n)+'<p id="hint" role="status">竿を振って、浮きが沈むまで待とう。</p><div id="meters"></div>',[
    ['竿を振る',cast,false,'primary'],['糸を緩める',()=>reel(false)]
  ],false,()=>{state='done';clearTimeout(timer)});
  const [action,relax]=document.querySelectorAll('#options>button'),water=document.querySelector('.cove');
  const hint=el('hint');
  relax.hidden=true;
  function cast(){
    if(state!=='ready')return;
    state='waiting';water.innerHTML='<i class="bobber float'+float+'"></i>';
    hint.textContent='ぷかぷか…まだ待とう。';action.textContent='浮きが沈んだら引く';
    action.onclick=hook;
    timer=setTimeout(()=>{
      state='bite';bite=performance.now();water.classList.add('hit');
      hint.textContent='今だ！ 浮きが沈んだよ！';action.textContent='引く！';
      if(!practice)timer=setTimeout(()=>result(r,'逃げられた！','「引く！」と出たらすぐに押そう。赤い浮きだと時間が長いよ。'),windowMs);
    },[1450,1150,550][float]+roll(1200));
  }
  function hook(){
    if(state==='waiting'){
      if(practice){hint.textContent='まだだよ。「引く！」が出るまで待とう。';return}
      return result(r,'少し早かった！','浮きが沈むと「引く！」に変わるよ。');
    }
    if(state!=='bite')return;
    clearTimeout(timer);fast=performance.now()-bite<windowMs*.65;
    state='fight';water.classList.remove('hit');water.innerHTML='<div class="leap">'+fishIcon(id)+'</div>';
    action.textContent='リールを巻く';action.onclick=()=>reel(true);relax.hidden=false;draw();
  }
  function draw(){
    const pulls=pattern[turn%pattern.length];
    hint.textContent=(pulls?'暴れている！ 糸を緩めよう。':'おとなしい。今が巻きどき！')+(tension>=limit-2?' 張りすぎに注意。':'');
    water.classList.toggle('struggle',!!pulls);
    el('meters').innerHTML='岸まで '+(goal-progress)+' m <progress value="'+progress+'" max="'+goal+'"></progress>糸の張り '+tension+' / '+limit+' で切れる <progress value="'+tension+'" max="'+limit+'"></progress>';
    action.classList.toggle('primary',!pulls);relax.classList.toggle('primary',!!pulls);
  }
  function reel(wind){
    if(state!=='fight')return;
    const pulls=pattern[turn%pattern.length];
    if(practice&&wind===!!pulls){hint.textContent=pulls?'暴れたら「糸を緩める」だよ。':'今は「リールを巻く」を押そう。';return}
    if(wind){
      progress+=pulls?1:[3,2,4,4][rod];
      tension+=pulls?4+rare:rod===2?2:1;
    }else tension=Math.max(0,tension-5);
    if(wind===!!pulls)waste++;
    if(tension>=limit){
      if(!practice)return result(r,'糸が切れた！','暴れたら緩めよう。「しなる竿」なら張りに強いよ。');
      tension=0;
    }
    if(progress>=goal)return land();
    turn++;draw();
  }
  function land(){
    const cm=Math.round(size*(.72+Math.random()*.62+(fast ? .05 : 0))*10)/10;
    const kg=Math.max(.01,Math.round(cm**3*(.000009+Math.random()*.000009)*100)/100);
    const prev=book.catches[id],fresh=!book.fish.includes(id);
    const record=prev&&(cm>prev.cm||kg>prev.kg);
    if(!practice){
      if(fresh)book.fish.push(id);
      book.catches[id]={cm:Math.max(cm,prev?.cm||0),kg:Math.max(kg,prev?.kg||0),count:(prev?.count||0)+1};
      book.best['釣りの最長cm']=Math.max(cm,book.best['釣りの最長cm']||0);
      if(rare===3)badge('伝説の釣り人');
      if(book.fish.length===33)badge('七つの海の博士');
    }
    r.special=rare>=2||record||fresh;
    r.image='<div class="catch '+(rare>=2?'precious':'')+'">'+fishIcon(id)+'</div>';
    result(r,fresh?'新しい魚を発見！':record?'大きさの新記録！':'釣れました！','<b>'+fishNames[id]+' ・ '+rarities[rare]+'</b><br>'+cm+' cm ／ '+kg+' kg<br>'+(fast?'素早く引けた！':'次はもっと早く引こう。')+' 判断ミス '+waste+'回',grade(waste+Number(!fast),0,1),cm,' cm',true);
  }
}
