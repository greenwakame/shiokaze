'use strict';
const dock=(()=>{
  const art=i=>icon('dock',i);
  const cards=[
    ['かごいっぱいのおすそ分け','ミナ','分けっこした野菜、役に立ったんだね。今度は私が水やりに行くよ！','ご近所でもらった作物を届ける'],
    ['朝の牧場','ソラ','朝の牧場から届いたごちそう、みんなでいただいたよ。あの子にもよろしく！','放牧場や牛舎、鶏小屋の品を届ける'],
    ['もう一度、実ったよ','ナギ','二度目の実まで大切に育ててくれたんだね。夕焼けみたいな色だよ。','二番果を届ける'],
    ['花畑の小さなお客さん','ミナ','虫たちのおかげで、もうひとつ採れたんだって？ 小さな働き者に感謝だね。','青虫かミツバチが増やした実を届ける'],
    ['虹色の収穫祭','ソラ','きらきら光る実を飾ったら、夕市に虹がかかったみたい！','品種改良の実を屋台や花火に使う'],
    ['海辺のジャム屋さん','ナギ','手づくりの味が届いたよ。海を見ながら朝ごはんにしよう。','加工所のジャムかパン工房のパンを届ける']
  ];
  const enabled=()=>s.market&&!tour&&s.host<0;
  const picture=i=>'<span class="seaPrint" style="background-position:'+i%2*100+'% '+Math.floor(i/2)*50+'%"></span>';
  function button(root,label,action,cls=''){
    const b=document.createElement('button');
    b.className=cls;b.innerHTML=label;b.onclick=action;root.append(b);return b;
  }
  function prepare(){
    book.thanks??={};
    s.freight??={box:null,lots:{},news:[]};
  }
  // Track special units inside each quality tier. Spend them first among equal grades.
  function track(k,q,type,grade=0){
    if(!s.market||book.thanks[type])return;
    const counts=s.freight.lots[k+'-'+grade]??={};
    counts[type]=(counts[type]||0)+q;
  }
  function facility(i){
    if(i===1)hill.markStep(7);
    if([0,1,3,4].includes(i))track(...buildings[i].gives,i===1||i===4?5:1);
  }
  function consume(k,g,n,deliver){
    const counts=s.freight.lots[k+'-'+g];
    if(!counts||!n)return;
    for(const id of Object.keys(counts)){
      const used=Math.min(n,counts[id]);
      counts[id]-=used;n-=used;
      if(!used||!deliver||book.thanks[id])continue;
      book.thanks[id]=s.day;
      s.freight.news.push(+id);
      letter(cards[id][1]+'から絵はがき「'+cards[id][0]+'」が届いたよ。');
    }
  }
  const cardCount=()=>Object.keys(book.thanks).length+' / '+cards.length;
  function gallery(){
    s.freight.news=[];el('postNews').replaceChildren();save();
    menu('島のお礼の絵はがき　'+cardCount(),'<p>出航や夕市で届けた品に、島のみんなからお返し。絵はがきは翌日も残ります。</p><div id="seaAlbum"></div>',[['図鑑に戻る',album]],true);
    cards.forEach(([name,from,note,task],i)=>{
      const date=book.thanks[i];
      const b=button(el('seaAlbum'),(date?picture(i):art(7))+'<b>'+name+'</b><small>'+(date?from+'より ・ '+escapeText(date.slice(5)).replace('-','月')+'日':task)+'</small>',()=>{
        menu(name,'<div class="seaLetter">'+picture(i)+'<p>'+note+'</p><b>'+from+'より</b><small>'+escapeText(date)+'　'+task+'</small></div>',[['絵はがきに戻る',gallery]],true);
      });
      b.disabled=!date;
    });
  }
  function albumLink(){
    const b=button(el('options').querySelector('.intro'),art(8)+'島のお礼の絵はがき　'+cardCount(),gallery,'openThanks');
    el('insects').before(b);
  }
  const nextOrders=()=>cargo({...s,boat:s.boat+1,bond:s.bond.map((n,i)=>n+Number(s.selected.includes(i)))});
  const needed=(orders,k)=>orders.some(o=>o.some(([kind])=>kind===k));
  function reconcile(){
    const box=s.freight.box;
    if(!box)return;
    const free=stock(s,false,box.id);
    if(s.boat>=box.through||box.need.some(([k,q])=>free[k]<q)||
       !needed(s.boat+1===box.through?s.orders:nextOrders(),buildings[box.id].gives[0])){
      s.freight.box=null;
      letter(buildings[box.id].name+'の取り置きを解除しました。');
    }
  }
  function suggestion(){
    if(!canSail(s)||s.freight.box)return;
    const free=stock(s),next=nextOrders();
    for(const id of s.built){
      const b=buildings[id];
      if(!b.needs?.length||s.jobs[id]!=null||!needed(next,b.gives[0])||free[b.gives[0]])continue;
      if(b.needs.every(([k,q])=>free[k]>=q))return {id,need:b.needs,through:s.boat+2};
    }
  }
  function stash(box){
    s.freight.box=box;
    show(box?amounts(box.need)+'を'+buildings[box.id].name+'に残したよ。':'取り置きを解除したよ。');
  }
  function machine(root,id){
    const b=buildings[id],at=s.jobs[id],free=stock(s,false,id);
    const start=at==null&&id!==5&&b.needs.every(([k,n])=>free[k]>=n);
    const collect=at!=null&&at<=s.now;
    const rightNow=start||collect;
    const mins=b.time/(dayId(s.day)%4===3&&[1,4].includes(id)?2:1);
    const title=collect?amounts([b.gives])+'を受け取る':start?b.name+'に渡す　'+amounts(b.needs):b.name+'で'+items[b.gives[0]].name+'を用意';
    const detail=collect?b.name:start?mins+'分後に'+amounts([b.gives]):at!=null?'あと'+(at-s.now)+'分 ・ 施設へ':b.needs.length?'必要　'+amounts(b.needs):'自動で実ります';
    const btn=button(root,art(b.gives[0]===10?2:1)+line(title,detail),()=>{
      if(!rightNow)return buildShop();
      if(s.jobs[id]!==at||!runFacility(s,book,items,id))return;
      if(collect){facility(id);evening.produce(b.gives[0]);island.pick()}
      show(collect?amounts([b.gives])+'を受け取りました。':b.name+'の生産が始まりました。');
    },'goShop'+(collect?' collectGoods':start?' startGoods':''));
    btn.dataset.shop=id;
  }
  function keepButton(root,refresh){
    const held=s.freight.box,box=held||suggestion();
    if(!box)return;
    const b=buildings[box.id];
    const msg=held?line(b.name+'用　'+amounts(box.need)+'を確保中','第'+box.through+'便まで ・ 押して解除'):
      line('次の船は'+items[b.gives[0]].name+'も使えるよ',amounts(box.need)+'を'+b.name+'に残す');
    button(root,art(held?6:5)+msg,()=>{
      stash(held?null:box);if(refresh)refresh();
    },'saveFeed'+(held?' saved':''));
  }
  function estimate(ids){
    const state={...s,selected:ids},want=reserve(state),missing=shortfall(state);
    const produce=want.findIndex((n,k)=>n&&!items[k].price);
    const open=s.mine.filter(p=>!p).length;
    for(const p of s.mine)if(p&&p.hill==null)missing[p.kind]=Math.max(0,missing[p.kind]-yieldOf(p)-Number(!!p.shell)-Number(!p.water&&!ripe(p)));
    const plots=missing.reduce((n,q,k)=>n+(items[k].price?Math.ceil(q/4):0),0);
    const fields=want.flatMap((q,k)=>q&&items[k].price?[[k,q]]:[]);
    const good=produce<0?'畑だけ':items[produce].name+(missing[produce]?'があと'+missing[produce]+'個':'あり');
    return {ids,produce,plots,good,fields,more:plots>open,ready:canSail(state)};
  }
  function orders(root){
    const name=ids=>ids.map(i=>residents[i]).join(' ＆ ');
    if(s.selected.length){
      button(root,'第'+(s.boat+1)+'便　'+name(s.selected)+'　変更',port,'changePair');
      button(root,'解除',()=>{s.selected=[];show('注文を解除しました。植えた苗はそのままです。')},'clearPair');
      return;
    }
    const all=s.orders.flatMap((_,i)=>s.orders.slice(i+1).map((_,j)=>estimate([i,i+1+j])));
    if(!all.length)return;
    const sorted=a=>a.sort((x,y)=>Number(y.ready)-Number(x.ready)||x.plots-y.plots);
    const first=sorted(all.filter(o=>o.produce<0))[0]||sorted(all)[0];
    const others=sorted(all.filter(o=>o!==first));
    const top=document.createElement('div');top.className='slipTitle';
    top.innerHTML=art(0)+'<b>第'+(s.boat+1)+'便　ふたりを選ぶ</b>';
    const more=button(top,'ほかの組み合わせ',()=>{extra.hidden=!extra.hidden;more.textContent=extra.hidden?'ほかの組み合わせ':'候補を閉じる';more.setAttribute('aria-expanded',!extra.hidden)});
    more.hidden=all.length<=2;
    root.append(top);
    const extra=document.createElement('div');extra.hidden=true;extra.className='otherPair';
    [first,...others].forEach(({ids,produce,plots,more,fields,good,ready},i)=>{
      const subtitle=ready?'今すぐ出航できる':good+' ・ '+(plots?'あと'+plots+'区画':'作付け不要')+(more?'（空き待ち）':'');
      const b=button(i===2?extra:root,'<span class="crew">'+ids.map(k=>icon('friends',k)).join('')+'</span><b>'+name(ids)+'</b><strong>'+subtitle+'</strong><small>'+amounts(fields)+'</small>',()=>{
        if(!enabled()||s.selected.length)return;
        s.selected=ids.slice();show(name(ids)+'の注文を取り置きます。');
      },'orderSlip '+(produce<0?'vegPair':'goodsPair'));
      b.dataset.ids=ids.join('');
    });
    button(extra,'一人ずつ選ぶ',port);
    root.append(extra);
    root.insertAdjacentHTML('beforeend','<small>水やり後の区画数です。選ぶと種袋が出ます。</small>');
  }
  // Quote the lowest grades that would remain AFTER the boat takes its share.
  // Preview uses cloned counts and never touches the origin log or live inventory.
  function quote(){
    const remaining={basket:s.basket.slice(),fair:{quality:structuredClone(s.fair.quality)}};
    const manifest=reserve(s),free=stock(s);
    let pay=0;
    manifest.forEach((q,k)=>{
      pay+=lotPrice(k,q,true,remaining);remaining.basket[k]-=q;
    });
    const safe=free.map((q,k)=>{
      const graded=(remaining.fair.quality[k]||[]).reduce((a,b)=>a+b,0);
      return k<4?Math.min(q,remaining.basket[k]-graded):0;
    });
    return {free,safe,pay,manifest,remaining};
  }
  const list=qs=>amounts(qs.flatMap((q,k)=>q?[[k,q]]:[]))||'なし';
  function check(){
    if(!enabled()||!canSail(s))return;
    const {free,safe,pay,manifest,remaining}=quote(),sale=safe.slice(),boat=s.boat;
    const protectedItems=remaining.basket.map((q,k)=>q-free[k]);
    const body='<div class="shipRecap">'+art(0)+'<b>船の売上　＋'+pay+'枚 ・ 資材1</b><p>'+list(manifest)+'</p></div>'+
      '<div id="feedOffer"></div>'+(protectedItems.some(Boolean)?'<small>取り置き　'+list(protectedItems)+'</small>':'')+
      '<div class="saleRecap"><b id="salePay"></b><p id="saleItems"></p><small id="leftOver"></small></div>';
    const sail=withSale=>{
      if(s.boat!==boat||!el('sheet').open||!canSail(s))return;
      depart(withSale?sale:[]);
    };
    menu('第'+(boat+1)+'便　出航の確認',body,[
      ['出航して余りを売る',()=>sail(true),false,'primary withSale'],
      ['出航だけ　＋'+pay+'枚',()=>sail(false),false,'boatOnly']
    ]);
    keepButton(el('feedOffer'),check);
    const root=el('options'),sell=root.querySelector('.withSale');
    const values=[];
    const price=qs=>qs.reduce((sum,q,k)=>sum+stand.quote(k,q,false,remaining).pay,0);
    const toggle=free.some((q,k)=>q>safe[k])?button(root,'',()=>{
      const all=sale.every((n,k)=>n===free[k]);
      sale.splice(0,sale.length,...(all?safe:free));update();
    },'saleToggle'):null;
    function update(){
      const v=price(sale);
      if(toggle){
        const all=sale.every((n,k)=>n===free[k]);
        toggle.setAttribute('aria-pressed',all);
        toggle.textContent=all?'余りを全て選択中 ・ 基本野菜だけに戻す':'余りを全て選ぶ・希少品も含む（さらに＋'+(price(free)-v)+'枚）';
      }
      sell.disabled=!v;
      sell.textContent=v?'出航して余りを売る　＋'+(pay+v)+'枚':'一緒に売る品はありません';
      el('salePay').textContent='一緒に売る分　＋'+v+'枚';
      el('saleItems').textContent=[list(sale),stand.summary(sale,remaining)].filter(Boolean).join(' ／ ');
      el('leftOver').textContent='かごに残す分　'+list(remaining.basket.map((q,k)=>q-sale[k]));
      values.forEach((node,k)=>{node.value=String(sale[k])});
    }
    if(free.some(Boolean)){
      const panel=document.createElement('details');panel.id='pickSale';
      panel.innerHTML='<summary>売るものを選ぶ</summary><small>最初は普通の基本野菜4種だけ。個数を増やすと低い等級から順に売ります。設定は今回限りです。</small>';
      root.append(panel);
      free.forEach((q,k)=>{
        if(!q)return;
        const row=document.createElement('label');row.className='saleRow';
        const grades=remaining.fair.quality[k]?.flatMap((n,g)=>n?[quality[g]+'×'+n]:[])||[];
        row.innerHTML=mark(k)+'<span>'+items[k].name+'<small>'+grades.join(' ')+'</small></span>';
        const select=document.createElement('select');
        select.setAttribute('aria-label',items[k].name+'を売る数');
        for(let n=0;n<=q;n++)select.add(new Option(n+'個　'+stand.quote(k,n,false,remaining).pay+'枚',n));
        select.onchange=()=>{sale[k]=Number(select.value);update()};
        values[k]=select;row.append(select);panel.append(row);
      });
    }
    update();
  }
  function horizon(){
    const data=reaping.schedule();
    if(data.ship!=null)return data.ship;
    if(data.missing.some((q,k)=>q&&!Object.keys(s.jobs).some(i=>{
      const [kind,n]=buildings[i].gives;
      return k===kind&&q<=n&&s.jobs[i]<=data.last;
    })))return null;
    // Ignore unrelated long crops when the only missing item is being processed.
    const demand=shortfall(s);
    let time=s.now;
    for(const {p,t} of data.rows){
      if(p.hill!=null||!demand[p.kind])continue;
      demand[p.kind]=Math.max(0,demand[p.kind]-yieldOf(p)-Number(!!p.shell));time=t;
    }
    return time;
  }
  function spare(){
    if(!s.mine.includes(null)||s.selected.length!==2||canSail(s))return [];
    const ship=horizon();
    if(!ship||ship<=s.now||s.mine.some(p=>p&&!ripe(p)&&!p.water))return [];
    const next=nextOrders(),lv=level(s),max=ship-s.now,used=new Set(s.mine.filter(Boolean).map(p=>p.kind));
    const candidates=[0,1,2,3,4,14,15,16].filter(k=>items[k].minutes<=max&&lv>=({14:3,15:15,16:30}[k]||1)&&s.coins>=seedCost(k));
    const result=[];
    const add=(k,why)=>{
      if(k==null||result.some(x=>x.k===k))return;
      result.push({k,why});
    };
    const profit=k=>stand.profit(k);
    candidates.sort((a,b)=>profit(b)-profit(a));
    const plan=s.evening.hold.find(([k,q])=>q>stock(s,true)[k]&&candidates.includes(recipes[k-5]?.base??k));
    if(plan){
      const k=plan[0],r=recipes[k-5];
      add(r?.base??k,r?'実る前に改良して'+r.name:'取り置き用に育てる');
    }
    const future=candidates.filter(k=>needed(next,k)&&!used.has(k)&&!stock(s)[k]);
    const best=candidates[0];
    const more=()=>add(best,'通常売却で種代を引いて＋'+profit(best)+'枚');
    if(s.boat%2===0)more();
    add(future[0],'次の便の候補を先に育てる');
    more();
    const r=recipes.find(v=>candidates.includes(v.base)&&(!v.butterfly||s.flies)&&(!v.shell||s.shells));
    if(r)add(r.base,'水やりと改良で'+r.name);
    return result;
  }
  function plotChoice(root,choices){
    function sow(k){
      if(s.freight.extra===s.boat||!enabled()||!spare().some(x=>x.k===k))return;
      const i=s.mine.indexOf(null);
      s.coins-=seedCost(k);s.mine[i]=plot(k,s.now+items[k].minutes);
      s.freight.extra=s.boat;
      finish(items[k].name+'を空き区画にまきました。水をあげよう。');
    }
    const label=({k,why})=>mark(k)+line(items[k].name+'をまく ・ '+seedCost(k)+'枚',items[k].minutes+'分 ・ 水やり後の普通4個で差引＋'+stand.profit(k)+'枚'+stand.info(k)+(why.startsWith('通常')?'':' ・ '+why));
    const n=horizon()-s.now;
    root.insertAdjacentHTML('beforeend','<small>注文の株が実るまで'+n+'分。空きにもう1株育てられるよ</small>');
    button(root,label(choices[0]),()=>sow(choices[0].k),'sideSeed').dataset.crop=choices[0].k;
    hill.side(root,n,button);
    if(choices.length>1||book.hill)button(root,book.hill?'ほかの育て方':'ほかの種',()=>menu('空き区画にもう1株',book.hill?hill.guide:'水やりで4個。改良には白い蝶や貝がらを使います。',
      [...choices.map(x=>[label(x),()=>sow(x.k)]),...(book.hill?hill.options(undefined,n):[])]),'otherSeeds');
  }
  function render(){
    const root=el('manifest'),tips=el('dockTip'),post=el('postNews');
    for(const b of [root,tips,post])b.replaceChildren();
    if(!enabled())return;
    orders(root);
    const box=s.freight.box;
    if(box||suggestion()){
      keepButton(tips);
      if(box)machine(tips,box.id);
    }else if(s.selected.length===2){
      const missing=shortfall(s).findIndex((n,k)=>n&&!items[k].price);
      if(missing>=0){
        const id=s.built.find(i=>buildings[i].gives?.[0]===missing);
        if(id!=null){
          machine(tips,id);
          if(s.fair.animals.some(a=>livestock[a.kind].output===missing&&a.growth>=3))button(tips,'放牧場へ',pasture);
        }
      }
      if(s.freight.extra!==s.boat){
        const choices=spare();
        if(choices.length)plotChoice(tips,choices);
      }
    }
    const newCards=s.freight.news;
    if(newCards.length)button(post,art(3)+line('お礼の絵はがきが届きました',newCards.map(i=>cards[i][0]).join('、')),gallery,'openThanks');
  }
  return {prepare,reconcile,render,check,consume,mark:track,facility,albumLink};
})();
