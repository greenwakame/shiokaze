const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const path = require('node:path')
const {pathToFileURL} = require('node:url')

async function run(){
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try {
    const p = await browser.newPage()
    const errors = []
    p.on('pageerror',e=>errors.push(e.message))
    p.on('requestfailed',r=>{if(r.failure().errorText!=='net::ERR_ABORTED')errors.push(r.url())})
    p.setDefaultTimeout(5000)
    await p.clock.setFixedTime(new Date('2026-12-27T02:00:00Z'))
    await p.goto(process.env.FARM_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href)
    const openPage=async(selector,file)=>{
      await p.locator(selector).click()
      await p.waitForURL('**/'+file)
      await p.waitForLoadState('load')
    }
    const snapshot = ()=>p.evaluate(()=>JSON.stringify(localStorage))
    const shot = async name=>{
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,name+'.png'),animations:'disabled',fullPage:true})
    }
    for(const width of [320,390,1040]){
      await p.setViewportSize({width,height:width===320?568:844})
      await openPage('.brand a','guide.html')
      const saved = await snapshot()
      await shot('tour-'+width)
      const count = await p.evaluate(async()=>{
        const pictures = new Set()
        const keys=Object.keys(scenes)
        for(const key of keys){
          show(key)
          if(document.documentElement.scrollWidth>innerWidth)throw Error('overflow '+key)
          if(!document.querySelector('[aria-current=step]'))throw Error('nav '+key)
          for(const [,to] of scenes[key].slice(5)){
            if(to!=='game'&&!keys.includes(to))throw Error('bad destination '+to)
          }
          for(const el of document.querySelectorAll('#picture,.sprite,#tile')){
            const src=getComputedStyle(el).backgroundImage
            if(src==='none')throw Error('blank art '+key)
            pictures.add(src.slice(5,-2))
          }
        }
        await Promise.all([...pictures].map(src=>{const img=new Image();img.src=src;return img.decode()}))
        return keys.length
      })
      await p.reload()
      const tap=async selector=>p.locator(selector).click()
      for(const dest of ['seed','water','wait','ripe','orders','missing','visit','ship','after','eggs','cargo','market','diary','hill','flowers','pair','bunny','pause','feed','tracks','present','end']){
        const sel=await p.evaluate(to=>{
          if(document.querySelector('#target'))return '#target'
          const i=scenes[trail.at(-1)].slice(5).findIndex(o=>o[1]===to)
          return '#choices button:nth-child('+(i+1)+')'
        },dest)
        await tap(sel)
        assert.equal(await p.evaluate(()=>trail.at(-1)),dest)
        if(width===390&&['water','after','market','bunny','end'].includes(dest))await shot('tour-'+dest)
      }
      await tap('#back')
      assert.equal(await p.evaluate(()=>trail.at(-1)),'present')
      await tap('nav button:first-child')
      await tap('#next')
      assert.equal(await p.evaluate(()=>trail.at(-1)),'orders')
      assert.equal(await snapshot(),saved)
      await openPage('header a','index.html')
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
      if(process.env.SHOTS)await p.screenshot({path:path.join(process.env.SHOTS,'game-'+width+'.png'),animations:'disabled'})
      console.log(width,count,'scenes OK')
    }
    for(let i=0;i<16;i++){
      const target=p.locator('dialog[open] .focus-crop, body:not(:has(dialog[open])) main .focus-crop').first()
      await target.dispatchEvent('click')
    }
    assert.deepEqual(await p.evaluate(()=>[s.boat,s.boards,s.now]),[1,1,15])
    await openPage('.brand a','guide.html')
    const afterBoat=await snapshot()
    await p.locator('nav button:last-child').click()
    assert.equal(await snapshot(),afterBoat)
    await openPage('header a','index.html')
    assert.deepEqual(await p.evaluate(()=>[s.boat,s.boards,s.now]),[1,1,15])
    assert.deepEqual(errors,[])
    console.log('PASS first boat and return from tour')
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

