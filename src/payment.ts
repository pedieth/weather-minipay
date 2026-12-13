export const AGENT="https://x402-weather-agent.onrender.com";
export const PAY_TO="0x604052C4C5E1b179B24F470aC9eBdFcC2E8ADc51";
export const PRICE=10000n; export const CHAIN_ID=42220;
export const USDT={symbol:"USDT",address:"0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",feeCurrency:"0x0E2A3e05bc9A16F5292A6170456A710cb89C6f72",name:"Tether USD",version:"1"};
export const USDC={symbol:"USDC",address:"0xcebA9300f2b948710d2653dD7B07f33A8B32118C",feeCurrency:"0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B",name:"USDC",version:"2"};
export type Provider={isMiniPay?:boolean;request:(a:{method:string;params?:unknown})=>Promise<any>};
export interface Accept{scheme:string;network:string;amount:string;asset:string;payTo:string;maxTimeoutSeconds:number;extra?:{name?:string;version?:string}}
export function parseChallenge(header:string|null,body:any):Accept[]{let data=body;if(header){try{data=JSON.parse(atob(header))}catch{}}const accepts=data?.accepts;if(!Array.isArray(accepts))throw new Error("The agent sent an invalid payment challenge.");return accepts}
export function selectUsdt(accepts:Accept[]):Accept{const a=accepts.find(x=>x.asset.toLowerCase()===USDT.address.toLowerCase()&&x.network==="eip155:42220");if(!a)throw new Error("USDT payment is not available right now.");if(BigInt(a.amount)>PRICE)throw new Error("The price changed. Nothing was charged.");if(a.payTo.toLowerCase()!==PAY_TO.toLowerCase())throw new Error("Unexpected payment recipient. Nothing was charged.");return a}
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
export function friendlyError(e:any):string{const c=e?.code??e?.cause?.code;if(c===4001)return "Payment cancelled. Nothing was charged.";if(/insufficient|exceeds balance/i.test(String(e?.message??e)))return "Not enough USDT for $0.01 plus the network fee.";if(e instanceof TypeError)return "The weather agent is unreachable right now. Nothing was charged.";return e?.message||"Something went wrong. Nothing was charged."}
export class Once{private busy=false;async run<T>(fn:()=>Promise<T>):Promise<T|undefined>{if(this.busy)return undefined;this.busy=true;try{return await fn()}finally{this.busy=false}}}
