'use strict';
const el=id=>document.getElementById(id);
const key='greenwakame.shiokaze.island.v2';
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const icon=(sheet,i)=>'<i aria-hidden="true" class="icon '+sheet+'" style="background-position:'+i%3*50+'% '+Math.floor(i/3)*50+'%"></i>';
const mark=(i)=>i>=14?fairIcon(i):i>=5?icon('goods',i-5):'<i class="icon produce p'+i+'"></i>';
const line=(main,detail='')=>main+(detail?'<small>'+detail+'</small>':'');
const amounts=list=>list.map(([k,q])=>items[k].name+'×'+q).join('、');
const clock=t=>{const m=t+480;return (m>=1440?Math.floor(m/1440)+1+'日目 ':'')+String(Math.floor(m/60)%24).padStart(2,'0')+'時'+String(m%60).padStart(2,'0')+'分'};
let s,items,quest,book=freshBook(),onClose=null;
function loadDay(reset=false){
  const day=today(), info=island.calendar(day);
  document.documentElement.style.setProperty('--special-pos',info.crop.index*50+'%');
  items=[...basics,info.crop,...products,...extraGoods];quest=info.quest;
  s=opening(day);
  let resumed=false;
  try{
    const file=JSON.parse(localStorage.getItem(key));
    if(file?.book) book=file.book;
    if(!reset&&file?.s?.day===day){
      s=file.s;resumed=true;
    }else if(!reset&&!file){
      const old=JSON.parse(localStorage.getItem('greenwakame.shiokaze.daily.v1'));
      if(old?.day===day&&old.mine?.length===6&&old.neighbor?.length===6&&old.basket?.length>=4){
        for(const k of ['mine','now','coins','sales','specials','total','letters'])s[k]=old[k]??s[k];
        old.basket.slice(0,5).forEach((n,i)=>s.basket[i]=n);
        s.farms[0]=old.neighbor;s.host=old.away?0:-1;
        if(old.reply)s.mail.push({...old.reply,who:0});
        s.questDone=progress()>=quest.target;resumed=true;
      }
    }
  }catch{}
  prepareVoyage();prepareFair();evening.prepare();tending.prepare();reaping.reset();
  s.rewardLevel??=level(s);
  dock.prepare();stand.prepare();hill.prepare();
  if(!s.orders.length)s.orders=cargo(s);
  return resumed;
}
function save(){
  try{
    localStorage.setItem(key,JSON.stringify({s,book}));
    el('saving').textContent='保存済み · 毎日0時更新';
  }catch{el('saving').textContent='保存できません。画面を閉じる前に空き容量をご確認ください。'}
}
function letter(message,at=s.now){
  s.letters.unshift({time:clock(at),message});
  s.letters.length=Math.min(s.letters.length,16);
}
function badge(name){
  if(book.badges.includes(name))return;
  book.badges.push(name);letter('称号「'+name+'」を獲得しました。');
}
function menu(title,body,actions=[],wide=false,cleanup=null){
  const dialog=el('sheet');
  if(onClose)onClose();
  onClose=cleanup;
  dialog.classList.toggle('wide',wide);
  el('question').textContent=title;
  el('options').innerHTML=body?'<div class="intro">'+body+'</div>':'';
  for(const [label,run,disabled,cls] of actions){
    const b=document.createElement('button');
    b.innerHTML=label;b.disabled=!!disabled;b.className=cls||'';
    b.onclick=run;el('options').append(b);
  }
  dialog.querySelector('form button').classList.remove('focus-crop');guideDialog(title);
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
}
function closeMenu(){
  if(onClose)onClose();
  onClose=null;
  el('sheet').close();
}
function finish(message){
  closeMenu();show(message);
}
function gain(k,q){take(s,book,items,k,q)}
const ripe=p=>p&&p.ready<=s.now;
const here=()=>s.host<0?s.mine:s.farms[s.host];
const yieldOf=p=>p.hill!=null?0:p.second?2:3+Number(!!p.water)+Number(!!p.found)+Number(!!p.rich)+Number(!!p.pollinated);
const value=quantities=>quantities.reduce((n,q,k)=>n+q*items[k].value,0);
const progress=()=>({all:s.total,special:s.specials,sales:s.sales})[quest.type];
function show(message,persist=true){
  dock.reconcile();hill.check();party.check();
  if(progress()>=quest.target&&!s.questDone){
    s.questDone=true;s.coins+=20;motion.deliver();
    letter('ミナ「目標達成！　お祝いの20枚だよ」');message+=' 今日の目標達成！ ＋20枚';
  }
  const lv=level(s),steps=lv-(s.rewardLevel??1);
  if(steps>0){
    s.rewardLevel=lv;
    s.flies+=steps;s.shells+=steps;
    letter('牧場 Lv.'+lv+' に到達！ 白い蝶を'+steps+'匹、貝がらを'+steps+'個受け取りました。');
    if(s.rewardLevel>=5)badge('島の名人');
  }
  if(items.slice(0,10).every(c=>s.finds.includes(c.name)))badge('今日の十品');
  const home=s.host<0;
  el('note').textContent=message;el('now').textContent=clock(s.now);el('coins').textContent=s.coins;
  el('home').setAttribute('aria-pressed',home);el('visit').setAttribute('aria-pressed',!home);
  el('visit').textContent=home?'ご近所':residents[s.host]+'の畑 ▾';
  el('all').textContent=home?'まとめて収穫':'自分の畑へ帰る';
  el('all').disabled=home&&!s.mine.some(ripe);
  el('next').disabled=!upcoming().length;
  el('next').textContent='次へ進む';
  el('next').title='次に収穫・受取ができる時刻へ';
  el('total').textContent=(s.questDone?'達成！ ':'')+progress()+(s.questDone?'':' / '+quest.target)+quest.unit;
  el('goal').value=progress();
  el('count').textContent=s.basket.reduce((a,b)=>a+b,0)+'個';
  const free=stock(s),price=stand.value(free);
  el('saleHint').textContent=stand.summary(free);
  el('basket').innerHTML=s.basket.map((n,i)=>n?'<div class="line"><span>'+items[i].name+' × '+n+qualityText(i)+'</span><b>'+(free[i]<n?'確保 '+(n-free[i]):stand.quote(i,n).pay+' 枚')+'</b></div>':'').join('')||'収穫した野菜が入ります。';
  el('sell').disabled=!price;el('sell').textContent=(s.selected.length||s.evening.hold.length||s.freight.box||s.cart?'余りを売る':'全部売る')+(price?'　＋'+price+' 枚':'');
  el('log').innerHTML=s.letters.map(l=>'<li><time>'+escapeText(l.time)+'</time>'+escapeText(l.message)+'</li>').join('');
  tending.beforePaint();renderPlots();
  renderTown();
  renderBuddy();updateFair();evening.render();tending.render();reaping.render();dock.render();hill.render();stand.render();works.render();
  party.render();coach();
  if(persist)save();
}
function renderPlots(){
  const land=el('land'),plots=here(),home=s.host<0;
  land.classList.toggle('expanded',plots.length>=9);
  land.classList.toggle('hills',plots.length===12);
  while(land.children.length>plots.length)land.lastChild.remove();
  plots.forEach((p,i)=>{
    let b=land.children[i];
    if(!b){b=document.createElement('button');b.className='plot';b.onclick=()=>touch(i);land.append(b)}
    if(p?.hill!=null){hill.paint(b,p,i);return}
    const tile=!p||p.kind===4||p.kind>=14?4:ripe(p)?items[p.kind].tile:1;
    const label=!p?'種をまく':p.shell?'貝がら！':ripe(p)?
      (home?'収穫 ×'+yieldOf(p):p.taken?'頂き済み':'ひとつ頂く'):
      (p.water?'水済 ':p.helped?'貝入り ':home?'水やり ':'お世話 ')+(p.ready-s.now)+'分';
    b.style.backgroundSize=['277%','338%','292%'][tile%3]+(tile<3?' 322%':' 265%');
    b.style.backgroundPosition=['0%','51.3%','100%'][tile%3]+(tile<3?' 46.6%':' 100%');
    b.innerHTML=(p&&!ripe(p)?'<small class="crop-name">'+items[p.kind].name+'</small>':'')+(p?.kind===4?'<i class="rare" style="background-position:var(--special-pos) '+(ripe(p)?100:0)+'%"></i>':'')+
      (p?.fly||p?.found||p?.rich?'<span class="sign">'+(p.fly?'蝶 ':'')+(p.found?'貝':'')+(p.rich?' 肥':'')+'</span>':'')+
      '<span class="tag '+(p?.shell||ripe(p)&&!p.taken?'ripe':p?.water?'wet':'')+'">'+label+'</span>';
    if(p&&ripe(p)&&home){
      const g=p.second?0:rollQuality(p);
      if(g>=2||p.kind>=14)b.insertAdjacentHTML('beforeend','<span class="giant">'+cropArt(p.kind)+'</span>');
      if(g)b.insertAdjacentHTML('beforeend','<span class="grade q'+g+'">'+quality[g]+'</span>');
    }
    b.title=p?items[p.kind].name+'・'+(ripe(p)?'収穫できます':clock(p.ready)+'に収穫'):label;
    b.setAttribute('aria-label',(i+1)+'番 '+(p?items[p.kind].name+' ':'')+label);
  });
}
function plant(i,bulk=false){
  const slots=bulk?s.mine.map((p,j)=>p?null:j).filter(j=>j!==null):[i];
  const count=slots.length;
  const choices=items.slice(0,5).map((c,k)=>[
    mark(k)+line((k===4?'本日限定　':'')+c.name+'　種 '+c.price*count+'枚',c.minutes+'分後に収穫　1個 '+c.value+'枚（通常）'+stand.info(k)),
    ()=>{s.coins-=c.price*count;for(const slot of slots)s.mine[slot]=plot(k,s.now+c.minutes);finish(c.name+'の芽が出ました。水やりで収穫が1個増えます。')},
    s.coins<c.price*count
  ]);
  const empty=s.mine.filter(p=>!p).length;
  if(!bulk&&book.bag.seeds)choices.push([line('贈り物の種で'+items[4].name+'を植える','種代無料 ＋ 水やり済み'),()=>{
    book.bag.seeds--;s.mine[i]={...plot(4,s.now+items[4].minutes),water:true};finish('贈り物から限定の芽が出ました。');
  }]);
  if(empty>1)choices.push([bulk?'1区画だけに戻す':'空いた'+empty+'区画にまとめてまく',()=>plant(i,!bulk)]);
  if(!bulk)for(const k of [14,15,16]){
    const c=items[k],lv=[3,15,30][k-14];
    if(level(s)>=lv)choices.push([mark(k)+line(c.name+'　種 '+seedCost(k)+'枚',c.minutes+'分後に収穫'+stand.info(k)),()=>sowExtra(i,k),s.coins<seedCost(k)]);
  }
  if(!bulk&&book.hill&&!tour)choices.push([line('ほかの育て方','苗を預かる・種を採る'),()=>hill.nursery(i)]);
  if(!bulk&&stand.mixPlan().length)choices.push([icon('handcart',7)+'おすすめの混植',stand.mix]);
  const left=updateDusk();
  menu(bulk?count+'区画に種をまく':'何をまきますか？',(left<=60?'<p class="notice">あと'+left+'分で畑を更新。今日中に「次へ進む」で収穫しよう。</p>':'')+'所持金 '+s.coins+'枚。表示は'+count+'区画分の種代です。',choices);
  if(tour&&tour.step===1&&tour.slot===i){el('options').firstElementChild.textContent='赤かぶを選んでみよう。15分で育つよ。';el('options').querySelector('button').classList.add('focus-crop')}
}
function discover(p){
  p.shell=false;p.found=true;
  letter('白い貝の下に、おまけの'+items[p.kind].name+'がありました。');
}
function harvest(indices){
  let amount=0,extra=0,primary=0;
  const rare=[],batch=reaping.begin();
  party.gather(indices,rare);
  for(const i of indices){
    const p=s.mine[i];if(!ripe(p))continue;
    if(p.hill!=null){rare.push(hill.harvest(p));s.mine[i]=null;continue}
    if(p.shell)discover(p);
    if(batch)reaping.record(batch,i,p);
    else motion.collect(i,p.kind,items[p.kind].index);
    const q=yieldOf(p);
    if(p.kind===4)s.specials+=q;
    if(tour?.step===0&&tour.slot===i)tour.report=items[p.kind].name+q+"個！ ";
    if(p.second){
      gain(p.kind,q);dock.mark(p.kind,q,2);amount+=q;s.mine[i]=null;
      rare.push(items[p.kind].name+'の二番果 ×2');continue;
    }
    primary++;tending.remember(i,p);
    const prize=noteHarvest(p,q);hill.record(p);if(prize)rare.push(prize);
    gain(p.kind,q);amount+=q;
    if(p.pollinated)dock.mark(p.kind,1,3,rollQuality(p));
    const r=recipes.findIndex(recipe=>recipe.base===p.kind&&p.water&&(!recipe.butterfly||p.fly)&&(!recipe.shell||p.found));
    if(r>=0){addUnique(s.fair.mutations,r);extra++;gain(5+r,1);rare.push(items[5+r].name);badge('島の育種家')}
    evening.produce(p.kind);if(r>=0){evening.produce(5+r);dock.mark(5+r,1,4)}
    s.mine[i]=null;s.harvests++;
    if(s.harvests>=s.nextEvent){
      const e=(s.nextEvent-2)/4%events.length;
      if(!s.happenings.includes(e)){s.happenings.push(e);letter(events[e][0]+'。「島のできごと」を見てね。')}
      s.nextEvent+=4;
    }
  }
  if(!amount){if(rare.length)show(rare.join("・"));return}
  if(primary)petFind();
  if(batch)reaping.report(batch,rare);
  s.total+=amount+extra;book.island.total+=amount+extra;island.pick();
  show(amount+'個採れました。'+(rare.length?rare.join('・')+'！':s.boat===0?'「島の注文」で出荷する分を取り置けます。':''));
}
function touch(i){
  const p=here()[i];
  if(s.host>=0)return interact(i);
  if(!p)return plant(i);
  if(p.shell){discover(p);return show('貝がらを発見！　おまけが1個増えました。')}
  if(ripe(p))return harvest([i]);
  if(p.water&&hill.canConvert(i))return hill.preview(i);
  const due=hill.name(p)+'は'+clock(p.ready)+'に収穫できます。';
  if(p.water)return show(due+' 水やりは済んでいます。');
  p.water=true;motion.water(i);show('水をあげました。'+due);
}
function upcoming(){
  return [...here().filter(Boolean).map(p=>p.ready),...Object.values(s.jobs),...s.fair.animals.map(a=>a.at),...s.mail.map(m=>m.at)].filter(t=>t>s.now);
}
function advance(minutes){
  const replies=s.mail.filter(m=>m.at<=s.now+minutes);
  const mail=tick(s,items,book,minutes,letter);
  for(const m of replies){if(!m.parcelOnly)stand.reply(m.who);party.reply(m);if(m.garden)works.arrive(m.who)}
  // Resolve quality and size at maturity in the same order for short and long jumps.
  s.mine.filter(p=>ripe(p)&&p.hill==null&&!p.second&&p.massRoll==null)
    .sort((a,b)=>a.ready-b.ready).forEach(p=>{rollQuality(p);p.massRoll??=Math.random()});
  s.garden.delivered=mail;
  if(mail)motion.deliver();
  return minutes+'分経ちました。'+(mail?'パグが手紙を'+mail+'通届けました。':'')+'収穫できる畑は'+here().filter(ripe).length+'区画です。';
}
function sell(){
  const free=stock(s),n=stand.value(free);
  if(!n)return;
  motion.sell();s.coins+=n;s.sales+=n;free.forEach((q,k)=>stand.remove(k,q));
  show(n+'枚で売れました。');
}
