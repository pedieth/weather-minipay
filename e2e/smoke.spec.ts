import {test,expect} from "@playwright/test";
const fc={json:{daily:{time:["2026-12-14","2026-12-15","2026-12-16"],temperature_2m_max:[10,11,12],temperature_2m_min:[5,6,7],precipitation_probability_max:[10,80,20]}}};
test("no-wallet free path renders",async({page})=>{
 await page.route("**api.open-meteo.com**",r=>r.fulfill(fc));
 await page.goto("/");await expect(page.getByText(/No wallet found/)).toBeVisible();
 await page.fill("#city","London");await page.click("#ask");
 await expect(page.getByText(/likely rain tomorrow in London/)).toBeVisible();
 await expect(page.getByText(/Pay \$0.01 USDT/)).toBeVisible();
});
test("accepts İstanbul with Turkish dotted I",async({page})=>{
 await page.route("**api.open-meteo.com**",r=>r.fulfill(fc));
 await page.goto("/");await page.fill("#city","İstanbul");await page.click("#ask");
 await expect(page.getByText(/likely rain tomorrow in Istanbul/)).toBeVisible();
 await expect(page.locator("#result")).not.toContainText("undefined");
});
