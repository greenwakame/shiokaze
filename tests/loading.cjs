// Test static Pages output, not a bundled development build.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const http = require('node:http')
const path = require('node:path')
const zlib = require('node:zlib')
const {PNG} = require('pngjs')
const current = path.resolve(__dirname, '../docs')
const baseline = process.env.BASE_DOCS
const mime = {js:'text/javascript', css:'text/css', html:'text/html; charset=utf-8', webp:'image/webp', mp3:'audio/mpeg', jpg:'image/jpeg'}

function serve(req, res) {
  const match = /^\/(new|old)\/([\w.-]*)$/.exec(req.url.split('?')[0])
  if (!match) { res.writeHead(404); res.end(); return }
  const file = match[2] || 'index.html'
  const type = path.extname(file).slice(1)
  const src = path.join(match[1] === 'old' ? baseline || current : current, file)
  if (!mime[type] || !fs.existsSync(src)) { res.writeHead(404); res.end(); return }
  const data = fs.readFileSync(src)
  const gzip = ['js','html','css'].includes(type)
  const body = gzip ? zlib.gzipSync(data) : data
  if (gzip) res.setHeader('Content-Encoding', 'gzip')
  res.writeHead(200, {'Content-Type':mime[type], 'Content-Length':body.length, 'Cache-Control':'max-age=600'})
  res.end(body)
}

async function farm(browser, url, {width=390, density=1, hour=0, slow=false, old=false, fail=false}={}) {
  const page = await browser.newPage({viewport:{width,height:844},locale:'ja-JP',timezoneId:'Asia/Tokyo',
    hasTouch:width<500,isMobile:width<500,deviceScaleFactor:density,reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400 && !r.url().endsWith('favicon.ico'))errors.push(r.url())})
  page.on('requestfailed',r=>{if(!(fail && r.url().endsWith('-start.webp')))errors.push(r.url())})
  if(fail) await page.route('**/*-start.webp',r=>r.abort())
  await page.addInitScript(hour=>{
    Date.now=()=>Date.UTC(2026,11,30,hour-9,30)
    Math.random=()=>0.67
    window.paints=[]
    new PerformanceObserver(list=>{for(const e of list.getEntries())window.paints.push([e.url,e.startTime])})
      .observe({type:'largest-contentful-paint',buffered:true})
    // Check visibility independently of the load event and deferred art.
    function frame(){
      if(document.querySelector('#land .focus-crop')?.getBoundingClientRect().width)window.firstPlot=performance.now()
      else requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  },hour)
  if (slow) {
    const session = await page.context().newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions',{offline:false,latency:120,downloadThroughput:375000,uploadThroughput:125000,connectionType:'cellular3g'})
  }
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.firstPlot>0)
  await page.waitForLoadState()
  const phase = hour<5||hour>=19?'night':hour<10?'morning':hour<16?'day':'evening'
  const names = [phase,'actors','pug','bay',...['puppy','pasture','keepsakes'].map(n=>old||fail?n:n+'-start')]
  await page.waitForFunction(names=>names.every(n=>performance.getEntriesByType('resource').some(e=>e.name.endsWith('/'+n+'.webp') && e.encodedBodySize)),names)
  await page.waitForTimeout(280)
  const stats = await page.evaluate(phase=>{
    const entries=performance.getEntriesByType('resource')
    const images=entries.filter(r=>r.name.endsWith('.webp'))
    const farm=images.find(r=>r.name.endsWith('/'+phase+'.webp'))
    return {
      width:document.documentElement.scrollWidth,
      control:Math.round(firstPlot),
      farm:Math.round(farm.responseEnd),
      paint:Math.round(window.paints.find(([url])=>url===farm.name)?.[1]||0),
      last:Math.round(Math.max(...images.map(r=>r.responseEnd))),
      bytes:images.reduce((v,e)=>v+e.encodedBodySize,0),
      audio:entries.filter(e=>e.name.endsWith('.mp3')).length,
      images:images.map(e=>e.name.split('/').pop())
    }
  },phase)
  assert.equal(stats.width,width)
  assert.equal(stats.audio,0)
  assert.deepEqual(errors,[])
  if(!old && !fail){
    assert.deepEqual(stats.images.sort(),names.map(n=>n+'.webp').sort())
    assert(stats.bytes<=2300000,'initial image budget')
    if(slow){
      console.log('3 Mbps, ms',phase,JSON.stringify(stats))
      // Allow scheduling jitter on hosted runners. Report the actual values too.
      assert(stats.control<2100 && stats.farm<5500 && stats.last<9000,'cold start budget')
      if(stats.paint)assert(stats.paint<5800,'farm paint budget')
    }
  }
  if (fail) {
    assert(await page.evaluate(()=>['pet','kitchen','pasture'].every(id=>
      !getComputedStyle(document.querySelector('#'+id+' .icon')).backgroundImage.includes('-start'))))
  }
  // Ignore only the release number in the footer during pixel comparisons.
  await page.locator('.farm-links span').evaluate(e=>e.textContent='しおかぜ牧場 v1.0.0')
  const shot = await page.screenshot({fullPage:true,animations:'disabled'})
  await page.locator('#land .focus-crop').first().click()
  assert.equal(await page.evaluate(()=>s.harvests),1)
  assert.deepEqual(errors,[])
  await page.close()
  return shot
}

async function main(){
  const server = http.createServer(serve)
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const local='http://127.0.0.1:'+server.address().port
  const url=process.env.FARM_URL || local+'/new/'
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true})
    for(const hour of [0,12])await farm(browser,url,{hour,slow:true})
    await farm(browser,url,{hour:7})
    await farm(browser,url,{hour:17})
    await farm(browser,url,{fail:true})
    console.log('PASS phases, no unused backgrounds, lossless sheet fallback')
    if(!baseline)return
    // GPU compositing can round the same decoded WebP differently across
    // repaints. Use a fixed renderer only for lossless pixel comparisons.
    // Timing, fallback and interaction checks above use regular Chrome.
    await browser.close()
    browser = await chromium.launch({channel:'chrome',headless:true,args:['--disable-gpu']})
    for(const [width,density,hour] of [[390,1,0],[390,1,12],[390,3,0],[390,3,12],[1320,1,0]]){
      const options={width,density,hour}
      const a=PNG.sync.read(await farm(browser,local+'/old/',{...options,old:true}))
      const b=PNG.sync.read(await farm(browser,url,options))
      assert(a.width===b.width && a.height===b.height && a.data.equals(b.data),'opening frame differs from v1.0.0')
      console.log('PASS identical pixels',width,density,hour)
    }
    for(const file of fs.readdirSync(baseline).filter(n=>/\.(webp|mp3)$/.test(n))){
      assert(fs.readFileSync(path.join(baseline,file)).equals(fs.readFileSync(path.join(current,file))),file)
    }
    console.log('PASS all original artwork and sound files unchanged')
  }finally{await browser?.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
