// Run with Node. No browser storage or game files are modified.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const source=name=>fs.readFileSync(path.join(__dirname,'..','docs',name+'.js'),'utf8')
const ctx=vm.createContext({console,document:{documentElement:{dataset:{sky:'day'}}}})
vm.runInContext([source('harbor'),source('market').split('const who=')[0],source('angler'),source('games')].join('\n')+`
let seed=12027,s={day:'2026-12-27'},book={gear:[0,0,0],fish:[]}
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
const pct=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1]
function complete(useHint){
  const known=book.fish=[]
  let casts=0
  for(let spot=0;spot<4;spot++){
    const ids=species.map((v,i)=>v[0]===spot?i:-1).filter(i=>i>=0)
    for(const id of ids){
      if(known.includes(id))continue
      const phase=useHint?species[id][4]:1
      document.documentElement.dataset.sky=['morning','day','evening','night'][phase]
      book.gear=[0,useHint?species[id][3]:0,useHint&&phase===3?1:0]
      while(!known.includes(id)){
        const i=chooseFish(spot)
        casts++
        if(!known.includes(i))known.push(i)
      }
    }
  }
  return casts
}
for(const hints of [false,true]){
 const trials=Array.from({length:1000},()=>complete(hints))
 console.log('casts',hints,'p10/50/90',...[.1,.5,.9].map(q=>pct(trials,q)))
}
for(let n=1;n<=5;n++){
 const total=Array.from({length:n+1},(_,j)=>Math.min(7,n+Math.ceil((j+1)/2))).reduce((a,b)=>a+b)
 const speed=30+10*n,threshold=.86*(1-Math.sqrt(1-5/26))/2
 const late=.36-n*.01-threshold
 const early=.86-threshold-(.36-n*.01+17/speed)
 console.log(n,'stall inputs',total,'success at .95',Math.pow(.95,total).toFixed(3),'jump before/after ms',Math.round(early*1000),Math.round(late*1000),'mole ms',2300-240*n)
}
let byDay=new Set()
for(let i=0;i<365;i++){
 const d=new Date(Date.UTC(2026,0,1+i)).toISOString().slice(0,10)
 const m=routeMap(61,d)
 byDay.add(JSON.stringify([m.houses,[...m.blocked],m.gates]))
}
console.log('distinct daily boards in 365 days',byDay.size)
for(let i=0;i<5;i++){
 const date=new Date(Date.UTC(2026,11,27+i)).toISOString().slice(0,10)
 const a=opening(date)
 const seen=new Map()
 for(a.boat=15;a.boat<=60;a.boat++){
   const k=JSON.stringify(cargo(a))
   if(seen.has(k)){console.log('no buildings',date,'repeat',seen.get(k),a.boat);break}
   seen.set(k,a.boat)
 }
}
`,ctx)
