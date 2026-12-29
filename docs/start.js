'use strict';
el('home').onclick=()=>travel(-1);
el('visit').onclick=visit;
el('all').onclick=()=>s.host<0?harvest(s.mine.map((_,i)=>i)):travel(-1);
el('mail').onclick=()=>show(advance(15));
el('next').onclick=()=>show(advance(Math.min(...upcoming())-s.now));
el('sell').onclick=sell;
el('port').onclick=port;setInterval(updateDusk,30000);
el('album').onclick=album;
el('build').onclick=buildShop;
el('play').onclick=playground;
el('feast').onclick=festival;
el('trade').onclick=trade;
el('event').onclick=happenings;
el('breed').onclick=breed;
el('sheet').addEventListener('close',()=>{
  if(!el('sheet').open&&onClose){onClose();onClose=null}
});
el('reset').onclick=()=>menu('今日の畑をやり直しますか？','畑・コイン・施設は最初に戻ります。図鑑、記録、装飾は残ります。',[
  ['最初から遊ぶ',()=>{loadDay(true);finish('畑を最初の状態に戻しました。')}]
]);
function reconcile(){
  if(s.day!==today()){
    closeMenu();loadDay();show('新しい一日です。今日は'+items[4].name+'が入荷しました。');
    return true;
  }
  if(el('sheet').open)return false;
  const minutes=Math.floor((Date.now()-s.last)/60000);
  if(minutes>0){
    s.last+=minutes*60000;
    const msg=advance(minutes);
    if(minutes>=10&&s.market)tending.welcome(minutes);
    show(msg);
  }
  return false;
}
document.addEventListener('click',e=>{
  if(s.day!==today()&&reconcile()){e.preventDefault();e.stopImmediatePropagation()}
},true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)reconcile()});
window.addEventListener('pageshow',reconcile);
window.addEventListener('storage',e=>{
  if(e.key===key){closeMenu();loadDay();show('別のタブの状態を反映しました。',false)}
});
function scheduleReset(){
  setTimeout(()=>{reconcile();scheduleReset()},86400000-(Date.now()+9*3600000)%86400000);
}
const resumed=loadDay();
show(resumed?'おかえりなさい。今日の続きから遊べます。':'赤い「収穫」を押してみよう。島の注文に取り置いた品は売らずに残せます。');
reconcile();
scheduleReset();
setInterval(()=>{if(!document.hidden)reconcile()},10000);
