export const AGENT="https://x402-weather-agent.onrender.com";
export const CHAIN_ID=42220;
export const USDT={symbol:"USDT",address:"0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",feeCurrency:"0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72",name:"Tether USD",version:"1"};
export const USDC={symbol:"USDC",address:"0xcebA9300f2b948710d2653dD7B07f33A8B32118C",feeCurrency:"0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B",name:"USDC",version:"2"};
export type Provider={isMiniPay?:boolean;request:(a:{method:string;params?:unknown})=>Promise<any>};
export interface Accept{scheme:string;network:string;amount:string;asset:string;payTo:string;maxTimeoutSeconds:number;extra?:{name?:string;version?:string}}
export function parseChallenge(header:string|null,body:any):Accept[]{let data=body;if(header){try{data=JSON.parse(atob(header))}catch{}}const accepts=data?.accepts;if(!Array.isArray(accepts))throw new Error("The agent sent an invalid payment challenge.");return accepts}
// Price comes from the agent's live 402 challenge, but bounded: never pay
// more than $0.05, and only ever to the agent wallet (ERC-8004 #10170), so a
// compromised or misconfigured challenge cannot redirect or inflate payment.
export const AGENT_PAY_TO="0x604052C4C5E1b179B24F470aC9eBdFcC2E8ADc51";
export const MAX_AMOUNT=50000n; // $0.05 in 6-decimal base units
export function selectAccept(accepts:Accept[],asset:string):Accept{const a=accepts.find(x=>x.asset.toLowerCase()===asset.toLowerCase()&&x.network==="eip155:42220");if(!a)throw new Error("That payment option is not available right now.");if(!/^\d+$/.test(a.amount)||BigInt(a.amount)<=0n)throw new Error("The agent sent an invalid price. Nothing was charged.");if(BigInt(a.amount)>MAX_AMOUNT)throw new Error("The agent asked for more than the $0.05 safety cap. Nothing was charged.");if(a.payTo.toLowerCase()!==AGENT_PAY_TO.toLowerCase())throw new Error("The agent sent an unexpected payment recipient. Nothing was charged.");return a}
// Confirmed against the agent source: POST /minipay/briefing redeems a
// transfer of at least BRIEFING_PRICE = 10000 ($0.01), the same price as the
// x402 challenge today. If the live challenge ever drops below that, the
// MiniPay transfer must still meet the endpoint's own price to redeem.
export const MINIPAY_PRICE=10000n;
export const miniPayAmount=(accept:Accept)=>{const live=BigInt(accept.amount);return live>MINIPAY_PRICE?live:MINIPAY_PRICE};
export const selectUsdt=(accepts:Accept[])=>selectAccept(accepts,USDT.address);
export const formatUsd=(amount:string)=>"$"+(Number(BigInt(amount))/1e6).toFixed(6).replace(/0+$/,"").replace(/\.$/,".00").replace(/\.(\d)$/,".$10");
const pad=(h:string)=>h.replace(/^0x/,"").toLowerCase().padStart(64,"0");
export const transferData=(to:string,amount:bigint)=>"0xa9059cbb"+pad(to)+pad(amount.toString(16));
export const balanceData=(a:string)=>"0x70a08231"+pad(a);
export function paymentHeader(accept:Accept,from:string,signature:string,nonce:string,now=Math.floor(Date.now()/1000)){
 const payload={x402Version:2,accepted:accept,payload:{signature,authorization:{from,to:accept.payTo,value:accept.amount,validAfter:String(now-60),validBefore:String(now+accept.maxTimeoutSeconds),nonce}}};
 return {header:btoa(JSON.stringify(payload)),payload};
}
export function typedData(accept:Accept,from:string,nonce:string,now=Math.floor(Date.now()/1000)){
 return {types:{EIP712Domain:[{name:"name",type:"string"},{name:"version",type:"string"},{name:"chainId",type:"uint256"},{name:"verifyingContract",type:"address"}],TransferWithAuthorization:[{name:"from",type:"address"},{name:"to",type:"address"},{name:"value",type:"uint256"},{name:"validAfter",type:"uint256"},{name:"validBefore",type:"uint256"},{name:"nonce",type:"bytes32"}]},primaryType:"TransferWithAuthorization",domain:{name:accept.extra?.name??USDT.name,version:accept.extra?.version??USDT.version,chainId:CHAIN_ID,verifyingContract:accept.asset},message:{from,to:accept.payTo,value:accept.amount,validAfter:String(now-60),validBefore:String(now+accept.maxTimeoutSeconds),nonce}};
}
export interface PendingPayment{tx:string;city:string;ts:number}
export const PENDING_MAX_AGE_MS=30*60*1000;
// Returns the pending payment if still usable; legacy entries without a
// timestamp are stamped now so an in-flight payment is not stranded.
export function parsePending(raw:string|null,now=Date.now()):PendingPayment|null{
 if(!raw)return null;let p:any;try{p=JSON.parse(raw)}catch{return null}
 if(!p||typeof p.tx!=="string"||typeof p.city!=="string")return null;
 const ts=typeof p.ts==="number"?p.ts:now;
 if(now-ts>PENDING_MAX_AGE_MS)return null;
 return {tx:p.tx,city:p.city,ts};
}
// Agent responses that mean the saved payment can never redeem: drop it so
// the next tap starts a fresh payment instead of retrying forever.
export const shouldClearPending=(status:number)=>[400,402,409,410].includes(status);
export const RECEIPT_REVERTED="The payment transaction failed on chain. Only the network fee was spent.";
export async function waitForReceipt(eth:Provider,tx:string,attempts=30,delayMs=2000,sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms)),onRevert?:()=>void):Promise<any>{
 for(let i=0;i<attempts;i++){const receipt=await eth.request({method:"eth_getTransactionReceipt",params:[tx]});
  if(receipt){if(receipt.status==="0x0"){onRevert?.();throw new Error(RECEIPT_REVERTED)}return receipt}
  if(i<attempts-1)await sleep(delayMs)}
 throw new Error("Payment is still confirming. Tap again to retry the same payment, no new charge.");
}
export function friendlyError(e:any):string{const c=e?.code??e?.cause?.code;if(c===4001)return "Payment cancelled. Nothing was charged.";if(/insufficient|exceeds balance/i.test(String(e?.message??e)))return "Not enough balance for the price plus the network fee.";if(e instanceof TypeError)return "The weather agent is unreachable right now. Nothing was charged.";return e?.message||"Something went wrong. Nothing was charged."}
export class Once{private busy=false;async run<T>(fn:()=>Promise<T>):Promise<T|undefined>{if(this.busy)return undefined;this.busy=true;try{return await fn()}finally{this.busy=false}}}
