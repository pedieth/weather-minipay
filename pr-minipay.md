Non-payment fixes from the 2026-12-13 review. Payment code (payMiniPay, payX402, redeem, src/payment.ts) is untouched so this doesn't conflict with #1.

- **CI:** `npm run build` now runs before the browser test, so `vite preview` serves the built app and gitleaks runs.
- **Retry shows wrong city:** the paid answer is shown under the city the briefing names (`brief.city`, which the agent sends back), with that city's 3-day forecast. Status says when it was an earlier paid question. Done only on the display side. If the briefing has no city, it falls back to the typed city.
- **"undefined°":** a missing high/low now shows "–" (and a missing 3-day value no longer shows NaN).
- **Units:** the 3-day row uses the briefing's unit (°F for US cities, converted from Open-Meteo's °C), and both lines show the unit.
- **İstanbul:** city matching ignores case, accents and the Turkish dotted/dotless I.

New `src/display.ts` (display helpers only) with `tests/display.test.ts`. Added an e2e test for İstanbul.

Local results: lint clean, tsc clean, vitest 14/14, build OK, playwright e2e 2/2.
