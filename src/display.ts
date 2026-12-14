// Display-only helpers (no payment logic).

/** Fold case, accents and the Turkish dotted/dotless I so "İstanbul", "ISTANBUL" and "istanbul" compare equal. */
export function normCity(v:string):string{
 return v.trim().replace(/İ/g,"I").replace(/ı/g,"i").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase();
}

/** Match user input against the supported city names, ignoring case and accents. */
export function matchCity(input:string,cities:string[]):string|undefined{
 const n=normCity(input);if(!n)return undefined;return cities.find(c=>normCity(c)===n);
}

const isNum=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);

/** A temperature value for display, or "–" when the agent/forecast left it out. */
export function fmtTemp(v:unknown,round=false):string{
 if(!isNum(v))return "–";return String(round?Math.round(v):v);
}

export type Unit="C"|"F";
export const toUnit=(c:unknown,unit:Unit):unknown=>isNum(c)&&unit==="F"?c*9/5+32:c;

/** Unit the whole answer is shown in: the paid briefing's unit when it gives one (US cities answer in °F), otherwise °C (MET Norway default). */
export function displayUnit(brief:any):Unit{
 const u=String(brief?.unit??"").replace(/°/g,"").trim().toUpperCase();return u==="F"?"F":"C";
}

/** "Tomorrow 7.9°C to 11.7°C." with "–" for missing values. */
export function tomorrowLine(brief:any):string{
 if(!brief)return "";const u=displayUnit(brief);
 return `Tomorrow ${fmtTemp(brief.tomorrowMin)}°${u} to ${fmtTemp(brief.tomorrowMax)}°${u}.`;
}

/** One 3-day cell's temperature range, converted from the forecast °C to the answer's unit. */
export function dayRange(minC:unknown,maxC:unknown,unit:Unit):string{
 return `${fmtTemp(toUnit(minC,unit),true)}° / ${fmtTemp(toUnit(maxC,unit),true)}°${unit}`;
}

/** The supported city a paid briefing is for, read from the briefing itself (the agent echoes `city`). */
export function briefCity(brief:any,cities:string[]):string|undefined{
 return typeof brief?.city==="string"?matchCity(brief.city,cities):undefined;
}
