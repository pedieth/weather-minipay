import {USDT,USDC,CHAIN_ID,parseChallenge,selectAccept,selectUsdt,miniPayAmount,formatUsd,transferData,balanceData,paymentHeader,typedData,parsePending,shouldClearPending,waitForReceipt,friendlyError,Once,type Provider,type Accept} from "./payment";
import {matchCity,briefCity,tomorrowLine,dayRange,displayUnit,cleanCityInput,esc} from "./display";
import {CITIES} from "./forecast";
const $=(id:string)=>document.getElementById(id)!;const cityEl=$("city") as HTMLInputElement,ask=$("ask") as HTMLButtonElement,status=$("status"),result=$("result");
$("cities").innerHTML=Object.keys(CITIES).map(c=>`<option value="${c}">`).join("");
const POPULAR=["London","NYC","Dubai","Istanbul"];
function chips(){const el=document.getElementById("chips");if(!el)return;el.innerHTML=POPULAR.map(c=>`<button type="button" class="chip${cityEl.value===c?" on":""}" data-city="${c}">${c}</button>`).join("");el.querySelectorAll(".chip").forEach(b=>{(b as HTMLButtonElement).onclick=()=>{cityEl.value=(b as HTMLElement).dataset.city!;localStorage.setItem("last-city",cityEl.value);chips()}})}
const lastCity=cleanCityInput(localStorage.getItem("last-city")??"");if(lastCity)cityEl.value=lastCity;chips();cityEl.addEventListener("input",chips);
const eth=(window as any).ethereum as Provider|undefined;const isMiniPay=!!eth?.isMiniPay;let account="";
const freeUsed=()=>localStorage.getItem("free-used")==="1";
function refresh(){ask.textContent=freeUsed()?"Pay $0.01 USDT and ask":"Get free answer";$("price").textContent=freeUsed()?"Price: $0.01 USDT on Celo, plus a small network fee. Shown before you confirm.":"First question free. After that: $0.01 USDT per question.";
$("wallet").textContent=isMiniPay?"MiniPay connected automatically.":eth?"Browser wallet detected. You will connect only when paying.":freeUsed()?"Paid answers need MiniPay or a browser wallet.":"No wallet needed for your free answer."}
refresh();
async function connect(){if(!eth)throw new Error("No wallet found. Open this in MiniPay or install a browser wallet.");const a=await eth.request({method:"eth_requestAccounts"});account=a[0];
 try{await eth.request({method:"wallet_switchEthereumChain",params:[{chainId:"0x"+CHAIN_ID.toString(16)}]})}catch(e:any){if(e?.code===4902)await eth.request({method:"wallet_addEthereumChain",params:[{chainId:"0xa4ec",chainName:"Celo",nativeCurrency:{name:"CELO",symbol:"CELO",decimals:18},rpcUrls:["https://forno.celo.org"],blockExplorerUrls:["https://celoscan.io"]}]});else if(!isMiniPay)throw e}
 return account}
if(isMiniPay)connect().catch(()=>{});
interface PlaceInfo{name:string;label:string;query:string}
function resolveCity(){const v=cleanCityInput(cityEl.value);if(!v)throw new Error("Type a city name, or tap one of the cities below.");return matchCity(v,Object.keys(CITIES))??v}
const placeOf=(fc:any,fallback:string):PlaceInfo=>{const p=fc?.place;return p&&typeof p.name==="string"&&typeof p.query==="string"?{name:p.name,label:typeof p.label==="string"?p.label:p.name,query:p.query}:{name:fallback,label:fallback,query:fallback}};
async function forecast(q:string){const r=await fetch(`/api/forecast?${q.includes("=")?q:"city="+encodeURIComponent(q)}`);const b=await r.json().catch(()=>null);if(!r.ok)throw new Error(typeof b?.error==="string"?b.error:"Forecast is unavailable right now.");return b}
export function shareText(city:string,yes:boolean,rain:number|null,mm:number|null){return (yes?"Yes, likely rain tomorrow in ":"No, rain is unlikely tomorrow in ")+city+(rain!=null?". Rain chance "+rain+"%.":mm!=null?". Expected rain: "+(Math.round(mm*10)/10)+" mm.":".")+" "+(yes?"Take an umbrella.":"No umbrella needed.")+" https://weather-minipay.pages.dev"}
function show(place:PlaceInfo,brief:any,fc:any,paid:boolean){const city=place.name,c=esc(city);
 const rain=brief?.precipChanceTomorrow??null;
 const unit=displayUnit(brief);
 const mm=brief?.precipMmTomorrow??fc?.daily?.precipitation_sum?.[1]??null;
 const yes=rain!=null?rain>=40:(mm??0)>=1;
 result.className="";result.innerHTML=`<p class="answer">${yes?"Yes, likely rain tomorrow in "+c+".":"No, rain is unlikely tomorrow in "+c+"."}</p>
 <p>${rain!=null?"Rain chance tomorrow: "+rain+"%.":mm!=null?"Expected rain tomorrow: "+mm+" mm.":""} ${tomorrowLine(brief)}</p>
 <div class="days">${(fc?.daily?.time??[]).map((d:string,i:number)=>`<div class="day${i===1?" tomorrow":""}"><span class="dname">${i===1?"Tomorrow":new Date(d+"T12:00").toLocaleDateString("en",{weekday:"short"})}</span><span class="temp">${dayRange(fc.daily.temperature_2m_min[i],fc.daily.temperature_2m_max[i],unit)}</span><span class="mm">💧 ${Math.round((fc.daily.precipitation_sum[i]??0)*10)/10} mm</span></div>`).join("")}</div>
 <p class="verdict">${yes?"☔ Take an umbrella tomorrow.":"☀️ No umbrella needed tomorrow."}</p>
 <button type="button" id="share" class="share">Share this answer</button>
 <p class="muted src">${place.label!==place.name?esc(place.label)+". ":""}${paid?"Paid briefing from the agent. ":""}${fc?"Forecast data: MET Norway.":""}</p>`;
 const text=shareText(city,yes,rain,mm);
 const sh=document.getElementById("share") as HTMLButtonElement|null;if(sh)sh.onclick=async()=>{try{if(navigator.share)await navigator.share({text});else{await navigator.clipboard.writeText(text);sh.textContent="Copied" }}catch{}}}
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function redeem(tx:string,city:string){for(let i=0;i<10;i++){const r=await fetch("/api/minipay/briefing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({tx,city})});const b=await r.json().catch(()=>({}));if(r.ok)return b;if(shouldClearPending(r.status)){localStorage.removeItem("pending-payment");throw new Error(b.error||"That payment can no longer be used. Tap again to pay fresh.")}if([404,502,503].includes(r.status)){await sleep(2500);continue}throw new Error(b.error||"The briefing could not be delivered. Your payment stays valid for 30 minutes; tap again to retry without paying again.")}throw new Error("Still confirming. Tap again to retry the same payment, no new charge.")}
async function liveAccepts(city:string):Promise<Accept[]>{const r=await fetch(`/api/briefing?city=${encodeURIComponent(city)}`);if(r.status!==402)throw new Error("The weather agent is down right now. Nothing was charged.");return parseChallenge(r.headers.get("payment-required"),await r.json().catch(()=>null))}
async function payMiniPay(city:string){
 const pending=parsePending(localStorage.getItem("pending-payment"));
 if(pending){localStorage.setItem("pending-payment",JSON.stringify(pending));status.textContent="Retrying your existing payment for "+pending.city+", no new charge...";const b=await redeem(pending.tx,pending.city);localStorage.removeItem("pending-payment");return {brief:b,city:pending.city}}
 localStorage.removeItem("pending-payment");
 const accepts=await liveAccepts(city);
 await connect();let token:any=null;let accept:Accept|null=null;
 for(const t of [USDT,USDC]){let a:Accept;try{a=selectAccept(accepts,t.address)}catch(e:any){if(/Nothing was charged/.test(e?.message??""))throw e;continue}const price=miniPayAmount(a);
  const bal=BigInt(await eth!.request({method:"eth_call",params:[{to:t.address,data:balanceData(account)},"latest"]}));let fee=5000n;
  try{const gas=BigInt(await eth!.request({method:"eth_estimateGas",params:[{from:account,to:t.address,data:transferData(a.payTo,price),feeCurrency:t.feeCurrency}]}));const gp=BigInt(await eth!.request({method:"eth_gasPrice",params:[t.feeCurrency]}));fee=gas*gp*12n/10n/1000000000000n;if(fee<1000n)fee=1000n}catch{}
  if(bal>=price+fee){token=t;accept=a;break}}
 if(!token||!accept)throw new Error("Not enough USDT or USDC for the price plus the network fee.");
 const price=miniPayAmount(accept);
 status.textContent=`Confirm ${formatUsd(price.toString())} ${token.symbol} in MiniPay...`;
 const tx=await eth!.request({method:"eth_sendTransaction",params:[{from:account,to:token.address,data:transferData(accept.payTo,price),feeCurrency:token.feeCurrency}]});
 localStorage.setItem("pending-payment",JSON.stringify({tx,city,ts:Date.now()}));status.textContent="Payment sent. Waiting for confirmation...";
 await waitForReceipt(eth!,tx,30,2000,undefined,()=>localStorage.removeItem("pending-payment"));status.textContent="Payment confirmed. Waiting for the agent...";
 const b=await redeem(tx,city);localStorage.removeItem("pending-payment");return {brief:b,city}}
async function payX402(city:string){
 await connect();
 const url=`/api/briefing?city=${encodeURIComponent(city)}`;const first=await fetch(url);if(first.ok)return first.json();if(first.status!==402)throw new Error("The weather agent is down right now. Nothing was charged.");
 const accept=selectUsdt(parseChallenge(first.headers.get("payment-required"),await first.json().catch(()=>null)));
 const bal=BigInt(await eth!.request({method:"eth_call",params:[{to:USDT.address,data:balanceData(account)},"latest"]}));
 if(bal<BigInt(accept.amount))throw new Error(`Not enough USDT. You need ${formatUsd(accept.amount)} USDT on Celo.`);
 const nonce="0x"+[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,"0")).join("");
 const now=Math.floor(Date.now()/1000);
 status.textContent=`Sign the ${formatUsd(accept.amount)} USDT x402 payment in your wallet...`;
 const sig=await eth!.request({method:"eth_signTypedData_v4",params:[account,JSON.stringify(typedData(accept,account,nonce,now))]});
 const {header}=paymentHeader(accept,account,sig,nonce,now);
 const r=await fetch(url,{headers:{"payment-signature":header}});const b=await r.json().catch(()=>({}));if(!r.ok)throw new Error(b.error||"Payment was not accepted. Check your wallet before retrying.");return b}
const once=new Once();
ask.onclick=()=>once.run(async()=>{ask.disabled=true;status.className="";try{const typed=resolveCity();status.textContent="Checking the sky...";const fc=await forecast(typed);const place=placeOf(fc,typed);
 cityEl.value=place.query;localStorage.setItem("last-city",place.query);chips();
 if(!freeUsed()){show(place,null,fc,false);localStorage.setItem("free-used","1");status.textContent=""}
 else{const paid=isMiniPay?await payMiniPay(place.query):{brief:await payX402(place.query),city:place.query};const brief=paid.brief;
  const same=paid.city===place.query;const fcPaid=same?fc:await forecast(paid.city).catch(()=>null);
  const paidPlace=same?place:fcPaid?placeOf(fcPaid,paid.city):{name:briefCity(brief,Object.keys(CITIES))??paid.city,label:paid.city,query:paid.city};
  show(paidPlace,brief,fcPaid,true);status.textContent=same?"Done.":`Done. This was your earlier paid question for ${paidPlace.name}; tap again for ${place.name}.`}
 refresh()}catch(e){status.className="error";status.textContent=friendlyError(e)}finally{ask.disabled=false}});
$("locate").onclick=()=>{if(!navigator.geolocation){status.textContent="Location is not available. Search a city instead.";return}
 status.className="";status.textContent="Finding your city...";
 navigator.geolocation.getCurrentPosition(async p=>{const {latitude:la,longitude:lo}=p.coords;
  try{const fc=await forecast(`lat=${la.toFixed(3)}&lon=${lo.toFixed(3)}`);const place=placeOf(fc,"");if(!place.query)throw new Error();cityEl.value=place.query;chips();status.textContent="Nearest city: "+place.label+". Tap the button for the answer.";return}catch{/* fall back to the nearest quick pick */}
  let best="",d=1e9;for(const [c,{lat,lon}] of Object.entries(CITIES)){const x=(lat-la)**2+(lon-lo)**2;if(x<d){d=x;best=c}}cityEl.value=best;chips();status.textContent="Nearest city in the list: "+best},()=>{status.textContent="Location permission denied. Search a city instead."})};
// Enter in the search box: free answer straight away; a paid question still needs a tap on the price button.
cityEl.addEventListener("keydown",e=>{if(e.key!=="Enter")return;e.preventDefault();if(!freeUsed())ask.click();else{cityEl.blur();status.className="";status.textContent="Tap the button to pay $0.01 USDT and get the answer."}});
