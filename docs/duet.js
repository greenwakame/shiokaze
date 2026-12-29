'use strict';
// Durable discoveries, delivery receipts and themed invitations live with the hill.
// Active care, the stop request and the selected parcel live with today's crops.
function makeDuets({album,pairs,owner,label,names,returns,art,choices,tag,frame,snapshot,open,home,refresh}){
  const source=[1,2,2,0,0,1],gifts=['押し花','足跡スタンプ','料理かご'];
  const titles=['蝶の花渡り','真珠をくわえた小鳥','泥んこ遊び','畑まで続く足跡','二皿の食卓','ジャム瓶の星'];
  const presents=['花畑の獣道','木の実のお届け','子ぶたのピクニック','花飾りの親子','押し花のテーブル','光の足跡'];
  const themes=['花びらの行列','どうぶつの遠足','星空の食卓','みんなの記念撮影'];
  const hints=['赤かぶを先に摘み、その跡に浜の花をまいて水やり','いちごに白い蝶を使い、真珠いちごを育てる','放牧場の豚をブラッシング','先に赤かぶを摘み、うさぎにごはん','トマトを先に摘み、同じ株の二番果を収穫','いちごを先に摘み、加工所でジャムを仕込む'];
  const first=[0,14,0,0,1,2];
  const has=(k,i)=>album()[k].includes(i);
  const animal=k=>s.fair.animals.find(a=>a.kind===k);
  const keys=['seen','thanks','fields','gifts'];
  const count=i=>keys.filter(k=>has(k,i)).length;
  const score=()=>keys.reduce((n,k)=>n+album()[k].length,0);
  const sender=i=>residents[source[i]]+'の'+gifts[source[i]];
  const awaiting=i=>s.mail.some(m=>m.parcel===i);
  const badgeArt=j=>'<i class="duetToken" aria-hidden="true" style="--col:'+j+'"></i>';
  const image=(i,gift=false)=>'<span class="bookArt '+(gift?'giftArt':'')+'" style="background-position:'+i%3*50+'% '+(i>2?100:0)+'%"></span>';
  const face=(i,kind)=>kind==='fields'?image(i):kind==='gifts'?image(i,true):art(i);
  function init(){
    const a=album();
    a.fields??=[];a.gifts??=[];a.readyGifts??=[];a.savedCare??=[];
    a.invites??=[0,0,0,0];a.played??=[];
    // Only the parcel survives a day change. Do not reproduce the neighbor's other rewards.
    a.inTransit??=[];
    for(const i of [...a.inTransit]){
      if(!awaiting(i))s.mail.push({parcel:i,at:s.now+15,who:owner(i),pot:true,parcelOnly:true});
    }
    if(s.duet){
      const d=s.duet;
      prepare(d);
      const plant=s.mine[d.slot];
      if(d.i===0&&d.first===0&&plant?.kind===14&&plant.hill==null&&plant.water)d.tended=true;
    }
  }
  function prepare(d){
    d.again??=has('seen',d.i);
    d.gift??=d.again&&has('readyGifts',d.i)&&!has('gifts',d.i);
  }
  function theme(group){
    const ids=group.map(owner);
    return [0,1,2].find(z=>ids.filter(v=>v===z).length===2)??3;
  }
  function stamp(i){
    const a=album();
    if(a.round.includes(i))return '同じ組は1回まで';
    if(a.round.length===2)return '次は'+themes[theme([...a.round,i])];
    return '';
  }
  function round(){
    const a=album();
    return '<div class="stampLine">'+badgeArt(3)+'<span>招待状 '+a.round.length+'/3　'+(a.round.map(i=>names[i]).join('・')||'違う3組を育てよう')+'</span></div>';
  }
  function issue(group){
    const a=album(),t=theme(group);
    a.invites[t]++;a.tickets++;
    return themes[t];
  }
  const common=()=>album().tickets-album().invites.reduce((x,y)=>x+y,0);
  const preferred=()=>Math.max(0,album().invites.findIndex(n=>n>0));
  const available=t=>album().invites[t]>0||common()>0;
  function use(t){
    const a=album();
    if(!available(t))return false;
    if(a.invites[t])a.invites[t]--;
    a.tickets--;addUnique(a.played,t);return true;
  }
  function themeArt(t){
    if(t==null)return '';
    const pieces=[[art(0),art(1),badgeArt(0)],[art(2),art(3),badgeArt(1)],[art(4),art(5),badgeArt(2)],residents.map((_,j)=>icon('villagers',j))][t];
    return '<span class="procession celebration'+t+'">'+pieces.map((x,j)=>'<span class="march step'+j+'">'+x+'</span>').join('')+'</span>';
  }
  function send(z){
    const i=s.parcel;
    if(i==null||owner(i)!==z||awaiting(i)||has('readyGifts',i)||has('gifts',i))return;
    addUnique(album().inTransit,i);delete s.parcel;return i;
  }
  function arrive(m){
    if(m.parcel==null)return;
    album().inTransit=album().inTransit.filter(v=>v!==m.parcel);
    if(has('gifts',m.parcel))return;
    addUnique(album().readyGifts,m.parcel);
    letter(sender(m.parcel)+'が届いたよ！ 今度は'+label(m.parcel)+'を育てよう。');
  }
  function relay(){
    const a=album();
    menu('ご近所の贈り物','お返しを1つ見た住人から小物を借りられます。届け先を選び、相手の苗に水か貝がらを。15分後に返事が届いたら、対応する組をもう一度育てよう。<p>苗が全部実っていたら、おすそ分けをもらって15分進めよう。</p>',[
      ...pairs.map((_,i)=>{
        const from=source[i],to=owner(i),ok=a.thanks.some(x=>owner(x)===from);
        const locked=has('gifts',i)?'お届け済み':has('readyGifts',i)?'受取済み ・ '+label(i)+'を育てよう':awaiting(i)?'返事を待っています':!ok?residents[from]+'のお返しを図鑑で集めよう':!has('seen',i)?names[i]+'に出会おう':'';
        return [badgeArt(from)+line(sender(i)+' → '+residents[to],locked||names[i]+' ・ 苗を手伝いに行く'),()=>{
          s.parcel=i;travel(to);
        },!!locked,'sendGift'];
      }),['図鑑へ',guide],home
    ]);
  }
  function observe(d,picked){
    const i=d.i;
    prepare(d);
    if(!d.again)return;
    const fresh=picked.filter(p=>p.duet===i);
    if(i===1&&fresh.some(p=>p.kind===2&&p.water&&p.fly))d.tended=true;
    if(d.slot!=null){
      const p=s.mine[d.slot];
      if(i===0&&p?.kind===14&&p.hill==null&&p.water)d.tended=true;
      if(i===4&&p?.kind===1&&p.second&&picked.includes(p))d.tended=true;
    }
    if(!d.done&&fresh.length===1&&fresh[0].kind===first[i]){
      d.first=first[i];d.slot=s.mine.indexOf(fresh[0]);delete d.stop;
    }
  }
  function record(d){
    const a=album(),i=d.i;
    a.last=i;a.pose=null;
    if(!d.again)return a.seen.length===6?'みんなに会えた！ 次は畑の暮らしへ':'';
    if(d.gift&&has('readyGifts',i)){
      a.readyGifts=a.readyGifts.filter(v=>v!==i);addUnique(a.gifts,i);a.pose='gifts';
      if(d.tended&&!has('fields',i))addUnique(a.savedCare,i);
    }else if((d.tended||has('savedCare',i))&&!has('fields',i)){
      a.savedCare=a.savedCare.filter(v=>v!==i);addUnique(a.fields,i);a.pose='fields';
    }
    if(!a.pose)return '';
    const note=(a.pose==='fields'?titles:presents)[i];
    if(score()===24)badge('丘の語り部');
    return '図鑑に「'+note+'」を記録！'+(has('savedCare',i)?' お世話も記録。次の収穫で絵になります。':'');
  }
  function restriction(i){
    const pig=animal(3),rabbit=animal(4);
    return [level(s)<3?'浜の花はLv.3から':'',!s.flies?'ソラの苗に水やりで白い蝶をもらおう':'',
      !pig?'放牧場で豚を迎えよう':!pig.brush?'豚にごはんをあげるとブラシが使えます':'',
      !rabbit?'放牧場でうさぎを迎えよう':rabbit.at>s.now?'次のごはんまで'+(rabbit.at-s.now)+'分':'',
      s.garden.picked===s.boat?'二番果は使用済み。トマトとパインを各1個飾ってもOK':'',
      !s.built.includes(1)?'加工所を建てよう':s.jobs[1]!=null?'先に加工所の品を受け取ろう':''][i];
  }
  function why(i){
    if(has('readyGifts',i))return sender(i)+'を使って'+presents[i]+'へ';
    if(has('savedCare',i))return 'お世話は記録済み。水やりして収穫しよう';
    const text=hints[i]+(restriction(i)?' ・ '+restriction(i):'');
    return text+' ・ '+items[first[i]].minutes+'分で'+items[first[i]].name;
  }
  // Neither discovery count nor invitation progress decides the first two suggestions.
  function rank(i){
    const a=album();
    return (a.pin===i?-20:0)+(has('readyGifts',i)?-10:0)+(restriction(i)?4:0)+(a.last===i?2:0);
  }
  function arrange(list){
    const order=list.slice().sort((x,y)=>rank(x.i)-rank(y.i)||items[first[x.i]].minutes-items[first[y.i]].minutes);
    if(order.length>2){
      const i=order[0].i;
      const j=order.findIndex(v=>owner(v.i)!==owner(i)&&first[v.i]!==first[i]&&!restriction(v.i));
      if(j>1&&rank(order[1].i)>=0)order.splice(1,0,...order.splice(j,1));
    }
    return order;
  }
  function postcard(t){
    return '<span class="duetPostcard" style="background-position:'+t%2*100+'% '+(t>1?100:0)+'%"></span>';
  }
  function keepsakes(){
    const a=album();
    menu('丘の思い出　'+a.played.length+'/4',(score()===24?'<img class="storyDone" src="storybook.webp" alt="夕暮れの丘で図鑑を囲む動物たち"><b>24場面達成 ・ 丘の語り部</b>':'図鑑24場面で記念の一枚が届きます。')+
      '<p>庭びらきを開くと絵はがきが届きます。無料のお茶会でも集められます。</p>',[
        ...themes.map((name,t)=>[(a.played.includes(t)?postcard(t):badgeArt(3))+line(name,t===3?'3人から1組ずつ':residents[t]+'の2組と、ほかの住人の1組'),()=>menu(name,postcard(t),[['絵はがきへ',keepsakes],home],true),!a.played.includes(t),'postcardView']),home
      ],true);
  }
  function guide(){
    menu('ふた株の見開き図鑑　'+score()+'/24','ふた株に水やりして収穫。手まきでも、一括収穫でも大丈夫。組を選ぶと続きの育て方が分かります。'+round(),[
      ...(score()===24?[['図鑑完成！ 記念の絵を見る',keepsakes,false,'storyPrize']]:[]),
      ...pairs.map((_,i)=>[art(i)+line(names[i]+'　'+count(i)+'/4',label(i)+' ・ '+(!has('seen',i)?'初':has('round',i)?'記入済':'＋1組')+(album().pin===i?' ・ 目印':'')),()=>detail(i),false,'duetInfo']),
      ['ご近所の贈り物',relay,false,'relay'],home
    ],true);
  }
  function detail(i){
    const a=album(),z=owner(i),o=choices(s.mine).find(x=>x.i===i);
    const slots=['出会い','お返し','畑の暮らし','贈り物'];
    const captions=[names[i],returns[i],titles[i],presents[i]];
    const tips=['両方に水やりして収穫',residents[z]+'の苗に水か貝。返事は15分後',has('savedCare',i)?'お世話済み。もう一度育てよう':hints[i],sender(i)+(has('readyGifts',i)?'を受取済み':'を届けよう')];
    const d={...snapshot(),last:i,tier:0,zone:z,guest:z,pose:null};
    const pics=keys.map((k,j)=>{
      if(!has(k,i))return '<div class="blankLeaf"><b>'+slots[j]+'</b><small>'+tips[j]+'</small></div>';
      const pic=j<2?frame({...d,thanks:!!j}):image(i,j===3);
      return '<button class="leaf">'+pic+'<small>'+captions[j]+'</small></button>';
    });
    menu(names[i]+'　'+count(i)+'/4',label(i)+' ・ '+residents[z]+'<div class="spread">'+pics.join('')+'</div>絵を押すと拡大できます。出会いの次から、1回に1つ新しい場面を記録。'+(restriction(i)?'<p>'+restriction(i)+'</p>':''),[
      ...(o&&!s.duet?[['このふた株に印をつける',()=>{tag(o);finish('花印のふた株を育てよう。')},false,'tagDuet']]:[]),
      [a.pin===i?'目印を外す':'混植でこの組に目印を付ける',()=>{a.pin=a.pin===i?null:i;finish('混植の目印を更新しました。')},false,'pinPair'],
      ...(s.duet?.i===i||a.seen.includes(i)?[[residents[z]+'の畑へ',()=>{s.guestRequest=i;travel(z)},false,'duetVisit']]:[]),
      ['ご近所の贈り物',relay,false,'relay'],['図鑑に戻る',guide],home
    ],true);
    document.querySelectorAll('.spread>*').forEach((el,j)=>{
      if(!has(keys[j],i))return;
      el.onclick=()=>menu(captions[j],el.innerHTML,[
        ['この姿を庭に呼ぶ',()=>{a.last=i;a.pose=keys[j];refresh('庭の主役を選びました。')},false,'choosePose'],
        ['見開きへ',()=>detail(i)]
      ],true);
    });
  }
  function early(d){
    return s.mine.find(p=>p?.duet===d.i&&p.kind===first[d.i]);
  }
  function stopAt(time){
    const d=s.duet,p=d?.stop&&!d.tended&&early(d);
    return p&&p.ready>s.now?Math.min(time,p.ready):time;
  }
  function table(d){
    const qty=[[1,1],[15,1]];
    menu('二皿の食卓','二番果を使った便では、余りのトマトとパインを各1個飾れます。かごから消費します。',[
      ['2個を飾る',()=>{
        if(s.duet!==d||d.tended||!spend(s,qty))return;
        d.tended=true;finish('食卓ができました。花印の株を収穫しよう。');
      },qty.some(([k])=>!stock(s)[k]),'setPlates']
    ]);
  }
  function care(){
    const b=el('duetCare'),d=s.duet,a=album();
    b.hidden=true;b.replaceChildren();
    if(!a||tour)return;
    function set(pic,text){
      b.hidden=false;b.innerHTML=pic+'<span>'+text+'</span>';
    }
    function act(title,run,cls){
      const node=document.createElement('button');node.className=cls;node.textContent=title;node.onclick=run;b.append(node);
    }
    if(s.host>=0){
      if(s.parcel!=null&&owner(s.parcel)===s.host)set(badgeArt(source[s.parcel]),sender(s.parcel)+'を預かり中。育ちかけの苗を手伝おう。');
      return;
    }
    delete s.parcel;
    if(!d){
      if(a.last!=null&&a.pose&&['fields','gifts'].includes(a.pose)){
        set(face(a.last,a.pose),a.pose==='fields'?titles[a.last]:presents[a.last]);
        act('絵を見る',()=>detail(a.last),'seeLeaf');
      }else if(a.round.length===2)set(badgeArt(3),a.round.map(i=>names[i]).join('・')+'が集合。次の組で催しが決まります。');
      return;
    }
    const i=d.i,p=early(d),slot=s.mine.indexOf(p);
    const text=d.tended?'お世話ができました。花印を収穫しよう。':d.gift?'贈り物が届きました。'+presents[i]+'に会えるよ。':
      d.again?why(i):names[i]+' ・ 花印の両方に水やりして収穫しよう。';
    set(art(i),text);
    if(d.tended||!d.again)return;
    if(has('fields',i)&&!d.gift){
      b.children[1].textContent=names[i]+' ・ '+(has('gifts',i)?'好きな姿を図鑑から庭に呼べます。':sender(i)+'を届けて、別の姿に会おう。');
      if(!has('gifts',i))act('贈り物を見る',relay,'seeRelay');
      return;
    }
    if(i===2){
      act('豚のお世話',()=>animal(3)?animalRoom(animal(3)):pasture(),'pigCare');
    }else if(i===1){
      const berry=s.mine.find(x=>x?.duet===i&&x.kind===2);
      if(berry&&!berry.fly&&!ripe(berry))act('白い蝶を使う',breed,'berryCare');
    }else if(p){
      if(ripe(p))act(items[p.kind].name+'を先に摘む',()=>touch(slot),'pickFirst');
      else if(s.market)act(d.stop?'途中停止を解除':items[p.kind].name+'で止まる',()=>{
        d.stop=!d.stop;show(d.stop?'早送りを一度止めます。':'途中停止を解除しました。');
      },'pauseCrop');
    }else if(d.first!=null){
      const replanted=s.mine[d.slot];
      if(i===0&&!replanted)act('跡地に花をまく',()=>plant(d.slot),'plantAfter');
      if(i===3)act('うさぎのお世話',()=>animal(4)?animalRoom(animal(4)):pasture(),'rabbitCare');
      if(i===4){
        const root=document.querySelector('#second .regrow');
        if(replanted?.second){
          const extra=Math.max(0,replanted.ready-s.mine.find(x=>x?.duet===i).ready);
          if(ripe(replanted))act('二番果を摘む',()=>touch(d.slot),'pickSecond');
          else b.children[1].textContent='二番果まで'+(replanted.ready-s.now)+'分'+(extra?' ・ パインより'+extra+'分後':'');
        }else if(s.garden.picked===s.boat)act('食卓に飾る',()=>table(d),'plates');
        else if(root&&s.garden.roots[d.slot]===1)act('二番果を育てる',()=>root.click(),'growSecond');
      }
      if(i===5)act('加工所へ',buildShop,'makeJam');
    }
  }
  return {postcard,keepsakes,init,prepare,send,arrive,observe,record,score,face,guide,relay,care,stopAt,themeArt,themes,available,common,preferred,use,issue,stamp,round,why,rank,arrange};
}
