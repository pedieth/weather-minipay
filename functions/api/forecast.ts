// 3-day forecast from MET Norway (CC BY 4.0, commercial use allowed with credit).
// Called server side so MET receives an identifying User-Agent, and cached for 30 minutes per place.
// Quick-pick cities use their fixed coordinates. Any other city (?city=) or a
// position (?lat=&lon=) is resolved by the agent's free /weather route
// (GeoNames places with 5,000+ people), the same lookup its paid briefing
// uses, so the free answer and the paid briefing are for the same place.
import {CITIES,toDaily,presetPlace,placeFromAgent,type Place} from "../../src/forecast";
import {matchCity,cleanCityInput} from "../../src/display";
const UA="weather-minipay/1.0 github.com/pedieth/weather-minipay";
const AGENT="https://x402-weather-agent.onrender.com";
const err=(error:string,status:number)=>Response.json({error},{status,headers:{"cache-control":"no-store"}});

async function resolve(city:string,lat:string|null,lon:string|null):Promise<Place|Response>{
 if(city){const hit=matchCity(city,Object.keys(CITIES));if(hit)return presetPlace(hit)!}
 const la=Number(lat),lo=Number(lon);
 const byPos=!city&&lat!==null&&lon!==null&&Number.isFinite(la)&&Number.isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180;
 if(!city&&!byPos)return err("Type a city name.",400);
 const q=byPos?`lat=${la.toFixed(3)}&lon=${lo.toFixed(3)}`:`city=${encodeURIComponent(city)}`;
 let r:Response;
 try{r=await fetch(`${AGENT}/weather?${q}`,{headers:{"user-agent":UA,accept:"application/json"}})}catch{return err("City search is unavailable right now. Try a city from the list.",502)}
 if(r.status===400||r.status===404)return err(`No city called "${city||"there"}" found. Try "City, Country", for example "Paris, FR".`,400);
 if(r.status===429)return err("City search is busy. Try again in a minute, or pick a city from the list.",503);
 if(!r.ok)return err("City search is unavailable right now. Try a city from the list.",502);
 const p=placeFromAgent((await r.json().catch(()=>null))?.location);
 return p??err("City search is unavailable right now. Try a city from the list.",502);
}

export async function onRequestGet(context:any){
 const sp=new URL(context.request.url).searchParams;
 const city=cleanCityInput(sp.get("city")??"");
 const cache=(globalThis as any).caches?.default;
 const key=new Request("https://forecast.cache/v2/"+encodeURIComponent(city?city.toLowerCase():`${Number(sp.get("lat")).toFixed(2)},${Number(sp.get("lon")).toFixed(2)}`));
 const hit=cache&&await cache.match(key);if(hit)return hit;
 const place=await resolve(city,sp.get("lat"),sp.get("lon"));
 if(place instanceof Response)return place;
 const met=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${place.lat.toFixed(4)}&lon=${place.lon.toFixed(4)}`,{headers:{"user-agent":UA,accept:"application/json"}});
 if(!met.ok)return err("Forecast is unavailable right now.",502);
 const res=Response.json({source:"MET Norway",place:{name:place.name,label:place.label,query:place.query},daily:toDaily(await met.json(),place.tz)},{headers:{"cache-control":"public, max-age=1800"}});
 if(cache)context.waitUntil(cache.put(key,res.clone()));
 return res;
}
