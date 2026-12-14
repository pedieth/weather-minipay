# Weather MiniPay

A mobile-first MiniPay Mini App that answers "Will it rain tomorrow?" for 16 cities, powered by the x402 Weather Agent (ERC-8004 #10170) on Celo.

- First question free. After that, $0.01 USDT per question, price shown before paying.
- Inside MiniPay: auto-connects (no connect button), pays with a plain USDT/USDC transfer plus network fee in the same stablecoin via its fee-currency adapter, because MiniPay cannot sign the typed data x402 exact needs. The agent verifies the transfer onchain at POST /minipay/briefing, one briefing per transaction within 30 minutes. A pending payment is retried, never paid twice.
- In a normal browser with an injected wallet: pays the agent over x402 exact (EIP-3009 TransferWithAuthorization, USDT on Celo) at GET /briefing.
- No wallet: free answer still works, with a clear message.
- 3-day view from MET Norway (CC BY 4.0), fetched server side. No account, no tracking, no secrets.

Agent: https://x402-weather-agent.onrender.com · Source: https://github.com/pedieth/x402-weather-agent

## Develop
npm install · npm test · npm run build · npm run dev

## Deploy
Cloudflare Pages: build command `npm run build`, output `dist`. The Pages Function in functions/api proxies the two briefing routes same-origin because the agent sends no CORS headers.

## Test in MiniPay
Settings, About, tap Version until developer mode is confirmed. Settings, Developer Settings, enable Developer Mode. Load Test Page, enter the HTTPS URL, Go. Use a real phone; emulators do not work.

## Submit to MiniPay directory
Follow docs.minipay.xyz submission: app name, description, icon, live HTTPS URL, support contact, and review against MiniPay design and listing standards (USDT first, network fee wording, no connect button, no wallet address shown).

MIT

## Network manifest

Every origin the app contacts:

| Origin | Used for |
| --- | --- |
| https://weather-minipay.pages.dev | The app, its static assets, Terms and Privacy pages, and the same-origin `/api` proxy (Cloudflare Pages Function) |
| https://x402-weather-agent.onrender.com | Paid briefings, reached only server side through the `/api` proxy |
| https://api.met.no | 3-day forecast, reached only server side through `/api/forecast` (cached 30 min) |
| https://forno.celo.org | Celo RPC, only when a non-MiniPay wallet needs the Celo network added |
| https://celoscan.io | Outbound link to the payment receipt |
| https://github.com | Outbound support link |

No third-party scripts, fonts, CSS, analytics or CDNs are loaded. All JavaScript and CSS are bundled and served from the app origin.
