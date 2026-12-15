import {describe,it,expect} from "vitest";
import {normCity,matchCity,fmtTemp,tomorrowLine,dayRange,displayUnit} from "../src/display";
const CITIES=["NYC","Chicago","London","Istanbul","Tokyo"];
describe("city matching",()=>{
 it("matches Turkish dotted I and case",()=>{expect(matchCity("İstanbul",CITIES)).toBe("Istanbul");expect(matchCity("İSTANBUL",CITIES)).toBe("Istanbul");expect(matchCity("ıstanbul",CITIES)).toBe("Istanbul");expect(matchCity(" istanbul ",CITIES)).toBe("Istanbul")});
 it("strips accents",()=>{expect(normCity("Tōkyō")).toBe("tokyo");expect(matchCity("Lóndon",CITIES)).toBe("London")});
 it("rejects unknown and empty",()=>{expect(matchCity("Berlin",CITIES)).toBeUndefined();expect(matchCity("",CITIES)).toBeUndefined()});
});
describe("temperature display",()=>{
 it("shows – instead of undefined°",()=>{expect(fmtTemp(undefined)).toBe("–");expect(fmtTemp(null)).toBe("–");expect(fmtTemp(NaN)).toBe("–");expect(fmtTemp(0)).toBe("0");expect(tomorrowLine({unit:"C"})).toBe("Tomorrow –°C to –°C.");expect(tomorrowLine({unit:"C",tomorrowMin:7.9,tomorrowMax:11.7})).toBe("Tomorrow 7.9°C to 11.7°C.");expect(tomorrowLine(null)).toBe("")});
 it("uses the briefing unit for the 3-day row (US °F)",()=>{expect(displayUnit({unit:"F"})).toBe("F");expect(displayUnit({unit:"°F"})).toBe("F");expect(displayUnit(null)).toBe("C");expect(dayRange(0,10,"F")).toBe("32° / 50°F");expect(dayRange(5.4,10.6,"C")).toBe("5° / 11°C");expect(dayRange(null,10,"C")).toBe("–° / 10°C");expect(tomorrowLine({unit:"F",tomorrowMin:40,tomorrowMax:52})).toBe("Tomorrow 40°F to 52°F.")});
});
describe("paid briefing city",()=>{
 it("reads the city the briefing was fetched for",async()=>{const {briefCity}=await import("../src/display");expect(briefCity({city:"London"},CITIES)).toBe("London");expect(briefCity({city:"İstanbul"},CITIES)).toBe("Istanbul");expect(briefCity({},CITIES)).toBeUndefined();expect(briefCity(null,CITIES)).toBeUndefined();expect(briefCity({city:"Berlin"},CITIES)).toBe("Berlin")});
});
describe("any city",()=>{
 it("briefCity returns the agent's name for cities outside the quick picks",async()=>{const {briefCity}=await import("../src/display");expect(briefCity({city:"Lagos"},CITIES)).toBe("Lagos");expect(briefCity({city:" "},CITIES)).toBeUndefined()});
 it("cleans typed input and escapes HTML",async()=>{const {cleanCityInput,esc}=await import("../src/display");expect(cleanCityInput("  São\tPaulo \n")).toBe("São Paulo");expect(cleanCityInput("x".repeat(200))).toHaveLength(80);expect(esc('<img src=x onerror="a">&')).toBe("&lt;img src=x onerror=&quot;a&quot;&gt;&amp;")});
});
