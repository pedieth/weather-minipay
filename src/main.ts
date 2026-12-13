import {USDT,USDC,CHAIN_ID,parseChallenge,selectAccept,selectUsdt,miniPayAmount,formatUsd,transferData,balanceData,paymentHeader,typedData,parsePending,shouldClearPending,waitForReceipt,friendlyError,Once,type Provider,type Accept} from "./payment";
import {matchCity,briefCity,tomorrowLine,dayRange,displayUnit} from "./display";
const CITIES:Record<string,[number,number]>={NYC:[40.71,-74.01],Chicago:[41.88,-87.63],Miami:[25.76,-80.19],Houston:[29.76,-95.37],LA:[34.05,-118.24],Boston:[42.36,-71.06],SF:[37.77,-122.42],Denver:[39.74,-104.99],Seattle:[47.61,-122.33],Atlanta:[33.75,-84.39],London:[51.51,-0.13],Toronto:[43.65,-79.38],Paris:[48.86,2.35],Tokyo:[35.68,139.69],Dubai:[25.2,55.27],Istanbul:[41.01,28.98]};
const $=(id:string)=>document.getElementById(id)!;const cityEl=$("city") as HTMLInputElement,ask=$("ask") as HTMLButtonElement,status=$("status"),result=$("result");
$("cities").innerHTML=Object.keys(CITIES).map(c=>`<option value="${c}">`).join("");
const eth=(window as any).ethereum as Provider|undefined;const isMiniPay=!!eth?.isMiniPay;let account="";
const freeUsed=()=>localStorage.getItem("free-used")==="1";
function refresh(){ask.textContent=freeUsed()?"Pay $0.01 USDT and ask":"Get free answer";$("price").textContent=freeUsed()?"Price: $0.01 USDT on Celo, plus a small network fee. Shown before you confirm.":"First question free. After that: $0.01 USDT per question.";
$("wallet").textContent=isMiniPay?"MiniPay connected automatically.":eth?"Browser wallet detected. You will connect only when paying.":"No wallet found. Your free answer still works; paid answers need MiniPay or a browser wallet."}
refresh();
async function connect(){if(!eth)throw new Error("No wallet found. Open this in MiniPay or install a browser wallet.");const a=await eth.request({method:"eth_requestAccounts"});account=a[0];
 try{await eth.request({method:"wallet_switchEthereumChain",params:[{chainId:"0x"+CHAIN_ID.toString(16)}]})}catch(e:any){if(e?.code===4902)await eth.request({method:"wallet_addEthereumChain",params:[{chainId:"0xa4ec",chainName:"Celo",nativeCurrency:{name:"CELO",symbol:"CELO",decimals:18},rpcUrls:["https://forno.celo.org"],blockExplorerUrls:["https://celoscan.io"]}]});else if(!isMiniPay)throw e}
 return account}
if(isMiniPay)connect().catch(()=>{});
function resolveCity(){const v=cityEl.value.trim();const hit=matchCity(v,Object.keys(CITIES));if(!hit)throw new Error("Choose one of the 16 supported cities: "+Object.keys(CITIES).join(", "));return hit}
async function forecast(city:string){const [lat,lon]=CITIES[city];const r=await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`);if(!r.ok)throw new Error("Forecast is unavailable right now.");return r.json()}
function show(city:string,brief:any,fc:any,paid:boolean){
 const rain=brief?.precipChanceTomorrow!=null?brief.precipChanceTomorrow:fc?.daily?.precipitation_probability_max?.[1];
 const unit=displayUnit(brief);
 const mm=brief?.precipMmTomorrow;
 const yes=rain!=null?rain>=40:(mm??0)>=1;
 result.className="";result.innerHTML=`<p class="answer">${yes?"Yes, likely rain tomorrow in "+city+".":"No, rain is unlikely tomorrow in "+city+"."}</p>
 <p>${rain!=null?"Rain chance tomorrow: "+rain+"%.":mm!=null?"Expected rain tomorrow: "+mm+" mm.":""} ${tomorrowLine(brief)}</p>
 <div class="days">${(fc?.daily?.time??[]).map((d:string,i:number)=>`<div class="day"><b>${new Date(d+"T12:00").toLocaleDateString("en",{weekday:"short"})}</b><br>${dayRange(fc.daily.temperature_2m_min[i],fc.daily.temperature_2m_max[i],unit)}<br>💧 ${fc.daily.precipitation_probability_max[i]??0}%</div>`).join("")}</div>
 <p class="muted">${paid?"Paid briefing from the agent.":"Free answer."} ${fc?" 3-day view: Open-Meteo.":""}</p>`}
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function redeem(tx:string,city:string){for(let i=0;i<10;i++){const r=await fetch("/api/minipay/briefing",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({tx,city})});const b=await r.json().catch(()=>({}));if(r.ok)return b;if(shouldClearPending(r.status)){localStorage.removeItem("pending-payment");throw new Error(b.error||"That payment can no longer be used. Tap again to pay fresh.")}if([404,502,503].includes(r.status)){await sleep(2500);continue}throw new Error(b.error||"The briefing could not be delivered. Your payment stays valid for 30 minutes; tap again to retry without paying again.")}throw new Error("Still confirming. Tap again to retry the same payment, no new charge.")}
async function liveAccepts(city:string):Promise<Accept[]>{const r=await fetch(`/api/briefing?city=${encodeURIComponent(city)}`);if(r.status!==402)throw new Error("The weather agent is down right now. Nothing was charged.");return parseChallenge(r.headers.get("payment-required"),await r.json().catch(()=>null))}
async function payMiniPay(city:string){
 const pending=parsePending(localStorage.getItem("pending-payment"));
 if(pending){localStorage.setItem("pending-payment",JSON.stringify(pending));status.textContent="Retrying your existing payment for "+pending.city+", no new charge...";const b=await redeem(pending.tx,pending.city);localStorage.removeItem("pending-payment");return b}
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
 const b=await redeem(tx,city);localStorage.removeItem("pending-payment");return b}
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
ask.onclick=()=>once.run(async()=>{ask.disabled=true;status.className="";try{const city=resolveCity();status.textContent="Checking the sky...";const fc=await forecast(city);
 if(!freeUsed()){show(city,null,fc,false);localStorage.setItem("free-used","1");status.textContent="Free answer done."}
 else{const brief=isMiniPay?await payMiniPay(city):await payX402(city);
  const paidCity=briefCity(brief,Object.keys(CITIES))??city;const fcPaid=paidCity===city?fc:await forecast(paidCity).catch(()=>null);
  show(paidCity,brief,fcPaid,true);status.textContent=paidCity===city?"Done.":`Done. This was your earlier paid question for ${paidCity}; tap again for ${city}.`}
 refresh()}catch(e){status.className="error";status.textContent=friendlyError(e)}finally{ask.disabled=false}});
$("locate").onclick=()=>{if(!navigator.geolocation){status.textContent="Location is not available. Search a city instead.";return}
 navigator.geolocation.getCurrentPosition(p=>{let best="",d=1e9;for(const [c,[la,lo]] of Object.entries(CITIES)){const x=(la-p.coords.latitude)**2+(lo-p.coords.longitude)**2;if(x<d){d=x;best=c}}cityEl.value=best;status.textContent="Nearest supported city: "+best},()=>{status.textContent="Location permission denied. Search a city instead."})};
