module.exports=async(p,shot)=>{
  await p.evaluate(()=>route.close())
  if(process.env.PARTY!=='ui')await p.evaluate(()=>route.postGarden())
  await require('./party-ui.cjs')(p,shot)
}
