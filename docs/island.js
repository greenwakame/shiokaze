'use strict';
// The calendar and the island sky use Japan time. Crop timers use the player-controlled clock.
const island = (() => {
  const root=document.documentElement;
  const sky=document.getElementById('sky');
  const sound=document.getElementById('sound');
  const air=document.getElementById('air');
  const names={morning:'朝',day:'昼',evening:'夕焼け',night:'夜'};
  const seasons=[
    {name:'黄金トマト',minutes:45,price:12,value:11},
    {name:'島なす',minutes:75,price:16,value:14},
    {name:'潮かぼちゃ',minutes:120,price:18,value:18}
  ];
  const weather=['晴れ','小雨','うす曇り','海風'];
  const quests=[
    {title:'自分の畑で30個収穫しよう',type:'all',target:30,unit:'個'},
    {title:'今日の野菜を6個収穫しよう',type:'special',target:6,unit:'個'},
    {title:'売り上げ240枚を目指そう',type:'sales',target:240,unit:'枚'},
    {title:'自分の畑で36個収穫しよう',type:'all',target:36,unit:'個'},
    {title:'今日の野菜を9個収穫しよう',type:'special',target:9,unit:'個'}
  ];
  const waves=new Audio(), birds=new Audio(), harvest=new Audio();
  for(const track of [waves,birds,harvest]) track.preload='none';
  waves.src='waves.mp3';birds.src='birds.mp3';harvest.src='harvest.mp3';
  const win=new Audio();
  win.preload='none';win.src='victory.mp3';win.volume=.34;
  function fanfare(){if(enabled&&!document.hidden){win.currentTime=0;play(win)}}
  waves.loop=true;
  waves.volume=.48; birds.volume=.62;harvest.volume=.34;
  let enabled=false,birdTimer;
  function play(audio) {
    audio.play().catch(error=>{
      if(error.name==='AbortError'||!enabled||document.hidden) return;
      enabled=false;
      listen();
      sound.textContent='音を再試行';
    });
  }
  function chirp(){
    clearTimeout(birdTimer);
    if(!enabled||document.hidden||root.dataset.sky==='night') return;
    birds.currentTime=0;
    play(birds);
    birdTimer=setTimeout(chirp,16000+Math.random()*16000);
  }
  function listen(){
    sound.textContent=enabled?'音を消す':'音を出す';
    sound.setAttribute('aria-pressed',enabled);
    clearTimeout(birdTimer);
    if(!enabled||document.hidden){
      for(const track of [waves,birds,harvest,win]) track.pause();
      return;
    }
    play(waves);
    chirp();
  }
  sound.onclick=()=>{enabled=!enabled;listen()};
  function pick(){
    if(enabled&&!document.hidden) {
      harvest.currentTime=0;
      play(harvest);
    }
  }
  function light(){
    const hour=new Date(Date.now()+9*3600000).getUTCHours();
    const auto=hour<5||hour>=19?'night':hour<10?'morning':hour<16?'day':'evening';
    sky.options[0].textContent='自動・'+names[auto];
    const phase=sky.value==='auto'?auto:sky.value;
    if(root.dataset.sky===phase) return;
    root.dataset.sky=phase;
    if(phase==='night') birds.pause();
    else chirp();
  }
  sky.onchange=light;
  document.addEventListener('visibilitychange',()=>{light();listen()});
  setInterval(light,60000);
  light();
  const scenery=document.querySelector('.field');
  for(const [x,y,w] of [[0,32,6],[29,33,4],[63,32,5],[95,32,6],[31,64,5],[96,65,4],[1,99,6],[62,99,6],[94,99,7]]){
    const leaf=document.createElement('i');
    leaf.className='actor grass';
    leaf.setAttribute('aria-hidden','true');
    leaf.style.cssText='left:'+x+'%;bottom:'+(100-y)+'%;width:'+w+'%;animation-delay:-'+x*.135+'s';
    scenery.append(leaf);
  }
  for(let i=0;i<48;i++) {
    const mote=document.createElement('i');
    mote.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*6+'s';
    air.append(mote);
  }
  function calendar(day){
    const serial=Math.floor(Date.parse(day+'T00:00:00Z')/86400000);
    const index=serial%3;
    const climate=serial%4;
    const quest=quests[serial%quests.length];
    const crop={...seasons[index],index,tile:4};
    root.dataset.weather=['sun','rain','cloud','wind'][climate];
    document.getElementById('weather').textContent=day.slice(5).replace('-','/')+'　'+weather[climate];
    document.getElementById('season').textContent='今日の野菜 '+crop.name;
    document.getElementById('task').textContent=quest.title.replace('今日の野菜',crop.name);
    document.getElementById('goal').max=quest.target;
    return {crop,quest};
  }
  return {calendar,pick,seasons,fanfare};
})();
