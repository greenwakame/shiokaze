'use strict';
// One group of customers across all surplus sale screens. Order deliveries,
// crafting, gifts and construction never touch this ledger.
const stand=(()=>{
  const crops=[0,1,2,3,4,14,15,16];
  const fresh=()=>({sold:{},bulk:{},featured:0,bonus:{},friends:[]});
  const reset=()=>{s.customersToday=fresh()};
  function prepare(){s.customersToday??=fresh()}
  const left=k=>s.market&&crops.includes(k)?Math.max(0,10-(s.customersToday.sold[k]||0)):Infinity;
  const room=()=>4-s.customersToday.featured;
  function reply(who){
    if(!s.market)return;
    const list=s.customersToday.friends;
    addUnique(list,who);
    if(list.length===3){reset();letter('3人からお返事！ お客さんが入れ替わり、直売所のかごも空きました。')}
  }
  // Prefix totals use the same lowest-grade-first order as inventory removal.
  // Rounding carries across sales, so splitting a lot cannot change its value.
  function quote(k,q,shop=false,state=s){
    const raw=lotPrice(k,q,false,state);
    if(!q)return {pay:0,boost:0,featured:0,bulk:0,num:0};
    const ledger=s.customersToday,limit=left(k);
    const featured=shop&&k>=4?Math.min(q,limit,room()):0;
    const high=state.fair.quality[k]||[];
    const end=Math.min(q,state.basket[k]-(high[3]||0)-(high[4]||0));
    const num=Math.max(0,end-limit);
    const bulk=num?lotPrice(k,end,false,state)-lotPrice(k,limit,false,state):0;
    const bonus=featured?lotPrice(k,featured,false,state):0;
    const b=ledger.bulk[k]||0,x=ledger.bonus[k]||0;
    const boost=Math.floor((x+bonus)/2)-Math.floor(x/2);
    const pay=raw-bulk+Math.floor((b+bulk)*3/5)-Math.floor(b*3/5)+boost;
    return {pay,boost,featured,bulk,bonus,num};
  }
  function remove(k,q,shop=false){
    if(!q)return 0;
    const deal=quote(k,q,shop),a=s.customersToday;
    lotPrice(k,q,true);s.basket[k]-=q;
    if(s.market&&crops.includes(k))a.sold[k]=(a.sold[k]||0)+q;
    a.featured+=deal.featured;
    a.bonus[k]=(a.bonus[k]||0)+deal.bonus;
    a.bulk[k]=(a.bulk[k]||0)+deal.bulk;
    return deal.pay;
  }
  const value=qs=>qs.reduce((n,q,k)=>n+quote(k,q).pay,0);
  const hint=d=>(d.featured?'おすすめ '+d.featured+'個で＋'+d.boost+'枚　':'')+(d.num?'まとめ買い '+d.num+'個は60％':'');
  function summary(qs,state=s){
    const list=qs.flatMap((q,k)=>{
      const n=quote(k,q,false,state).num;
      return n?[items[k].name+n+'個']:[];
    });
    return list.length?'まとめ買い60％　'+list.join('・'):'';
  }
  function shop(){
    const free=stock(s),remaining=room(),a=s.customersToday;
    const deals=free.flatMap((q,k)=>k>=4&&q?[{k,q,d:quote(k,q,true)}]:[]);
    const best=deals.slice().sort((x,y)=>y.d.boost-x.d.boost)[0];
    const banner='<div class="standBanner">'+icon('handcart',remaining===4?5:remaining?4:3)+
      '<b>おすすめのかご　残り'+remaining+'/4個</b></div>';
    const intro=banner+'限定品・加工品など合計4個まで1.5倍。余った作物は品目ごとに10個まで通常価格、以降60％（黄金・幻は保証）。'+
      '<p class="notice">出航か、ご近所3人のお返事でお客さんが交代。今は'+a.friends.length+'/3人。<br>売る順は普通から。取り置きは残ります。</p>';
    let closed=false;
    function pay(k,q,feature){
      if(closed||!el('sheet').open||a!==s.customersToday||!q||q>stock(s)[k]||!s.built.includes(6))return;
      closed=true;
      const n=remove(k,q,feature);
      motion.sell();s.coins+=n;s.sales+=n;finish(items[k].name+q+'個を直売所で販売。＋'+n+'枚');
    }
    const actions=items.slice(4).map((v,i)=>{
      const k=i+4,q=free[k],d=quote(k,q,true);
      return [mark(k)+line(v.name+' × '+q+'　＋'+d.pay+'枚',q?hint(d)||'通常価格':'在庫なし'),()=>pay(k,q,true),!q,'sellLot'];
    });
    menu('浜辺の直売所',intro,actions,false,()=>{closed=true});
    const root=el('options').querySelector('.intro');
    if(!deals.length){root.insertAdjacentHTML('beforeend','<p>販売できる品はありません。畑で本日限定の作物を育ててみよう。</p>');return}
    const panel=document.createElement('div');panel.className='standPicker';
    panel.innerHTML='<label>品物<select id="standItem"></select></label><label>個数<select id="standQty"></select></label><small id="standQuote"></small><button id="standFeature"></button><button id="standPlain"></button>';
    root.append(panel);
    const item=el('standItem'),qty=el('standQty');
    for(const {k,q} of deals)item.add(new Option(items[k].name+' ×'+q,k));
    item.value=best.k;
    function update(){
      const k=+item.value,q=+qty.value,d=quote(k,q,true),plain=quote(k,q);
      el('standQuote').textContent=(hint(d)||'通常価格')+'　残す数 '+(free[k]-q)+'個';
      el('standFeature').disabled=!d.featured;
      el('standFeature').textContent=d.featured?'おすすめに並べて売る　＋'+d.pay+'枚':'この品のおすすめ枠は終了';
      el('standPlain').textContent='かごを使わず売る　＋'+plain.pay+'枚';
      el('standFeature').onclick=()=>pay(k,q,true);
      el('standPlain').onclick=()=>pay(k,q,false);
    }
    function select(){
      const k=+item.value;
      qty.replaceChildren();
      for(let i=1;i<=free[k];i++)qty.add(new Option(i+'個',i));
      qty.value=quote(k,free[k],true).featured||free[k];update();
    }
    item.onchange=select;qty.onchange=update;select();
    root.insertAdjacentHTML('beforeend','<b>品目ごとに全て売る</b><small>空いているおすすめ枠から使います。</small>');
  }
  function info(k){
    if(!s.market||tour)return '';
    const n=left(k),needed=works.wanted(k);
    return ' ・ '+(n?'通常あと'+n+'個':'まとめ買い60％')+(needed?' ・ 庭にあと'+needed+'個':'');
  }
  function profit(k,offset=0){
    const regular=Math.min(4,Math.max(0,left(k)-offset)),v=items[k].value;
    const carried=(s.customersToday.bulk[k]||0)+Math.max(0,offset-left(k))*v;
    return regular*v+Math.floor((carried+(4-regular)*v)*3/5)-Math.floor(carried*3/5)-seedCost(k);
  }
  function mixCrops(){
    const horizon=reaping.schedule().ship;
    const limit=horizon>s.now?horizon-s.now:Infinity;
    return crops.filter(k=>level(s)>=({14:3,15:15,16:30}[k]||1)&&items[k].minutes<=limit);
  }
  function mixPlan(){
    const free=s.mine.filter(p=>!p).length;
    if(!s.market||tour||s.host>=0||free<2||canSail(s))return [];
    const missing=shortfall(s);
    for(const [k,q] of s.evening.hold)missing[k]+=Math.max(0,q-stock(s,true)[k]);
    for(const p of s.mine)if(p&&p.hill==null)missing[p.kind]=Math.max(0,missing[p.kind]-yieldOf(p));
    if(missing.some((q,k)=>q&&crops.includes(k)))return [];
    // Do not fill the field until both orders and their ingredients are known.
    if(s.selected.length===1||missing.some((n,k)=>n&&!items[k].price))return [];
    const future=cargo({...s,boat:s.boat+1}).flat().map(x=>x[0]);
    const available=mixCrops();
    const plan=[],planted=k=>s.mine.filter(p=>p&&p.hill==null&&p.kind===k).length;
    let cash=s.coins;
    for(let i=0;i<free;i++){
      const ranked=available.flatMap(k=>{
        const n=plan.filter(j=>j===k).length,existing=planted(k)+n;
        if(seedCost(k)>cash||n>=2)return [];
        const need=works.wanted(k)>4*existing;
        const reason=need?'庭':future.includes(k)&&!existing?'次便候補':'販売';
        const score=profit(k,4*existing)+(need?180:reason==='次便候補'?24:0)-n*36;
        return [{k,score}];
      }).sort((a,b)=>b.score-a.score);
      if(!ranked.length)break;
      const k=ranked[0].k;plan.push(k);cash-=seedCost(k);
    }
    return new Set(plan).size>=2?plan:[];
  }
  function mix(){
    const plan=mixPlan();
    if(!plan.length)return;
    if(party.ready())return party.mix(plan,mixCrops());
    const cost=plan.reduce((v,k)=>v+seedCost(k),0);
    const future=cargo({...s,boat:s.boat+1}).flat().map(x=>x[0]);
    const rows=Array.from(new Set(plan),k=>'<div class="mixRow">'+mark(k)+line(items[k].name+' ×'+plan.filter(x=>x===k).length+'株',items[k].minutes+'分'+info(k)+(future.includes(k)?' ・ 次便候補':''))+'</div>');
    menu('おすすめの混植','種類ごとに2株まで。今の需要と次の注文、庭の材料から選びました。'+rows.join(''),[
      [line('空きに'+plan.length+'株まく　種代'+cost+'枚','手持ち '+s.coins+'枚 → '+(s.coins-cost)+'枚'),()=>{
        if(plan.join()!==mixPlan().join())return;
        s.coins-=cost;for(const k of plan)s.mine[s.mine.indexOf(null)]=plot(k,s.now+items[k].minutes);
        finish('いろいろな芽が出ました。列のじょうろで水やりしよう。');
      },false,'plantMix'],['自分で選ぶ',()=>plant(s.mine.indexOf(null))]
    ]);
  }
  function render(){
    el('mixSeeds').hidden=!mixPlan().length;
    const b=el('standOpen');b.hidden=!s.built.includes(6)||tour||s.host>=0;
    if(!b.hidden)b.innerHTML=icon('handcart',6)+'直売所　おすすめ残り'+room()+'個';
  }
  el('mixSeeds').onclick=mix;el('standOpen').onclick=shop;
  return {prepare,reset,reply,quote,value,remove,summary,shop,info,profit,mix,mixPlan,render};
})();
