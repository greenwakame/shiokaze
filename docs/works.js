'use strict';
// Paid work stays with the garden. Unspent produce and the wheelbarrow
// belong to today's basket only.
const works=(()=>{
  const zones=['花の坂道','木陰の牧場','星明かりの果樹園'];
  const projects=[[[14,8]],[[10,1],[17,1],[8,2]],[[15,4]]];
  const cart=el('gardenCart'),art=i=>icon('handcart',i),worker=i=>icon('helpers',i);
  const active=z=>book.hill?.stages[z]===2;
  const work=z=>book.hill.work[z];
  const capacity=()=>book.hill.stages.reduce((v,n)=>v+[900,750,450,0][n],0);
  function prepare(){
    if(!book.hill)return;
    book.hill.work??=zones.map(()=>({}));
    if(s.cart&&(!active(s.cart.z)||work(s.cart.z)[s.cart.job]))delete s.cart;
  }
  function bill(z,cost=900){
    const w=active(z)?work(z):{};
    const labor=225*(Number(!!w.supply)+Number(!!w.finish));
    const credit=book.hill.credit;
    // Apply a neighbor's help first, unless doing so would strand paid credit.
    const helper=w.friend?Math.min(150,Math.max(0,capacity()-credit)):0;
    const used=Math.min(credit,cost/2-helper);
    return {labor,helper,used,due:cost-labor-helper-used};
  }
  function canHelp(z){return active(z)&&!work(z).friend}
  function arrive(z){
    if(!canHelp(z))return;
    work(z).friend=s.day;
    letter(residents[z]+'「お返しに'+zones[z]+'を手伝いに来たよ！」');
  }
  function payment(z){
    const b=bill(z);
    return '庭仕事 −'+b.labor+'枚 ／ '+residents[z]+' −'+b.helper+'枚 ／ 苗 −'+b.used+'枚';
  }
  function complete(z,job,message){
    if(!active(z)||work(z)[job])return;
    work(z)[job]=s.day;
    letter(message+'　工費が225枚下がりました。');
    show(message);hill.area(z);
  }
  function join(z){
    if(!canHelp(z))return;
    const waiting=s.mail.find(m=>m.who===z&&m.garden);
    if(waiting){
      show(advance(waiting.at-s.now));hill.area(z);return;
    }
    const i=s.farms[z].findIndex(p=>p&&!p.helped&&!ripe(p));
    if(i>=0){travel(z);interact(i);return}
    menu(residents[z]+'からの手紙',worker(z)+'「畑の苗はもう大丈夫。この鉢を手伝ってくれる？」15分後にお返事が届きます。',
      ['鉢に水をあげる','鉢に貝がらを隠す'].map((name,j)=>[name,()=>{
        if(!canHelp(z)||s.mail.some(m=>m.who===z&&m.garden))return;
        s.mail.push({who:z,at:s.now+15,garden:true,pot:true,trick:!!j});
        show('鉢をお世話しました。');hill.area(z);
      }]));
  }
  const available=k=>stock({...s,cart:null})[k];
  const waiting=()=>s.cart?Math.min(s.cart.q,available(s.cart.k)):0;
  function wanted(k){
    if(!book.hill)return 0;
    if(s.cart?.k===k)return s.cart.q-waiting();
    const z=projects.findIndex(list=>list.some(([j])=>j===k));
    if(z>=0&&active(z)&&!work(z).supply)return Math.max(0,projects[z].find(([j])=>j===k)[1]-available(k));
    if(k===2&&active(2)&&!work(2).finish&&!available(9)&&s.jobs[1]==null)return Math.max(0,3-available(2));
    return 0;
  }
  function choose(z,job,k,q){
    if(!active(z)||work(z)[job])return;
    const set=()=>{
      s.cart={z,job,k,q};show('手押し車で'+items[k].name+'を取り置きます。');openCart();
    };
    if(s.cart&&(s.cart.z!==z||s.cart.k!==k)){
      menu('手押し車の入れ替え',items[s.cart.k].name+'の取り置きを解除します。品物は収穫かごに残ります。',[
        ['入れ替える',set],['今の手押し車へ',openCart]]);
    }else set();
  }
  function sow(k,amount){
    const grown=s.mine.reduce((n,p)=>n+(p&&p.kind===k&&p.hill==null?yieldOf(p)+Number(!ripe(p)&&!p.water):0),0);
    const missing=amount+reserve(s)[k]+[...s.evening.hold,...(s.freight.box?.need||[])].reduce((n,[j,q])=>n+(k===j?q:0),0)-s.basket[k]-grown;
    const count=Math.min(s.mine.filter(x=>!x).length,Math.max(0,Math.ceil(missing/4)));
    const cost=seedCost(k)*count,lv=k===16?30:k===15?15:k===14?3:1;
    return [mark(k)+line(items[k].name+'を'+count+'株まく　'+cost+'枚',level(s)<lv?'Lv.'+lv+'から':missing<=0?'育っている株に水やりして収穫しよう':!count?'空き区画が必要です':'水やりして1株4個。'+items[k].minutes+'分で収穫'),()=>{
      if(!el('sheet').open||s.mine.filter(p=>!p).length<count||s.coins<cost)return;
      for(let i=0;i<count;i++)s.mine[s.mine.indexOf(null)]=plot(k,s.now+items[k].minutes);
      s.coins-=cost;finish('庭の材料をまきました。水やりしよう。');
    },!count||cost>s.coins||level(s)<lv,'cartSow'];
  }
  function openCart(){
    const c=s.cart;if(!c)return;
    const {z,job,k,q}=c,n=waiting(),item=items[k],stockGrades=s.fair.quality[k]||[];
    let used=n;
    const grades=[s.basket[k]-stockGrades.reduce((a,b)=>a+b,0),...quality.slice(1).map((_,j)=>stockGrades[j+1]||0)].flatMap((a,i)=>{
      const v=Math.min(a,used);used-=v;return v?[quality[i]+' ×'+v]:[];
    });
    const locked=z===2&&job==='finish'&&!book.hill.records[items[16].name];
    const msg=locked?'先に星の実を収穫しよう':n<q?'あと'+(q-n)+'個':'納品後は取り消せません';
    const actions=[[line(job==='finish'?'ジャムを渡し、星の実をともす':'まとめて庭に届ける',msg),()=>{
      if(c!==s.cart||!active(z)||work(z)[job]||waiting()<q||locked)return;
      delete s.cart;
      if(!spend(s,[[k,q]])){s.cart=c;return}
      if(job==='finish'){book.hill.decor.star=true;hill.markStep(8)}
      complete(z,job,item.name+'を庭に届けました。');
    },n<q||locked,'deliverCart']];
    if(locked)actions.push(sow(16,1));
    if(n<q){
      if(item.price)actions.push(sow(k,q));
      else if(k===9){if(s.jobs[1]==null)actions.push(sow(2,3));actions.push(['いちご3個を加工所でジャムにする',buildShop])}
      else actions.push(['放牧場でお世話',pasture],['牧場づくりへ',buildShop]);
    }
    actions.push(['庭の作業へ',()=>hill.area(z)],['取り置きを解除',()=>{delete s.cart;finish('手押し車を空にしました。収穫かごに品物が残ります。')}]);
    menu(zones[z]+'の手押し車',art(n===q?2:n?1:0)+item.name+'　'+n+' / '+q+'個　'+grades.join('・')+
      '<p class="notice">届けると工費 '+bill(z).due+' → '+(bill(z).due-225)+'枚。船・夕市・加工所の予約が優先です。取り置きは今日限り。納品した作業は翌日も残ります。</p>',actions);
  }
  function flowers(){
    const h=book.hill;
    menu('坂道の花壇','採った花の柄を選んで、両側の花壇に水をあげよう。種は何度でも使えます。',[
      ...h.seeds.filter(j=>j<2).map(j=>[icon('cultivars',j)+(j?'桜色':'青い')+'浜の花を植える',()=>{
        menu('坂道の花壇',worker(0)+'花の苗が並びました。',[[line('両側に水をあげる','開花で工費 −225枚'),()=>{
          h.decor.plants[0]=j;hill.markStep(2);complete(0,'finish','花壇が満開になりました。');
        },false,'waterBed']]);
      },false,'plantBed']),['浜の花の種を採る',()=>hill.nursery()],['坂道へ',()=>hill.area(0)]]);
  }
  function brush(a){if(active(1)&&a.growth>=3&&!work(1).finish)a.forShade=true}
  function feed(a){if(active(1)&&a.forShade&&!work(1).finish){work(1).ready=a.kind;delete a.forShade}}
  function shade(){
    const h=book.hill,k=work(1).ready;
    menu('木陰にご招待','木陰が第2段階になった後、大人の動物にブラシをかけてからごはんをあげよう。',[
      ...(k==null?[]:[[icon('grove',[5,0,1,3,4,2][k])+livestock[k].name+'を木陰へ連れていく',()=>{
        addUnique(h.guests,k);h.decor.animals=[...h.decor.animals.filter(i=>i!==k),k].slice(-2);
        complete(1,'finish','動物が木陰でくつろいでいます。');
      },false,'bringAnimal']]),['放牧場でお世話',pasture],['木陰へ',()=>hill.area(1)]]);
  }
  function actions(z){
    const w=work(z),pending=s.mail.some(m=>m.who===z&&m.garden);
    const list=[];
    if(!w.supply){
      list.push([art(1)+line('材料を届ける　−225枚',projects[z].map(([k,q])=>items[k].name+'×'+q).join(' または ')),()=>{
        if(z!==1)return choose(z,'supply',...projects[z][0]);
        menu('木陰の材料','どれか1種類だけ。必要な個数を手押し車に取り置きます。',projects[z].map(([k,q])=>[mark(k)+items[k].name+' ×'+q+'　手元 '+available(k),()=>choose(z,'supply',k,q)]));
      },false,'workSupply']);
    }
    if(!w.finish)list.push([worker(6+z)+line(['花壇を咲かせる','動物を木陰に招く','果樹園に灯りをともす'][z]+'　−225枚',
      ['採った種を植えて水やり','大人にブラシとごはん','ジャム1個と星の実の記録'][z]),[flowers,shade,()=>choose(2,'finish',9,1)][z],false,'workFinish']);
    if(!w.friend)list.push([worker(z)+line(pending?'15分以内のお返事まで進む':residents[z]+'に手伝ってもらう','お世話のお返しで最大150枚。苗と合わせて450枚まで'),()=>join(z),false,'workHelp']);
    return list;
  }
  function picture(z){
    const title=['花びらのシャワー','木陰でひと休み','星明かりの食卓'][z];
    menu(title,'<div class="reunion r'+(z+1)+'"></div><p>'+residents[z]+'と一緒に　'+work(z).photo+'</p>',[['庭へ',hill.open]]);
  }
  function render(){
    const h=book.hill;
    const z=s.cart?.z??h?.stages.findIndex((n,i)=>n===2&&(!work(i).supply||!work(i).finish||!work(i).friend));
    cart.hidden=!!tour||s.host>=0||z==null||z<0;
    if(cart.hidden)return;
    const n=waiting(),c=s.cart;
    cart.innerHTML=art(c?n===c.q?2:n?1:0:0)+line(zones[z]+'の手押し車',c?items[c.k].name+' '+n+'/'+c.q+'個　'+(n===c.q?'届けよう！':'あと'+(c.q-n)+'個'):'材料やお世話で工費を軽くする');
    cart.onclick=c?openCart:()=>hill.area(z);
  }
  return {prepare,bill,payment,render,actions,arrive,canHelp,brush,feed,wanted,picture};
})();
