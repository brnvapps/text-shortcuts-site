const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict")
const root=path.resolve(__dirname,"../dist")
const base=new URL(process.env.SITE_BASE||'http://localhost:8080').origin
const html=url=>fs.readFileSync(path.join(root,url,url.endsWith("/")?"index.html":""),"utf8")
const pages=[...html("/sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname)
assert.equal(new Set(pages).size,63)
const titles=new Set(),descriptions=new Set()
for(const url of pages){
 const body=html(url)
 assert(!body.includes('hreflang="ru"'))
 assert(body.includes('rel="canonical" href="'+base+url+'"'))
 assert.equal(body.match(/<h1>/g).length,1)
 titles.add(body.match(/<title>(.+?)<\/title>/)[1])
 descriptions.add(body.match(/name="description" content="(.+?)"/)[1])
 const alternates=[...body.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)]
 assert.equal(alternates.length,10)
 for(const [,lang,href] of alternates){
   const other=html(new URL(href).pathname)
   assert(other.includes('<html lang="'+(lang==='x-default'?'en':lang)+'">'))
   assert(other.includes('href="'+base+url+'"'))
 }
 for(const [,href] of body.matchAll(/href="([^"]+)"/g)){
  const a=new URL(href,base+url)
  if(a.origin!==base)continue
  const page=html(a.pathname)
  if(a.hash)assert(page.includes('id="'+a.hash.slice(1)+'"'),url+href)
 }
}
assert.equal(titles.size,63)
assert.equal(descriptions.size,63)
console.log("63 pages and metadata OK")
if(process.argv.includes('--static')) process.exit(0)
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN})
 try{
 const page=await b.newPage({reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.route('**/*',r=>{
   const url=new URL(r.request().url()).pathname
   return r.fulfill({contentType:url.endsWith('.svg')?'image/svg+xml':'text/html',body:html(url)})
 })
 for(const url of pages){
   await page.goto(base+url)
   assert(await page.locator("header img").evaluate(img=>img.naturalWidth>0))
   const home=url.match(/^\/(?:[a-z]{2}\/)?/)[0]
   assert.equal(await page.locator("header .brand").getAttribute("href"),home)
   for(const width of [1440,1024,390,320]){
     await page.setViewportSize({width,height:820})
     const problem=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth||[...document.querySelectorAll(".panel,.plan,.controls,.btn")].some(n=>n.scrollWidth>n.clientWidth+2))
     if(problem)errors.push(url+' overflow '+width)
   }
   if(url===home){
     const toggle=page.locator('.locale summary')
     const position=await toggle.boundingBox()
     await toggle.click()
     const menu=await page.locator('.locale div').boundingBox()
     assert(menu.x>=0&&menu.x+menu.width<=320)
     assert.deepEqual(await toggle.boundingBox(),position)
     await page.keyboard.press('ArrowDown')
     assert.equal(await page.evaluate(()=>document.activeElement.lang),'en')
     await page.keyboard.press('Escape')
     assert(!await page.locator('.locale').evaluate(p=>p.open))
   }
   await page.evaluate(()=>{
    document.querySelector('#run').click()
    if(!document.querySelector('#editor').value)throw Error('demo')
    if(document.querySelector('#yearly')){
     document.querySelector('#yearly').click()
     document.querySelector('[data-unit="UAH"]').click()
     document.querySelector('#plus').click()
     if(!document.querySelector('#total').textContent.replace(/\D/g,'').includes('13794'))throw Error("pricing")
    }
   }).catch(e=>errors.push(url+e.message))
 }
 assert.deepEqual(errors,[])
 console.log('63 demos, 9 pricing calculators, 252 viewport checks OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
