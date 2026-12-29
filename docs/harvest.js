'use strict';
const reaping=(()=>{
  const enabled=()=>s.market&&s.host<0&&!tour;
  const still=()=>document.documentElement.classList.contains('quiet')||matchMedia('(prefers-reduced-motion: reduce)').matches;
  const basket=i=>icon('baskets',i);
  const sprout=i=>icon('sprouting',i);
  const time=t=>t<=s.now?'今':(t-s.now)+'分後';
  const count=arr=>arr.reduce((n,x)=>n+x,0);
  const plan=el('harvestPlan'),baskets=el('hampers'),reportBox=el('picking');
  let pending=null,swipe=null,ignoreClick=false;
  function reset(){
    pending=null;swipe=null;
    el('times').open=false;
    reportBox.hidden=true;reportBox.replaceChildren();
    document.querySelectorAll('.harvestFx').forEach(n=>n.remove());
  }
  // Include only guaranteed yield. Dry seedlings, second crops and hidden shells
  // use the same rules as picking. A projected harvest is never real inventory.
  function schedule(){
    const rows=s.mine.flatMap((p,i)=>p?[{i,p,t:Math.max(s.now,p.ready)}]:[]).sort((a,b)=>a.t-b.t);
    const groups=new Map(),missing=shortfall(s);
    let ship=s.selected.length===2&&!missing.some(Boolean)?s.now:null;
    for(const {p,t} of rows){
      if(!groups.has(t))groups.set(t,[]);
      const names=groups.get(t),name=hill.name(p);
      if(!names.includes(name))names.push(name);
      missing[p.kind]=Math.max(0,missing[p.kind]-yieldOf(p)-Number(!!p.shell));
      if(s.selected.length===2&&ship===null&&!missing.some(Boolean))ship=t;
    }
    return {rows,groups,missing,ship,last:rows.at(-1)?.t??s.now};
  }
  function jump(order){
    if(!enabled()||today()!==s.day)return;
    const data=schedule(),start=s.now;
    let target=order?data.ship:data.last;
    if(target==null||target<=start)return;
    target=party.story.stopAt(target);
    const changes=data.rows.filter(x=>x.t>start);
    // A neighbor may deliver a missing item or add water before the forecast.
    let delivered=0;
    while(s.now<target){
      const stop=Math.min(target,...s.mail.map(m=>m.at).filter(t=>t>s.now));
      advance(stop-s.now);delivered+=s.garden.delivered;
      if(order)target=Math.min(target,schedule().ship??target);
    }
    s.garden.delivered=delivered;
    const n=s.mine.filter(ripe).length;
    show((s.now-start)+'分経過。'+(delivered?'手紙が'+delivered+'通。':'')+
      (n?n+'区画が食べごろ！ かごで一列ずつ、またはまとめて収穫。':'島の注文を確認しよう。'));
    grow(changes.filter(x=>x.p.hill==null&&x.t<=s.now));
  }
  el('untilAll').onclick=()=>jump(false);
  el('untilShip').onclick=()=>jump(true);
  function hint({rows,last,ship,missing}){
    const dry=rows.filter(({p})=>p.hill==null&&!ripe(p)&&!p.water);
    if(rows.some(({p})=>p.hill!=null&&!ripe(p)&&!p.water))return ['庭の苗にも列のじょうろで水やりしよう',()=>el('cans').querySelector('button:enabled')?.focus()];
    if(dry.length)return ['水やりであと'+dry.length+'個増えるよ！ 列のじょうろへ',()=>el('cans').querySelector('button:enabled')?.focus()];
    if(canSail(s))return null;
    if(ship===s.now)return ['実った分を収穫すると出航できるよ！',()=>el('all').focus()];
    const share=el('advice').querySelector('.helpTip');
    if(share&&missing.some(Boolean)&&(!s.mine.includes(null)?share.textContent.includes('1区画'):true)){
      share.hidden=true;
      return [share.textContent,()=>share.click()];
    }
    if(!s.mine.includes(null)&&missing.some((q,k)=>q&&items[k].price)){
      return [(rows[0].t===s.now?'今なら':time(rows[0].t)+'に')+'最初の収穫。空いた所に次の種をまこう',()=>el(rows[0].t===s.now?'all':'next').focus()];
    }
    for(const {p} of rows){
      if(p.hill!=null||ripe(p)||p.second)continue;
      const r=recipes.find(v=>v.base===p.kind);
      if(!r)continue;
      const fly=r.butterfly&&!p.fly,shell=r.shell&&!p.shell&&!p.found;
      if((fly||shell)&&(!fly||s.flies)&&(!shell||s.shells))
        return ['実る前に'+[fly?'白い蝶':'',shell?'貝がら':''].filter(Boolean).join('と')+'で'+r.name+'にできるよ',breed];
    }
    const jobs=Object.values(s.jobs).filter(t=>t<=last);
    if(jobs.length)return [time(Math.min(...jobs))+'、生産品を受け取れるよ',buildShop];
    const animals=s.fair.animals.filter(a=>a.at<=last);
    if(animals.length)return [time(Math.min(...animals.map(a=>a.at)))+'、放牧場でお世話できるよ',pasture];
    return null;
  }
  function forecast(data){
    const {rows,groups,ship,missing,last}=data;
    plan.hidden=!rows.length;
    if(plan.hidden)return;
    const entries=[...groups.entries()];
    const desc=([t,names])=>time(t)+' '+names.join('・');
    const short=([t,names])=>time(t)+' '+names[0]+(names.length>1?'ほか':'');
    el('timeLabel').textContent=short(entries[0])+(entries.length>1?' → '+short(entries.at(-1)):'');
    el('timeList').innerHTML=entries.map(x=>'<div>'+desc(x)+'</div>').join('')+
      '<small>時間だけ進みます。収穫は自分で。かごを押すか、右になぞると一列ずつ採れます。</small>';
    const all=el('untilAll'),order=el('untilShip'),chosen=s.selected.length===2;
    all.hidden=last<=s.now;
    all.innerHTML=line('みんな実るまで',time(last)+' ・ '+rows.length+'区画');
    order.hidden=!chosen||ship===s.now;
    order.disabled=ship==null||ship===s.now;
    const deficit=crop=>missing.flatMap((n,k)=>n&&!!items[k].price===crop?[items[k].name+'×'+n]:[]).join('、');
    const crops=deficit(true),goods=deficit(false);
    const job=Object.keys(s.jobs).find(i=>missing[buildings[i].gives[0]]);
    order.innerHTML=ship==null&&!crops&&job!=null?line('生産品の受け取り',time(s.jobs[job])+' '+goods):
      ship==null?line('出航分が不足',[crops&&'成長後も '+crops,goods&&'要生産 '+goods].filter(Boolean).join('<br>')):
      line('出航分が実るまで',time(ship)+' ・ '+rows.filter(r=>r.t<=ship).length+'区画');
    const tip=hint(data),pet=el('petTip');
    pet.hidden=!tip;
    if(tip){
      pet.innerHTML=basket(4)+tip[0];pet.onclick=tip[1];
    }
  }
  function pickRow(row){
    if(!enabled()||s.day!==today())return;
    const ids=[0,1,2].map(j=>row*3+j).filter(i=>ripe(s.mine[i]));
    if(ids.length)harvest(ids);
  }
  function renderRows(visible){
    baskets.hidden=!visible;
    if(!visible)return;
    const len=s.mine.length/3;
    while(baskets.children.length>len)baskets.lastChild.remove();
    for(let row=0;row<len;row++){
      const n=s.mine.slice(row*3,row*3+3).filter(ripe).length;
      let b=baskets.children[row];
      if(!b){
        b=document.createElement('button');b.dataset.row=row;
        b.onclick=ev=>{if(!ignoreClick||!ev.detail)pickRow(row)};baskets.append(b);
      }
      b.disabled=!n;b.innerHTML=basket(n===3?2:n?1:0)+'<small>'+n+'株</small>';
      b.setAttribute('aria-label',(row+1)+'列目の実った'+n+'株を収穫');
    }
  }
  baskets.addEventListener('pointerdown',ev=>{
    const b=ev.target.closest('button:enabled');
    if(!b||!ev.isPrimary||ev.button!==0)return;
    ignoreClick=false;
    swipe={id:ev.pointerId,x:ev.clientX,y:ev.clientY,row:+b.dataset.row};
    b.setPointerCapture(ev.pointerId);
  });
  baskets.addEventListener('pointerup',ev=>{
    if(swipe?.id!==ev.pointerId)return;
    const {row,x,y}=swipe;swipe=null;
    const dx=ev.clientX-x,dy=Math.abs(ev.clientY-y);
    ignoreClick=Math.hypot(dx,dy)>14;
    if(dx>32&&dx>2*dy)pickRow(row);
  });
  baskets.addEventListener('pointercancel',()=>swipe=null);
  function render(){
    const on=enabled();
    reportBox.hidden=!pending;
    if(on&&canSail(s)&&reportBox.hidden){
      const box=el('packets');
      const b=document.createElement('button');b.className='primary';b.textContent='準備完了　出航へ';b.onclick=dock.check;box.append(b);
    }
    const n=s.mine.filter(ripe).length;
    renderRows(on&&n>0);
    if(!on){plan.hidden=true;return}
    const data=schedule();
    forecast(data);
    if(n)el('all').textContent='まとめて収穫 '+n+'区画';
    // The first and last harvest times stay visible, even with jobs in between.
    if(upcoming().length)el('next').textContent='次へ '+(Math.min(...upcoming())-s.now)+'分';
    for(const {i,p} of data.rows){
      if(p.hill!=null||p.second||!ripe(p))continue;
      const g=rollQuality(p),b=el('land').children[i];
      if(g>=3){
        const holder=b.querySelector('.giant');
        if(holder)holder.innerHTML=prize(p.kind,g);
      }
    }
    if(pending){
      const animate=pending;
      pending=null;
      animate();
    }
  }
  function prize(k,g){
    const index=k===14?8:k===16?7:g===4&&k===2?6:k===15?5:k===4&&items[4].index===0?1:k;
    if(k===4&&items[4].index===1)return cropArt(k);
    return icon('prizefruit grade'+g,index);
  }
  function grow(changes){
    if(still()||!changes.length)return;
    const stages=[2,1,1,3,1],finish={0:5,3:4,14:8,15:7};
    for(const [rank,{i,p}] of changes.entries()){
      const k=p.kind,plot=el('land').children[i];
      const node=document.createElement('span');
      node.className='ripening';
      const flower=k===1||k===2?icon('tending',k===1?3:6):sprout(k===15?6:stages[k]??1);
      const fruit=k===1||k===2?icon('tending',k===1?4:7):finish[k]!=null?sprout(finish[k]):cropArt(k);
      node.innerHTML=sprout(0)+flower+fruit+icon('gardeners',rank%2?2:3);
      node.style.setProperty('--lag',Math.round(380*rank/changes.length)+'ms');
      plot.append(node);
      node.onanimationend=ev=>{if(ev.target===node)node.remove()};
    }
    celebrate(3);
  }
  function celebrate(index){
    if(still())return;
    const coast=document.querySelector('.coast');
    coast.querySelector('.harvestPup')?.remove();
    const dog=document.createElement('span');
    dog.className='harvestPup';dog.innerHTML=basket(index);
    coast.append(dog);dog.onanimationend=()=>dog.remove();
  }
  function begin(){
    if(!enabled())return null;
    return {before:s.basket.slice(),best:s.fair.best,plots:[],reserved:reserve(s),held:s.evening.hold.slice()};
  }
  function record(batch,i,p){
    const g=p.second?0:rollQuality(p);
    batch.plots.push({p,g,box:el('land').children[i].getBoundingClientRect()});
  }
  function report(batch,rare){
    const {before,best,plots,reserved,held}=batch;
    const gains=s.basket.map((q,k)=>q-before[k]);
    let ship=0,venue=0;
    const products=[];
    for(const [k,q] of gains.entries()){
      if(!q)continue;
      const allocated=Math.min(q,Math.max(0,reserved[k]-before[k]));
      const hold=held.find(([id])=>id===k)?.[1]||0;
      const kept=Math.min(q-allocated,Math.max(0,hold-Math.max(0,before[k]-reserved[k])));
      ship+=allocated;venue+=kept;
      products.push([k,q]);
    }
    const total=count(gains),free=total-ship-venue;
    const weight=Math.max(...plots.map(x=>x.p.weight||0));
    const top=Math.max(...plots.map(x=>x.g));
    const record=weight>best;
    const special=top>=3||record;
    const share=['船 '+ship+'個',(s.evening.draft.length?'花火':'屋台')+' '+venue+'個','自由に使える分 '+free+'個'];
    reportBox.classList.toggle('exceptional',special);
    const memo=rare.filter(x=>x.includes('黄金')||x.includes('幻の')||x.includes('二番果')).join('、');
    reportBox.innerHTML='<div class="yieldTitle">'+basket(special?8:total>=20?6:2)+
      '<div><b>'+(total>=20?'大収穫！ ':'収穫　')+total+'個</b>'+
      (weight?'<small>'+(record?'本日最大を更新！ ':'今回の最大 ')+weight+'g</small>':'')+'</div></div>'+
      '<p>'+amounts(products)+'</p>'+(memo?'<strong>'+memo+'</strong>':'')+
      '<small>'+share.join(' ・ ')+'</small>'+
      (canSail(s)?'<button id="loadBoat" class="primary">出航の確認へ</button>':'');
    if(el('loadBoat'))el('loadBoat').onclick=dock.check;
    party.report(reportBox);
    // Measure after the controls and row buttons have moved into their new positions.
    pending=()=>{
      if(still())return;
      celebrate(special?5:3);
      const target=reportBox.querySelector('.icon').getBoundingClientRect();
      plots.forEach(({p,g,box},j)=>fly(p.kind,g,box,target,j));
    };
    tones(plots.length);
  }
  function fly(k,g,from,to,index){
    const sprite=document.createElement('span');
    sprite.className='harvestFx'+(g>=3?' rareFx':'');
    sprite.innerHTML=g>=3?prize(k,g):cropArt(k);
    document.body.append(sprite);
    const x=from.left+from.width/2,y=from.top+from.height/2;
    const dx=to.left+to.width/2-x,dy=to.top+to.height/2-y;
    const size=g>=2?1.35:1;
    const frames=Array.from({length:21},(_,j)=>{
      const t=j/20;
      return {transform:'translate('+(x+dx*t)+'px,'+(y+dy*t-4*t*(1-t)*98)+'px) scale('+size*(1+.4*Math.sin(t*Math.PI)-t*t*.7)+') rotate('+(t*38-19)+'deg)',opacity:Math.min(1,(1-t)*6)};
    });
    const anim=sprite.animate(frames,{delay:index*40,duration:510,easing:'ease-in',fill:'both'});
    anim.onfinish=anim.oncancel=()=>sprite.remove();
  }
  let audio;
  function tones(n){
    if(n<2||!window.AudioContext||document.hidden||el('sound').getAttribute('aria-pressed')!=='true')return;
    try{
      audio??=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      for(let i=0;i<Math.min(n,6);i++){
        const beep=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime+.07*i;
        beep.frequency.setValueAtTime(480+i*60,t);beep.frequency.exponentialRampToValueAtTime(260+i*40,t+.08);
        vol.gain.setValueAtTime(.025,t);vol.gain.exponentialRampToValueAtTime(.0001,t+.09);
        beep.connect(vol).connect(audio.destination);beep.start(t);beep.stop(t+.1);
      }
    }catch{/* Harvesting works even when this browser blocks audio. */}
  }
  return {reset,render,begin,record,report,schedule};
})();
