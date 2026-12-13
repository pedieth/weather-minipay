import {describe,it,expect,vi} from "vitest";
import {parseChallenge,selectUsdt,paymentHeader,transferData,friendlyError,Once,USDT,PAY_TO} from "../src/payment";
const accept={scheme:"exact",network:"eip155:42220",amount:"10000",asset:USDT.address,payTo:PAY_TO,maxTimeoutSeconds:300,extra:{name:"Tether USD",version:"1"}};
describe("payment flow",()=>{
 it("parses 402 header challenge",()=>{const h=btoa(JSON.stringify({accepts:[accept]}));expect(parseChallenge(h,null)).toEqual([accept])});
 it("parses body challenge and selects USDT",()=>{expect(selectUsdt(parseChallenge(null,{accepts:[accept]}))).toEqual(accept)});
 it("rejects price increase and wrong recipient",()=>{expect(()=>selectUsdt([{...accept,amount:"20000"}])).toThrow(/price changed/);expect(()=>selectUsdt([{...accept,payTo:"0x0000000000000000000000000000000000000001"}])).toThrow(/recipient/)});
 it("builds x402 payment header",()=>{const {header,payload}=paymentHeader(accept,"0x1111111111111111111111111111111111111111","0xsig","0x"+"00".repeat(32),1000);expect(JSON.parse(atob(header))).toEqual(payload);expect(payload.payload.authorization.value).toBe("10000")});
 it("encodes MiniPay transfer",()=>{expect(transferData(PAY_TO,10000n)).toMatch(/^0xa9059cbb[0-9a-f]{128}$/)});
 it("maps errors",()=>{expect(friendlyError({code:4001})).toMatch(/cancelled/);expect(friendlyError(new Error("insufficient funds"))).toMatch(/Not enough/);expect(friendlyError(new TypeError("fetch"))).toMatch(/unreachable/)});
 it("prevents double payment runs",async()=>{const once=new Once();const fn=vi.fn(async()=>{await new Promise(r=>setTimeout(r,20));return 1});const [a,b]=await Promise.all([once.run(fn),once.run(fn)]);expect(fn).toHaveBeenCalledTimes(1);expect([a,b]).toContain(undefined)});
});
describe("no-wallet smoke",()=>{
 it("renders free path without wallet",async()=>{document.body.innerHTML=`<input id="city"><datalist id="cities"></datalist><button id="locate"></button><button id="ask"></button><p id="price"></p><p id="wallet"></p><div id="status"></div><div id="result"></div>`;delete (window as any).ethereum;await import("../src/main");expect(document.getElementById("wallet")!.textContent).toMatch(/No wallet/);expect(document.getElementById("ask")!.textContent).toMatch(/free/i)});
});
