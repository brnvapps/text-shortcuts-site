const $=id=>document.getElementById(id)
const {dict:d,prices}=config
const locale=document.documentElement.lang
const browserLocales=(navigator.languages.length?navigator.languages:[navigator.language]).map(s=>new Intl.Locale(s))
const region=browserLocales[0].region
const nearKyiv=["Europe/Kyiv","Europe/Kiev"].includes(Intl.DateTimeFormat().resolvedOptions().timeZone)
const euro="AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES".split(" ")
let unit=region==="UA"||nearKyiv?"UAH":!region?config.unit:euro.includes(region)?"EUR":"USD",period="monthly"
const format=value=>new Intl.NumberFormat(locale,{style:"currency",currency:unit,minimumFractionDigits:value%100?2:0}).format(value/100)
function render(){
 const catalog=prices[unit], tiers=catalog.Business.tiers
 const seats=Number($("seats").value)
 const suffix="/"+(period==="yearly"?d.year:d.month)
 for(const b of document.querySelectorAll("[data-unit],#monthly,#yearly"))
  b.setAttribute("aria-pressed",b.dataset.unit===unit||b.id===period)
 $("heroPrice").textContent=format(catalog.Pro[period])+suffix
 $("Free").textContent=format(0)
 $("Pro").textContent=format(catalog.Pro[period])
 $("Business").textContent=format(tiers[0][period])
 $("suffix1").textContent=suffix
 $("suffix2").textContent="/"+d.seat+suffix
 $("minus").disabled=seats<=5
 const valid=Number.isSafeInteger(seats)&&seats>=5&&Number.isSafeInteger(seats*tiers[0][period])
 let cost=0
 $("tiers").textContent=tiers.map((tier,i)=>{
  const end=tiers[i+1]?.from-1
  cost+=Math.max(0,Math.min(end||seats,seats)-tier.from+1)*tier[period]
  return tier.from+(end?"–"+end:"+")+" · "+format(tier[period])
 }).join(" / ")
 $("total").textContent=valid?d.total+" "+format(cost)+suffix:d.invalid
}
if(prices){
for(const b of document.querySelectorAll("[data-unit]")) b.onclick=()=>{unit=b.dataset.unit;render()}
for(const p of ["monthly","yearly"]) $(p).onclick=()=>{period=p;render()}
$("seats").oninput=render
for(const id of ["minus","plus"]) $(id).onclick=()=>{$("seats").value=Math.max(5,Math.trunc(Number($("seats").value))+(id==="plus"?1:-1));render()}
render()
}
const draft=d.reply
if($("output")){
let expanded=true
function preview(){
 $("output").textContent=expanded?draft:";reply"
 $("before").textContent=expanded?"↶ "+d.before:d.after+" →"
}
$("before").onclick=()=>{expanded=!expanded;preview()}
preview()
}
const examples=[[";reply",draft],[";follow",d.follow],[";sig",d.sig+"\nMaya Chen"]]
const editor=$("editor")
let index=config.initial
function reset(){
 editor.value=""
 $("feedback").textContent=""
 editor.placeholder=examples[index][0]
 $("trigger").textContent=examples[index][0]
 for(const b of document.querySelectorAll("[data-index]")) b.setAttribute("aria-pressed",Number(b.dataset.index)===index)
 $("copy").disabled=true
}
for(const b of document.querySelectorAll("[data-index]")) b.onclick=()=>{index=Number(b.dataset.index);reset()}
$("reset").onclick=reset
$("run").onclick=()=>{editor.value=examples[index][1];$("copy").disabled=false;$("feedback").textContent=""}
editor.oninput=()=>{
 $("feedback").textContent=""
 if(editor.value===examples[index][0]) $("run").click()
 $("copy").disabled=!editor.value
}
$("copy").onclick=async()=>{
 try{await navigator.clipboard.writeText(editor.value);$("feedback").textContent=d.copied}
 catch{editor.select();$("feedback").textContent=d.copyHint}
}
reset()
function menu(open){if(open)picker.open=false;$("menu").setAttribute("aria-expanded",open);$("nav").classList.toggle("show",open)}
$("menu").onclick=()=>menu(!$("nav").classList.contains("show"))
$("nav").onclick=()=>menu(false)
const picker=document.querySelector(".locale")
const toggle=picker.querySelector("summary")
const links=[...picker.querySelectorAll("a")]
picker.addEventListener("toggle",()=>{if(picker.open)menu(false)})
document.addEventListener("click",event=>{
 if(!picker.contains(event.target))picker.open=false
 if(!$("nav").contains(event.target)&&!$("menu").contains(event.target))menu(false)
})
picker.addEventListener("focusout",event=>{
 if(event.relatedTarget&&!picker.contains(event.relatedTarget))picker.open=false
})
picker.addEventListener("keydown",event=>{
 if(!["ArrowUp","ArrowDown","Home","End"].includes(event.key))return
 event.preventDefault()
 picker.open=true
 const index=links.indexOf(document.activeElement)
 const next=event.key==="Home"?0:event.key==="End"?links.length-1:
   event.key==="ArrowDown"?(index+1)%links.length:index<=0?links.length-1:index-1
 links[next].focus()
})
document.addEventListener("keydown",event=>{
 if(event.key!=="Escape")return
 if(picker.open){picker.open=false;toggle.focus()}
 if($("nav").classList.contains("show")){menu(false);$("menu").focus()}
})

// The URL wins over browser hints, including visits from search results.
const prefKey="textShortcuts.language"
function remember(lang){try{localStorage.setItem(prefKey,lang)}catch{}}
let saved
try{saved=localStorage.getItem(prefKey)}catch{}
const candidates=[saved,...browserLocales.map(l=>l.language),"en"]
const preferred=candidates.find(lang=>links.some(link=>link.lang===lang))
const regional=(region==="UA"||nearKyiv)&&locale==="en"&&!saved?"uk":preferred
for(const link of links){
 if(location.hash&&document.getElementById(location.hash.slice(1)))link.hash=location.hash
 link.addEventListener("click",()=>remember(link.lang))
}
if(regional!==locale&&!document.referrer.startsWith(location.origin+"/")){
 const hint=document.createElement("div")
 hint.className="suggestion"
 const link=links.find(a=>a.lang===regional).cloneNode(true)
 link.prepend("→ ")
 link.onclick=()=>remember(regional)
 const dismiss=document.createElement("button")
 dismiss.textContent="×"
 dismiss.setAttribute("aria-label",picker.querySelector("[aria-current]").textContent+" ✓")
 dismiss.onclick=()=>{remember(locale);hint.remove()}
 hint.append(link,dismiss)
 document.querySelector("header").before(hint)
}
