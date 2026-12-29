'use strict';
const tending=(()=>{
  const art=i=>icon('tending',i);
  const critter=i=>icon('gardeners',i);
  const packet=k=>icon('sachets',k===4?4+items[4].index:k===14?7:k===15?8:k);
  const species=[
    ['青虫','葉っぱからそっと移すと、作物が1個増えます。'],
    ['てんとう虫','乾いた苗があれば、1株に水を運びます。'],
    ['白い蝶','品種改良に使える白い蝶を1匹呼べます。'],
    ['ミツバチ','受粉を手伝い、作物が1個増えます。'],
    ['カタツムリ','雨の日にだけ出会えます。貝がらを1個届けます。'],
    ['小鳥','今日の野菜を育てられる贈り物の種を1個落とします。']
  ];
  let g,focus=null,gesture=null;
  const calm=()=>document.documentElement.classList.contains('quiet')||matchMedia('(prefers-reduced-motion:reduce)').matches;
  function prepare(){
    book.creatures??=[];
    g=s.garden??={roots:{},picked:-1,caught:-1,trail:null,welcome:null};
    focus=null;gesture=null;
  }
  function button(parent,html,fn,cls=''){
    const b=document.createElement('button');
    b.innerHTML=html;b.className=cls;b.onclick=fn;parent.append(b);
    return b;
  }
  function slots(k){
    const remaining=shortfall(s)[k];
    const planted=s.mine.reduce((n,p)=>!p||p.hill!=null||p.kind!==k?n:n+yieldOf(p)+Number(!ripe(p)&&!p.water)+Number(!!p.shell),0);
    const need=Math.max(0,remaining-planted);
    const ids=s.mine.flatMap((p,i)=>p?[]:[i]).slice(0,Math.ceil(need/4));
    return {remaining,planted,need,ids,cost:seedCost(k)*ids.length};
  }
  function sow(k){
    const {ids,cost}=slots(k);
    if(!ids.length||s.coins<cost||!s.market||s.host>=0||level(s)<(k===15?15:k===14?3:1))return;
    s.coins-=cost;
    for(const i of ids)s.mine[i]=plot(k,s.now+items[k].minutes);
    show(items[k].name+'を'+ids.length+'区画にまきました。列のじょうろで水やりしよう。');
    ids.forEach((i,j)=>effect(i,j,'sown'));
  }
  function effect(i,j,cls){
    if(calm())return;
    const b=el('land').children[i];
    const n=document.createElement('i');n.className='careFx '+cls;n.style.animationDelay=j*100+'ms';b.append(n);
    n.onanimationend=()=>n.remove();
    const plant=b.querySelector('.growth .icon,.crop-name');
    if(plant)plant.animate([{rotate:'0deg'},{rotate:'-7deg'},{rotate:'5deg'},{rotate:'0deg'}],{delay:j*100,duration:440});
    if(cls==='splashed')setTimeout(()=>{if(n.isConnected)motion.water(i)},j*100);
  }
  function packets(){
    const box=el('packets');box.replaceChildren();
    if(!s.selected.length)return;
    const shortages=shortfall(s),notes=[];
    for(const [k,q] of shortages.entries()){
      if(!q)continue;
      if(!items[k].price){notes.push(items[k].name+'は生産であと'+q+'個');continue}
      const {ids,need,planted,cost}=slots(k);
      const count=ids.length;
      const sub=!need?'収穫待ち':!count?'空き待ち':count+'区画・'+cost+'枚'+(s.coins<cost?' 不足':'');
      const b=button(box,packet(k)+line(items[k].name+'　あと'+q,sub+(planted?'／見込'+planted:'')),()=>sow(k),'seedPack');
      b.dataset.crop=k;
      b.disabled=!count||s.coins<cost||level(s)<(k===15?15:k===14?3:1);
      b.title='水やりで1区画4個。育てている分を除いてまきます。';
    }
    for(const [k,q] of s.evening.hold){
      const n=q-stock(s,true)[k];
      if(n>0&&reserve(s)[k])notes.push('出航後の取り置きに'+items[k].name+'があと'+n+'個');
    }
    if(box.children.length)box.insertAdjacentHTML('afterbegin','<small>注文の種袋　押すと種まき ・ 水やりで1区画4個</small>');
    if(notes.length)box.insertAdjacentHTML('beforeend','<small>'+notes.join(' ／ ')+'</small>');
  }
  const dry=p=>p&&!ripe(p)&&!p.water;
  function water(row){
    if(!s.market||s.host>=0||tour)return;
    const ids=[];
    for(let i=row*3;i<row*3+3;i++)if(dry(s.mine[i])){s.mine[i].water=true;ids.push(i)}
    if(!ids.length)return;
    const extra=ids.filter(i=>s.mine[i].hill==null).length;
    show((row+1)+'列目の'+ids.length+'株に水やり。'+(extra?'収穫予定 ＋'+extra+'個':'庭の苗が元気になりました。'));
    ids.forEach((i,j)=>effect(i,j,'splashed'));
    react(6);
  }
  function react(id){
    if(calm())return;
    const node=document.createElement('div');node.className='pugReply';node.innerHTML=critter(id);
    document.querySelector('.coast').append(node);
    node.onanimationend=()=>node.remove();
  }
  function cans(on){
    const box=el('cans');box.hidden=!on;box.replaceChildren();
    if(!on)return;
    for(let row=0;row<s.mine.length/3;row++){
      const n=s.mine.slice(row*3,row*3+3).filter(dry).length;
      const b=button(box,art(0)+'<small>'+(n?n+'株':'済')+'</small>',()=>water(row));
      b.disabled=!n;b.setAttribute('aria-label',(row+1)+'列目をまとめて水やり　'+n+'株');
    }
  }
  // A horizontal sweep waters a row. Vertical drags retain native page scrolling.
  const land=el('land');
  land.addEventListener('click',ev=>{
    if(ev.target.closest('.crawler')){ev.stopImmediatePropagation();ev.preventDefault();catchIt()}
  },true);
  land.addEventListener('pointerdown',ev=>{
    if(!ev.isPrimary||el('cans').hidden||ev.button!==0)return;
    const i=[...land.children].indexOf(ev.target.closest('.plot'));
    if(i>=0)gesture={id:ev.pointerId,x:ev.clientX,y:ev.clientY,row:Math.floor(i/3)};
  });
  let suppress=null;
  window.addEventListener('pointerup',ev=>{
    if(gesture?.id!==ev.pointerId)return;
    const {x,y,row}=gesture;gesture=null;
    const dx=Math.abs(ev.clientX-x),dy=Math.abs(ev.clientY-y);
    if(dx<35||dx<dy*2||s.day!==today())return;
    suppress=ev.pointerId;water(row);
    setTimeout(()=>suppress=null,400);
  });
  window.addEventListener('pointercancel',()=>gesture=null);
  land.addEventListener('click',ev=>{
    if(suppress!==null&&ev.detail){ev.stopImmediatePropagation();ev.preventDefault();suppress=null}
  },true);
  land.addEventListener('pointerdown',()=>suppress=null);
  function remember(i,p){
    if(s.market&&[1,2].includes(p.kind)&&g.picked!==s.boat)g.roots[i]=p.kind;
  }
  function seconds(){
    const root=el('second');root.replaceChildren();
    for(const i of Object.keys(g.roots))if(s.mine[i])delete g.roots[i];
    if(g.picked===s.boat||!Object.keys(g.roots).length)return;
    for(const k of [1,2]){
      const marked=s.duet?.i===4&&s.duet.first===1?s.duet.slot:null;
      const i=marked!=null&&g.roots[marked]===k?String(marked):Object.keys(g.roots).find(x=>g.roots[x]===k);
      if(i==null)continue;
      const mins=items[k].minutes/2;
      const helps=slots(k).need%4===2;
      button(root,art(k===1?5:8)+line(items[k].name+'をもう一度育てる',(helps?'種1株分を節約！ ':'')+mins+'分後に普通2個・無料'),()=>{
        if(s.mine[i]||g.picked===s.boat||g.roots[i]!==k)return;
        s.mine[i]={...plot(k,s.now+mins),second:true,water:true};
        g.picked=s.boat;g.roots={};
        show('二番果を育てます。1便につき1株。品種改良と新作には使えません。');effect(+i,0,'splashed');
      },'regrow'+(helps?' usefulRoot':''));
    }
    button(root,'耕して別の種をまく',()=>{g.roots={};show('畑を耕しました。好きな種をまけます。')},'clearRoots');
  }
  function offerLabel(){
    const o=specialOffer();
    return line('食堂の特別注文　＋'+o.price+'枚',o.title+' ・ '+(portions(o.need)?'今すぐ届けられます':amounts(o.need)));
  }
  function routes(){
    const o=specialOffer(),free=stock(s);
    const missing=o.need.map(([k,q])=>[k,Math.max(0,q-free[k])]).filter(([,q])=>q);
    const todo=missing.map(([k,q])=>items[k].name+' '+q+'個'+({8:'（ニワトリ・鶏小屋）',10:'（牛・牛舎）',9:'（加工所）',11:'（パン工房）',5:'（品種改良）'}[k]||'（畑）'));
    const total=s.orders.map(x=>x.reduce((v,[k,q])=>v+items[k].value*q,0)).sort((a,b)=>a-b);
    menu('お客さんを呼ぼう','出航も食堂の特別注文も1件で来客＋1。準備中の屋台か、花火の公演券に数えます。<p class="notice">'+o.title+'　'+(todo.length?'不足 '+todo.join('、'):'材料がそろっています！')+'</p>船と屋台の取り置き分は料理に使いません。',[
      [offerLabel(),specialOrder,false,!missing.length?'primary':''],
      [line('島の注文　'+(s.selected.length===2?value(reserve(s)):(total[0]+total[1])+'〜'+(total[1]+total[2]))+'枚相当',s.selected.length?needsText():'3件から2件を選んで出航。品質で増額'),port],
      ['放牧場で動物のお世話',pasture],['施設で生産・受け取り',buildShop],['品種改良へ',breed],['自分の畑へ',()=>travel(-1)]
    ]);
  }
  function visitPlot(h,i){
    focus={h,i};travel(h);
    el('beds').scrollIntoView({block:'nearest'});
  }
  function advice(){
    const elAdvice=el('advice');elAdvice.replaceChildren();
    const tips=[];
    for(const [k,q] of shortfall(s).entries()){
      if(!q)continue;
      if(k<5&&slots(k).need%4===1){
        const h=s.farms.findIndex(f=>f.some(p=>ripe(p)&&!p.taken&&p.kind===k));
        if(h>=0){
          const i=s.farms[h].findIndex(p=>ripe(p)&&!p.taken&&p.kind===k);
          tips.push([residents[h]+'の'+items[k].name+'を1個もらうと1区画あくよ！',()=>visitPlot(h,i)]);
        }
      }
      if(k===8&&stock(s)[2]&&s.trades[0]!==s.boat)tips.push(['いちごをミナの卵と交換できるよ！',trade]);
    }
    if(!s.flies&&s.farms[1].some(p=>!ripe(p)&&!p.helped))tips.push(['ソラの苗を手伝うと白い蝶が届くよ！',()=>visitPlot(1,s.farms[1].findIndex(p=>!ripe(p)&&!p.helped))]);
    if(!s.mine.includes(null)&&shortfall(s).slice(0,5).some(Boolean)&&s.farms[2].some(p=>!ripe(p)&&!p.helped))tips.push(['ナギの苗に水やりで、不足野菜のお返しが届くよ！',()=>visitPlot(2,s.farms[2].findIndex(p=>!ripe(p)&&!p.helped))]);
    for(const [text,fn] of tips.slice(0,2))button(elAdvice,critter(8)+text,fn,'helpTip');
    if(g.trail!=null)button(elAdvice,art(2)+residents[g.trail]+'が来たよ！ お礼に行く',()=>{
      const h=g.trail;g.trail=null;travel(h);
    },'trail');
    if(level(s)>=8){
      const o=specialOffer();
      const guest=s.fair.tasks===7&&(s.evening.active!=null||s.evening.done.length===9);
      button(elAdvice,icon('keepsakes',0)+line(portions(o.need)?'食堂に届けられるよ！':'船と食堂を比べる',o.title+'　＋'+o.price+'枚'+(guest?' ・ 来客1組':'')),routes,'routeHint');
    }
  }
  function visitor(){
    if(g.caught===s.boat)return null;
    const ids=s.mine.flatMap((p,i)=>p&&p.hill==null&&!p.second&&!p.pollinated?[i]:[]);
    if(!ids.length)return null;
    const types=dayId(s.day)%4===1?[4,0,1,2,3,5]:[0,1,2,3,5];
    const kind=g.trick===s.boat?0:types[(dayId(s.day)+s.boat)%types.length];
    return {kind,i:ids[s.boat%ids.length]};
  }
  function catchIt(){
    const sight=visitor();
    if(!sight||s.host>=0)return;
    const {kind,i}=sight,p=s.mine[i];
    g.caught=s.boat;addUnique(book.creatures,kind);
    let reward;
    if(kind===0||kind===3){
      p.pollinated=true;reward=items[p.kind].name+'の収穫が1個増えたよ！';
    }else if(kind===1){
      const slot=s.mine.findIndex(dry);
      if(slot>=0){s.mine[slot].water=true;motion.water(slot);reward=(slot+1)+'番に水を運んだよ。'}
      else{g.dew=true;reward='次に植える1株に水を運ぶよ。'}
    }else if(kind===2){s.flies++;reward='品種改良の白い蝶 ＋1'}
    else if(kind===4){s.shells++;reward='貝がら ＋1'}
    else{book.bag.seeds++;reward='贈り物の種 ＋1'}
    if(book.creatures.length===6)trophy('小さな生き物博士');
    const msg=species[kind][0]+'を発見！ '+reward;
    g.sighting=msg;letter(msg);show(msg);react(7);
  }
  function album(){
    menu('畑の生き物　'+book.creatures.length+' / 6','夕市を開くと自分の畑に遊びに来ます。1便につき1回、畑の生き物を押してみよう。見逃しても作物は傷みません。'+
      species.map(([name,desc],i)=>'<div class="creatureRow '+(book.creatures.includes(i)?'':'unseen')+'">'+critter(i)+line(name+(book.creatures.includes(i)?'　発見！':'　未発見'),desc)+'</div>').join(''),
      [['自分の畑へ',()=>travel(-1)]]);
  }
  function wildlife(){
    const box=el('wildlife'),sight=visitor();box.replaceChildren();
    if(sight){
      const {i,kind}=sight;
      const crop=s.mine[i].kind,helps=(kind===0||kind===3)&&slots(crop).need%4===1;
      const n=button(box,critter(kind)+line(species[kind][0]+'を発見！',helps?items[crop].name+'が1個増えて、種1株分を節約！':species[kind][1]),catchIt,'capture');
      n.dataset.kind=kind;
      const b=el('land').children[i];
      if(helps)b.classList.add('bugHelp');
      b.insertAdjacentHTML('beforeend','<span class="crawler">'+critter(kind)+'</span>');
    }else if(g.caught===s.boat){
      box.insertAdjacentHTML('beforeend','<small>'+escapeText(g.sighting||'次の便でまた会おう！')+'</small>');
    }else box.insertAdjacentHTML('beforeend','<small>苗を植えると生き物が遊びに来ます。</small>');
    button(box,'生き物図鑑 '+book.creatures.length+'/6',album);
  }
  function welcome(minutes){
    const notes=[],who=(dayId(s.day)+s.boat)%3;
    // One unsolicited visit per shipment at most, even across reloads.
    if(g.greeted!==s.boat&&minutes>=15){
      g.greeted=s.boat;
      const p=s.mine.find(p=>p&&p.hill==null&&!p.second&&p.ready>=s.now-minutes&&!p.water);
      const target=s.mine.find(p=>p&&p.hill==null&&!p.second);
      if(who===0&&p){
        p.water=true;p.visitor=0;p.helpedBy=true;notes.push('ミナが'+items[p.kind].name+'に水をあげたよ。');
      }else if(who===1&&target&&g.caught!==s.boat){
        g.trick=s.boat;target.visitor=1;notes.push('ソラのいたずら！ 畑に青虫がいるよ。');
      }else{
        if(target)target.visitor=who;
        notes.push(residents[who]+'が畑を見に来てくれたよ。');
      }
      g.trail=who;letter(notes[0]);
    }
    const messages=s.letters.filter(l=>residents.some(n=>l.message.startsWith(n+'「'))).slice(0,g.delivered||0);
    notes.push(...messages.map(l=>l.message));
    const ready=s.mine.filter(ripe).map(p=>hill.name(p));
    if(ready.length)notes.push([...new Set(ready)].join('、')+'が実ったよ（'+ready.length+'区画）。');
    const animals=s.fair.animals.filter(x=>x.at<=s.now);
    if(animals.length)notes.push(animals.map(x=>x.name).join('、')+'がお世話を待っています。');
    const jobs=Object.entries(s.jobs).filter(([,t])=>t<=s.now);
    if(jobs.length)notes.push(jobs.map(([i])=>buildings[i].name).join('、')+'で受け取れます。');
    g.welcome={minutes,notes,who:g.trail,animals:animals.length,jobs:jobs.length};
  }
  function card(){
    const root=el('welcome'),w=g.welcome;
    root.hidden=!w;
    if(!w)return;
    root.innerHTML=critter(8)+'<b>おかえりなさい！　'+w.minutes+'分の留守中に</b>'+
      (w.notes.length?w.notes.map(n=>'<p>'+escapeText(n)+'</p>').join(''):'<p>畑の時間が進みました。</p>');
    const done=next=>()=>{g.welcome=null;root.hidden=true;save();if(next)next()};
    if(w.who!=null)button(root,residents[w.who]+'にお礼へ',done(()=>{g.trail=null;travel(w.who)}),'primary');
    if(w.animals)button(root,'放牧場',done(pasture));
    if(w.jobs)button(root,'受け取る',done(buildShop));
    button(root,'閉じる',done());
  }
  function render(){
    const on=s.market&&s.host<0&&!tour;
    card();cans(on);
    const root=el('garden');root.hidden=!on;
    for(const b of land.children)b.classList.remove('shareSpot','wetSoil','bugHelp');
    if(!on){
      if(focus?.h===s.host){
        const p=here()[focus.i];
        if(p&&!p.taken&&(ripe(p)||!p.helped))land.children[focus.i].classList.add('shareSpot');
      }
      return;
    }
    focus=null;
    s.mine.forEach((p,i)=>{
      if(!p||p.hill!=null)return;
      const b=land.children[i];
      if(p.water)b.classList.add('wetSoil');
      if([1,2].includes(p.kind)&&!b.querySelector('.giant')){
        const pos=(p.kind===1?3:6)+(ripe(p)?1:p.second?2:0);
        b.insertAdjacentHTML('afterbegin','<span class="growth">'+art(pos)+'</span>');
      }
      if(p.visitor!=null)b.insertAdjacentHTML('beforeend','<span class="foot">'+art(2)+residents[p.visitor]+'</span>');
      if(p.pollinated)b.insertAdjacentHTML('beforeend','<span class="extraFruit">＋1</span>');
      if(p.second)b.querySelector('.tag').textContent=ripe(p)?'二番果 ×2':'二番果 '+(p.ready-s.now)+'分';
    });
    packets();seconds();advice();wildlife();
  }
  function beforePaint(){
    if(!g.dew)return;
    const p=s.mine.find(dry);
    if(p){p.water=true;g.dew=false;letter('てんとう虫が'+hill.name(p)+'に水を運んだよ。')}
  }
  return {prepare,render,beforePaint,remember,welcome,album,offerLabel,routes,catchIt};
})();
