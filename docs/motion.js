const motion = (() => {
  const get = id => document.getElementById(id);
  const dog = get('courier'), pug = get('pug'), toggle = get('motion');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let quiet = false;
  const stopped = () => quiet || reduce.matches;
  const coast = document.querySelector('.coast');
  for (const [x,y,delay] of [[38,45,0],[43,54,2],[55,40,3],[59,53,1.2],[71,49,1.8],[74,40,.3],[48,39,2.6]]) {
    const star = document.createElement('i');
    star.className = 'spark';
    star.style.cssText = 'left:'+x+'%;top:'+y+'%;animation-delay:-'+delay+'s';
    coast.append(star);
  }
  function particle(type, origin, dx, dy, lift, duration, delay=0) {
    const node = document.createElement('span');
    node.setAttribute('aria-hidden','true');
    node.className = 'fx '+type;
    node.style.left = origin.x+'px';
    node.style.top = origin.y+'px';
    document.body.append(node);
    const frames = Array.from({length:15},(_,i)=>{
      const t=i/14;
      return {
        transform:'translate(-50%,-50%) translate('+t*dx+'px,'+(dy*t-4*t*(1-t)*lift)+'px) scale('+(1-.45*t)+')',
        opacity:Math.min(1,(1-t)*5)
      };
    });
    const anim = node.animate(frames,{duration,delay,fill:'both',easing:'ease-in'});
    anim.onfinish = anim.oncancel = () => node.remove();
    return node;
  }
  function center(element) {
    const box = element.getBoundingClientRect();
    return {x:box.left+box.width/2,y:box.top+box.height/2};
  }
  function scatter(id,type) {
    if(stopped()) return;
    const point=center(get('land').children[id]);
    for(let j=0;j<8;j++) {
      const x=(Math.random()-.5)*80;
      particle(type,point,x,25,20+Math.random()*38,500+j*20);
    }
  }
  function collect(i,kind,index) {
    if(stopped()) return;
    const from=center(get('land').children[i]), to=center(get('count'));
    const sprite=particle('pick',from,to.x-from.x,to.y-from.y,80,610,i*35);
    if(kind===4) sprite.style.background='url(special.webp) '+index*50+'% 100% / 300% 200%';
    else sprite.style.backgroundPosition=['11% 92%','11% 45%','86% 94%','91% 43%'][kind];
    scatter(i,'pollen');
  }
  function sell() {
    if(stopped()) return;
    const from=center(get('sell')), to=center(get('coins'));
    for(let i=0;i<6;i++) particle('gold',{x:from.x+(Math.random()-.5)*80,y:from.y},to.x-from.x,to.y-from.y,35,520,55*i);
  }
  const hen=get('hen');
  let hx=75, henDir=-1, peck=0, stride=0;
  function chicken(dt){
    if(peck>0){
      peck-=dt;
      hen.style.backgroundPosition=peck%0.62>.24?'0% 50%':'50% 0%';
      if(peck<=0) henDir*=-1;
      return;
    }
    hx+=dt*henDir*3.8;
    stride+=dt;
    hen.style.left=hx+'%';
    hen.style.transform='scaleX('+(-henDir)+')';
    hen.style.backgroundPosition=[0,50,100,50][Math.floor(stride*8)%4]+'% 0%';
    if(hx<=68||hx>=78) {
      hx=Math.max(68,Math.min(78,hx));
      peck=2.4;
      get('feed').style.left=(henDir<0?hx+1:hx+8)+'%';
    }
  }
  let x=34, goal=48, resting=0, distance=0, delivering=false, previous=0, handle;
  function frame(t) {
    if(stopped() || document.hidden) return;
    const dt=Math.min(.06,(t-previous)/1000);
    previous=t;
    chicken(dt);
    if(resting>0) {
      resting-=dt;
      dog.dataset.pose=goal===48 && resting<3?'sleep':'sit';
    }
    else {
      dog.dataset.pose='walk';
      const direction=Math.sign(goal-x);
      const step=Math.min(Math.abs(goal-x),dt*(delivering?17:10));
      distance+=step;
      x+=direction*step;
      dog.style.left=x+'%';
      dog.style.transform='scaleX('+(direction||1)+')';
      const pose=Math.floor(distance/.99)%6;
      pug.style.backgroundPosition=(pose%3)*50+'% '+(pose<3?13:88)+'%';
      if(x===goal) {
        resting=delivering?2.2:goal===16?4.5:2;
        if(delivering) {
          const a=center(dog), b=center(get('post').querySelector('h2'));
          particle('letter',a,b.x-a.x,b.y-a.y,55,750).textContent='✉';
          delivering=false;
        }
        goal=goal===48?16:48;
      }
    }
    handle=requestAnimationFrame(frame);
  }
  function resume() {
    cancelAnimationFrame(handle);
    previous=performance.now();
    if(!stopped()&&!document.hidden) handle=requestAnimationFrame(frame);
  }
  toggle.onclick=()=>{
    quiet=!quiet;
    document.documentElement.classList.toggle('quiet',quiet);
    toggle.textContent=quiet?'動きを再開':'動きを止める';
    resume();
  };
  reduce.addEventListener('change',resume);
  document.addEventListener('visibilitychange',resume);
  resume();
  return {collect,sell,water:i=>scatter(i,'drop'),deliver(){
    if(stopped()) return;
    goal=48;
    delivering=true;
    resting=0;
  }};
})();
