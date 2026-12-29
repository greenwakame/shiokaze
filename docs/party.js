'use strict';
// The album survives midnight. The two marked plants and their harvest state belong to today's farm.
const party=(()=>{
  const pairs=[[14,0],[14,2],[0,4],[0,3],[1,15],[2,16]];
  const names=['蝶の通り道','花冠の小鳥','子ぶたの散歩','親子うさぎ','浜辺の食卓','星の果実灯'];
  const returns=['蝶が仲間を連れてきた','小鳥がつがいで歌いだした','子ぶたの足跡に続いてもう1匹','親うさぎがお迎えに来た','ナギが料理を運んできた','星の灯りがもうひとつ'];
  const gear=['花車','木のブランコ','果物屋台'],acts=['ミナと花を運ぶ','ソラがうさぎの背を押す','ナギが料理を運ぶ'];
  const events=['お茶会','小さな市','夕暮れの市','丘いっぱいの夜会'],fees=[0,1500,2300,3600];
  const ready=()=>book.hill?.stages.every(n=>n===3);
  const album=()=>book.hill?.party;
  const owner=i=>Math.floor(i/2);
  const label=i=>pairs[i].map(k=>items[k].name).join('＋');
  const sprite=i=>'<i aria-hidden="true" class="gardenSprite" style="background-position:'+i%3*50+'% '+(i>=3?100:0)+'%"></i>';
  const art=i=>[icon('gardeners',2),sprite(2),'<i class="posePig poseArt"></i>','<i class="poseRabbit poseArt"></i>',icon('goods',4),fairIcon(16)][i];
  const planted=p=>p&&p.hill==null&&!p.second;
  const home=['庭びらきに戻る',open];
  const story=makeDuets({album,pairs,owner,label,names,returns,art,choices,tag,frame,snapshot,open,home,refresh});
  function check(){
    if(!ready())return;
    if(!album()){
      book.hill.party={seen:[],thanks:[],round:[],tickets:0,tools:[0,0,0],spots:[0,1,2],fruits:[],shows:[],photos:[]};
      letter('丘の庭びらきが始まるよ。ふた株を一緒に育ててみよう！');
    }
    story.init();
    const d=s.duet;
    if(d&&s.mine.filter(p=>p?.duet===d.i).length+d.done!==2)clear();
  }
  function clear(){
    for(const p of s.mine)if(p)delete p.duet;
    delete s.duet;
  }
  function choices(pool,water=false){
    return pairs.map((pair,i)=>({i,plants:pair.map(k=>pool.find(p=>planted(p)&&p.kind===k&&(!water||p.water)))}))
      .filter(o=>o.plants.every(Boolean));
  }
  const priority=story.rank;
  function tag(o){
    if(!o||s.duet)return;
    s.duet={i:o.i,done:0};story.prepare(s.duet);
    o.plants.forEach(p=>p.duet=o.i);
  }
  function help(z,requested){
    if(!ready())return;
    if(requested!=null&&owner(requested)===z&&album().seen.includes(requested))return requested;
    const i=s.duet?.i;
    if(i!=null&&owner(i)===z)return i;
    return album().seen.find(j=>owner(j)===z&&!album().thanks.includes(j));
  }
  function thank(i){
    const a=album();
    if(a.thanks.includes(i))return;
    a.thanks.push(i);
    if(a.last!==i||!a.pose){a.last=i;a.pose='thanks'}
    if(story.score()===24)badge('丘の語り部');
    if(a.thanks.length===6)badge('丘の仲良しさん');
    letter(residents[owner(i)]+'のお返し。'+returns[i]+'！');
  }
  function reply(m){
    if(!ready())return;
    story.arrive(m);
    if(m.duet==null)return;
    if(album().seen.includes(m.duet))thank(m.duet);
    else if(s.duet?.i===m.duet)s.duet.reply=true;
  }
  function gather(indices,rare){
    if(!ready())return;
    const picked=indices.map(i=>s.mine[i]).filter(ripe);
    // Mixed fields already picked their pair from the extra crops when sowing.
    if(!s.duet)tag(choices(s.mine.filter(p=>!p?.mixCrop),true).filter(o=>o.plants.some(p=>picked.includes(p)))
      .sort((a,b)=>priority(a.i)-priority(b.i))[0]);
    const d=s.duet;
    if(!d)return;
    story.observe(d,picked);
    for(const p of picked)if(p.duet===d.i){
      if(!p.water){clear();rare.push('ふた株とも水をあげると庭に遊びに来るよ');return}
      d.done++;
    }
    if(d.done<2)return;
    const a=album(),i=d.i,z=owner(i);
    clear();a.last=i;
    addUnique(a.seen,i);addUnique(a.round,i);
    if(!a.tools[z])a.tools[z]=1;
    if(d.reply)thank(i);
    const note=story.record(d);
    let msg=names[i]+'が庭に登場'+(note?' ・ '+note:'');
    if(a.round.length===3){
      msg+='！ '+story.issue(a.round)+'の招待状＋1';a.round=[];
    }
    if(a.seen.length===6)badge('ふた株の庭師');
    rare.push(msg);letter(msg);
  }
  const cost=plan=>plan.reduce((n,k)=>n+seedCost(k),0);
  const net=plan=>plan.reduce((n,k,j)=>n+stand.profit(k,4*(s.mine.filter(p=>planted(p)&&p.kind===k).length+plan.slice(0,j).filter(v=>v===k).length)),0);
  const signed=n=>(n>0?'＋':'')+n;
  function mix(base,available,all=false,progress=false){
    const variants=[{plan:base,change:'元の配合',diff:0}];
    for(const from of new Set(base))for(const k of available){
      if(from===k||base.filter(v=>v===k).length>=2)continue;
      const plan=base.slice();plan[plan.indexOf(from)]=k;
      if(new Set(plan).size<2||cost(plan)>s.coins)continue;
      variants.push({plan,change:items[from].name+' → '+items[k].name,diff:net(plan)-net(base)});
    }
    const proposals=pairs.flatMap((pair,i)=>{
      const v=variants.filter(x=>pair.every(k=>x.plan.includes(k))).sort((a,b)=>Number(b.plan===base)-Number(a.plan===base)||b.diff-a.diff)[0];
      return v?[{i,...v}]:[];
    }).sort((a,b)=>priority(a.i)-priority(b.i));
    const desc=v=>v.plan===base?'種代・収支は同じ':v.change+' ・ 種代 '+cost(v.plan)+'枚（'+signed(cost(v.plan)-cost(base))+'）／ 収支 '+signed(v.diff)+'枚';
    function plantMix(v,i){
      if(!variants.some(x=>x.plan===v.plan)||base.join()!==stand.mixPlan().join()||cost(v.plan)>s.coins||i!=null&&s.duet)return;
      const pool=v.plan.map(k=>({...plot(k,s.now+items[k].minutes),mixCrop:true}));
      for(const p of s.mine)if(planted(p))p.mixCrop=true;
      for(const p of pool)s.mine[s.mine.indexOf(null)]=p;
      s.coins-=cost(v.plan);
      if(!s.duet)tag(choices(pool).sort((a,b)=>priority(a.i)-priority(b.i)).find(o=>i==null||o.i===i));
      finish(s.duet?'花印のふた株に水をあげよう。'+label(s.duet.i)+'で「'+names[s.duet.i]+'」':'列のじょうろで水やりしよう。');
    }
    const summary=plan=>[...new Set(plan)].map(k=>'<span class="sowKind">'+items[k].name+'×'+plan.filter(v=>v===k).length+'</span>').join(' ');
    function manual(){
      menu('1株を入れ替える','まきたい組み合わせを選んで確認。収支差は普通4個ずつを通常販売した目安。',[
        ...variants.slice(1).map(v=>[line(v.change,desc(v).split(' ・ ')[1]),()=>menu('配合の確認',summary(v.plan),[
          [desc(v)+'でまく',()=>plantMix(v),false,'swapSow'],['選び直す',manual]
        ]),false,'swapOption']),['元の配合へ',()=>mix(base,available)]
      ]);
    }
    const at=reaping.schedule().ship;
    const automatic=proposals.find(v=>v.plan===base);
    const options=story.arrange(proposals.filter(v=>v!==automatic));
    const info=i=>progress?(!album().seen.includes(i)?'初':album().round.includes(i)?'記入済':'＋1組'):
      (story.stamp(i)||'');
    const heading=i=>(album().pin===i?'★ ':'')+names[i]+(info(i)?' ・ '+info(i):'');
    menu('おすすめの混植',summary(base)+'<small>1種類2株まで。'+(at>s.now?'出航予定 '+clock(at)+'。':'')+
      '収支差は普通4個ずつを売る目安。まずは水やりで出会い、次の栽培でお世話に挑戦。</small>'+story.round(),[
      [line('このまま'+base.length+'株まく　種代 '+cost(base)+'枚','残り '+(s.coins-cost(base))+'枚'+(!s.duet&&automatic?'<br>'+heading(automatic.i)+' ・ '+label(automatic.i)+'<br>'+story.why(automatic.i):' ・ 途中のお世話は自由')),()=>plantMix(variants[0]),false,'plantMix'+(!s.duet&&automatic?' duet'+automatic.i:'')],
      ...(s.duet?[]:options.slice(0,all?6:2).map(v=>[art(v.i)+line(residents[owner(v.i)]+' ・ '+heading(v.i),
        label(v.i)+'<br>'+story.why(v.i)+'<br>'+desc(v)),()=>plantMix(v,v.i),false,'duetPick duet'+v.i])),
      ...(!all&&!s.duet&&options.length>2?[['ほかの組も見る',()=>mix(base,available,true),false,'morePairs']]:[]),
      ...(!s.duet&&proposals.length?[[progress?'育て方に戻る':'図鑑の進み具合を見る',()=>mix(base,available,true,!progress),false,'mixProgress']]:[]),
      ['1株だけ自分で変更',manual,variants.length<2,'swapOne'],['自分で選ぶ',()=>plant(s.mine.indexOf(null))]
    ],true);
  }
  // Reserve the same units the sale screen would retain, down to the quality tier.
  function surplus(){
    const free=stock(s),out=[];
    for(const k of new Set(pairs.flat())){
      let left=free[k];
      const counts=(s.fair.quality[k]||[0,0,0,0,0]).slice();
      counts[0]=s.basket[k]-counts.reduce((a,b)=>a+b,0);
      counts.forEach((n,g)=>{
        const qty=Math.min(n,left);left-=qty;
        if(qty)out.push({k,g,qty,name:items[k].name,index:items[k].index});
      });
    }
    return out.sort((a,b)=>b.g-a.g);
  }
  const fruitName=f=>quality[f.g]+'の'+f.name;
  const fruitPic=f=>f.k===4?icon('harvests',4+f.index):cropArt(f.k);
  const effects=['収穫かご','朝露','星のきらめき','黄金の光と小鳥','虹色の光と花冠の小鳥'];
  function offer(f){
    const {k,g}=f;
    // Model the marginal value of this exact item when the rest of the lot sells.
    const minus={...s,basket:s.basket.slice(),fair:{quality:structuredClone(s.fair.quality)}};
    minus.basket[k]--;if(g)minus.fair.quality[k][g]--;
    const qty=stock(s)[k],loss=shop=>stand.quote(k,qty,shop).pay-stand.quote(k,qty-1,shop,minus).pay;
    menu('1個を庭に飾る',fruitPic(f)+fruitName(f)+' ×1　'+effects[g]+
      '<p>余りを全部売る場合の差額は'+loss(false)+'枚。'+(k>=4?'直売所のおすすめ枠を使うと'+loss(true)+'枚。':'')+
      '飾るとこの1個はかごからなくなります。再展示は無料です。</p>',[
      ['1個使って庭に飾る',()=>{
        if(album().fruits.some(o=>o.name===f.name&&o.g===g)||!surplus().some(o=>o.k===k&&o.g===g))return display();
        if(g)s.fair.quality[k][g]--;
        dock.consume(k,g,1,false);s.basket[k]--;
        const a=album();a.fruit={k,g,name:f.name,index:f.index};
        a.fruits.push(a.fruit);refresh('庭に'+fruitName(f)+'を飾りました。');
      },false,'placeFruit'],['やめる',display]
    ]);
  }
  function display(){
    const a=album();
    const rows=surplus().filter(f=>!a.fruits.some(o=>o.name===f.name&&o.g===f.g));
    menu('収穫物を飾る','余りから1個使います。確保分は残ります。'+(rows.length?'':'新しく飾れる作物はありません。'),[
      ...rows.map(f=>[fruitPic(f)+line(fruitName(f)+' ×'+f.qty,effects[f.g]+' ・ 売値を確認'),()=>offer(f),false,'exhibitFruit']),
      ...a.fruits.map(f=>[fruitPic(f)+fruitName(f)+'を再展示（無料）',()=>{a.fruit=f;refresh('主役を変えました。')},false,'repeatFruit']),
      ...(a.fruit?[['飾りをしまう',()=>{delete a.fruit;refresh('飾りをしまいました。')}]]:[]),home
    ]);
  }
  function report(box){
    if(!ready()||!surplus().length)return;
    const btn=document.createElement('button');btn.textContent='庭に飾る ・ 余りを選ぶ';btn.onclick=display;btn.className='gardenFruit';box.append(btn);
  }
  function snapshot(){
    const a=album();if(!a)return;
    const {tools,spots,fruit,last}=a;
    return {tools,spots,fruit,last,pose:a.pose,thanks:a.pose!=='seen'&&a.thanks.includes(last)};
  }
  const piece=(pic,cls)=>'<span class="partyPiece '+cls+'">'+pic+'</span>';
  function device(z,n){
    const rider=z===1&&n===3?piece(sprite(0),'rider'):'';
    return piece(sprite(3+z)+rider,'device device'+z+' stage'+n)+
      (n===3?piece(icon('villagers',z),'tender worker'+z)+piece([icon('gardeners',2),'',icon('goods',4)][z],'delivery job'+z):'');
  }
  function visitor(i,thanks,pose){
    if(i==null)return '';
    if(pose==='fields'||pose==='gifts')return piece(story.face(i,pose),'visitor cameo');
    return piece(art(i),'visitor visit'+i)+(thanks?piece(art(i),'parent visit'+i):'');
  }
  function jewel(f){
    return !f?'':piece(fruitPic(f)+(f.g?'<b>' +['','◦','✦','✦','✧'][f.g]+'</b>':'')+
      (f.g>=3?piece(sprite(2),'crown') :''),'jewel glow'+f.g);
  }
  function layer(z,d){
    if(!d)return '';
    return d.tools.map((n,j)=>n&&d.spots[j]===z?device(j,n):'').join('')+
      (owner(d.last)===z?visitor(d.last,d.thanks,d.pose):'')+(z===2?jewel(d.fruit):'');
  }
  function frame(d){
    const {tier,guest,zone,last,thanks,fruit,tools,spots}=d;
    const places=Array.from({length:Math.max(1,tier)},(_,n)=>(zone+n)%3);
    return '<div class="partyFrame tier'+tier+'" style="--lamp:'+(['#ff9494','#ffab63','#ff7f95','#ffdd62','#91f6c1'][fruit?.k]||'#ffe477')+'">'+
      places.map((z,n)=>'<span class="partySite site'+n+'">'+tools.map((level,j)=>level&&spots[j]===z?device(j,level):'').join('')+'</span>').join('')+
      piece(icon('villagers',guest),'host')+visitor(last,thanks,d.pose)+jewel(fruit)+story.themeArt(d.theme)+
      (tier?piece(sprite(1),'piglet')+piece(sprite(0),'bunny'):'')+
      (tier>=2?piece(icon('villagers',(guest+1)%3),'walker')+'<span class="lightString"></span>':'')+
      (tier===3?piece(sprite(2),'partyBird')+'<span class="partyStars"></span>':'')+'</div>';
  }
  function refresh(msg,next=open){show(msg);next()}
  function toolsMenu(){
    const a=album();
    menu('丘の道具と模様替え',hill.view()+'組を初めて育てると小さな道具が届きます。常設すると場所を選べます。仕掛けや配置は翌日も残ります。',[
      ...gear.map((name,z)=>[sprite(z+3)+line(name,a.tools[z]?['','小さな道具','常設','仕掛け付き'][a.tools[z]]+' ・ '+(hill.zones[a.spots[z]]||'収納中'):residents[z]+'の組を育てよう'),()=>tool(z),!a.tools[z],'devicePick']),home
    ],true);
  }
  function tool(z){
    const a=album(),n=a.tools[z],price=n*900,keep=hill.budget();
    const preview=snapshot();preview.tools=[0,0,0];preview.tools[z]=Math.min(3,n+1);preview.spots=[0,1,2];
    menu(gear[z],frame({...preview,tier:0,zone:z,guest:z})+line(n===1?'常設後の見本':acts[z],'所持金 '+s.coins+'枚 ・ 種代などに'+keep+'枚を残します'),[
      ...(n<3?[[line((n===1?'常設する':'仕掛けを付ける')+'　'+price+'枚',s.coins-price<keep?'あと'+(keep+price-s.coins)+'枚必要':'残り '+(s.coins-price)+'枚'),()=>{
        if(n!==a.tools[z]||s.coins-price<hill.budget())return;
        s.coins-=price;a.tools[z]++;refresh(gear[z]+'を新しくしました。',toolsMenu);
      },s.coins-price<keep,'upgradeDevice']]:[]),
      ...(n>=2?[...hill.zones,'しまう'].map((name,j)=>[j<3&&a.spots.includes(j)&&a.spots[z]!==j?name+'（入れ替え）':name,()=>{
        const target=a.spots.indexOf(j),old=a.spots[z];
        if(j<3&&target>=0)a.spots[target]=old;
        a.spots[z]=j;refresh('道具の場所を変えました。',toolsMenu);
      },a.spots[z]===j,'moveDevice']):[]),['道具に戻る',toolsMenu]
    ]);
  }
  const title=d=>(story.themes[d.theme]?story.themes[d.theme]+' ・ ':'')+events[d.tier]+' ・ '+hill.zones[d.zone]+'で'+residents[d.guest]+'と';
  function replay(d){
    const a=album();
    menu(title(d),frame(d)+(d.theme==null?'':'<p>'+story.postcard(d.theme)+'<b>絵はがき ・ '+story.themes[d.theme]+'</b></p>')+'<small>'+d.day+'　'+(names[d.last]||'')+(d.fruit?' ・ '+fruitName(d.fruit):'')+'</small>',[
      ['記念撮影 ・ 無料',()=>{
        a.photos.unshift(structuredClone(d));a.photos.length=Math.min(12,a.photos.length);
        refresh('写真を保存しました。',gallery);
      },false,'partySnap'],['催しの絵はがきへ',story.keepsakes,false,'keepsakes'],['開催記録・写真へ',gallery],home
    ],true);
  }
  function gallery(){
    const a=album(),row=d=>[line(title(d),d.day+'　'+(names[d.last]||'')+' ・ 無料で見る'),()=>replay(d),false,'replayParty'];
    menu('庭びらきの思い出','写真は最新12枚、開催記録は最新30件まで残ります。',[
      ...a.photos.map(row),...a.shows.map(row),home
    ]);
  }
  function preview(tier=0,zone=0,guest=zone,fruit=album().fruit,theme=story.preferred()){
    const a=album(),fee=fees[tier],keep=hill.budget();
    const d=structuredClone({...snapshot(),tier,zone,guest,fruit,theme,day:s.day});
    const canPay=!fee||s.coins-fee>=keep;
    let hosted=false;
    const details=['1か所でゆっくりお茶会','庭に動物たちが集合','2か所を巡る提灯の道','3か所を巡る星空のパレード'];
    menu('庭びらき ・ 無料試写',frame(d)+'<div class="partyControls"></div><p>'+details[tier]+'<br>招待状 '+a.tickets+'通（共通 '+story.common()+'通） ・ 所持金 '+s.coins+'枚</p>',[
      [line(events[tier]+'を開く　'+(fee?fee+'枚':'無料'),!story.available(theme)?'この催しの招待状が必要です':!canPay?'種代などに'+keep+'枚残そう。お茶会は無料です':'招待状1通を使う ・ 残り '+(s.coins-fee)+'枚'),()=>{
        if(hosted||fee&&s.coins-fee<hill.budget()||!story.use(theme))return;
        hosted=true;
        s.coins-=fee;a.shows.unshift(d);a.shows.length=Math.min(a.shows.length,30);
        refresh('庭びらきにようこそ！',()=>replay(d));
      },!story.available(theme)||!canPay,'hostParty'],home
    ],true);
    function select(name,options,i,change){
      const lab=document.createElement('label'),sel=document.createElement('select');
      lab.textContent=name;options.forEach((x,j)=>sel.add(new Option(x,j)));sel.selectedIndex=i;
      sel.onchange=()=>change(sel.selectedIndex);lab.append(sel);document.querySelector('.partyControls').append(lab);
    }
    select('規模',events,tier,i=>preview(i,zone,guest,fruit,theme));
    select('会場',hill.zones,zone,i=>preview(tier,i,guest,fruit,theme));
    select('招待',residents,guest,i=>preview(tier,zone,i,fruit,theme));
    select('主役',['なし',...a.fruits.map(fruitName)],fruit?a.fruits.findIndex(f=>fruitName(f)===fruitName(fruit))+1:0,i=>preview(tier,zone,guest,a.fruits[i-1]||null,theme));
    select('催し',story.themes.map((v,i)=>v+'　'+a.invites[i]+'通'),theme,i=>preview(tier,zone,guest,fruit,i));
  }
  function status(){
    const a=album(),d=s.duet;
    return d?label(d.i)+' ・ '+(d.done?'あと1株':residents[owner(d.i)]+'の組'):(a.last==null?'ふた株に水やりしよう':names[a.last]+(a.thanks.includes(a.last)?'とお返し':'が登場'));
  }
  function open(){
    const a=album(),d=s.duet;
    menu('丘の庭びらき',hill.view()+'<b>'+status()+'</b><p>違う3組で招待状が1通届きます。船を出さなくても遊べます。</p>'+
      '<div class="partyStamps">'+[0,1,2].map(j=>'<span>'+(names[a.round[j]]||'未記入')+'</span>').join('')+'</div>',[
      [line('庭びらき ・ 招待状 '+a.tickets+'通','無料試写と開催　お茶会〜夜会'),()=>preview(0,owner(a.last??0)),false,'planParty'],
      [line('ふた株の図鑑　'+story.score()+'/24','組を選んで育て方やお返しを見る'),story.guide,false,'pairBook'],
      [line('ご近所の贈り物　'+a.gifts.length+'/6','小物を借りて苗を手伝おう'),story.relay,false,'relay'],
      ...(d?[[residents[owner(d.i)]+'の畑を手伝う',()=>travel(owner(d.i)),false,'duetVisit']]:[]),
      ['収穫物を飾る ・ '+a.fruits.length+'種類',display,false,'partyFruit'],
      ['道具と模様替え ・ '+a.tools.filter(n=>n===3).length+'/3',toolsMenu,false,'partyTools'],
      [line('丘の思い出　'+a.played.length+'/4',story.score()===24?'図鑑完成！ 記念の絵を見る':'催しの絵はがきと集め方'),story.keepsakes,false,'keepsakes'],
      ['開催記録と写真',gallery,false,'partyHistory']
    ],true);
  }
  function render(){
    story.care();
    const b=el('partyGate');b.hidden=!ready()||s.host>=0||!!tour;
    if(b.hidden)return;
    const a=album();
    delete s.guestRequest;
    b.innerHTML=(a.last==null?sprite(2):art(a.last))+line('庭びらき　'+a.round.length+'/3 ・ 招待状 '+a.tickets+'通',status());
    s.mine.forEach((p,i)=>{
      if(p?.duet==null)return;
      const plot=el('land').children[i];
      if(s.duet.reply||s.mail.some(m=>m.duet===p.duet))plot.insertAdjacentHTML('beforeend','<span class="pawPath" aria-hidden="true"></span>');
      plot.insertAdjacentHTML('beforeend','<span class="duetMark">✿</span>');
      plot.setAttribute('aria-label',plot.getAttribute('aria-label')+' 花印 '+names[p.duet]);
    });
  }
  el('partyGate').onclick=open;
  return {story,ready,check,mix,gather,help,reply,snapshot,layer,report,render,open};
})();
