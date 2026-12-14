// 3-day forecast from MET Norway (CC BY 4.0, commercial use allowed with credit).
// Called server side so MET receives an identifying User-Agent, and cached for 30 minutes per city.
import {CITIES,toDaily} from "../../src/forecast";
const UA="weather-minipay/1.0 github.com/pedieth/weather-minipay";
export async function onRequestGet(context:any){
 const city=new URL(context.request.url).searchParams.get("city")??"";const c=CITIES[city];
 if(!c)return Response.json({error:"Unknown city"},{status:400});
 const cache=(globalThis as any).caches?.default;const key=new Request("https://forecast.cache/"+city);
 const hit=cache&&await cache.match(key);if(hit)return hit;
 const met=await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${c.lat}&lon=${c.lon}`,{headers:{"user-agent":UA,accept:"application/json"}});
 if(!met.ok)return Response.json({error:"Forecast is unavailable right now."},{status:502});
 const res=Response.json({source:"MET Norway",daily:toDaily(await met.json(),c.tz)},{headers:{"cache-control":"public, max-age=1800"}});
 if(cache)context.waitUntil(cache.put(key,res.clone()));
 return res;
}
