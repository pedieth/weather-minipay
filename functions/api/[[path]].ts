// Same-origin proxy: the agent sends no CORS headers, so the browser cannot
// call it directly from this domain. Only the two briefing routes are proxied.
export async function onRequest(context:any){
 const url=new URL(context.request.url);
 const path=url.pathname.replace(/^\/api/,"");
 if(!["/briefing","/minipay/briefing"].includes(path))return new Response("Not found",{status:404});
 const target="https://x402-weather-agent.onrender.com"+path+url.search;
 const headers=new Headers();const ct=context.request.headers.get("content-type");if(ct)headers.set("content-type",ct);
 const sig=context.request.headers.get("payment-signature");if(sig)headers.set("payment-signature",sig);
 const res=await fetch(target,{method:context.request.method,headers,body:["GET","HEAD"].includes(context.request.method)?undefined:await context.request.text()});
 const out=new Headers();for(const h of ["content-type","payment-required","payment-response","x-payment-tx"]) {const v=res.headers.get(h);if(v)out.set(h,v)}
 return new Response(res.body,{status:res.status,headers:out});
}
