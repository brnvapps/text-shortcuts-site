import {readFileSync,writeFileSync,mkdirSync} from "node:fs"
import {resolve,join} from "node:path"
const here=import.meta.dirname, out=resolve(here,"../dist")
const read=name=>readFileSync(join(here,name),"utf8").replace(/\r\n/g,"\n")
const base=(process.env.SITE_BASE||"http://localhost:8080").replace(/\/$/,"")
const languages={en:"English",uk:"Українська",de:"Deutsch",es:"Español",fr:"Français",it:"Italiano",pt:"Português",pl:"Polski",ja:"日本語"}
const routes={home:"",te:"textexpander-alternative/",tb:"text-blaze-alternative/",support:"text-expander-for-customer-support/",windows:"text-expander-for-windows/",chrome:"text-expander-for-chrome/",free:"free-text-expander/"}
const path=(lang,key="home")=>`/${lang==="en"?"":lang+"/"}${routes[key]}`
const esc=s=>s.replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;")
const prices=JSON.parse(read("prices.json"))
const css=read("style.css"), js=read("page.js")
const markup=read("landing.html")
const locales=Object.fromEntries(Object.keys(languages).map(l=>[l,JSON.parse(read("locales/"+l+".json"))]))
const keys=Object.keys(locales.en).sort().join()
const urls=[]
for(const [lang,d] of Object.entries(locales)){
 if(Object.keys(d).sort().join()!==keys||Object.values(d).some(s=>!s.trim())) throw Error("Incomplete: "+lang)
 const home=path(lang)
 const globalHome=lang==="uk"?"https://brnvapps.com/uk/":"https://brnvapps.com/"
 const guides=Object.keys(routes).slice(1)
 for(const key of Object.keys(routes)){
  const route=path(lang,key),main=key==="home"
  const title=(main?d.windowsTitle+" & Chrome":d[key+"Title"])+" | BRNV Text Shortcuts"
  const description=main?d.intro:d[key+"Intro"]
  const alternates=[...Object.keys(languages),"x-default"].map(l=>`rel="alternate" hreflang="${l}" href="${base+path(l==="x-default"?"en":l,key)}"`)
  urls.push(`  <url><loc>${base+route}</loc>${alternates.map(a=>`<xhtml:link ${a}/>`).join("")}</url>`)
  const switcher=`<details class="locale"><summary aria-label="${d.language} · ${languages[lang]}"><svg class="globe" aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg><span>${lang==="uk"?"УКР":lang.toUpperCase()}</span><svg class="chevron" aria-hidden="true" viewBox="0 0 16 16"><path d="m3.5 6 4.5 4.5L12.5 6"/></svg></summary><div>${Object.entries(languages).map(([l,name])=>`<a href="${path(l,key)}" lang="${l}" hreflang="${l}" ${l===lang?'aria-current="page"':''}>${name}</a>`).join("")}</div></details>`
  const links=`<section class="wrap pads related"><h2>${d.guides}</h2><div>${guides.filter(k=>k!==key).map(k=>`<a href="${path(lang,k)}">${d[k+"Title"]} <span>→</span></a>`).join("")}</div></section>`
  const slots={...d,root:home,status:d.windows.split(" · ").at(-1),languages:switcher,guides:links,
    proMonthly:"$"+(prices.USD.Pro.monthly/100).toFixed(2),proYearly:"$"+(prices.USD.Pro.yearly/100).toFixed(2)}
  let body=markup.replace(/{{(\w+)}}/g,(_,name)=>{
   if(!slots[name])throw Error(name)
   return name==="languages"||name==="guides"?slots[name]:esc(slots[name])
  }).replaceAll("https://brnvapps.com/",globalHome).replace(/\s+\.<\/div>/g,".</div>")
  const unit=lang==="uk"?"UAH":["fr","de","it","es"].includes(lang)?"EUR":"USD"
  const catalog=prices[unit]
  const currency=c=>new Intl.NumberFormat(lang,{style:"currency",currency:unit,minimumFractionDigits:c%100?2:0}).format(c/100)
  for(const [id,value] of Object.entries({Free:currency(0),Pro:currency(catalog.Pro.monthly),Business:currency(catalog.Business.tiers[0].monthly),heroPrice:currency(catalog.Pro.monthly)+"/"+d.month,suffix1:"/"+d.month,suffix2:"/"+d.seat+"/"+d.month})){
   body=body.replace(`id="${id}">`,`id="${id}">${value}`)
  }
  if(!main){
   const section=id=>body.match(new RegExp('<section id="'+id+'"[^>]*>[\\s\\S]*?</section>'))[0]
   const header=body.split("<main>")[0]
   const footer=body.split("</main>")[1]
   const nav=s=>s.replaceAll('href="#','href="'+home+'#').replaceAll(home+'#home',home)
   const focus={te:["transfer","move","control"],tb:["transfer","move","personalize"],support:["folder","personalize","team"],windows:["offline","desktop","works"],chrome:["browser","how","works"],free:["unlimited","offline","finish"]}[key]
   const text={transfer:d.transferText,move:d.moveText,control:d.controlText,personalize:d.personalText,folder:d.invite,team:d.teamText,offline:d.offlineText,desktop:d.search,works:d.worksText,browser:d.browserText,how:d.first+" ;reply"+d.last,unlimited:d.unlimitedText,finish:d.finishText}
   const comparison=key==="te"||key==="tb"
   const chromeLink=section("download").match(/<a class="btn"[^]*?<\/a>/)[0]
   const action=key==="chrome"?chromeLink:`<a class="btn red" href="${home}#${key==="support"||key==="free"?"pricing":"download"}">${key==="support"||key==="free"?d.pricing:d.availability} →</a>`
   const example={support:d.reply,windows:d.sig+" Maya Chen",chrome:d.follow,free:d.follow,te:"CSV · TextExpander",tb:"JSON v7 · CSV"}[key]
   const trigger={support:";reply",windows:";sig",chrome:";follow",free:";follow",te:"TextExpander",tb:"Text Blaze"}[key]
   body=`${nav(header)}<main><article class="wrap guide"><a href="${home}">← Text Shortcuts</a>
    <h1>${esc(d[key+"Title"])}</h1><p>${esc(description)}</p>
    <div class="actions">${action}<a class="btn" href="${comparison?"#compare":"#demo"}">${comparison?d.compare:d.demo} ↓</a></div>
    <div class="guidebody"><section class="panel sample"><code>${trigger}</code><p>${esc(example)}</p><p>${esc(d[key+"Step"])}</p></section>
    <div>${focus.map(f=>`<h2>${esc(d[f])}</h2><p>${esc(text[f])}</p>`).join("")}</div></div></article>
    ${comparison?section("compare").replace('href="#pricing"',`href="${home}#pricing"`):""}
    ${section("demo")}${links}</main>${nav(footer)}`
  }
  const dict=Object.fromEntries("month year seat total invalid before after follow sig copied copyHint reply".split(" ").map(k=>[k,d[k]]))
  const config={unit,prices:main?prices:null,dict,initial:{windows:2,chrome:1,free:1}[key]||0}
  const html=`<!doctype html><html lang="${lang}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${base+route}"><link rel="icon" href="/assets/img/icon-text-shortcuts.svg">
${alternates.map(a=>`<link ${a}>`).join("\n")}
<style>${css}</style></head>
<body>${body}<script>const config=${JSON.stringify(config).replaceAll("<","\\u003c")};
${js}</script></body></html>`
  if(/{{\w+}}|undefined/.test(html)) throw Error(route)
  const dir=join(out,route)
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,"index.html"),html.replace(/[ \t]+$/gm,"")+"\n")
 }
}
const sitemap=join(out,"sitemap.xml")
const root=['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
mkdirSync(join(out,"assets/img"),{recursive:true})
writeFileSync(join(out,"assets/img/icon-text-shortcuts.svg"),read("icon-text-shortcuts.svg"))
writeFileSync(join(out,"robots.txt"),"User-agent: *\nAllow: /\nSitemap: "+base+"/sitemap.xml\n")
writeFileSync(sitemap,[...root,...urls,"</urlset>",""].join("\n"))
console.log(urls.length,"localized product and guide pages generated")
