import {describe,it,expect,vi,afterEach} from "vitest";
import {onRequestGet} from "../functions/api/forecast";
const met={properties:{timeseries:[]}};
const ctx=(q:string)=>({request:new Request("https://weather-minipay.pages.dev/api/forecast?"+q),waitUntil:()=>{}});
const json=(b:unknown,status=200)=>new Response(JSON.stringify(b),{status,headers:{"content-type":"application/json"}});
afterEach(()=>vi.unstubAllGlobals());
describe("forecast function",()=>{
 it("quick picks go straight to MET Norway (no agent call)",async()=>{
  const f=vi.fn(async()=>json(met));vi.stubGlobal("fetch",f);
  const r=await onRequestGet(ctx("city=London"));const b=await r.json();
  expect(r.status).toBe(200);expect(b.place).toEqual({name:"London",label:"London",query:"London"});
  expect(f).toHaveBeenCalledTimes(1);expect(String((f.mock.calls[0] as unknown[])[0])).toContain("api.met.no");
 });
 it("any other city is resolved by the agent, then MET Norway at its coordinates",async()=>{
  const f=vi.fn(async(u:string)=>u.includes("/weather?")?json({location:{name:"Lagos",admin1:"Lagos",country:"NG",countryName:"Nigeria",lat:6.4541,lon:3.3947,timezone:"Africa/Lagos"}}):json(met));vi.stubGlobal("fetch",f);
  const r=await onRequestGet(ctx("city=lagos"));const b=await r.json();
  expect(r.status).toBe(200);expect(b.place.query).toBe("Lagos, NG");
  expect(String((f.mock.calls[0] as unknown[])[0])).toBe("https://x402-weather-agent.onrender.com/weather?city=lagos");
  expect(String((f.mock.calls[1] as unknown[])[0])).toContain("lat=6.4541&lon=3.3947");
 });
 it("unknown city: 400 with a hint, no MET call",async()=>{
  const f=vi.fn(async()=>json({error:"unknown"},400));vi.stubGlobal("fetch",f);
  const r=await onRequestGet(ctx("city=xyzqq"));expect(r.status).toBe(400);expect((await r.json()).error).toMatch(/City, Country/);expect(f).toHaveBeenCalledTimes(1);
 });
 it("position lookup and empty input",async()=>{
  const f=vi.fn(async(u:string)=>u.includes("/weather?")?json({location:{name:"Paris",admin1:"Ile-de-France",country:"FR",countryName:"France",lat:48.85,lon:2.35,timezone:"Europe/Paris"}}):json(met));vi.stubGlobal("fetch",f);
  const r=await onRequestGet(ctx("lat=48.85&lon=2.35"));expect((await r.json()).place.label).toBe("Paris, France");
  expect(String((f.mock.calls[0] as unknown[])[0])).toContain("/weather?lat=48.850&lon=2.350");
  expect((await onRequestGet(ctx(""))).status).toBe(400);
 });
 it("agent rate limit becomes a friendly 503",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>json({},429)));expect((await onRequestGet(ctx("city=Lagos"))).status).toBe(503)});
});
