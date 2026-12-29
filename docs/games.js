'use strict';
const beach=i=>'<i class="icon beach" style="background-position:'+i%2*100+'% '+Math.floor(i/2)*100+'%"></i>';
function grid(n,cells){
  el('board').style.setProperty('--cols',n);
  el('board').replaceChildren(...cells.map(([label,click,cls,alt],i)=>{
    const b=document.createElement('button');b.innerHTML=label;b.className=cls||'';
    b.disabled=!click;b.onclick=click;b.setAttribute('aria-label',alt||b.textContent||String(i+1));return b;
  }));
}
const roll=n=>Math.floor(Math.random()*n);
const cellsOf=(size,fn)=>Array.from({length:size},(_,i)=>fn(i));
function boardGame(r,text,actions=[],cleanup=null){
  menu(r.title,text+'<p id="hint" role="status"></p><div id="board"></div>',actions,false,cleanup);
}
// Both the route planner and the player use these transitions, including wait and tide.
function routeMap(n,date,accessible=false){
  const w=n===1?3:n<4?4:n<11?5:6;
  const start=w*(w-1),end=w*w-1;
  const houses=[0,w-1,end].slice(0,Math.min(3,n));
  const river=Math.floor(w/2);
  const pass=n>=6?start+1:-1;
  const portals=n>=7&&n%3!==2?[w+1,end-w-1]:[];
  const seed=n===61?dayId(date):n;
  const bridge=i=>n>=4&&i%w===river;
  const crossings=[seed%w,(seed+2)%w];
  if(n>10){
    // The lighthouse district moves the recipients along the two banks.
    const route=n===61?Math.imul(seed,2654435761)>>>0:n-11;
    houses[0]=w*(route%3);
    houses[1]=w-1+w*(Math.floor(route/3)%4);
    crossings[0]=1+Math.floor(route/12)%4;
    crossings[1]=(crossings[0]+(route%2?3:2))%w;
  }
  const blocked=new Set();
  for(let i=0;i<=end;i++){
    const row=Math.floor(i/w),col=i%w;
    if(bridge(i)&&!crossings.includes(row))blocked.add(i);
    // Keep a bank open along each side of the river and the outer ring connected.
    if(n>=3&&row&&row<w-1&&col&&col<w-1&&!bridge(i)&&!portals.includes(i)
      &&(n===3||((col===1||col===w-2)&&row!==crossings[0]&&(seed+i*7)%5<3)))blocked.add(i);
  }
  if(n===3){blocked.delete(5);blocked.delete(9);blocked.add(8)}
  if(n>=21)for(let row=0;row<w;row++){
    blocked.delete(row*w+1);
    if(accessible||row===w-2)blocked.delete(row*w+w-2);
  }
  const open=t=>n<5||t%4<2;
  const gates=n>=8?[w*(1+seed%(w-2))].filter(i=>!houses.includes(i)):[];
  if(n>=9)gates.push(end-1);
  // New districts share the same legal moves with the shortest-path solver.
  const ice=n>=21?1:-1, slope=n>=26?end-w:-1;
  const pair=n>=41&&n<=50;
  const order=n>=31?(seed%2?[0,2,1]:[1,0,2]):null;
  if(slope!==-1&&houses[1]===slope)houses[1]=w-1;
  const initial={pos:start,t:0,mask:0,pal:pair?end-1:-1,dog:0};
  const complete=a=>(a.mask&7)===(1<<houses.length)-1;
  function moves({pos,t,mask,pal,dog}){
    const choices=[pos-w,pos+w,pos-1,pos+1,pos],list=[];
    function valid(i){
      return i>=0&&i<=end&&!blocked.has(i)&&(!bridge(i)||open(t))&&(!gates.includes(i)||t%2===0)
        &&(i!==end||pass===-1||(mask&8))&&(i!==slope||pos===end||pos===i);
    }
    for(const i of choices){
      if(Math.abs(pos%w-i%w)>1||i!==pos&&!valid(i))continue;
      let next=i;
      if(i===ice&&pos!==i){
        const slide=i+(i-pos);
        if(valid(slide)&&Math.abs(slide%w-i%w)<=1)next=slide;
      }
      if(portals.includes(next)&&pos!==next)next=portals[1-portals.indexOf(next)];
      const h=houses.indexOf(next);
      const due=!order||h===order.find(k=>!(mask&(1<<k)));
      const delivered=h>=0&&due&&(!pair||dog===Number(h===1));
      list.push({pos:next,pal,dog,t:t+1,mask:mask|(delivered?1<<h:0)|(next===pass?8:0),i});
    }
    if(pair)list.push({pos:pal,pal:pos,dog:1-dog,t:t+1,mask,i:-2});
    return list;
  }
  const queue=[initial],visited=new Set();
  for(let j=0;j<queue.length;j++){
    const a=queue[j];
    if(complete(a))return {w,houses,bridge,blocked,open,pass,portals,gates,moves,initial,complete,best:a.t,pair,ice,slope,order};
    const key=[a.pos,a.t%4,a.mask,a.pal,a.dog].join('-');
    if(visited.has(key))continue;
    visited.add(key);queue.push(...moves(a));
  }
  if(!accessible)return routeMap(n,date,true);
  throw Error('配達ルートなし '+seed);
}
function delivery(r){
  const {n}=r,m=routeMap(n,s.day);
  let state=m.initial;
  const rules=[district(n),'緑のマスを押して'+m.houses.length+'軒に配達',n>=4?'青は橋。≈ は川':'',n>=5?'満潮なら待とう':'',m.pass>=0?'鍵を取って右下へ':'',m.portals.length?'渦どうしはワープ':'',m.gates.length?'柵は1手ごとに開閉':'',n>=21?'氷は進行方向へ1マス滑る':'',n>=26?'↑は下からだけ入れる':'',m.pair?'ソラだけ白い犬が担当':''].filter(Boolean);
  boardGame(r,rules.join('。'),[...(n>=5?[['その場で1手待つ',()=>step(m.moves(state).find(a=>a.i===state.pos))]]:[]),...(m.pair?[['もう1匹に交代（1手）',()=>step(m.moves(state).at(-1))]]:[]),['出発点からやり直す',()=>delivery(r)]]);
  if(n>10)el('board').classList.add('lighthouse');
  function step(a){
    state=a;
    if(m.complete(a))return result(r,'配達完了！',a.t+'手でお届け。最短は'+m.best+'手。',grade(a.t,m.best,3),a.t);
    draw();
  }
  function draw(){
    const {mask,pos,t}=state,possible=m.moves(state);
    el('hint').textContent=t+'手 ／ 最短 '+m.best+'手'+(n>=5?'　'+(m.open(t)?'干潮':'満潮')+' あと'+(2-t%2)+'手':'');
    if(m.order)el('hint').textContent+=' ／ 次は'+residents[m.order.find(k=>!(mask&(1<<k)))];
    if(m.pair)el('hint').textContent+=state.dog?' ／ 白い犬':' ／ パグ';
    grid(m.w,cellsOf(m.w*m.w,i=>{
      const move=possible.find(a=>a.i===i&&i!==pos),h=m.houses.indexOf(i);
      const art=pos===i?(state.dog?icon('villagers',6):icon('puppy',petPose())):m.blocked.has(i)?m.bridge(i)?'≈':'⛰':
        h>=0?mask&(1<<h)?'✓':h===2&&m.pass>=0&&!(mask&8)?'錠':icon('friends',h):
        i===m.ice?'氷':i===m.slope?'↑':i===m.pass&&!(mask&8)?'鍵':m.portals.includes(i)?'渦':m.gates.includes(i)?t%2?'柵':'開':m.bridge(i)?m.open(t)?'橋':'潮':'·';
      return [art+(i===state.pal?'<sup>相棒</sup>':''),move?()=>step(move):null,(m.bridge(i)?'water ':'')+(move?'possible':''),(i+1)+' '+(pos===i?'パグ':h>=0?residents[h]:art)];
    }));
  }
  draw();
}
function counter(r){
  const pool=cellsOf(3+r.n,i=>i);
  let round=1,order,at,reviews=0;
  function serve(review=false){
    if(!review)order=cellsOf(Math.min(7,r.n+Math.ceil(round/2)),()=>roll(pool.length));
    at=0;
    menu(r.title,who((round-1)%3)+'の注文　'+round+' / '+(r.n+1)+'件<div class="queue">'+order.map(mark).join('')+'</div>'+order.map(k=>items[k].name).join(' → '),[['覚えた！',pack]]);
  }
  function pack(){
    boardGame(r,'左から順に詰めよう。',[['注文を見直す',()=>{reviews++;serve(true)}]]);
    function draw(){
      el('hint').textContent=(at+1)+'個目 / '+order.length+(r.practice?'　'+items[order[at]].name+'を押そう':'');
      grid(3,pool.map(k=>[mark(k),()=>{
        if(k!==order[at]){
          if(r.practice){el('hint').textContent='光る'+items[order[at]].name+'を選ぼう';return}
          reviews++;
          return menu('この注文をもう一度',(at+1)+'個目は'+items[order[at]].name+'。前のお客さんの分は完了済みです。',[['この注文を確認する',()=>serve(true)],['遊び方へ',()=>guideGame(2,r.n)]]);
        }
        if(++at<order.length)return draw();
        if(round++<=r.n)return serve();
        result(r,'完売御礼！',(round-1)+'件完了。見直し '+reviews+'回。',grade(reviews,0,1),reviews,'回見直し');
      },r.practice&&k===order[at]?'possible':'',items[k].name]));
    }
    draw();
  }
  serve();
}
function searchBoard(r,hen){
  const n=r.n,w=3+Math.floor(n/2),total=hen?1:Math.ceil(n/2);
  const hidden=new Set(),dug=new Set();
  while(hidden.size<total)hidden.add(roll(w*w));
  const distance=(i,j)=>[Math.abs(i%w-j%w),Math.abs(Math.floor(i/w)-Math.floor(j/w))];
  function clue(i){
    if(hen){const [x,y]=distance(i,[...hidden][0]);return x+y}
    return [...hidden].filter(j=>Math.max(...distance(i,j))===1).length;
  }
  boardGame(r,games[r.id][1]);
  function draw(){
    const count=[...hidden].filter(k=>dug.has(k)).length;
    const goal=hen?n+2:3*n+2;
    if(count===total){
      r.image=hen?icon('actors',1):beach(1);
      return result(r,hen?'小屋に戻ったよ！':'宝箱を発見！',dug.size+'手で発見！',grade(dug.size,goal,hen?2:4),dug.size);
    }
    el('hint').textContent=dug.size+'手 ／ ★★★は'+goal+'手以内'+(hen?'':'　'+count+' / '+total+'箱');
    grid(w,cellsOf(w*w,i=>[dug.has(i)?hidden.has(i)?beach(1):String(clue(i)):hen?icon('actors',8):beach(2),dug.has(i)?null:()=>{dug.add(i);draw()},r.practice&&hidden.has(i)&&dug.size>=2?'possible':'',(i+1)+'番 '+(dug.has(i)?hidden.has(i)?'宝箱':clue(i):hen?'草':'貝')]));
  }
  draw();
}
function hideHen(r){searchBoard(r,true)}
function treasure(r){searchBoard(r,false)}
function memory(r){
  const pairs=2+r.n,tiles=cellsOf(pairs*2,i=>i%pairs);
  for(let i=tiles.length-1;i>0;i--){const j=roll(i+1);[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
  const found=new Set();let pair=[],tries=0,combo=0,peak=0;
  boardGame(r,'同じ絵を2枚めくろう。違う絵は次を押すと裏返るよ。');
  function draw(){
    el('hint').textContent=tries+'手 ／ '+found.size/2+'組 ／ 全'+pairs+'組 ・ '+combo+'連続';
    grid(pairs===3?3:pairs===5?5:4,tiles.map((k,i)=>{
      const open=found.has(i)||pair.includes(i);
      return [open?(k===pairs-1&&r.n>=3?icon('keepsakes',8):mark(k)):'？',found.has(i)||pair.length===1&&open?null:()=>{
        if(pair.length===2)pair=[];
        pair.push(i);
        if(pair.length===2){
          tries++;
          if(tiles[pair[0]]===tiles[pair[1]]){peak=Math.max(peak,++combo);pair.forEach(j=>found.add(j));pair=[]}else combo=0;
          if(found.size===tiles.length)return result(r,'全部そろった！',tries+'手で完成！ 最長 '+peak+'連続',grade(tries,2*pairs,3),tries);
        }
        draw();
      },r.practice&&pair.length===1&&tiles[pair[0]]===k?'possible':'',(i+1)+'番'+(open?(k===pairs-1&&r.n>=3?'黄金の卵':items[k].name):'')];
    }));
  }
  draw();
}
function challenge(r){
  const target=[[4,4,0],[8,8,4],[12,8,4],[20,12,4],[24,16,12]][r.n-1];
  const field=Array(6).fill(null),qty=[0,0,0];
  // With long crops first, even stage 5 fits within the 240-minute strawberry cycle.
  const optimal=[90,240,240,240,240][r.n-1];
  let minutes=0;
  function draw(){
    if(qty.every((v,k)=>v>=target[k]))return result(r,'満載で出航！',minutes+'分で達成。最短 '+optimal+'分。',grade(minutes,optimal,90),minutes,'分');
    const planted=field.filter(Boolean);
    const text=target.map((v,k)=>v?basics[k].name+' '+qty[k]+'/'+v:'').filter(Boolean).join(' ／ ');
    menu(r.title,'1区画で4個。＋で同時にまこう。<p class="notice">'+text+'</p>'+minutes+'分経過 ／ 最短 '+optimal+'分<div id="board"></div>',[
      ['次の収穫まで進む',()=>{
        minutes=Math.min(...planted.map(p=>p.ready));
        field.forEach((p,i)=>{if(p&&p.ready<=minutes){qty[p.kind]+=4;field[i]=null}});draw();
      },!planted.length],['やり直す',()=>challenge(r)]
    ]);
    grid(3,field.map((p,i)=>[p?mark(p.kind)+(p.ready-minutes)+'分':'＋',p?null:()=>menu('種を選ぶ',text,[
      ...basics.slice(0,3).map((c,k)=>[mark(k)+c.name+' ／ '+c.minutes+'分',()=>{field[i]=plot(k,minutes+c.minutes);draw()},qty[k]+field.filter(p=>p?.kind===k).length*4>=target[k]]),['戻る',draw]
    ])]));
  }
  draw();
}
function sortProduce(r){
  const bins=['野菜','果物','加工品','畜産物'],groups=[[0,1,3,4,6,7],[2,5,12],[9,11],[8,10]];
  const choices=Math.min(r.n+1,4),total=4+2*r.n;
  let n=0,score=0,tip='',chain=0;
  function serve(){
    const group=roll(choices),pool=groups[group],k=pool[roll(pool.length)];
    menu(r.title,games[8][1]+'<div class="sample">'+mark(k)+items[k].name+'</div><p id="hint">'+tip+(n+1)+' / '+total+'　正解 '+score+'個</p>',bins.slice(0,choices).map((title,i)=>[title,()=>{
      tip='';
      if(group===i){score++;chain++;if(chain>=3)tip=chain+'連続！ '}
      else{
        chain=0;
        tip=items[k].name+'は「'+bins[group]+'」だよ。';
        if(r.practice){el('hint').textContent=tip;return}
      }
      n++;
      if(n-score>=3)return result(r,'仕分けをおさらい',tip+' 卵と牛乳は畜産物だよ。');
      if(n<total)serve();
      else result(r,'仕分け完了',score+' / '+total+' 個正解。'+tip,grade(total-score,0,1),score,'個',true);
    },false,r.practice&&i===group?'selected':'']));
  }
  serve();
}
function moles(r){
  let timer,round=0,score=0;
  const total=4+2*r.n;
  boardGame(r,'モグラだけをタップ！ '+(r.practice?'動くまでゆっくり選べるよ。':'鶏を押すと1点減点。'),[],()=>clearTimeout(timer));
  function appear(){
    clearTimeout(timer);
    if(++round>total)return result(r,score>=total/2?'畑を守った！':'あと少し！',score+' / '+total+'点。半分以上を目指そう。',score===total?3:score>=total*.8?2:score>=total/2?1:0,score,'点',true);
    const right=roll(9),hen=(right+1+roll(8))%9;
    el('hint').textContent=round+' / '+total+'　得点 '+score;
    grid(3,cellsOf(9,i=>[i===right?beach(0):i===hen?icon('actors',1):'·',()=>{
      if(i===right)score++;
      else if(r.practice){el('hint').textContent='緑の枠がモグラだよ。';return}
      else if(i===hen)score=Math.max(0,score-1);
      appear();
    },r.practice&&i===right?'possible':'',i===right?'モグラ':i===hen?'ニワトリ':'土']));
    if(!r.practice)timer=setTimeout(appear,2300-240*r.n);
  }
  appear();
}
function runner(r){
  let handle,prev=performance.now(),x=106,jump=0,score=0,miss=0,elapsed=0;
  let combo=0,peak=0;
  const goal=2+r.n*2,speed=30+r.n*10,marker=23+speed*(.36-r.n*.01);
  const leap=()=>{if(!jump)jump=.001};
  const keyboard=e=>{if(e.code==='Space'&&!e.repeat){e.preventDefault();leap()}};
  menu(r.title,'<div class="track" style="--line-x:'+marker+'%"><i class="pup"></i>'+beach(3)+'</div><p id="hint">丸太が点線に来たらジャンプ！</p>',[['ジャンプ',leap,false,'primary']],false,()=>{
    cancelAnimationFrame(handle);document.removeEventListener('keydown',keyboard);
  });
  document.addEventListener('keydown',keyboard);
  const dog=document.querySelector('.track .pup'),log=document.querySelector('.track .beach');
  function run(t){
    const dt=Math.max(0,Math.min((t-prev)/1000,.05));prev=t;
    if(!document.hidden){
      const slow=miss===1&&x<marker+16&&x>marker-6&&!jump;
      x-=dt*speed*(slow ? .52 : 1);elapsed+=dt;
      if(!jump&&x<marker+4&&x>marker-9)el('hint').textContent='今だ！ ジャンプ！ '+score+' / '+goal;
      if(jump)jump+=dt;
      if(jump>.86)jump=0;
      if(r.practice&&!jump&&x<=marker&&x>23){x=marker;el('hint').textContent='今だ！ ジャンプしよう。'+score+' / '+goal}
      const height=4*(jump/.86)*(1-jump/.86)*26;
      const pose=Math.floor(elapsed*10)%6;
      dog.style.backgroundPosition=pose%3*50+'% '+(pose<3?13:88)+'%';
      dog.style.bottom=(8+height*2)+'%';log.style.left=x+'%';
      if(x<23&&x>6&&height<5){
        if(!r.practice&&++miss===3)return result(r,'浜辺でひと休み',score+'本成功。丸太の先が点線に重なった瞬間に飛ぼう。');
        x=106;jump=0;combo=0;el('hint').textContent='もう一度！　残り '+(3-miss)+'回';
      }
      if(x< -15){
        peak=Math.max(peak,++combo);if(++score===goal)return result(r,'浜辺を走破！',score+'本成功！ 最長'+peak+'連続 ・ ミス '+miss+'回。',3-miss,miss,'回ミス');
        x=102+roll(30);el('hint').textContent=score+' / '+goal+' 本　'+combo+'連続';
      }
    }
    handle=requestAnimationFrame(run);
  }
  handle=requestAnimationFrame(run);
}
