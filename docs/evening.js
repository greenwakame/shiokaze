'use strict';
const evening=(()=>{
  const plans=[
    ['桟橋の花壇',[[14,4]],'花で桟橋を飾りたいな。水やりで1区画から4個咲くよ。'],
    ['船のお弁当',[[3,4],[1,4]],'船旅のお弁当は、畑の採れたてが一番！'],
    ['ジャムの試食台',[[9,1],[2,1]],'いちご4個のうち3個を加工所へ。残りを試食に使おう。'],
    ['白い花飾り',[[5,1],[2,4]],'いちごに水と白い蝶を。真珠の実を花飾りにしよう。'],
    ['星の船灯',[[6,1],[3,5]],'コーンに水と貝がらで星の灯りがともるんだ。'],
    ['プリン屋台',[[8,2],[10,2]],'鶏小屋と牛舎、放牧場の仲間の力も借りられるよ。'],
    ['南国の庭',[[15,4],[14,4]],'Lv.15のパインを浜の花と並べて、南の海の庭にしよう。'],
    ['虹の遊覧船',[[7,1],[4,5],[1,4]],'今日の野菜に水・蝶・貝がら。虹色の帆で沖まで行こう！'],
    ['海辺の朝食会',[[11,2],[9,1],[2,1]],'卵と牛乳をパン工房へ。いちごのジャムも添えよう。']
  ].map(([name,need,hint],i)=>({name,need,hint,owner:i%3,tier:Math.floor(i/3),fee:[100,360,700][Math.floor(i/3)]}));
  const pierIcon=i=>icon('pier tile'+i,i);
  const levels=['店開き','名物づくり','島の名所'];
  const sky=()=>document.documentElement.dataset.sky;
  const voices={
    morning:'ミナ「朝露の花を飾るね。パグもお散歩中！」',day:'ソラ「お昼の船が来たよ。桟橋でお迎えしよう」',
    evening:'ナギ「夕食のいい香り！ お客さんを呼んできて」',night:'ソラ「今夜の港、船灯が水面に映ってきれいだよ」'
  };
  let e,a;
  function prepare(){
    e=s.evening??={done:[],active:null,fresh:[],visits:Array(9).fill(0),extra:0,hold:[],protect:true,
      tickets:0,crowd:0,draft:[],shows:0,request:null,plots:0,improved:0};
    a=book.quay??={designs:[],patterns:[],posters:[],photos:[],records:[],favorites:[],last:null,best:{}};
  }
  const ready=()=>s.fair.tasks===7;
  const full=()=>e.done.length===9;
  const unlocked=i=>ready()&&(!plans[i].tier||e.done.includes(i-3)&&e.done.length>=[0,2,5][plans[i].tier]);
  const current=()=>plans[e.active];
  const clue=i=>!ready()?'牧場編7項目を達成しよう':!e.done.includes(i-3)?plans[i-3].name+'の完成が必要':'計'+[0,2,5][plans[i].tier]+'件で解放';
  function protect(){
    e.hold=e.protect?(current()?.need||materials(e.draft)):[];
  }
  function produce(k){
    if(full()){if(k<=4||k>=14&&k<=16)e.plots++;if(k>=5&&k<=7)e.improved++}
    const p=current();
    if(!p||e.fresh.includes(e.active))return;
    const targets=p.need.filter(([id])=>id>=5&&id<=11);
    if((targets.length?targets:p.need).some(([id])=>id===k)){
      e.fresh.push(e.active);letter(p.name+'の新作ができたよ！');
    }
  }
  function guest(){
    if(!ready())return;
    if(full()){
      if(++e.crowd===3){e.crowd=0;e.tickets++;letter('公演券が1枚届いたよ！ 花火の工房へ。')}
    }else if(current()){
      if(e.visits[e.active]<current().tier+1)e.visits[e.active]++;
      else e.extra++;
    }
  }
  function accept(i){
    if(!unlocked(i)||e.done.includes(i))return;
    e.active=i;e.protect=true;
    const n=Math.min(e.extra,plans[i].tier+1-e.visits[i]);e.extra-=n;e.visits[i]+=n;
    protect();show('準備中　'+current().name+'。船のあとに材料を確保します。');detail(i);
  }
  const available=()=>stock(s,true);
  const enough=need=>need.every(([k,q])=>available()[k]>=q);
  const valueOf=need=>need.reduce((v,[k,q])=>v+lotPrice(k,q),0);
  const buffer=()=>Math.max(200,shortfall(s).reduce((n,q,k)=>n+Math.ceil(q/4)*(items[k].price||0),0));
  const canFinish=i=>i===e.active&&e.fresh.includes(i)&&e.visits[i]>plans[i].tier&&enough(plans[i].need)&&s.coins>=plans[i].fee+buffer();
  function complete(i){
    if(!canFinish(i)||!spend(s,plans[i].need,true))return;
    const p=plans[i];s.coins-=p.fee;e.done.push(i);addUnique(a.designs,i);e.active=null;e.hold=[];
    if(full()){
      trophy('夕市の立役者');e.request=nextRequest();snap();
    }
    const gift=full()?'全員集合！ 記念写真を保存。次の3便で花火の公演券が届きます。':
      e.done.length===6?'屋台に提灯が灯りました！':e.done.length===3?'観光客が桟橋にやってきました！':'夕市図鑑に図案が残ります。';
    letter(p.name+' 完成！ '+gift);show(gift);island.fanfare();
    menu(p.name+' 完成！',view()+'<p>'+residents[p.owner]+'「ありがとう！ 一緒に作った'+p.name+'、見てね」</p><div class="notice">'+gift+'</div>',[
      [full()?'花火の工房へ':'次の依頼を選ぶ',open,false,'primary'],['写真を撮る',takePhoto],['畑に戻る',()=>travel(-1)]
    ],true);
  }
  function view(done=e.done,time=sky()){
    const last=[0,1,2].map(owner=>Math.max(-1,...done.filter(i=>i%3===owner)));
    const visitors=done.length===9?6:done.length>=3?3:0;
    return '<div class="quayScene '+time+'" aria-hidden="true">'+(done.length>=6?'<div class="bulbs"></div>':'')+
      '<div class="booths">'+last.map((id,j)=>id<0?'<span></span>':'<span class="spot spot'+j+'">'+pierIcon(id)+'</span>').join('')+'</div>'+
      (last[0]>=0?'<i class="wing">🦋</i>':'')+'<div class="parade">'+icon('puppy',time==='night'?2:6)+
      Array.from({length:visitors},(_,j)=>icon('villagers',(j+3)%9)).join('')+'</div></div>';
  }
  function snap(){
    a.photos.unshift({day:s.day,done:e.done.slice(),time:sky(),boat:s.boat});a.photos.length=Math.min(30,a.photos.length);
  }
  function takePhoto(){snap();show('夕市の記念写真を残しました。');photos()}
  function photos(){
    menu('島の記念写真',a.photos.map(x=>'<figure>'+view(x.done,x.time)+'<figcaption>'+x.day+'　'+x.boat+'便 ・ '+x.done.length+'軒</figcaption></figure>').join('')||'夕市編で島の写真を撮れます。',[['夕市図鑑へ',album]],true);
  }
  function render(){
    const b=el('quay');b.hidden=!ready()||s.host>=0;
    if(!ready()){
      el('fair').querySelector('span').textContent='島の手帳　牧場編 '+s.fair.tasks+'/7';
      return;
    }
    const p=current(),n=e.done.length;
    const status=full()?'花火の工房　券 '+e.tickets+'枚 ・ 次まで'+(3-e.crowd)+'便':p?p.name+'　'+(canFinish(e.active)?'納品できます':e.visits[e.active]+'/'+(1+p.tier)+'便'):'住人の依頼を選ぼう';
    el('fair').innerHTML='<span>島の手帳　夕市編 '+n+' / 9</span><b>'+status+'</b>';
    if(b.hidden)return;
    const scene=sky()+'-'+e.done.join();
    if(b.dataset.scene!==scene){
      b.dataset.scene=scene;
      b.innerHTML=view()+'<small>'+voices[sky()]+'</small>';
    }
    b.onclick=open;
    if(!s.selected.length)el('guide').textContent=status+'。出航と特別注文でお客さんを呼ぼう。';
  }
  new MutationObserver(()=>{if(e)render()}).observe(document.documentElement,{attributes:true,attributeFilter:['data-sky']});
  function open(){
    if(full())return workshop();
    const list=plans.map((p,i)=>i).sort((i,j)=>Number(j===e.active)-Number(i===e.active)||Number(e.done.includes(i))-Number(e.done.includes(j)));
    menu('島の手帳　夕市編 '+e.done.length+'/9',view(ready()?e.done:[6,7,8])+
      '<p>'+(ready()?voices[sky()]:'完成予想図 ・ 牧場編を終えると依頼が届きます。')+'</p>'+
      (ready()?'<div class="notice">1件ずつ選び、材料を用意して出航。特別注文でも1便分です。'+(e.extra?' 待機中 '+e.extra+'便':'')+
        '<br>次は'+(e.done.length<3?'3軒で観光客が来島':e.done.length<6?'6軒で提灯が点灯':'9軒で花火の工房が開店')+'！</div>':''),
      [...list.map(i=>{
        const p=plans[i],done=e.done.includes(i);
        return [pierIcon(i)+line((done?'✓ ':i===e.active?'準備中　':'')+p.name,residents[p.owner]+' ・ '+levels[p.tier]+'　'+(done?'完成':unlocked(i)?p.fee+'枚 ・ '+(1+p.tier)+'便':clue(i))),
          ()=>detail(i),done||!unlocked(i),i===e.active?'selected':''];
      }),['島の写真を撮る',takePhoto,!e.done.length],['夕市図鑑・花火の再生',album],['牧場編の手帳',farmDiary]],true);
  }
  function rows(need){
    const free=available();
    return '<div class="supplies">'+need.map(([k,q])=>'<span class="'+(free[k]>=q?'got':'')+'">'+mark(k)+items[k].name+' '+Math.min(q,free[k])+'/'+q+'</span>').join('')+'</div>';
  }
  function toggle(back){
    return [e.protect?'材料の取り置きを外す':'材料を取り置く',()=>{e.protect=!e.protect;protect();show('取り置きを更新しました。');back()}];
  }
  function grow(k){
    const i=s.mine.indexOf(null);
    if(i<0||s.coins<seedCost(k))return;
    s.host=-1;sowExtra(i,k);
    show(items[k].name+'を'+(i+1)+'番に植えたよ。苗を押して水やりしよう。');
  }
  function detail(i){
    const p=plans[i],active=e.active===i,ok=enough(p.need);
    const fresh=p.need.filter(([k])=>k>=5&&k<=11);
    const seeds=[...new Set(p.need.map(([k])=>k>=5&&k<=7?recipes[k-5].base:k).filter(k=>k<5||k>=14))];
    const sown=seeds.map(k=>[line(items[k].name+'をまく','種 '+seedCost(k)+'枚'+(s.mine.includes(null)?' ・ 苗を押して水やり':' ・ 畑がいっぱい')),()=>grow(k),
      !s.mine.includes(null)||s.coins<seedCost(k)||k===15&&level(s)<15]);
    const left=s.coins-p.fee;
    menu(p.name,'<div class="request">'+pierIcon(i)+'<b>'+residents[p.owner]+' ・ '+levels[p.tier]+'</b><br>'+p.hint+'</div>'+rows(p.need)+
      '<div class="notice">'+(e.fresh.includes(i)?'✓ 新しく生産済み':'依頼を選んでから'+(fresh.length?fresh.map(([k])=>items[k].name).join('か'):'材料のどれか')+'を1回生産')+
      '<br>来客 '+e.visits[i]+'/'+(1+p.tier)+'便 ・ 出航か特別注文で＋1</div>'+
      '所持 '+s.coins+'枚 − 完成費 '+p.fee+'枚 → '+left+'枚'+(left<buffer()?'（種代に'+buffer()+'枚残そう）':'')+
      '<small>船の積み荷を優先。'+(ok?'材料の売値 '+valueOf(p.need)+'枚。':'')+'切替時は前の取り置きを解除。進み具合は残ります。</small>',
      [...(active?[
        ['材料を納めて完成　−'+p.fee+'枚',()=>complete(i),!canFinish(i),'primary'],
        ...sown,...(fresh.some(([k])=>k<8)?[['品種改良へ',breed]]:[]),...(fresh.some(([k])=>k>=8)?[['牧場づくり・生産へ',buildShop],['放牧場へ',pasture]]:[]),
        ['島の注文・出航へ',port],[tending.offerLabel(),specialOrder],['来客を呼ぶ方法を比べる',tending.routes],toggle(()=>detail(i))
      ]:[[line('この依頼を選ぶ','完成するまで費用はかかりません'),()=>accept(i),false,'primary']]),
      ['依頼を選び直す',open],['畑に戻る',()=>travel(-1)]]);
  }
  const choices=[[2,1,3,14,15,16],[5,6,7],[8,10,9]];
  const effect={2:'紅',1:'橙',3:'黄金',14:'桜',15:'海色',16:'紫',5:'花びら',6:'星',7:'虹',8:'ひよこ',10:'白い光',9:'きらめき'};
  const asks=[
    ['ミナ','赤い花と白い光が見たいな',[2,5,10]],
    ['ソラ','金色の星をきらきらさせて！',[3,6,9]],
    ['ナギ','橙色の花からひよこが出てきたらなあ',[1,5,8]],
    ['ソラ','桜色の虹に白い光を添えて',[14,7,10]]
  ];
  const signature=x=>x.join('-');
  const title=x=>x.map(k=>effect[k]).join('・');
  const wanted=()=>asks[e.request];
  function nextRequest(){
    const ids=asks.map((_,i)=>(dayId(s.day)+i+e.shows)%asks.length).filter(i=>i!==a.last);
    return ids.find(i=>!a.posters.includes(i))??ids[0];
  }
  function materials(acts){
    const counts={},seen=new Set();
    for(const x of acts){
      if(seen.has(signature(x)))continue;
      seen.add(signature(x));
      for(const k of x)counts[k]=(counts[k]||0)+1;
    }
    return Object.entries(counts).map(([k,q])=>[Number(k),q]);
  }
  const poster=id=>'<div class="print" style="background-position:'+id%2*100+'% '+Math.floor(id/2)*100+'%"></div>';
  const match=acts=>acts.some(x=>signature(x)===signature(wanted()[2]));
  const requestText=()=>'<div class="notice">'+wanted()[0]+'「'+wanted()[1]+'」<small>'+wanted()[2].map(k=>items[k].name).join(' ＋ ')+' でサイン入りポスター</small></div>';
  function workshop(){
    const [name,,recipe]=wanted();
    menu('花火の工房　公演券 '+e.tickets+'枚',view()+'<p>'+voices[sky()]+'</p>出航・特別注文あと'+(3-e.crowd)+'件で公演券1枚。今日の公演 '+e.shows+'回。'+requestText()+
      '新作には公演券1枚と材料、1幕あたり300枚が必要です。試写と再生は無料。'+
      (e.shows?' 券がないときは追加900枚で臨時公演もできます。':''),[
        ...(e.draft.length?[[line('制作の続きへ',e.draft.length+'幕 ・ '+e.draft.length*300+'枚'),()=>edit(),false,'primary']]:[]),
        [line(name+'のお題で作る',title(recipe)),()=>begin([recipe.slice()])],
        ...[1,3,5].map(n=>[line(n+'幕で自由に作る　'+n*300+'枚','色・形・仕上げを選べます'),()=>begin(Array.from({length:n},()=>[2,6,10]))]),
        ['島の注文・出航へ',port],[tending.offerLabel(),specialOrder],['来客を呼ぶ方法を比べる',tending.routes],['夕市図鑑・花火の再生',album],['島の写真を撮る',takePhoto],['牧場編の手帳',farmDiary]
      ],true);
  }
  function begin(acts){
    const start=()=>{e.draft=acts;e.protect=true;updateDraft(0)};
    if(!e.draft.length)return start();
    menu('制作中の演目を入れ替えますか？','今の取り置きを解除して、新しい演目を準備します。消費はありません。',[
      ['入れ替える',start],['制作の続きへ',()=>edit()]
    ]);
  }
  function updateDraft(i){protect();show('花火の準備を保存しました。');edit(i)}
  function edit(i=0){
    const acts=e.draft,x=acts[i],need=materials(acts),cost=acts.length*300;
    const tabs=acts.map((v,j)=>'<button data-act="'+j+'" aria-pressed="'+(j===i)+'">'+(j+1)+'幕</button>').join('');
    const pickers=choices.map((ks,c)=>'<label>'+['色','形','仕上げ'][c]+'<select data-slot="'+c+'">'+ks.map(k=>'<option value="'+k+'" '+(k===x[c]?'selected':'')+'>'+items[k].name+'・'+effect[k]+'</option>').join('')+'</select></label>').join('');
    menu('花火を作る　'+acts.length+'幕','<div class="acts">'+tabs+'</div><div class="mix">'+pickers+'</div>'+
      '<p>'+acts.map((v,j)=>(j+1)+'　'+title(v)+(a.patterns.includes(signature(v))?'':' ✧')).join('<br>')+'</p>'+
      (match(acts)?'<b>✓ お題にぴったり！</b>':requestText())+rows(need)+
      '<small>同じ演目は何度並べても材料1組。✧は未発見。'+(e.protect?'船の積み荷を優先して取り置き中。':'取り置き停止中。')+'</small>'+
      '<div class="notice">公演券 '+e.tickets+'枚 ・ 所持 '+s.coins+'枚 − '+cost+'枚<br>'+
      (!e.tickets?'出航か特別注文をあと'+(3-e.crowd)+'件。':'')+(!enough(need)?'材料を集めよう。':s.coins<cost+buffer()?'種代に'+buffer()+'枚残そう。':e.tickets?'公演できます！':'')+'</div>'+
      '<details><summary>材料の集め方</summary>形の材料は品種改良で作ります。苗に水をやり、いちごには白い蝶、コーンには貝がら、今日の野菜には両方を使いましょう。仕上げは鶏小屋・牛舎・加工所で生産できます。</details>',[
        ['無料で試写',()=>play(acts,()=>edit(i),'試写')],
        ['公演内容を確認',()=>confirmShow(false),!payable(false),'primary'],
        ...(!e.tickets&&e.shows?[[line('臨時公演を確認　合計 '+(cost+900)+'枚','追加900枚で公演券を使わず開催'),()=>confirmShow(true),!payable(true)]]:[]),
        ...[[-1,'前へ'],[1,'後ろへ']].filter(([d])=>acts[i+d]).map(([d,label])=>['この幕を'+label,()=>{
          [acts[i],acts[i+d]]=[acts[i+d],acts[i]];updateDraft(i+d)
        }]),
        ['この幕をお題に合わせる',()=>{acts[i]=wanted()[2].slice();updateDraft(i)}],
        toggle(()=>edit(i)),['畑へ戻る',()=>travel(-1)],['花火の工房へ',workshop]
      ],true);
    document.querySelectorAll('[data-act]').forEach(b=>b.onclick=()=>edit(+b.dataset.act));
    document.querySelectorAll('[data-slot]').forEach(b=>b.onchange=()=>{x[+b.dataset.slot]=+b.value;updateDraft(i)});
  }
  const price=extra=>300*e.draft.length+(extra?900:0);
  const payable=extra=>full()&&(extra?e.shows>0&&!e.tickets:e.tickets>0)&&[1,3,5].includes(e.draft.length)&&enough(materials(e.draft))&&s.coins>=price(extra)+buffer();
  function confirmShow(extra){
    const need=materials(e.draft),fee=price(extra);
    menu('打ち上げの確認',rows(need)+'<p>'+(extra?'臨時公演費900枚':'公演券1枚')+'と材料（売値 '+valueOf(need)+'枚）を使います。</p>残高 '+s.coins+'枚 → '+(s.coins-fee)+'枚',[
      ['打ち上げる　−'+fee+'枚',()=>launchShow(extra),!payable(extra),'primary'],['編集に戻る',()=>edit()]
    ]);
  }
  function launchShow(extra){
    const acts=e.draft;
    if(!payable(extra)||!spend(s,materials(acts),true))return;
    const award=match(acts)?e.request:null;
    if(award!==null){
      addUnique(a.posters,award);
      if(a.posters.length===asks.length)trophy('島の花火師');
      if(e.plots>0)a.best[award]=Math.min(a.best[award]??Infinity,e.plots);
    }
    const before=a.patterns.length;
    acts.forEach(x=>addUnique(a.patterns,signature(x)));
    if(a.patterns.length===54)trophy('五十四の夜空');
    const entry={day:s.day,acts,award,plots:e.plots,improved:e.improved,newCount:a.patterns.length-before};
    a.records.unshift(entry);a.records.length=Math.min(30,a.records.length);
    s.coins-=price(extra);if(!extra)e.tickets--;e.shows++;e.draft=[];e.hold=[];e.plots=0;e.improved=0;
    a.last=e.request;e.request=nextRequest();
    show('花火大会！ 新しい柄 '+entry.newCount+'種。夕市図鑑に保存したよ。');
    island.fanfare();replay(entry);
  }
  const isFav=r=>a.favorites.some(x=>JSON.stringify(x.acts)===JSON.stringify(r.acts));
  function favorite(r){
    if(!isFav(r))a.favorites.push(r);
    else a.favorites=a.favorites.filter(x=>JSON.stringify(x.acts)!==JSON.stringify(r.acts));
    show('お気に入りを更新しました。');replay(r);
  }
  function replay(r){
    const award=r.award;
    play(r.acts,album,r.day+'　花火大会',
      '<p>新しい柄 '+r.newCount+'種 ・ 準備中の収穫 '+r.plots+'区画 ・ 改良 '+r.improved+'回</p>'+
      (award===null?'':poster(award)+'<b>お題達成！　'+asks[award][0]+' より</b>'),
      [[isFav(r)?'★ お気に入りから外す':'☆ お気に入りに残す',()=>favorite(r),!isFav(r)&&a.favorites.length>=12],
       ['もう一度見る',()=>replay(r)],['島の手帳へ',diary]]);
  }
  function album(){
    const entries=rs=>rs.map(r=>[line(r.day+'　'+r.acts.length+'幕',title(r.acts[0])+(r.acts.length>1?' ほか':'')),()=>replay(r)]);
    const pad=choices[0].flatMap(k=>choices[1].flatMap(j=>choices[2].map(l=>[k,j,l])));
    menu('夕市図鑑','<h3>屋台の図案　'+a.designs.length+'/9</h3><div class="blueprints">'+plans.map((p,i)=>'<span class="'+(a.designs.includes(i)?'':'unseen')+'">'+pierIcon(i)+p.name+'</span>').join('')+'</div>'+
      '<h3>サイン入りポスター　'+a.posters.length+'/4</h3><div class="posters">'+asks.map(([name],i)=>a.posters.includes(i)?'<figure>'+poster(i)+'<figcaption>✑ '+name+(a.best[i]?' ・ 最少 '+a.best[i]+'区画':'')+'</figcaption></figure>':'<span>？ '+name+'</span>').join('')+'</div>'+
      '<details><summary>花火の柄　'+a.patterns.length+'/54</summary>'+pad.map(x=>(a.patterns.includes(signature(x))?'✓ ':'○ ')+title(x)).join('<br>')+'</details>'+
      '<small>写真と公演は直近30件。お気に入りは12件まで残せます。</small>',[
        ['島の記念写真　'+a.photos.length+'枚',photos],['島の手帳へ',diary],['島の図鑑に戻る',()=>window.album()],
        ...entries(a.favorites).map(([label,fn])=>['★ '+label,fn]),...entries(a.records)
      ],true);
  }
  function play(acts,back,label,info='',actions=[]){
    let frame;
    menu(label,'<div class="nightBay"><canvas id="sparks" width="960" height="540" aria-hidden="true"></canvas></div><div class="acts">'+
      acts.map((x,i)=>'<button data-watch="'+i+'">'+(i+1)+'幕</button>').join('')+'</div><p id="caption"></p>'+info,
      [...actions,['戻る',back]],true,()=>cancelAnimationFrame(frame));
    const ctx=el('sparks').getContext('2d');
    const tabs=[...document.querySelectorAll('[data-watch]')];
    const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('quiet');
    let start=performance.now(),last=-1;
    function paint(now){
      const t=Math.max(0,now-start)/2900,idx=Math.floor(t)%acts.length,u=quiet ? .54 : t%1;
      if(idx!==last){
        last=idx;
        tabs.forEach((b,i)=>b.setAttribute('aria-pressed',i===idx));
        el('caption').textContent=(idx+1)+'幕　'+title(acts[idx]);
      }
      ctx.clearRect(0,0,960,540);
      const [k,shape,finish]=acts[idx],base={2:'#ff3947',1:'#ff8931',3:'#ffd334',14:'#ff9bd8',15:'#4cdffa',16:'#bb88ff'}[k];
      ctx.globalCompositeOperation='lighter';
      for(const [cx,cy,r,delay] of [[480,171,138,0],[188,214,78,.11],[756,198,87,.17]]){
        const age=(u-delay-.13)/.68;
        if(age<-.19||age>1)continue;
        const dot=(x,y,color,size,alpha)=>{
          ctx.globalAlpha=Math.min(1,Math.max(0,alpha));ctx.fillStyle=color;
          ctx.beginPath();ctx.arc(x,y,size,0,2*Math.PI);ctx.fill();
        };
        if(age<0){
          for(let j=0;j<24;j++)dot(cx,cy+(-age*5)**2*245+j*3,'#ffca7a',3-j*.1,1-j/24);
          continue;
        }
        const spread=1-Math.exp(-6*age),fall=100*age*age,fade=1-age**2;
        for(let j=0;j<150;j++){
          const v=j*Math.PI*2/150,angle=v-Math.PI/2;
          const len=shape===5 ? .72+.28*Math.cos(6*v) : shape===6 ? .45+.55*Math.abs(j%30-15)/15 : 1;
          const color=shape===7&&j%4?'hsl('+(j*2.4)+' 99% 60%)':base;
          const x=r*len*Math.cos(angle),y=r*len*Math.sin(angle);
          for(let f=0;f<5;f++){
            const dist=spread-f*.034;
            dot(cx+x*dist,cy+y*dist+fall,color,3-f*.34,fade*(1-f*.18));
          }
          dot(cx+x*spread,cy+y*spread+fall,'#fffacd',1.6,fade);
          if(!(j%3)){
            const wave=Math.sin(j*890+age*33),d=spread*(.2+.7*(j%17)/17);
            dot(cx+x*d,cy+y*d+fall,finish===10?'white':'#ffcb51',finish===9?3+wave*2:2,fade*(.6+.4*wave));
            dot(cx+x*.6,410+Math.sin(j*12+age*5)*23,color,3,fade*.34);
          }
        }
        if(finish===8){
          ctx.globalCompositeOperation='source-over';ctx.globalAlpha=fade;
          ctx.font=Math.round(r*.73*spread)+'px sans-serif';ctx.textAlign='center';ctx.fillText('🐣',cx,cy+fall+r*.21);
          ctx.globalCompositeOperation='lighter';
        }
      }
      if(!quiet)frame=requestAnimationFrame(paint);
    }
    tabs.forEach((b,i)=>b.onclick=()=>{cancelAnimationFrame(frame);const now=performance.now();start=now-i*2900;paint(now)});
    paint(start);
  }
  return {prepare,produce,guest,render,open,album};
})();
