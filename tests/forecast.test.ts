import {describe,it,expect} from "vitest";
import {toDaily,CITIES} from "../src/forecast";
const step=(time:string,T:number,h1?:number,h6?:number)=>({time,data:{instant:{details:{air_temperature:T}},...(h1!=null?{next_1_hours:{details:{precipitation_amount:h1}}}:{}),...(h6!=null?{next_6_hours:{details:{precipitation_amount:h6}}}:{})}});
describe("toDaily",()=>{
 it("groups by the city's local day and sums rain without double counting",()=>{
  const met={properties:{timeseries:[
   step("2026-12-14T22:00:00Z",5,1,9),step("2026-12-14T23:00:00Z",7,2,9),
   step("2026-12-15T06:00:00Z",3,undefined,4),step("2026-12-15T09:00:00Z",4,undefined,8),step("2026-12-15T12:00:00Z",9,undefined,1),
   step("2026-12-16T12:00:00Z",11,undefined,0)]}};
  const d=toDaily(met,"Europe/London");
  expect(d.time).toEqual(["2026-12-14","2026-12-15","2026-12-16"]);
  expect(d.precipitation_sum).toEqual([3,5,0]);
  expect(d.temperature_2m_max).toEqual([7,9,11]);expect(d.temperature_2m_min).toEqual([5,3,11]);
 });
 it("uses the local date, not UTC",()=>{
  const d=toDaily({properties:{timeseries:[step("2026-12-14T23:00:00Z",1,0)]}},"Asia/Tokyo");
  expect(d.time).toEqual(["2026-12-15"]);
 });
 it("handles an empty response",()=>{expect(toDaily({},"Europe/Paris").time).toEqual([])});
 it("covers all 16 cities with a time zone",()=>{expect(Object.keys(CITIES)).toHaveLength(16);for(const c of Object.values(CITIES))expect(()=>new Intl.DateTimeFormat("en",{timeZone:c.tz})).not.toThrow()});
});
import {presetPlace,placeFromAgent} from "../src/forecast";
describe("places",()=>{
 it("quick picks keep their short query",()=>{expect(presetPlace("NYC")).toMatchObject({name:"NYC",query:"NYC",tz:"America/New_York"});expect(presetPlace("Berlin")).toBeUndefined()});
 it("agent places carry region and country so the paid briefing hits the same place",()=>{
  const p=placeFromAgent({name:"Springfield",admin1:"Illinois",country:"US",countryName:"United States",lat:39.8,lon:-89.6,timezone:"America/Chicago"});
  expect(p).toEqual({name:"Springfield",label:"Springfield, Illinois, United States",query:"Springfield, Illinois, US",tz:"America/Chicago",lat:39.8,lon:-89.6});
  const l=placeFromAgent({name:"Lagos",admin1:"Lagos",country:"NG",countryName:"Nigeria",lat:6.45,lon:3.39,timezone:"Africa/Lagos"});
  expect(l?.query).toBe("Lagos, NG");expect(l?.label).toBe("Lagos, Nigeria");
 });
 it("rejects incomplete or bad agent places",()=>{expect(placeFromAgent(null)).toBeUndefined();expect(placeFromAgent({name:"X",lat:1,lon:2})).toBeUndefined();expect(placeFromAgent({name:"X",lat:1,lon:2,timezone:"Not/AZone"})).toBeUndefined();expect(placeFromAgent({name:"",lat:1,lon:2,timezone:"UTC"})).toBeUndefined()});
});
