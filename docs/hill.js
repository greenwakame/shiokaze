'use strict';
// Durable achievements and compositions live in book.hill. Only today's soil
// and the shared extra planting ticket live in the daily save.
const hill=(()=>{
  const zones=['花の坂道','木陰の牧場','星明かりの果樹園'];
  const steps=[
    ['浜の花を植える（ミナの苗でもOK）','ご近所の苗を手伝うか、預かり苗を返す','自分で採った浜の花の種を飾る'],
    ['ソラの木の苗を育てて返す','同じ大人の動物にブラシとごはん','違う2種類の動物を招く'],
    ['パインを育てる（ナギの苗でもOK）','加工所でいちごジャムを受け取る','収穫した星の実を飾る']
  ];
  const fees=[300,600,900],minutes=[45,180,360],rebates=[40,75,130];
  const names=['青い浜の花','桜色の浜の花','白波いちご','水晶いちご','夕焼けパイン','月明かりパイン','ミナの花苗','ソラの木の苗','ナギの果樹苗'];
  const base=[14,14,2,2,15,15,14,14,15],fly=[1,0,0,1,1,0],shell=[0,1,1,1,1,1];
  const faces=[5,0,1,3,4,2];
  const scenes=[
    ['白い蝶の散歩','青い浜の花を飾る',0],['パグと蜜蜂','坂道を造り、花を飾る',0],
    ['木陰のお昼寝','木陰の牧場を造り、牛を飾る',1],['蛍の小道','果樹園に星の実を飾って夜に',2],
    ['星を数えるアルパカ','木陰にアルパカ、果樹園に星の実を飾って夜に',1],['丘の完成祝い','3か所を完成させる',0]
  ];
  const gate=el('hillGate'),plantArt=j=>icon('cultivars',j),animal=k=>icon('grove',faces[k]);
  let h;
  function prepare(){h=book.hill}
  const total=()=>h.stages.reduce((a,b)=>a+b,0);
  const capacity=()=>h.stages.reduce((sum,n)=>sum+fees.slice(n).reduce((a,b)=>a+b,0)/2,0)-h.credit;
  const cost=z=>fees[h.stages[z]]||0;
  const discount=z=>works.bill(z,cost(z)).used;
  const price=z=>works.bill(z,cost(z)).due;
  function budget(){
    // With no pair selected yet, protect all still-possible pairs.
    const pairs=s.selected.length===2?[s.selected]:s.orders.flatMap((_,a)=>
      s.orders.slice(a+1).map((_,b)=>[a,a+b+1])).filter(pair=>s.selected.every(i=>pair.includes(i)));
    return Math.max(200,...pairs.map(selected=>shortfall({...s,selected}).reduce(
      (n,q,k)=>n+(items[k].price?Math.ceil(q/4)*seedCost(k):0),0)));
  }
  function markStep(i){if(h)h.done[i]=true}
  function check(){
    if(!h&&s.market&&s.mine.length>=12){
      h=book.hill={stages:[0,0,0],done:{},credit:0,returned:[0,0,0],seeds:[],guests:[],album:{},records:{},favorites:[],
        decor:{plants:[null,null,null],animals:[],star:false,fence:0,lamps:0,tree:0,stand:[]}};
      letter('ミナ「ここの坂、花でいっぱいにしたいな。丘の記念庭園に無料の苗を置いたよ！」');
      motion.deliver();
    }
    if(!h)return;
    works.prepare();
    h.stages.forEach((n,z)=>{if(n===3)h.work[z].photo??=s.day});
    if(s.mine.some(p=>p&&(p.hill===6||p.kind===14&&p.hill!==7)))markStep(0);
    if(h.guests.length>=2)markStep(5);
    capture();
  }
  function record(p){
    if(!h)return;
    if(p.kind===15)markStep(6);
    best(items[p.kind].name,p.weight,rollQuality(p),{k:p.kind,art:p.kind===4?4+items[4].index:null});
  }
  function best(name,weight,grade,art){
    const prev=h.records[name];
    if(prev&&prev.weight>=weight)return;
    h.records[name]={weight,day:s.day,rank:prev?2:grade?1:0,...art};
    if(prev)letter(name+'の自己新記録！ '+weight+'g。庭の展示台に金のリボンが届きました。');
  }
  const available=()=>h&&!tour&&s.host<0&&s.freight.extra!==s.boat;
  const other=p=>p&&p.hill==null;
  // A conversion may not consume reserved units, including a prospective
  // mutation for a stall. Enhanced plants are never offered for conversion.
  function spare(i){
    const p=s.mine[i];
    if(!other(p)||p.second||ripe(p)||p.fly||p.found||p.shell||p.pollinated||p.rich||p.fertilized)return false;
    const want=reserve(s);
    for(const [k,q] of [...s.evening.hold,...(s.freight.box?.need||[]),...(s.cart?[[s.cart.k,s.cart.q]]:[])])want[k]+=q;
    const k=p.kind;
    if(recipes.some((r,j)=>r.base===k&&want[5+j]>s.basket[5+j]))return false;
    return want[k]<=s.basket[k]+s.mine.reduce((n,x)=>n+(other(x)&&x!==p&&x.kind===k?yieldOf(x):0),0);
  }
  const duration=j=>j>=6?minutes[j-6]:items[base[j]].minutes;
  const benefit=j=>Math.min(capacity(),rebates[j-6]);
  const needed=j=>j===7&&!h.done[3]||j===6&&(!h.done[0]||!h.done[1])||j===8&&!h.done[6];
  function reason(j,i){
    if(!available())return '次の出航後にもう1株';
    if(i<0)return '畑に空きが必要';
    const p=s.mine[i],k=base[j];
    if(j>=6){
      if(p)return '空いた畑に植えよう';
      if(s.mine.some(x=>x?.hill>=6))return '今の苗を返してから';
      if(!benefit(j)&&!needed(j))return '割引は上限です';
    }else{
      if(p&&(p.kind!==k||!spare(i)))return '注文・改良用の株は使えません';
      if(!p&&level(s)<({14:3,15:15}[k]||1))return k===14?'Lv.3から':'Lv.15から';
      if(!p&&s.coins<seedCost(k))return '種代が足りません';
      if(s.flies<fly[j]||s.shells<shell[j])return '素材が足りません';
    }
    return '';
  }
  function sow(j,i){
    if(reason(j,i))return;
    const p=s.mine[i],k=base[j];
    if(j<6){
      s.flies-=fly[j];s.shells-=shell[j];
      if(!p)s.coins-=seedCost(k);
    }
    s.mine[i]={...plot(k,p?.ready??s.now+duration(j)),hill:j,water:!!p?.water,since:s.now};
    s.freight.extra=s.boat;
    finish(names[j]+'を'+(i+1)+'番に。'+(p?.water?'水やり済み！':'水をあげよう。')+' 出航しても育ちます。');
  }
  const material=j=>[fly[j]?'白い蝶×1':'',shell[j]?'貝がら×1':''].filter(Boolean).join('＋');
  function choice(j,i){
    const p=s.mine[i],why=reason(j,i);
    const detail=j>=6?'無料 ・ '+(benefit(j)?'庭の費用 −'+benefit(j)+'枚':'お世話の達成のみ'):
      items[base[j]].name+(p?'':'の種 '+seedCost(base[j])+'枚')+'＋'+material(j);
    return [plantArt(j)+line(names[j]+(j>=6?'を預かる':h.seeds.includes(j)?'（記録に挑戦）':'の種を採る'),
      (p?p.ready-s.now:duration(j))+'分 ・ '+detail+(why?' ／ '+why:'')),()=>sow(j,i),!!why,'hillChoice h'+j,j];
  }
  function options(i=s.mine.indexOf(null),max=Infinity){
    return [6,7,8,0,1,2,3,4,5].filter(j=>duration(j)<=max&&(j<6||benefit(j)||needed(j))).map(j=>choice(j,i));
  }
  function side(root,max,button){
    if(!available())return;
    const list=options(undefined,max);
    const pick=list.filter(x=>!x[2]&&x[4]>=6).pop()||list.find(x=>!x[2]&&!h.seeds.includes(x[4]));
    if(pick)button(root,pick[0],pick[1],'fosterSeed '+pick[3]);
  }
  const guide='もう1株は販売用・預かり・種採りのどれかを1便1回。預かりと種採りは実や経験値がつきません。通常の手まきは自由です。';
  function nursery(i=s.mine.indexOf(null)){
    menu('苗と種の図鑑',guide+'<p class="notice">預かりは同時に1株。水やりして収穫すると返せます。種は素材を使って必ず採れ、何度でも飾れます。<br>白い蝶 '+s.flies+'匹 ・ 貝がら '+s.shells+'個<br>育成中の株は日本時間0時にリセット。</p>',[
      ...options(i),...s.mine.flatMap((p,n)=>spare(n)&&base.slice(0,6).includes(p.kind)?[[line((n+1)+'番の'+items[p.kind].name+'を種採り用にする','この株の実は採れません'),()=>preview(n)]]:[]),['庭へ',open]
    ]);
  }
  function preview(i){
    const p=s.mine[i];
    menu('開花の見本','この株をまるごと種にします。素材は選んだときに消費し、実や売上はつきません。',[
      ...base.slice(0,6).flatMap((k,j)=>k===p.kind?[choice(j,i)]:[]),['畑に戻る',closeMenu]]);
  }
  function harvest(p){
    const j=p.hill,z=j-6;
    const water=p.water?'':'水をあげて';
    p.water=true;
    let msg;
    if(z>=0){
      const n=benefit(j);h.credit+=n;h.returned[z]++;
      markStep(1);markStep([0,3,6][z]);
      msg=water+names[j]+'を返しました'+(n?'。庭の割引 ＋'+n+'枚':'');
    }else{
      addUnique(h.seeds,j);
      // Weigh a sample for the exhibit only. Never add it to a sale lot.
      const grade=rollQuality(p);
      const grams=Math.round((140+40*p.kind+Math.random()*100)*multiplier[grade]);
      best(names[j],grams,grade,{cultivar:j});
      if(p.kind===15)markStep(6);
      msg=water+names[j]+'の種を採りました。庭で飾ろう';
    }
    motion.deliver();letter(msg);
    if(!document.documentElement.classList.contains('quiet')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
      const pup=document.createElement('span');pup.className='hillCourier';
      pup.innerHTML=icon('grove',6);document.querySelector('.coast').append(pup);
      pup.onanimationend=()=>pup.remove();setTimeout(()=>pup.remove(),2500);
    }
    return msg;
  }
  function paint(b,p,i){
    const j=p.hill,ready=ripe(p),bud=s.now-p.since<(p.ready-p.since)/2;
    const tag=ready?(p.water?'':'水→')+(j>=6?'返す':'種採り'):(p.water?'水済 ':'水やり ')+(p.ready-s.now)+'分';
    b.style.backgroundSize='338% 265%';b.style.backgroundPosition='51.3% 100%';
    b.innerHTML='<span class="hillPlant '+(bud?'bud':'bloom')+'">'+plantArt(j)+(bud?'':j>=6?icon('trimmings',6):icon('gardeners',2))+'</span>'+
      '<span class="tag '+(ready?'ripe':p.water?'wet':'')+'">'+tag+'</span>';
    b.title=names[j]+' ・ '+tag;b.setAttribute('aria-label',(i+1)+'番 '+b.title);
    if(j<6&&!bud)b.querySelector('.hillPlant').classList.add('petals');
  }
  const isNight=()=>document.documentElement.dataset.sky==='night';
  function snapshot(night=isNight()){
    return JSON.parse(JSON.stringify({stages:h.stages,work:h.work,...h.decor,day:s.day,night,party:party.snapshot(),exhibits:h.decor.stand.map(x=>h.records[x])}));
  }
  function capture(){
    const d=h.decor,[flowers,trees,fruit]=h.stages;
    const now=Date.now(),hour=new Date(now+32400000).getUTCHours();
    // Include a night spent away. Don't count the time before unlocking.
    const lastDawn=Date.parse(s.day+'T05:00:00+09:00');
    const afterDark=isNight()||hour>=19||hour<5||h.lastSeen<lastDawn;
    h.lastSeen=now;
    const ready=[d.plants[0]===0,flowers&&d.plants[0]!=null,trees&&d.animals.includes(1),
      afterDark&&fruit&&d.star,afterDark&&trees&&fruit&&d.star&&d.animals.includes(5),total()===9];
    let changed=false;
    ready.forEach((yes,i)=>{
      if(!yes||h.album[i])return;
      h.album[i]=snapshot(i===3||i===4||isNight());changed=true;
      letter('丘の訪問写真「'+scenes[i][0]+'」を残しました。');
    });
    return changed;
  }
  function light(){
    if(!h||s.day!==today())return;
    if(capture())save();
    render();
  }
  el('sky').addEventListener('change',light);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)light()});
  setInterval(()=>{if(!document.hidden)light()},60000);
  function scene(z,d=snapshot(),event=-1){
    const stage=d.stages[z],j=d.plants[z];
    const layer=(art,cls)=>'<span class="orn '+cls+'">'+art+'</span>';
    const bg=icon('hillView',z*3+Math.max(0,stage-1));
    const friends=z===1?d.animals.map((k,n)=>layer(animal(k),'grazer pos'+n)).join(''):'';
    const night=d.night&&!(z===2&&stage===3);
    const flutter=z===0&&j!=null;
    return '<span class="vista '+(stage?'':'wild')+'">'+bg+(night?'<span class="twilight"></span>':'')+
      (stage?layer(icon('trimmings',d.fence),'rail'):'')+
      (z===1&&stage?layer(plantArt(7),'oak tree'+d.tree):'')+
      (j!=null?layer(plantArt(j),'blooms'):'')+
      (z===2&&d.star?layer(fairIcon(16),'starlight'):'')+
      (d.lamps?layer(icon('trimmings',5),'lanterns lamp'+d.lamps):'')+friends+
      (z===0?layer(icon('grove',event===1?8:stage?7:6),'puppy'):'')+
      (flutter?layer(icon('gardeners',j===0?2:3),'glider')+layer(icon('gardeners',3),'bumble'):'')+
      (stage===2&&d.work?.[z]?.supply?layer(icon('helpers',3+z),'site'):'')+
      (stage===2&&d.work?.[z]?.finish?layer(icon('helpers',6+z),'made'):'')+
      (stage>=2&&d.work?.[z]?.friend?layer(icon('helpers',z),'helping'):'')+
      (event===5?[0,1,2].map(i=>layer(icon('villagers',i),'guest pos'+i)).join(''):'')+
      (d.night&&d.star?'<i class="fireflies"></i>':'')+party.layer(z,d.party)+'</span>';
  }
  function view(d=snapshot()){
    return '<span class="hillStrip">'+zones.map((_,z)=>scene(z,d)).join('')+'</span>'+
      (d.stand.length?'<span class="podium">'+d.stand.map((x,i)=>'<span>'+ribbon(d.exhibits[i])+x+'<br>'+d.exhibits[i].weight+'g</span>').join('')+'</span>':'');
  }
  function render(){
    gate.hidden=!h||!!tour;
    if(gate.hidden)return;
    if(s.host>=0){
      const n=h.returned[s.host];gate.hidden=!n;
      gate.innerHTML='<span class="returnedHill">'+plantArt(6+s.host).repeat(Math.min(4,n))+'</span>'+residents[s.host]+'の庭に返した苗　'+n+'株';
      return;
    }
    const n=total(),d=snapshot();
    const hint=n===9?'展示台と模様替えへ':s.mine.some(p=>p?.hill!=null)?'畑でお世話中':
      h.credit?'庭の割引 '+h.credit+'枚':!capacity()?'庭を見に行く':'無料の苗を見る';
    gate.innerHTML='<span class="hillStrip">'+zones.map((_,z)=>scene(z,d)).join('')+'</span>'+
      '<span>丘の記念庭園　'+n+'/9<small>'+hint+'</small></span>';
  }
  function refresh(fn){
    show('丘の記念庭園を更新しました。');fn();
  }
  function open(){
    if(s.host>=0)return travel(-1);
    menu('丘の記念庭園',view()+(total()?'':'<p>ミナ「ここの坂、花でいっぱいにしたいな。まずは無料の苗を預かってくれる？」</p>')+
      '<div class="notice">所持金 '+s.coins+'枚 ／ 庭の割引 '+h.credit+'枚<br>'+(total()===9?'庭が完成！ 品種別の記録を更新して、好きな景色を写真に残そう。':'好きな場所から始めよう。庭と達成したお世話は明日も続きます。')+'</div>',[
      [icon('grove',6)+line((capacity()?'苗を預かる・':'')+'種を採る',h.seeds.length+'/6柄 ・ 図鑑と育て方'),()=>nursery()],
      ...zones.map((name,z)=>[icon('villagers',z)+line(name+'　'+h.stages[z]+'/3',cost(z)?(h.done[z*3+h.stages[z]]?'✓ ':'')+steps[z][h.stages[z]]+' ・ '+price(z)+'枚':'完成！ 景色を拡大する'),()=>area(z)]),
      ['庭の模様替え・記念撮影',decorate],['訪問写真　'+Object.keys(h.album).length+'/6',album],
      ['品種別の展示台　'+Object.keys(h.records).length+'品種',exhibit],
      ...(total()===9?[['ふた株の図鑑・庭びらき',party.open]]:[])
    ],true);
  }
  gate.onclick=open;
  function area(z){
    const n=h.stages[z],due=price(z),ready=h.done[z*3+n],canPay=!due||s.coins-due>=budget();
    const list=steps[z].map((v,i)=>(i<n?'完成':h.done[z*3+i]?'✓':'○')+'　'+v+' ・ '+fees[i]+'枚').join('<br>');
    const tasks=n===2?works.actions(z):[];
    const tip=tasks.length?'下の作業を手伝うと、工費が下がります。':!ready?'最後のお世話を達成しよう。':canPay?'みんなで仕上げました！':s.built.includes(6)?'庭仕事は完了！ 余りを直売所で売ろう。':'庭仕事は完了！ 収穫かごの余りを売ろう。';
    const heading=n===2?'<div class="finishing">'+scene(z)+'<div><b>庭の仕上げ</b><p>'+(ready?'✓ ':'○ ')+steps[z][2]+'</p>'+tip+'</div></div>':scene(z)+'<p>'+list+'</p>';
    menu(zones[z],heading+(n<3?'<p class="notice">所持金 '+s.coins+'枚 ／ 割引残高 '+h.credit+'枚<br>'+(n===2?works.payment(z):'苗 −'+discount(z)+'枚（半額まで）')+'<br>今回 '+due+'枚。'+(due?'種代などに'+budget()+'枚を残します。':'無料で仕上げられます。')+'</p>':''),[
      ...(n<3?[[line('第'+(n+1)+'段階を造る　'+due+'枚',!ready?'先にお世話を終えよう':!canPay?'あと'+(due+budget()-s.coins)+'枚必要'+(tasks.length?' ・ 庭仕事も選べます':''):'お世話完了！'),()=>{
        if(h.stages[z]!==n||!ready||price(z)>0&&s.coins-price(z)<budget())return;
        s.coins-=price(z);h.credit-=discount(z);h.stages[z]++;
        letter(zones[z]+'の第'+(n+1)+'段階が完成しました。');refresh(()=>area(z));
      },!ready||!canPay,'buildHill']]:[]),
      ...(n===2?tasks:n===3?[[icon('helpers',z)+residents[z]+'との記念写真',()=>works.picture(z),false,'workPhoto']]:[]),
      ...(n===2&&!canPay&&s.built.includes(6)?[[icon('handcart',6)+'浜辺の直売所へ',stand.shop]]:[]),
      [who(z)+'の畑へ　返した苗 '+h.returned[z]+'株',()=>travel(z)],
      ['苗と種を選ぶ',()=>nursery()],['庭に飾る・動物を招く',decorate],
      ...(z===1?[['放牧場でお世話',pasture]]:z===2?[['加工所へ',buildShop]]:[]),['庭へ',open]
    ]);
  }
  function decorate(){
    const d=h.decor;
    const cycle=(key,n)=>()=>{d[key]=(d[key]+1)%n;refresh(decorate)};
    const animals=[...new Set([...s.fair.animals.map(a=>a.kind),...h.guests])];
    menu('庭の模様替え',view()+'<p>花は坂道、いちごは木陰、パインは果樹園へ。動物は放牧場から2種類まで。翌日は記念の姿が残ります。</p>',[
      ['記念撮影・お気に入り '+h.favorites.filter(Boolean).length+'/3',favorites],
      ...h.seeds.map(j=>{
        const z=Math.floor(j/2);
        return [plantArt(j)+names[j]+(d.plants[z]===j?'をしまう':'を飾る'),()=>{
          d.plants[z]=d.plants[z]===j?null:j;if(z===0)markStep(2);refresh(decorate);
        }];
      }),
      [fairIcon(16)+line(d.star?'星の実をしまう':'星の実を飾る','畑で収穫すると何度でも飾れます'),()=>{
        d.star=!d.star;if(d.star)markStep(8);refresh(decorate);
      },!h.records[items[16].name]],
      ...animals.map(k=>[animal(k)+livestock[k].name+(d.animals.includes(k)?'を休ませる':'を招く'),()=>{
        if(d.animals.includes(k))d.animals=d.animals.filter(x=>x!==k);
        else{addUnique(h.guests,k);d.animals=[...d.animals,k].slice(-2)}
        refresh(decorate);
      }]),
      [icon('trimmings',d.fence)+'柵　'+['白木','丸太','石垣'][d.fence],cycle('fence',3)],
      [plantArt(7)+'木の苗　'+['左','真ん中','右'][d.tree],cycle('tree',3)],
      [icon('trimmings',5)+'灯り　'+['なし','左','右'][d.lamps],cycle('lamps',3)],
      ['庭へ',open]
    ],true);
  }
  function favorites(){
    menu('お気に入りの景色',view()+'<p>今の庭と展示を写真に残せます。</p>',
      [0,1,2].map(i=>[line('写真 '+(i+1),h.favorites[i]?.day||'ここに保存'),()=>{
        const store=()=>{h.favorites[i]=snapshot();save();favorites()};
        if(!h.favorites[i])return store();
        menu('写真 '+(i+1)+' ・ '+h.favorites[i].day,view(h.favorites[i]),[['今の景色で上書き',store],['写真へ',favorites]],true);
      }]).concat([['模様替えへ',decorate],['庭へ',open]]),true);
  }
  function album(){
    menu('丘の訪問写真','庭にお客さんが来ると自動で撮影。夜は牧場の風景から選べます。',[
      ...scenes.map(([title,hint,z],i)=>{
        const d=h.album[i];
        return [line(d?title:'未発見',d?d.day:hint),()=>menu(title,
          '<span class="hillPhoto" style="background-position:'+i%2*100+'% '+Math.floor(i/2)*50+'%"></span>'+
          '<p>'+d.day+'　'+zones[z]+'にて</p>'+scene(z,d,i)+view(d),[['訪問写真へ',album],['庭へ',open]]),!d];
      }),...h.work.flatMap((w,z)=>w.photo?[[icon('helpers',z)+residents[z]+'との記念写真',()=>works.picture(z)]]:[]),['庭へ',open]
    ]);
  }
  function ribbon(r){
    return '<span class="hillPrize">'+(r.cultivar!=null?plantArt(r.cultivar):r.art!=null?icon('harvests',r.art):cropArt(r.k))+icon('trimmings',6+r.rank)+'</span>';
  }
  function exhibit(){
    const d=h.decor;
    menu('品種別の展示台',view()+'<p>同じ品種の重さで自己ベストに挑戦！ 初収穫は銅、上質以上で初登録なら銀、更新で金。3品種まで並べられます。</p>',[
      ...Object.entries(h.records).map(([name,r])=>[ribbon(r)+line(name+' '+r.weight+'g　'+(d.stand.includes(name)?'外す':'展示'),r.day),()=>{
        d.stand=d.stand.includes(name)?d.stand.filter(x=>x!==name):[...d.stand,name].slice(-3);refresh(exhibit);
      }]),['庭へ',open]
    ],true);
  }
  return {prepare,check,render,area,open,markStep,paint,record,harvest,preview,spare,options,side,guide,nursery,budget,zones,view,
    name:p=>p.hill!=null?names[p.hill]:items[p.kind].name,
    canConvert:i=>available()&&base.slice(0,6).includes(s.mine[i].kind)&&spare(i)};
})();
