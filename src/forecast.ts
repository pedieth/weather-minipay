/** 16 supported cities: coordinates and IANA time zone. Shared by the app and the forecast function. */
export const CITIES:Record<string,{lat:number,lon:number,tz:string}>={
 NYC:{lat:40.71,lon:-74.01,tz:"America/New_York"},Chicago:{lat:41.88,lon:-87.63,tz:"America/Chicago"},Miami:{lat:25.76,lon:-80.19,tz:"America/New_York"},
 Houston:{lat:29.76,lon:-95.37,tz:"America/Chicago"},LA:{lat:34.05,lon:-118.24,tz:"America/Los_Angeles"},Boston:{lat:42.36,lon:-71.06,tz:"America/New_York"},
 SF:{lat:37.77,lon:-122.42,tz:"America/Los_Angeles"},Denver:{lat:39.74,lon:-104.99,tz:"America/Denver"},Seattle:{lat:47.61,lon:-122.33,tz:"America/Los_Angeles"},
 Atlanta:{lat:33.75,lon:-84.39,tz:"America/New_York"},London:{lat:51.51,lon:-0.13,tz:"Europe/London"},Toronto:{lat:43.65,lon:-79.38,tz:"America/Toronto"},
 Paris:{lat:48.86,lon:2.35,tz:"Europe/Paris"},Tokyo:{lat:35.68,lon:139.69,tz:"Asia/Tokyo"},Dubai:{lat:25.2,lon:55.27,tz:"Asia/Dubai"},Istanbul:{lat:41.01,lon:28.98,tz:"Europe/Istanbul"}};

export interface Daily{time:string[];temperature_2m_max:(number|null)[];temperature_2m_min:(number|null)[];precipitation_sum:(number|null)[]}

const localDate=(iso:string,tz:string)=>new Intl.DateTimeFormat("en-CA",{timeZone:tz,year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(iso));

/** Turns a MET Norway locationforecast 2.0 response into 3 local days: min/max temperature and total rain in mm. */
export function toDaily(met:any,tz:string,days=3):Daily{
 const ts:any[]=met?.properties?.timeseries??[];
 const by=new Map<string,{min:number,max:number,mm:number}>();
 let coveredUntil=0;
 for(const t of ts){
  const ms=Date.parse(t.time);const d=localDate(t.time,tz);const T=t?.data?.instant?.details?.air_temperature;
  const e=by.get(d)??{min:Infinity,max:-Infinity,mm:0};
  if(typeof T==="number"){e.min=Math.min(e.min,T);e.max=Math.max(e.max,T)}
  if(ms>=coveredUntil){
   const h1=t?.data?.next_1_hours?.details?.precipitation_amount,h6=t?.data?.next_6_hours?.details?.precipitation_amount;
   if(typeof h1==="number"){e.mm+=h1;coveredUntil=ms+3600e3}else if(typeof h6==="number"){e.mm+=h6;coveredUntil=ms+6*3600e3}
  }
  by.set(d,e);
 }
 const keys=[...by.keys()].slice(0,days);
 const r=(x:number)=>Number.isFinite(x)?Math.round(x*10)/10:null;
 return{time:keys,temperature_2m_max:keys.map(k=>r(by.get(k)!.max)),temperature_2m_min:keys.map(k=>r(by.get(k)!.min)),precipitation_sum:keys.map(k=>r(by.get(k)!.mm))};
}
